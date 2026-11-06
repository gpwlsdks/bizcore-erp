package com.itconv.erp.common.tenant;

import java.io.IOException;

import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

import com.itconv.erp.common.config.ErpProperties;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/**
 * 요청 헤더(기본 X-Tenant-Id)에서 테넌트 ID 를 읽어 TenantContext 에 넣는다.
 * 헤더가 없으면 설정의 기본 테넌트를 사용한다. 로그인 기능이 붙으면 토큰의 테넌트로 교체한다.
 */
@Component
@RequiredArgsConstructor
public class TenantFilter extends OncePerRequestFilter {

    private final ErpProperties properties;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !request.getRequestURI().startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String tenantId = request.getHeader(properties.tenant().header());
        TenantContext.set(StringUtils.hasText(tenantId) ? tenantId : properties.tenant().defaultId());
        try {
            chain.doFilter(request, response);
        } finally {
            TenantContext.clear();
        }
    }
}
