# Каталог проектов

Запуск из `F:\dev26\itheurasia`. При использовании собственного SQLite-файла передайте один и тот же абсолютный `ITHEURASIA_DEMO_DB_PATH` Python и Next.js. Стандартный путь для обоих процессов — `src/data/itheurasia-demo.sqlite`.

```powershell
python -m pip install --target src/project-catalog/.deps -r src/project-catalog/requirements.txt
.\src\project-catalog\start-local.ps1
```

Во втором терминале запустите собранный Next.js через `src/start-itheurasia-demo.ps1`. При нестандартном порте задайте Next.js `ITHEURASIA_PROJECT_CATALOG_URL=http://127.0.0.1:<порт>`. Для проверки смет отдельно запустите `src/work-catalog/start-local.ps1` со своей базой. При необходимости задайте путь к интерпретатору в `ITHEURASIA_PYTHON` для локального запуска и проверок из меню.

Проверьте `GET http://127.0.0.1:3430/health` и `GET http://127.0.0.1:3411/itheurasia-demo/api/demo/industries`. Команда `itheurasia.cmd build demo` запускает отдельный Python с временной БД и включает браузерный сценарий `src/check-project-catalog.mjs`.

## Публикация по контурам

- `/itheurasia` готовится командой `itheurasia.cmd deploy demo --dry-run` и публикуется отдельным запуском этой команды без `--dry-run`. В релиз включены два образа. Публикация запускает FastAPI на томе `itheurasia-app-data` с путём `/app/data/app.sqlite`, проверяет миграцию и доступ Next.js к отраслям. Порт FastAPI доступен в Docker-сети. Текущие параметры почты и входа остаются в Next.js.
- Для отдельного `/itheurasia-demo` соберите `src/project-catalog/Dockerfile`, подключите тот же том и путь, которые использует текущий контейнер демо, и передайте его Next.js адрес через `ITHEURASIA_PROJECT_CATALOG_URL`. По сценарию публикации подрядов это том `itheurasia-demo-web-data` и `/app/data/demo.sqlite`. Перед применением сверьте их у текущего контейнера. Используйте сборку Next.js с базовым путём `/itheurasia-demo` и действующими параметрами входа. Пробу выполните на тестовой копии обоих контейнеров. Сервис подрядов, его том и сетевой адрес сохраняются.
- При копировании активной SQLite используйте SQLite Backup API или действующий скрипт снимка. При замене файла БД остановите оба процесса, которые открывают этот файл.

## Перенос базы

Схема серверного приложения, включая авторизацию, таблицы Google OAuth, цены, заявки и почтовую очередь, версионируется миграциями каталога проектов. До запуска Next.js выполните Alembic через start-local.ps1 или контейнер каталога проектов.

Для создания согласованной копии существующей SQLite и применения миграций используется команда

    python src/project-catalog/copy_database.py src/data/itheurasia-demo.sqlite work/new-app.sqlite

SQLite Backup API включает подтверждённые записи из WAL. Для окончательного переключения остановите все процессы, записывающие в старую базу, повторите копирование в новое имя и задайте один абсолютный ITHEURASIA_DEMO_DB_PATH обоим процессам. Прямые запросы Next.js и Python пока продолжают использовать общий файл.
