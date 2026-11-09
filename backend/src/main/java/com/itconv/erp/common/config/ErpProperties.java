package com.itconv.erp.common.config;

import java.time.Duration;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * application.yml 의 erp.* 설정.
 */
@ConfigurationProperties(prefix = "erp")
public record ErpProperties(Cors cors, Auth auth) {

    public record Cors(List<String> allowedOrigins) {
    }

    /**
     * @param jwtSecret     토큰 서명 키 (32바이트 이상, 운영에서는 환경변수 ERP_JWT_SECRET)
     * @param tokenTtl      로그인 유지 시간
     * @param cookieName    토큰을 담는 쿠키 이름
     * @param cookieSecure  HTTPS 에서만 쿠키 전송 (로컬 개발만 false)
     * @param publicApiDocs Swagger 문서를 로그인 없이 공개 (로컬 개발만 true)
     */
    public record Auth(String jwtSecret, Duration tokenTtl, String cookieName, boolean cookieSecure, boolean publicApiDocs) {
    }
}
