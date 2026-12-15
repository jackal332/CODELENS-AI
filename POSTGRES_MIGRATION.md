# MySQL to PostgreSQL Migration Guide

## Overview
This guide documents the migration from MySQL 8 to PostgreSQL 16 for the AI Code Review Platform.

## Changes Made

### 1. **docker-compose.yml**
- ✅ Replaced `mysql:8.0` service with `postgres:16-alpine`
- ✅ Updated database credentials:
  - `POSTGRES_DB: code_review`
  - `POSTGRES_USER: code_review`
  - `POSTGRES_PASSWORD: code_review`
- ✅ Removed phpmyadmin service (MySQL-specific)
- ✅ Updated healthcheck to use `pg_isready`
- ✅ Updated backend datasource URL to PostgreSQL format
- ✅ Updated volume name: `mysqldata` → `postgresdata`

### 2. **backend/pom.xml**
- ✅ Replaced `mysql-connector-j` with `org.postgresql:postgresql` (v42.7.3)
- ✅ Added Flyway PostgreSQL support: `flyway-database-postgresql`

### 3. **.env**
```bash
# OLD (MySQL)
SPRING_DATASOURCE_URL=jdbc:mysql://localhost:3306/code_review?createDatabaseIfNotExist=true&useSSL=false&allowPublicKeyRetrieval=true&characterEncoding=utf8&connectionCollation=utf8mb4_unicode_ci&serverTimezone=UTC
SPRING_DATASOURCE_USERNAME=root
SPRING_DATASOURCE_PASSWORD=root

# NEW (PostgreSQL)
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/code_review
SPRING_DATASOURCE_USERNAME=code_review
SPRING_DATASOURCE_PASSWORD=code_review
SPRING_JPA_DATABASE_PLATFORM=org.hibernate.dialect.PostgreSQLDialect
```

### 4. **application.yml**
- ✅ Updated datasource URL and driver class for PostgreSQL
- ✅ Changed Hibernate dialect to `PostgreSQLDialect`
- ✅ Enabled Flyway for schema management
- ✅ Updated connection pool name and defaults

### 5. **Database Schema** (`V1__init.sql`)
- ✅ Already uses PostgreSQL syntax (created with pgcrypto extension)
- ✅ Uses `gen_random_uuid()` for UUID generation
- ✅ Uses `TIMESTAMPTZ` for timezone-aware timestamps
- ✅ Uses `JSONB` for JSON columns
- ✅ No changes required!

## Migration Steps

### Step 1: Clean Up Old MySQL Data (Optional)
```bash
# Remove old MySQL data volume
docker-compose down -v
```

### Step 2: Start PostgreSQL
```bash
# In the project root directory
docker-compose up -d postgres
```

### Step 3: Verify PostgreSQL is Ready
```bash
# Check container health
docker-compose ps

# Wait for healthcheck to pass (should see "healthy" status)
```

### Step 4: Build and Start Backend
```bash
cd backend

# Clean and rebuild with PostgreSQL driver
mvn clean package -DskipTests

# Or if using IDE, rebuild the project
```

### Step 5: Start the Application Stack
```bash
# From project root
docker-compose up -d backend ai-service frontend
```

### Step 6: Verify Everything Works
```bash
# Check backend logs
docker-compose logs -f backend

# Access the application
# Frontend: http://localhost:4200
# Backend: http://localhost:8080
# API Docs: http://localhost:8080/swagger-ui.html
```

## Connection Details

| Property | MySQL | PostgreSQL |
|----------|-------|-----------|
| Host | localhost | localhost |
| Port | 3306 | 5432 |
| Database | code_review | code_review |
| Username | root | code_review |
| Password | 66alb45nu@s | code_review |
| Connection String | `jdbc:mysql://...` | `jdbc:postgresql://localhost:5432/code_review` |

## Reverting to MySQL (If Needed)

If you need to go back to MySQL:

1. **Revert files:**
   - `docker-compose.yml` - switch back to mysql service
   - `pom.xml` - replace postgresql with mysql-connector-j
   - `.env` - update connection string to MySQL format
   - `application.yml` - set dialect to MySQLDialect, disable Flyway

2. **Commands:**
   ```bash
   git checkout docker-compose.yml pom.xml .env backend/src/main/resources/application.yml
   docker-compose down -v
   docker-compose up -d mysql
   ```

## PostgreSQL Advantages

✅ **JSONB Support** - Native JSON operations  
✅ **UUID Native Type** - Better than VARCHAR  
✅ **Window Functions** - Advanced analytics  
✅ **Full-Text Search** - Built-in FTS capabilities  
✅ **Extensibility** - Via extensions (pgcrypto, etc.)  
✅ **Performance** - Better query optimization  
✅ **Open Source** - Apache 2.0 License  

## Troubleshooting

### "Connection refused" error
```bash
# Ensure PostgreSQL container is running
docker-compose logs postgres

# Check if port 5432 is accessible
docker-compose exec postgres pg_isready -U code_review
```

### "Database code_review does not exist" error
```bash
# PostgreSQL doesn't auto-create databases like MySQL
# Check your docker-compose environment variables
# Ensure POSTGRES_DB=code_review is set
```

### Flyway migration fails
```bash
# Check migration file syntax
# Verify V1__init.sql is valid PostgreSQL

# View Flyway logs
docker-compose logs backend | grep -i flyway
```

### "pgcrypto extension not found"
```bash
# The V1__init.sql creates this automatically
# If error persists, verify extension installation:
docker-compose exec postgres psql -U code_review -d code_review -c "CREATE EXTENSION IF NOT EXISTS pgcrypto;"
```

## Performance Tips

1. **Connection Pooling** - Hikari pool is configured (10 max connections)
2. **Index Strategy** - Already optimized in V1__init.sql
3. **Statistics** - Run `ANALYZE` after large data migrations
4. **Vacuum** - Configure autovacuum (enabled by default)

## Production Considerations

1. **Backup Strategy** - Use `pg_dump` for PostgreSQL
2. **SSL/TLS** - Enable for production connections
3. **Credentials** - Use strong passwords and env vars
4. **Monitoring** - Set up pg_stat_statements extension
5. **Replication** - Consider PostgreSQL streaming replication for HA

---

**Migration Date**: October 2026  
**PostgreSQL Version**: 16-alpine  
**Status**: ✅ Complete
