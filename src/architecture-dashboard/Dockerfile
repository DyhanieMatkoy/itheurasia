FROM python:3.13-alpine
WORKDIR /app
COPY index.html models.json ./
EXPOSE 3480
CMD ["python", "-m", "http.server", "3480", "--bind", "0.0.0.0"]
