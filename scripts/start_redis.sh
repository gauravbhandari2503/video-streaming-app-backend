#!/bin/bash
CONTAINER_NAME="stream_redis"

if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
    echo "Redis is already running."
else
    if [ "$(docker ps -aq -f name=$CONTAINER_NAME)" ]; then
        echo "Starting existing Redis container..."
        docker start $CONTAINER_NAME
    else
        echo "Creating and starting Redis container..."
        docker run -d --name $CONTAINER_NAME -p 6379:6379 redis
    fi
    echo "Redis started on port 6379."
fi
