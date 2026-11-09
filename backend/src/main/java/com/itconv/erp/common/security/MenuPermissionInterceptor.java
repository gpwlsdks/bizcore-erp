package com.itconv.erp.common.security;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.method.HandlerMethod;
import org.springframework.web.servlet.HandlerInterceptor;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

/** 컨트롤러 실행 전에 임시 비밀번호 상태와 @MenuPermission 을 검사한다 (/api/auth 제외) */
@Component
@RequiredArgsConstructor
public class MenuPermissionInterceptor implements HandlerInterceptor {

    private final PermissionChecker permissionChecker;

    @Override
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) {
        if (!(handler instanceof HandlerMethod method)) {
            return true;
        }
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        AuthUser user = authentication != null && authentication.getPrincipal() instanceof AuthUser u ? u : null;
        if (user != null) {
            permissionChecker.requirePasswordChanged(user);
        }
        MenuPermission permission = method.getMethodAnnotation(MenuPermission.class);
        if (permission != null) {
            if (user == null) {
                throw new BusinessException(ErrorCode.UNAUTHORIZED);
            }
            permissionChecker.require(user, permission.menu(), permission.action());
        }
        return true;
    }
}
