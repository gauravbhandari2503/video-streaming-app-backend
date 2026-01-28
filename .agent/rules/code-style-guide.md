---
trigger: always_on
glob:
description:
---

# API Development Guidelines

## General Requirements

- **Protection Status**: Explicitly state whether an API endpoint is protected or public in its definition and comments.
- **Swagger Documentation**: All APIs must be included in the Swagger documentation.
- **Best Practices**: Adhere to standard API development best practices (proper HTTP methods, status codes, input validation).

## Caching Strategy

- **Redis Caching**: MANDATORY. Every API call must implement a caching mechanism using Redis to ensure high performance and reduced load.
