package com.codebuddies.review.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;

@ConfigurationProperties(prefix = "app")
public class AppProperties {

    private final Jwt jwt = new Jwt();
    private final Encryption encryption = new Encryption();
    private final Ai ai = new Ai();
    private final Github github = new Github();
    private final Gitlab gitlab = new Gitlab();
    private final Google google = new Google();
    private final Review review = new Review();
    private final Seed seed = new Seed();
    private final Email email = new Email();
    private String publicBaseUrl = "http://localhost:4200";

    public Jwt getJwt() {
        return jwt;
    }

    public Encryption getEncryption() {
        return encryption;
    }

    public Ai getAi() {
        return ai;
    }

    public Github getGithub() {
        return github;
    }

    public Gitlab getGitlab() {
        return gitlab;
    }

    public Google getGoogle() {
        return google;
    }

    public Review getReview() {
        return review;
    }

    public Seed getSeed() {
        return seed;
    }

    public Email getEmail() {
        return email;
    }

    public String getPublicBaseUrl() {
        return publicBaseUrl;
    }

    public void setPublicBaseUrl(String publicBaseUrl) {
        this.publicBaseUrl = publicBaseUrl;
    }

    public static class Jwt {
        private String secret;
        private Duration accessTtl = Duration.ofHours(24);
        private Duration refreshTtl = Duration.ofDays(7);

        public String getSecret() {
            return secret;
        }

        public void setSecret(String secret) {
            this.secret = secret;
        }

        public Duration getAccessTtl() {
            return accessTtl;
        }

        public void setAccessTtl(Duration accessTtl) {
            this.accessTtl = accessTtl;
        }

        public Duration getRefreshTtl() {
            return refreshTtl;
        }

        public void setRefreshTtl(Duration refreshTtl) {
            this.refreshTtl = refreshTtl;
        }
    }

    public static class Encryption {
        private String key;

        public String getKey() {
            return key;
        }

        public void setKey(String key) {
            this.key = key;
        }
    }

    public static class Ai {
        private String baseUrl;
        private String sharedSecret;
        private Duration timeout = Duration.ofSeconds(30);
        private int circuitFailures = 3;
        private Duration cooldown = Duration.ofMinutes(5);

        public String getBaseUrl() {
            return baseUrl;
        }

        public void setBaseUrl(String baseUrl) {
            this.baseUrl = baseUrl;
        }

        public String getSharedSecret() {
            return sharedSecret;
        }

        public void setSharedSecret(String sharedSecret) {
            this.sharedSecret = sharedSecret;
        }

        public Duration getTimeout() {
            return timeout;
        }

        public void setTimeout(Duration timeout) {
            this.timeout = timeout;
        }

        public int getCircuitFailures() {
            return circuitFailures;
        }

        public void setCircuitFailures(int circuitFailures) {
            this.circuitFailures = circuitFailures;
        }

        public Duration getCooldown() {
            return cooldown;
        }

        public void setCooldown(Duration cooldown) {
            this.cooldown = cooldown;
        }
    }

    public static class Github {
        private String apiBase;
        private String clientId;
        private String clientSecret;
        private String oauthRedirect;

        public String getApiBase() {
            return apiBase;
        }

        public void setApiBase(String apiBase) {
            this.apiBase = apiBase;
        }

        public String getClientId() {
            return clientId;
        }

        public void setClientId(String clientId) {
            this.clientId = clientId;
        }

        public String getClientSecret() {
            return clientSecret;
        }

        public void setClientSecret(String clientSecret) {
            this.clientSecret = clientSecret;
        }

        public String getOauthRedirect() {
            return oauthRedirect;
        }

        public void setOauthRedirect(String oauthRedirect) {
            this.oauthRedirect = oauthRedirect;
        }
    }

    public static class Gitlab {
        private String clientId;
        private String clientSecret;
        private String oauthRedirect;

        public String getClientId() {
            return clientId;
        }

        public void setClientId(String clientId) {
            this.clientId = clientId;
        }

        public String getClientSecret() {
            return clientSecret;
        }

        public void setClientSecret(String clientSecret) {
            this.clientSecret = clientSecret;
        }

        public String getOauthRedirect() {
            return oauthRedirect;
        }

        public void setOauthRedirect(String oauthRedirect) {
            this.oauthRedirect = oauthRedirect;
        }
    }

    public static class Google {
        private String clientId;
        private String clientSecret;
        private String oauthRedirect;

