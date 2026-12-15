package com.codebuddies.review.config;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * DEPRECATED: This was for MySQL only with Hibernate DDL auto.
 * 
 * Now using PostgreSQL with Flyway for schema management.
 * This component is disabled by default.
 * 
 * To re-enable for MySQL: add property app.mysql.schema-init.enabled=true
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
@ConditionalOnProperty(name = "app.mysql.schema-init.enabled", havingValue = "true", matchIfMissing = false)
public class MySqlSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MySqlSchemaInitializer.class);

    @Override
    public void run(ApplicationArguments args) {
        log.info("MySQL Schema Initializer disabled (using PostgreSQL + Flyway instead)");
    }
}
