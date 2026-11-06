package com.itconv.erp.common.config;

import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * application.yml 의 erp.* 설정.
 */
@ConfigurationProperties(prefix = "erp")
public record ErpProperties(Tenant tenant, Cors cors) {

    public record Tenant(String header, String defaultId) {
    }

    public record Cors(List<String> allowedOrigins) {
    }
}
