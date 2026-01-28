#!/bin/bash
# Stops the Adminer Database UI

CONTAINER_NAME="adminer_db_ui"

if [ "$(docker ps -q -f name=$CONTAINER_NAME)" ]; then
    echo "Stopping Adminer UI..."
    docker stop $CONTAINER_NAME
    echo "Stopped."
else
    echo "UI is not running."
fi
