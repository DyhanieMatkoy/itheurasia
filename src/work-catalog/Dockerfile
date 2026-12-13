FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY alembic.ini database.py models.py main.py ./
COPY migrations ./migrations
ENV WORK_CATALOG_DATABASE_URL=sqlite:////data/work-catalog.sqlite
CMD ["sh", "-c", "alembic upgrade head && exec uvicorn main:app --host 0.0.0.0 --port 3420"]
