# Развёртывание на VDS (nginx + Node.js + Docker)

Инструкция для Ubuntu 22.04 / Debian 12 VDS. Архитектура:

```
Internet ─── 443/80 ──▶ nginx (TLS, gzip, rate-limit)
                          │
                          ▼ (proxy_pass http://app:3000)
                       Next.js standalone (Node 24)
                          │
                          ▼
                       (опционально: PostgreSQL/Redis — не входит в макет)
```

Контейнеры: `eurasia-app` (Next.js) + `eurasia-nginx` (реверс-прокси). Только nginx выставлен наружу, app доступен только внутри docker-сети.

---

## 1. Подготовка VDS

```bash
# На свежем VDS (root или sudo-пользователь):
apt update && apt upgrade -y
apt install -y curl git ufw fail2ban

# Базовый фаервол: открыть только SSH, HTTP, HTTPS
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

# Docker + compose plugin (официальный способ)
curl -fsSL https://get.docker.com | sh
systemctl enable --now docker
docker --version
docker compose version   # должно быть ≥ v2
```

Создать непривилегированного пользователя для деплоя (если ещё нет):

```bash
adduser deploy
usermod -aG docker deploy
su - deploy
```

## 2. Получить код на сервер

```bash
# Вариант A: git clone (рекомендуется)
cd /srv
git clone https://your-repo/eurasia-marketplace.git
cd eurasia-marketplace

# Вариант B: scp из локальной папки (если репозитория нет)
# на локальной машине:
scp -r ./app deploy@SERVER_IP:/srv/eurasia-marketplace
```

## 3. SSL-сертификаты

### Вариант A — Let's Encrypt (бесплатно, автообновление)

```bash
# Установить certbot на хост (не в контейнере)
apt install -y certbot

# Получить сертификат (DNS домена должен указывать на IP сервера)
certbot certonly --standalone -d market.eurasia.io

# Скопировать в папку certs/ проекта
mkdir -p /srv/eurasia-marketplace/certs
cp /etc/letsencrypt/live/market.eurasia.io/fullchain.pem /srv/eurasia-marketplace/certs/
cp /etc/letsencrypt/live/market.eurasia.io/privkey.pem  /srv/eurasia-marketplace/certs/
chmod 644 /srv/eurasia-marketplace/certs/fullchain.pem
chmod 600 /srv/eurasia-marketplace/certs/privkey.pem

# Настроить автообновление (в crontab root):
0 3 * * * certbot renew --quiet --post-hook "docker compose -f /srv/eurasia-marketplace/docker-compose.yml restart nginx"
```

### Вариант B — собственные сертификаты

Положить `fullchain.pem` и `privkey.pem` в `./certs/`.

## 4. Конфигурация окружения

```bash
cd /srv/eurasia-marketplace
cp .env.production.example .env
nano .env
#  - указать EURASIA_DOMAIN
#  - сгенерировать NEXTAUTH_SECRET:  openssl rand -base64 32
#  - вставить GOOGLE_CLIENT_ID / SECRET (если подключён реальный Google OAuth)
```

Заменить `server_name` в `nginx/conf.d/eurasia.conf` на свой домен (по умолчанию стоит `market.eurasia.io`).

## 5. Сборка и запуск

```bash
cd /srv/eurasia-marketplace

# Сборка образа (5-10 минут на VDS 2 vCPU)
docker compose build

# Запуск в фоне
docker compose up -d

# Проверить статус
docker compose ps
docker compose logs -f --tail=50 app
docker compose logs -f --tail=50 nginx
```

Проверка извне:

```bash
curl -I https://market.eurasia.io/
# должно вернуть HTTP/2 200 + заголовки безопасности
```

## 6. Эксплуатация

### Обновление кода

```bash
cd /srv/eurasia-marketplace
git pull
docker compose build app
docker compose up -d app      # перезапустит только app-контейнер
```

### Просмотр логов

```bash
docker compose logs -f app      # Next.js
docker compose logs -f nginx    # доступы + ошибки
tail -f nginx-logs/access.log   # хост-лог nginx
```

### Резервное копирование

В макете нет БД, бэкапить нечего. При появлении PostgreSQL добавить:

