package com.itconv.erp.common.security;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

import com.itconv.erp.common.config.ErpProperties;
import com.nimbusds.jose.jwk.source.ImmutableSecret;

/**
 * 로그인 토큰(JWT) 발급과 검증. 서명 키는 서버만 알고 있어서 토큰 내용을 바꾸면 검증에 실패한다.
 * 고객사 ID 를 토큰에 넣으므로 사용자가 다른 고객사로 바꿔 요청할 수 없다.
 */
@Service
public class AuthTokenService {

    private static final int MIN_SECRET_BYTES = 32;
    private static final String CLAIM_TENANT = "tenant";
    private static final String CLAIM_LOGIN = "login";
    private static final String CLAIM_NAME = "name";

    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final Duration ttl;
    private final Clock clock;

    @Autowired
    public AuthTokenService(ErpProperties properties) {
        this(properties.auth().jwtSecret(), properties.auth().tokenTtl(), Clock.systemUTC());
    }

    AuthTokenService(String secret, Duration ttl, Clock clock) {
        byte[] bytes = secret == null ? new byte[0] : secret.getBytes(StandardCharsets.UTF_8);
        if (bytes.length < MIN_SECRET_BYTES) {
            throw new IllegalStateException("토큰 서명 키가 없거나 너무 짧습니다. 환경변수 ERP_JWT_SECRET 에 "
                    + MIN_SECRET_BYTES + "바이트 이상의 값을 지정하세요.");
        }
        SecretKey key = new SecretKeySpec(bytes, "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        this.decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        this.ttl = ttl;
        this.clock = clock;
    }

    public String issue(AuthUser user) {
        Instant now = clock.instant();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(String.valueOf(user.userId()))
                .issuedAt(now)
                .expiresAt(now.plus(ttl))
                .claim(CLAIM_TENANT, user.tenantId())
                .claim(CLAIM_LOGIN, user.loginId())
                .claim(CLAIM_NAME, user.userName())
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    /** 위조·만료 등 유효하지 않은 토큰이면 빈 값 */
    public Optional<AuthUser> parse(String token) {
        try {
            Jwt jwt = decoder.decode(token);
            return Optional.of(new AuthUser(
                    Long.valueOf(jwt.getSubject()),
                    jwt.getClaimAsString(CLAIM_TENANT),
                    jwt.getClaimAsString(CLAIM_LOGIN),
                    jwt.getClaimAsString(CLAIM_NAME),
                    jwt.getIssuedAt()));
        } catch (JwtException | NumberFormatException e) {
            return Optional.empty();
        }
    }
}