        public String getClientId() {
            return clientId;
        }

        public void setClientId(String clientId) {
            this.clientId = clientId;
        }

        public String getClientSecret() {
            return clientSecret;
        }

        public void setClientSecret(String clientSecret) {
            this.clientSecret = clientSecret;
        }

        public String getOauthRedirect() {
            return oauthRedirect;
        }

        public void setOauthRedirect(String oauthRedirect) {
            this.oauthRedirect = oauthRedirect;
        }
    }

    public static class Review {
        private int defaultPassThreshold = 80;
        private int defaultBlockThreshold = 50;
        private double defaultConfidenceThreshold = 0.6;
        private int maxAiFiles = 60;
        private int maxAiLines = 3000;

        public int getDefaultPassThreshold() {
            return defaultPassThreshold;
        }

        public void setDefaultPassThreshold(int defaultPassThreshold) {
            this.defaultPassThreshold = defaultPassThreshold;
        }

        public int getDefaultBlockThreshold() {
            return defaultBlockThreshold;
        }

        public void setDefaultBlockThreshold(int defaultBlockThreshold) {
            this.defaultBlockThreshold = defaultBlockThreshold;
        }

        public double getDefaultConfidenceThreshold() {
            return defaultConfidenceThreshold;
        }

        public void setDefaultConfidenceThreshold(double defaultConfidenceThreshold) {
            this.defaultConfidenceThreshold = defaultConfidenceThreshold;
        }

        public int getMaxAiFiles() {
            return maxAiFiles;
        }

        public void setMaxAiFiles(int maxAiFiles) {
            this.maxAiFiles = maxAiFiles;
        }

        public int getMaxAiLines() {
            return maxAiLines;
        }

        public void setMaxAiLines(int maxAiLines) {
            this.maxAiLines = maxAiLines;
        }
    }

    public static class Seed {
        private String adminEmail;
        private String adminPassword;

        public String getAdminEmail() {
            return adminEmail;
        }

        public void setAdminEmail(String adminEmail) {
            this.adminEmail = adminEmail;
        }

        public String getAdminPassword() {
            return adminPassword;
        }

        public void setAdminPassword(String adminPassword) {
            this.adminPassword = adminPassword;
        }
    }

    public static class Email {
        private boolean enabled = true;
        private String from;
        private String fromName;
        private final Smtp smtp = new Smtp();
        private final AwsSes awsSes = new AwsSes();

        public boolean isEnabled() {
            return enabled;
        }

        public void setEnabled(boolean enabled) {
            this.enabled = enabled;
        }

        public String getFrom() {
            return from;
        }

        public void setFrom(String from) {
            this.from = from;
        }

        public String getFromName() {
            return fromName;
        }

        public void setFromName(String fromName) {
            this.fromName = fromName;
        }

        public Smtp getSmtp() {
            return smtp;
        }

        public AwsSes getAwsSes() {
            return awsSes;
        }

        public static class Smtp {
            private boolean enabled = true;
            private String host;
            private int port;
            private String username;
            private String password;
            private String protocol;

            public boolean isEnabled() {
                return enabled;
            }

            public void setEnabled(boolean enabled) {
                this.enabled = enabled;
            }

            public String getHost() {
                return host;
            }

            public void setHost(String host) {
                this.host = host;
            }

            public int getPort() {
                return port;
            }

            public void setPort(int port) {
                this.port = port;
            }

            public String getUsername() {
                return username;
            }

            public void setUsername(String username) {
                this.username = username;
            }

            public String getPassword() {
                return password;
            }

            public void setPassword(String password) {
                this.password = password;
            }

            public String getProtocol() {
                return protocol;
            }

            public void setProtocol(String protocol) {
                this.protocol = protocol;
            }
        }

        public static class AwsSes {
            private boolean enabled;
            private String region;
            private String accessKey;
            private String secretKey;

            public boolean isEnabled() {
                return enabled;
            }

            public void setEnabled(boolean enabled) {
                this.enabled = enabled;
            }

            public String getRegion() {
                return region;
            }

            public void setRegion(String region) {
                this.region = region;
            }

            public String getAccessKey() {
                return accessKey;
            }

            public void setAccessKey(String accessKey) {
                this.accessKey = accessKey;
            }

            public String getSecretKey() {
                return secretKey;
            }

            public void setSecretKey(String secretKey) {
                this.secretKey = secretKey;
            }
        }
    }
}
