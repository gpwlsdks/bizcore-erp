package com.itconv.erp.common.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class AuthTokenServiceTest {

    private static final String SECRET = "test-secret-test-secret-test-secret-1234";
    private static final AuthUser USER = new AuthUser(7L, "ACME", "kim", "김철수", null);

    private final AuthTokenService service = new AuthTokenService(SECRET, Duration.ofHours(1), Clock.systemUTC());

    @Test
    void parsesTokenItIssued() {
        AuthUser parsed = service.parse(service.issue(USER)).orElseThrow();

        assertThat(parsed.userId()).isEqualTo(7L);
        assertThat(parsed.tenantId()).isEqualTo("ACME");
        assertThat(parsed.loginId()).isEqualTo("kim");
        assertThat(parsed.userName()).isEqualTo("김철수");
        assertThat(parsed.issuedAt()).isNotNull();
    }

    @Test
    void rejectsTamperedToken() {
        String token = service.issue(USER);
        String[] parts = token.split("\\.");
        // 고객사를 바꾼 내용에 기존 서명을 붙여도 통과하면 안 된다
        String otherPayload = service.issue(new AuthUser(7L, "OTHER", "kim", "김철수", null)).split("\\.")[1];

        assertThat(service.parse(parts[0] + "." + otherPayload + "." + parts[2])).isEmpty();
    }

    @Test
    void rejectsTokenSignedWithAnotherSecret() {
        AuthTokenService other = new AuthTokenService("another-secret-another-secret-another", Duration.ofHours(1), Clock.systemUTC());

        assertThat(service.parse(other.issue(USER))).isEmpty();
    }

    @Test
    void rejectsExpiredToken() {
        Clock threeHoursAgo = Clock.fixed(Instant.now().minus(Duration.ofHours(3)), ZoneOffset.UTC);
        AuthTokenService past = new AuthTokenService(SECRET, Duration.ofHours(1), threeHoursAgo);

        assertThat(service.parse(past.issue(USER))).isEmpty();
    }

    @Test
    void rejectsGarbage() {
        assertThat(service.parse("not-a-token")).isEmpty();
    }

    @Test
    void refusesToStartWithShortSecret() {
        assertThatThrownBy(() -> new AuthTokenService("short", Duration.ofHours(1), Clock.systemUTC()))
                .isInstanceOf(IllegalStateException.class);
    }
}
