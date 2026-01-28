#!/bin/bash

echo "🚀 Starting Video Streaming App Environment..."

# 1. Cleanup Docker Containers First
# This handles the case where the port is held by a leftover container from a previous run.
echo "♻️  Cleaning up existing Docker containers..."
docker rm -f stream_db stream_redis adminer_ui 2>/dev/null || true
if docker compose version >/dev/null 2>&1; then
    docker compose down 2>/dev/null || true
else
    docker-compose down 2>/dev/null || true
fi

# 2. Check for Port Conflicts and Kill
kill_port() {
    local PORT=$1
    local PIDS=$(lsof -t -i:$PORT 2>/dev/null)

    # If not found, try with sudo (in case it's a system service/other user)
    if [ -z "$PIDS" ]; then
        PIDS=$(sudo lsof -t -i:$PORT 2>/dev/null || true)
    fi

    if [ -n "$PIDS" ]; then
        local PNAME=$(ps -p $PIDS -o comm= 2>/dev/null)
        echo "⚠️  Port $PORT is in use by PID(s): $PIDS ($PNAME). Killing..."
        
        # Try killing normally first
        kill -9 $PIDS 2>/dev/null || true
        sleep 1
        
        # Check if still running
        if lsof -i :$PORT -t >/dev/null 2>&1 || sudo lsof -i :$PORT -t >/dev/null 2>&1; then
            echo "   👉 Failed to kill with current permissions. Trying sudo..."
            sudo kill -9 $PIDS 2>/dev/null || true
            sleep 1
        fi

        # Final check
        if lsof -i :$PORT -t >/dev/null 2>&1 || sudo lsof -i :$PORT -t >/dev/null 2>&1; then
            echo "❌ Could not kill process on port $PORT. Please manually stop it."
            exit 1
        else
            echo "   ✅ Process on port $PORT killed."
        fi
    else
        echo "   ✅ Port $PORT is free."
    fi
}

echo "🔍 Checking for remaining port conflicts..."
kill_port 5432 # Postgres
kill_port 6379 # Redis

# 3. Start Docker Services

echo "🐳 Starting Docker containers (DB, Redis, Adminer)..."
# Try 'docker compose' first (V2), fall back to 'docker-compose' (V1)
if docker compose version >/dev/null 2>&1; then
    docker compose up -d
else
    docker-compose up -d
fi

if [ $? -ne 0 ]; then
    echo "❌ Failed to start Docker containers."
    exit 1
fi

echo "✅ Docker services up."
echo "   - DB: localhost:5432"
echo "   - Redis: localhost:6379"
echo "   - Adminer: http://localhost:8080"

# 3. Wait for Database to be ready
echo "⏳ Waiting for Database to be ready..."
# We loop until we can connect. Requires 'pg_isready' usually, or we can just sleep a bit.
# Simple check using docker exec if available
until docker exec stream_db pg_isready -U gaurav -d stream_db >/dev/null 2>&1; do
    echo -n "."
    sleep 1
done
echo "!"
echo "✅ Database is ready."

# 4. Wait for LocalStack and Initialize S3
echo "⏳ Waiting for LocalStack S3 to be ready..."
until curl -s http://localhost:4566/_localstack/health | grep '"s3": "available"' > /dev/null; do
    echo -n "."
    sleep 1
done
echo "!"
echo "✅ LocalStack S3 is ready."

echo "📦 Initializing S3 (Bucket & CORS)..."
npx ts-node scripts/init-s3.ts

# 5. Start Node.js Application
# Start Worker in background
echo "👷 Starting Email Worker..."
npx ts-node src/workers/emailWorker.ts &

echo "🎬 Starting Video Worker..."
npx ts-node src/workers/videoWorker.ts &



echo "💻 Starting Backend Server..."
npm run dev
