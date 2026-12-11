# Эксплуатация ITHEurasia

Сайт открывается по адресу `https://abitek.su:18443/itheurasia`. Caddy сохраняет префикс `/itheurasia` и передаёт запросы в `itheurasia-site:3000` внутри Docker-сети `deploy_default`. На сервере ABIS контейнер управляется через `docker run`. Compose-файл описывает ту же схему для новых установок.

- Контейнер `itheurasia-site` использует том `itheurasia-pilot-data` с файлом `pilot.sqlite`. При замене контейнера подключайте тот же том. Запускайте один экземпляр.
- Продакшен-конфигурация находится в `/home/kassir/itheurasia-site/.env.pilot` с режимом `0600`. Используйте `PILOT_INVITE_CODE` для участников и `PILOT_OPERATOR_PASSWORD` для входа в `/itheurasia/operator` под именем `operator`. Храните их отдельно от исходников.
- Оператор может опубликовать карточку, скрыть её, посмотреть заявки, отметить заявку обработанной и удалить обработанную запись.

## SMTP

Укажите `SMTP_USER`, `SMTP_PASS` (пароль приложения) и `SMTP_TO` (согласованный адрес получателя) в защищённом файле окружения и пересоздайте контейнер с тем же томом. Значения по умолчанию для подключения — `smtp.mail.ru` и `465` с TLS. После подключения отправляется накопившаяся очередь. В письме содержится номер заявки и ссылка на кабинет. Временные сбои приводят к повторам с задержкой, постоянные ошибки видны в кабинете и допускают ручной повтор.

## Копия базы

Пока контейнер запущен, сделайте согласованную копию через SQLite backup API. Выполняйте команду от пользователя с доступом к Docker, а копию храните в закрытом каталоге.

```bash
set -e
umask 077
name="pilot-$(date -u +%Y%m%dT%H%M%SZ).sqlite"
docker exec itheurasia-site node -e 'const {DatabaseSync,backup}=require("node:sqlite");const db=new DatabaseSync(process.env.PILOT_DB_PATH);backup(db,process.argv[1]).then(()=>db.close()).catch(e=>{console.error(e.message);process.exitCode=1})' "/tmp/$name"
touch "$name"
docker cp "itheurasia-site:/tmp/$name" "$name"
chmod 600 "$name"
docker exec itheurasia-site rm -f "/tmp/$name"
```
