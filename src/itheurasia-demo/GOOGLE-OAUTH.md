# Google OAuth для ITHEurasia

Реализовано локально 11 декабря 2026 года в `F:\dev26\itheurasia\src\itheurasia-demo`.
Публикация не выполнялась. Пилот `src/itheurasia-local`, его процессы и базы не менялись.

## Контуры и текущая регистрация

Исходники нового приложения `/itheurasia` и локального стенда `/itheurasia-demo` общие: `src/itheurasia-demo`.
Опубликованный контейнер `itheurasia-app` собирается с basePath `/itheurasia` через `Dockerfile.site`;
локальный стенд на 3411 собирается с `/itheurasia-demo`. `src/itheurasia-local` — отдельный пилот, не цель этой интеграции.
`start-itheurasia-demo.ps1` по-прежнему запускает существующую `.next/standalone`; проверочная сборка `.next-google-check` его не заменяет.

Существующая регистрация создаёт неподтверждённого пользователя и десятиминутный pending-токен.
Подтверждение почты выпускает серверную сессию. При `ITHEURASIA_MAIL=1` код отправляется через очередь SQLite;
без него локально используется тестовый код. Пароли хешируются scrypt; сессии хранятся хешированными,
cookie HttpOnly/SameSite=Strict, срок сессии 7 суток. Google использует этот же механизм сессий.
NextAuth здесь не используется; `NEXTAUTH_SECRET` для этой интеграции не требуется.

Read-only GET 11 декабря подтвердил: локальный `3411/itheurasia-demo/api/demo/auth`
возвращает `emailVerification=false`, опубликованный `/itheurasia/api/demo/auth` — `emailVerification=true`.
У этих запущенных версий ещё нет `googleEnabled`; они не заменялись.

## Поток и связывание

- `POST <basePath>/api/auth/google/start`: проверяет Origin по заданному публичному адресу, сохраняет намерение,
  роль, язык, одноразовый state, nonce и PKCE verifier в SQLite. Возвращает URL настоящего Google.
- `GET <basePath>/api/auth/google/callback`: атомарно потребляет state с привязкой к браузеру,
  обменивает code на токен на `https://oauth2.googleapis.com/token` с client secret и PKCE,
  проверяет RS256-подпись через Google JWKS (`jose`), issuer, audience, azp, iat/exp, nonce и email_verified.
- Разрешены только `openid email profile`. Access/refresh/ID tokens не сохраняются и не выдаются клиенту.
  Коды и provider errors не отражаются в странице. Перенаправления строятся только от заданного публичного URL;
  произвольный returnTo отсутствует. Callback не использует клиентские Host/X-Forwarded-* для своего адреса.
- Только временная cookie OAuth имеет SameSite=Lax для возвращения из Google; сессии остаются Strict.
  Все cookie на HTTPS имеют Secure. Поток живёт 10 минут и не может быть повторно использован.
- Новый пользователь создаётся только через «Зарегистрироваться через Google», с выбранной ролью инвестора/фаундера.
  Проверяются действующие правила имени и email. Gmail и Workspace с `hd` могут регистрироваться напрямую.
  Для личного Google-аккаунта со сторонним email нужно сначала зарегистрироваться по email и подтвердить адрес.
  Google-пользователь создаётся без действующего локального пароля.
- Связь хранится по стабильному Google `sub`, а не email. Повторный вход сохраняет исходный ID,
  роль и данные пользователя, даже если его email в Google изменился. Email профиля автоматически не обновляется.
- Совпадение email никогда не связывает аккаунты автоматически, в том числе неподтверждённые регистрации.
  Нужно войти существующим способом, открыть меню профиля → «Подключить Google к моему аккаунту»
  (`/app/account`), затем подтвердить Google с тем же email. Связывание привязано к исходной серверной сессии;
  выход/истечение сессии до callback отменяет операцию. После связывания сессия меняется.
- Один Google `sub` — один аккаунт, один аккаунт — одна Google-связь; конфликт не перезаписывает связь.
  Операторы и встроенные демонстрационные аккаунты исключены. Через OAuth нельзя получить роль admin.
  Автоматическое объединение, отключение Google и восстановление Google-only аккаунта не добавлены.

## Что нужно создать в Google

В Google Cloud / Google Auth Platform создать OAuth client типа **Web application**.
Рекомендуются отдельные клиенты для localhost и опубликованного приложения. Нужны:

```dotenv
ITHEURASIA_GOOGLE_ENABLED=1
GOOGLE_CLIENT_ID=<OAuth client ID с окончанием .apps.googleusercontent.com>
GOOGLE_CLIENT_SECRET=<секрет того же Web application client>
ITHEURASIA_PUBLIC_URL=<точный публичный адрес приложения, включая basePath>
```

Это серверные переменные: не использовать префикс NEXT_PUBLIC для ключей, не сохранять секрет в Git,
архив релиза или клиентский bundle. В локальных проверенных файлах найдены только пустые шаблоны;
реальные OAuth client ID/secret не обнаружены. Секреты DPAPI других функций не расшифровывались.

Authorized redirect URIs должны в точности совпадать, включая порт и путь:

