package com.itconv.erp.common.security;

import java.time.Instant;

/**
 * 로그인한 사용자. 요청마다 토큰에서 만들어져 SecurityContext 에 들어간다.
 * 컨트롤러에서는 @AuthenticationPrincipal AuthUser 로 받는다.
 *
 * @param issuedAt 토큰 발급 시각 (비밀번호를 바꾸면 그 전에 발급된 토큰은 무효). 발급 전이면 null
 */
public record AuthUser(Long userId, String tenantId, String loginId, String userName, Instant issuedAt) {
}
