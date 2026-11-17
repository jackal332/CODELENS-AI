package com.codebuddies.review.config;

import jakarta.persistence.EntityManagerFactory;
import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import javax.sql.DataSource;
import org.hibernate.SessionFactory;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.hibernate.persister.entity.EntityPersister;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

/**
 * On startup: verify MySQL connectivity, ensure the schema/database exists,
 * check every JPA-mapped table, and create any that are missing.
 *
 * <p>Runs before {@link DataSeeder}. Hibernate {@code ddl-auto} should be {@code none}
 * so this component owns schema creation.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE)
public class MySqlSchemaInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(MySqlSchemaInitializer.class);

    private final DataSource dataSource;
    private final EntityManagerFactory entityManagerFactory;

    public MySqlSchemaInitializer(DataSource dataSource, EntityManagerFactory entityManagerFactory) {
        this.dataSource = dataSource;
        this.entityManagerFactory = entityManagerFactory;
    }

    @Override
    public void run(ApplicationArguments args) {
        assertMySql();
        ensureDatabaseReady();

        Set<String> expected = resolveExpectedTables();
        Set<String> existing = loadExistingTables();
        Set<String> missing = expected.stream()
                .filter(t -> !existing.contains(t))
                .collect(Collectors.toCollection(LinkedHashSet::new));

        if (missing.isEmpty()) {
            log.info("MySQL schema check OK — all {} tables present: {}", expected.size(), expected);
        } else {
            log.warn("MySQL tables missing ({}). Creating from JPA entity mappings: {}", missing.size(), missing);
            SessionFactory sessionFactory = entityManagerFactory.unwrap(SessionFactory.class);
            sessionFactory.getSchemaManager().exportMappedObjects(false);

            Set<String> after = loadExistingTables();
            Set<String> stillMissing = expected.stream()
                    .filter(t -> !after.contains(t))
                    .collect(Collectors.toCollection(LinkedHashSet::new));

            if (!stillMissing.isEmpty()) {
                throw new IllegalStateException(
                        "Failed to create required MySQL tables after schema export: " + stillMissing);
            }

            log.info("MySQL schema created successfully. Tables now present: {}", after);
        }

        patchMissingColumns();
    }

    private void assertMySql() {
        try (Connection connection = dataSource.getConnection()) {
            String product = connection.getMetaData().getDatabaseProductName();
            if (product == null || !product.toLowerCase(Locale.ROOT).contains("mysql")) {
                throw new IllegalStateException(
                        "Expected MySQL datasource but connected to: " + product);
            }
            log.info("Connected to {} {}", product, connection.getMetaData().getDatabaseProductVersion());
        } catch (SQLException ex) {
            throw new IllegalStateException("Unable to connect to MySQL datasource", ex);
        }
    }

    private void ensureDatabaseReady() {
        try (Connection connection = dataSource.getConnection();
             Statement statement = connection.createStatement()) {
            // No-op ping; createDatabaseIfNotExist on the JDBC URL handles missing DB.
            statement.execute("SELECT 1");
        } catch (SQLException ex) {
            throw new IllegalStateException("MySQL database is not ready", ex);
        }
    }

    private Set<String> resolveExpectedTables() {
        SessionFactoryImplementor sessionFactory =
                entityManagerFactory.unwrap(SessionFactoryImplementor.class);
        Set<String> tables = new LinkedHashSet<>();
        sessionFactory.getRuntimeMetamodels().getMappingMetamodel().forEachEntityDescriptor(
                (EntityPersister persister) -> {
                    String tableName = persister.getMappedTableDetails().getTableName();
                    if (tableName != null && !tableName.isBlank()) {
                        tables.add(normalize(tableName));
                    }
                });
        if (tables.isEmpty()) {
            throw new IllegalStateException("No JPA entity tables found to initialize");
        }
        return tables;
    }

    private Set<String> loadExistingTables() {
        Set<String> tables = new LinkedHashSet<>();
        try (Connection connection = dataSource.getConnection()) {
            DatabaseMetaData metaData = connection.getMetaData();
            String catalog = connection.getCatalog();
            try (ResultSet rs = metaData.getTables(catalog, null, "%", new String[] {"TABLE"})) {
                while (rs.next()) {
                    tables.add(normalize(rs.getString("TABLE_NAME")));
                }
            }
        } catch (SQLException ex) {
            throw new IllegalStateException("Failed to list MySQL tables", ex);
        }
        return tables;
    }

    private void patchMissingColumns() {
        try (Connection connection = dataSource.getConnection()) {
            ensureColumn(connection, "users", "status", "VARCHAR(32) NOT NULL DEFAULT 'ACTIVE'");
            ensureColumn(connection, "users", "job_title", "VARCHAR(255) NULL");
            ensureColumn(connection, "users", "timezone", "VARCHAR(255) NULL");
            ensureColumn(connection, "users", "theme", "VARCHAR(255) NULL");
            ensureColumn(connection, "users", "default_landing_page", "VARCHAR(255) NULL");
            ensureColumn(connection, "users", "last_active_at", "DATETIME(6) NULL");
            ensureColumn(connection, "users", "github_access_token", "LONGTEXT NULL");
            ensureColumn(connection, "users", "github_avatar_url", "VARCHAR(512) NULL");
            ensureColumn(connection, "teams", "description", "VARCHAR(512) NULL");
            ensureColumn(connection, "notifications", "type", "VARCHAR(64) NULL");
            ensureColumn(connection, "notifications", "severity", "VARCHAR(32) NULL");
            ensureColumn(connection, "notifications", "link_path", "VARCHAR(512) NULL");
            modifyAvatarUrlColumn(connection);
        } catch (SQLException ex) {
            throw new IllegalStateException("Failed to patch MySQL columns", ex);
        }
    }

    private void modifyAvatarUrlColumn(Connection connection) throws SQLException {
        try (Statement statement = connection.createStatement()) {
            statement.execute("ALTER TABLE `users` MODIFY COLUMN `avatar_url` LONGTEXT NULL");
            log.info("Modified column users.avatar_url to LONGTEXT for base64 image support");
        }
    }

    private void ensureColumn(Connection connection, String table, String column, String definition) throws SQLException {
        DatabaseMetaData metaData = connection.getMetaData();
        try (ResultSet rs = metaData.getColumns(connection.getCatalog(), null, table, column)) {
            if (rs.next()) {
                return;
            }
        }
        try (ResultSet rs = metaData.getColumns(connection.getCatalog(), null, table.toUpperCase(Locale.ROOT),
                column.toUpperCase(Locale.ROOT))) {
            if (rs.next()) {
                return;
            }
        }
        try (Statement statement = connection.createStatement()) {
            statement.execute("ALTER TABLE `" + table + "` ADD COLUMN `" + column + "` " + definition);
            log.info("Added missing column {}.{}", table, column);
        }
    }

    private static String normalize(String tableName) {
        String name = tableName.trim();
        if (name.startsWith("`") && name.endsWith("`") && name.length() > 1) {
            name = name.substring(1, name.length() - 1);
        }
        return name.toLowerCase(Locale.ROOT);
    }
}
