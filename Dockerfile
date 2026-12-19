
# Use Python 3.11
FROM python:3.11-slim

# Prevent Python from generating cache files
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

# Set working directory
WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# Copy dependencies first
COPY requirements.txt .

# Install Python dependencies and uv (provides uvx)
RUN pip install --no-cache-dir -r requirements.txt \
    && pip install --no-cache-dir uv

# Copy project files
COPY . .

# FastAPI port
EXPOSE 8000

# Start application
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