| Контур | ITHEURASIA_PUBLIC_URL | Authorized redirect URI |
| --- | --- | --- |
| Локальный текущий стенд | `http://127.0.0.1:3411/itheurasia-demo` | `http://127.0.0.1:3411/itheurasia-demo/api/auth/google/callback` |
| Локальный через localhost, если нужен | `http://localhost:3411/itheurasia-demo` | `http://localhost:3411/itheurasia-demo/api/auth/google/callback` |
| Изолированная локальная проверка | `http://127.0.0.1:3418/itheurasia-demo` | `http://127.0.0.1:3418/itheurasia-demo/api/auth/google/callback` |
| Опубликованное новое приложение | `https://abitek.su:18443/itheurasia` | `https://abitek.su:18443/itheurasia/api/auth/google/callback` |
| Отдельное старое демо, только если его тоже подключают | `https://abitek.su:18443/itheurasia-demo` | `https://abitek.su:18443/itheurasia-demo/api/auth/google/callback` |

`localhost` и `127.0.0.1` — разные адреса; выбрать один и открывать сайт именно по нему.
Для данного серверного redirect-потока Authorized JavaScript origins не используются.
В Google Auth Platform заполнить Branding/контакты, Audience и разрешённые тестовые аккаунты для ограниченного тестирования;
перед общедоступным запуском проверить настройки аудитории и требования Google к опубликованному приложению.
Домашняя страница и privacy policy должны соответствовать реальному приложению.

Локально задать серверные переменные в окружении процесса до его запуска. Имеющийся launcher наследует их,
но запускает основную `.next`, а не отдельную проверочную сборку. Не перезапускать основной стенд ради теста:
использовать отдельный порт, отдельную сборку и отдельный `ITHEURASIA_DEMO_DB_PATH`.
`ITHEURASIA_SERVER_DEMO=1` и явный путь SQLite по-прежнему обязательны.

Для будущей публикации `tui-cmd/activate-app.sh` подготовлен читать отдельный серверный файл
`$HOME/itheurasia-site/google-oauth.env` (владелец deploy-пользователь, права 600).
Допускаются только три строки `ITHEURASIA_GOOGLE_ENABLED`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` без кавычек;
публичный URL `/itheurasia` уже задаётся скриптом. Файл не входит в релиз. Без него Google отключён.
Скрипт не получает OAuth-настройки из контейнера пилота. Эту новую ветку активации на сервере ещё не запускали.

## Выполненные проверки

Все проектные команды выполнялись с явным рабочим каталогом на F:. Node.js 24.23.0 из `src/local-runtime`.

```powershell
Set-Location F:\dev26\itheurasia
& .\src\local-runtime\node_modules\node\bin\node.exe .\src\check-google-oauth.cjs
& .\src\local-runtime\node_modules\node\bin\node.exe .\src\check-google-oauth-http.mjs
```

`check-google-oauth.cjs`: 57 проверок конфигурации, state/браузера/TTL/replay, PKCE, проверки подписанных JWT,
подмены issuer/audience/azp/nonce/подписи/срока, правил регистрации и связывания, отозванной сессии и запрета admin/preset.
JWT подписываются отдельным тестовым ключом только для проверки валидатора; провайдер и успешный обмен code не подменяются.
SQLite создаётся отдельно в `work/google-oauth-tests`.

`check-google-oauth-http.mjs`: 45 HTTP-проверок настоящей production-сборки на отдельном порту 3418:
выключенная/включённая конфигурация, настоящие authorization URL без перехода к Google,
все 8 языковых страниц регистрации, CSRF/запрет admin, callback отмены/replay/ошибок,
cookie и cache headers, регистрация по email, подтверждение, вход, доступ к проектам, выход и начало связывания.
SQLite отдельная в `work/google-oauth-http`. Проверка не имитирует успешный Google OAuth.

Production build и TypeScript прошли для обоих basePath. HTTP-проверки также прошли для обоих путей: по 45,
итого 90 HTTP-проверок и 57 проверок безопасности. Проверочные сборки `.next-google-check`
и `.next-google-published-check` не публиковались. Для второй HTTP-проверки заданы
`ITHEURASIA_TEST_DIST=.next-google-published-check` и `ITHEURASIA_TEST_BASE_PATH=/itheurasia`.
Предупреждение Next.js о deprecated `middleware` существовало до интеграции; миграция не входит в эту задачу.
Новые сообщения интерфейса переведены на русский и английский; для остальных 6 языков добавлен английский текст.

## Что остаётся до включения

С реальными ключами пройти Google вручную в отдельном локальном контуре:
регистрация инвестора и фаундера, повторный вход после выхода, явное связывание существующего аккаунта,
отмена Google, вход из другого браузера, проверка сохранённых ID/ролей и отсутствия новой дублирующей записи.
Проверить Google consent/redirect URI и доступность исходящих HTTPS к token/JWKS endpoints.
Только после этого отдельно публиковать приложение и проверять callback на HTTPS.
Успешный OAuth с настоящим аккаунтом пока не проверен: нет доступных клиентских ключей.

Официальные источники: [Google OpenID Connect](https://developers.google.com/identity/openid-connect/openid-connect),
[Web server OAuth и настройка credentials/redirect](https://developers.google.com/identity/protocols/oauth2/web-server),
[проверка sub и авторитетности email](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
