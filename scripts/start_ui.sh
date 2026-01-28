#!/bin/bash
# Starts the Adminer Database UI via Docker

CONTAINER_NAME="adminer_db_ui"

if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
    echo "UI is already running at http://localhost:8080"
else
    echo "Starting Adminer UI..."
    docker run --rm -d --network host --name $CONTAINER_NAME adminer
    echo "UI started at http://localhost:8080"
    echo "Server: localhost"
    echo "User: gaurav"
    echo "Pass: dbpassword"
    echo "DB: stream_db"
fi
