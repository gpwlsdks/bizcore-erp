package com.itconv.erp.common.security;

/** 권한 검사. 통과하지 못하면 FORBIDDEN 예외를 던진다 */
public interface PermissionChecker {

    /** 임시 비밀번호로 로그인한 사용자는 비밀번호를 바꾸기 전까지 API 를 쓸 수 없다 */
    void requirePasswordChanged(AuthUser user);

    void require(AuthUser user, String menuCode, PermissionAction action);
}
