package com.itconv.erp.common.security;

import java.io.IOException;
import java.util.List;
import java.util.Optional;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.WebUtils;

import com.itconv.erp.common.tenant.TenantContext;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * 요청의 로그인 쿠키를 검증해 현재 사용자와 고객사를 정한다.
 * 고객사(TenantContext)는 오직 검증된 토큰에서만 정해진다.
 */
@RequiredArgsConstructor
class AuthTokenFilter extends OncePerRequestFilter {

    private final String cookieName;
    private final AuthTokenService tokenService;
    private final AccountStatusChecker statusChecker;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        try {
            Cookie cookie = WebUtils.getCookie(request, cookieName);
            Optional<AuthUser> user = cookie == null ? Optional.empty() : tokenService.parse(cookie.getValue());
            user.filter(statusChecker::isActive).ifPresent(u -> {
                SecurityContextHolder.getContext()
                        .setAuthentication(new UsernamePasswordAuthenticationToken(u, null, List.of()));
                TenantContext.set(u.tenantId());
            });
            chain.doFilter(request, response);
        } finally {
            TenantContext.clear();
            SecurityContextHolder.clearContext();
        }
    }
}
