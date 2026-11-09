package com.itconv.erp.common.security;

/**
 * 토큰이 유효해도 계정·고객사가 지금 쓸 수 있는 상태인지 요청마다 확인한다.
 * 퇴사 처리나 고객사 정지가 토큰 만료를 기다리지 않고 바로 적용되게 하기 위해서다.
 */
public interface AccountStatusChecker {

    boolean isActive(AuthUser user);
}
