# Docker Setup for Terminology API

This document provides instructions for setting up the local development environment using Docker Compose.

## Prerequisites

- Docker Desktop (Windows/Mac) or Docker Engine (Linux)
- Docker Compose v2.0+

## Environment Variables

Copy the `.env.example` file to `.env` and configure the following variables:

### Required Environment Variables

```bash
# Database Configuration
POSTGRES_DB=terminology_db
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres

# Application Configuration
NODE_ENV=development
PORT=4000

# Database Connection (for app-api)
DATABASE_URL=postgresql://postgres:postgres@postgres:5432/terminology_db

# Elasticsearch Configuration
ELASTICSEARCH_URL=http://elasticsearch:9200

# HAPI FHIR Configuration
HAPI_FHIR_URL=http://hapi-fhir:8080/fhir
```

### Optional Environment Variables

```bash
# Redis Configuration (only if using Redis profile)
REDIS_URL=redis://redis:6379
```

## Services

The docker-compose.yml includes the following services:

1. **postgres** (Port 5432) - PostgreSQL 15 database
2. **elasticsearch** (Port 9200) - Elasticsearch 8.11.0 for search functionality
3. **hapi-fhir** (Port 8080) - HAPI FHIR JPA Server R4
4. **app-api** (Port 4000) - Your Node.js terminology API
5. **redis** (Port 6379) - Redis cache (optional, use `--profile redis`)

## Quick Start

1. **Start all services:**
   ```bash
   docker-compose up --build
   ```

2. **Start with Redis:**
   ```bash
   docker-compose --profile redis up --build
   ```

3. **Start in background:**
   ```bash
   docker-compose up -d --build
   ```

## Service URLs

- **App API**: http://localhost:4000
- **HAPI FHIR**: http://localhost:8080
- **Elasticsearch**: http://localhost:9200
- **PostgreSQL**: localhost:5432
- **Redis**: localhost:6379 (if enabled)

## Health Checks

All services include health checks:
- **App API**: `GET /health`
- **HAPI FHIR**: `GET /fhir/metadata`
- **PostgreSQL**: `pg_isready`
- **Elasticsearch**: `GET /_cluster/health`
- **Redis**: `redis-cli ping`

## Data Persistence

- PostgreSQL data is persisted in the `postgres_data` volume
- Elasticsearch data is persisted in the `elasticsearch_data` volume
- Redis data is persisted in the `redis_data` volume (if enabled)

## Troubleshooting

1. **HAPI FHIR takes time to start** - This is normal, it needs to initialize the database schema
2. **Port conflicts** - Make sure ports 4000, 8080, 5432, 9200, and 6379 are available
3. **Memory issues** - Elasticsearch is configured with 512MB heap, adjust if needed
4. **Database connection issues** - Ensure PostgreSQL is healthy before HAPI FHIR starts

## Development Commands

```bash
# View logs
docker-compose logs -f

# View logs for specific service
docker-compose logs -f app-api

# Stop all services
docker-compose down

# Stop and remove volumes (WARNING: This will delete all data)
docker-compose down -v

# Rebuild specific service
docker-compose up --build app-api
```
