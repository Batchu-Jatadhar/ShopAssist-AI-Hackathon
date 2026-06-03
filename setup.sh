#!/bin/bash
set -e

echo "=== Emotion-Aware Customer Care AI System Setup ==="

# 1. Check if ollama is installed
if ! command -v ollama &> /dev/null; then
    echo "Ollama is not installed or not in PATH."
    echo "Please download and install Ollama from: https://ollama.com/"
    echo "After installation, run 'ollama pull mistral:7b-instruct-q4_K_M' manually."
    exit 1
else
    echo "Ollama detected."
fi

# 2. Pull local Mistral model
echo "Pulling mistral:7b-instruct-q4_K_M quantized model..."
ollama pull mistral:7b-instruct-q4_K_M

# 3. Start local services
echo "Starting local docker-compose containers (PostgreSQL, Redis, RabbitMQ)..."
docker-compose up -d

# 4. Wait for postgres database connection
echo "Waiting 5 seconds for PostgreSQL to initialize..."
sleep 5

# 5. Run database migrations / table creation
echo "Running database table creations..."
export PYTHONPATH="."
python backend/app/migrate.py

# 6. Run test pipeline
echo "Running model verification checks..."
python training/test_pipeline.py

echo ""
echo "========================================================================="
echo "System ready. Run 'uvicorn backend.app.main:app --reload' to start API"
echo "========================================================================="