```yaml
# в docker-compose.yml
  db:
    image: postgres:16-alpine
    volumes:
      - pgdata:/var/lib/postgresql/data
    environment:
      POSTGRES_DB: eurasia
      POSTGRES_USER: eurasia
      POSTGRES_PASSWORD: ${PG_PASSWORD}
volumes:
  pgdata:
```

И в `crontab`:

```bash
0 2 * * * docker exec eurasia-db pg_dump -U eurasia eurasia | gzip > /backup/$(date +\%F).sql.gz
find /backup -mtime +14 -delete   # хранить 14 дней
```

### Перезапуск без простоя

```bash
docker compose up -d --no-deps app      # только app
# nginx остаётся активным, пока новый app поднимается
```

---

## Альтернатива: ручной запуск без Docker

Если Docker недоступен:

```bash
# 1. Установить Node.js 24
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
apt install -y nodejs

# 2. Установить nginx
apt install -y nginx

# 3. Собрать Next.js
cd /srv/eurasia-marketplace
npm ci
npm run build

# 4. Запустить как systemd-сервис
cat > /etc/systemd/system/eurasia.service <<EOF
[Unit]
Description=Eurasia Marketplace (Next.js)
After=network.target

[Service]
Type=simple
User=deploy
WorkingDirectory=/srv/eurasia-marketplace
ExecStart=/usr/bin/node .next/standalone/server.js
Environment=NODE_ENV=production
Environment=PORT=3000
Environment=HOSTNAME=127.0.0.1
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable --now eurasia
systemctl status eurasia

# 5. nginx site config
cp nginx/conf.d/eurasia.conf /etc/nginx/conf.d/
cp nginx/conf.d/proxy-headers.conf /etc/nginx/conf.d/
# поправить upstream: server 127.0.0.1:3000;  вместо  app:3000
nginx -t && systemctl reload nginx
```

---

## Что НЕ забыть перед запуском

1. **Настроить Google OAuth** — интеграция реализована локально; настройки, точные callback URI и обязательная проверка с реальным Google описаны в `GOOGLE-OAUTH.md`. До настройки вход Google отключён. Этот документ содержит исторические инструкции развёртывания; актуальный контур `/itheurasia` описан в корневом README.

2. **Подключить настоящую БД** (PostgreSQL + Prisma) — mock-данные в `lib/data.ts` заменить на реальные запросы.

3. **Real email verification** — `verifyCode()` сейчас принимает любые 6 цифр. Подключить SMTP (`.env` уже готов) и отправлять реальный код, проверять его в БД с TTL 10 мин.

4. **KYC-провайдер** — текущий wizard только UI. Интегрировать SumSub / Onfido / Persona.

5. **Эскроу-лицензия** — для банковского сопровождения (отрасль «banking») нужна реальная лицензия эскроу-агента в юрисдикции запуска.

6. **Обновить чёрные списки регистрации** (`lib/validation.ts`):
   - `DISPOSABLE_EMAIL_DOMAINS` — взять актуальный список с https://github.com/disposable-email-domains/disposable-email-domains
   - `BLACKLISTED_SUBSTRINGS` — добавить платформо-специфичные запрещённые термины
   - Подключить reCAPTCHA / Turnstile на форму регистрации и входа

7. **Аналитика и мониторинг**:
   - Sentry для ошибок
   - Plausible / PostHog для продуктовой аналитики
   - Prometheus + Grafana для инфраструктуры

8. **Юридические документы**: Terms of Service, Privacy Policy, Risk disclosure — должны быть настоящими, согласовать с юристом.

9. **Лицензирование ЦБ/регулятора** — если на платформе есть реальные инвестиционные сделки с эскроу, в большинстве юрисдикций нужна лицензия инвестиционной платформы / краудфандинговой платформы.

---

## Архитектура файлов

```
eurasia-marketplace/
├── Dockerfile                   # multi-stage: builder + runtime
├── .dockerignore
├── docker-compose.yml           # app + nginx
├── .env.production.example      # шаблон окружения
├── nginx/
│   ├── nginx.conf               # глобальные настройки (gzip, rate-limit, upstream)
│   └── conf.d/
│       ├── eurasia.conf         # HTTPS site + security headers + proxy
│       └── proxy-headers.conf   # X-Forwarded-* для nginx → Next.js
├── certs/                       # fullchain.pem + privkey.pem (gitignored)
├── nginx-logs/                  # access.log + error.log (gitignored)
└── (исходники Next.js)
```
