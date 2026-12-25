FROM python:3.12-slim

WORKDIR /app

# Install OpenSSL CLI (modern Debian builds expose temp key groups; OpenSSL 3.5+ adds native ML-KEM)
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py scanner.py ./

ENV PORT=8000
EXPOSE 8000

CMD ["sh", "-c", "uvicorn main:app --host 0.0.0.0 --port ${PORT}"]
