#!/bin/bash
echo "🧨 Performing Hard Reset of Video Streaming App..."

# 1. Stop all containers
echo "🛑 Stopping containers..."
docker compose down

# 2. Kill any lingering workers or processes
echo "🔫 Killing lingering processes..."
pkill -f "videoWorker" || true
pkill -f "emailWorker" || true
pkill -f "ts-node" || true
pkill -f "nodemon" || true

# 3. Remove Data Volumes (S3 and DB)
echo "🗑️  Removing persistent data..."
sudo rm -rf localstack_data
sudo docker volume rm streaming-app-backend_pg_data 2>/dev/null || true

echo "✨ Hard reset complete. Run 'npm run start' to start fresh."
