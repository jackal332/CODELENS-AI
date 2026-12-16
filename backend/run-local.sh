#!/bin/bash
# Start backend in local development mode
# This script automatically loads application-local.properties without needing env exports

export SPRING_PROFILES_ACTIVE=local
mvn spring-boot:run -DskipTests
