package com.itconv.erp.module.system.auth;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public final class AuthDto {

    private AuthDto() {
    }

    public record LoginRequest(
            @NotBlank @Size(max = 20) String tenantId,
            @NotBlank @Size(max = 50) String loginId,
            @NotBlank @Size(max = 72) String password) {
    }

    /** 화면에 보여 줄 로그인 사용자 정보 */
    public record Me(String tenantId, String tenantName, String loginId, String userName, boolean mustChangePassword) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "현재 비밀번호를 입력하세요.") @Size(max = 72) String currentPassword,
            @NotBlank(message = "새 비밀번호를 입력하세요.") @Size(max = 72, message = "비밀번호가 너무 깁니다.") String newPassword) {
    }

    /** 로그인 성공 결과 (토큰은 쿠키로만 내보내고 응답 본문에는 넣지 않는다) */
    record LoginResult(String token, Me me) {
    }
}
