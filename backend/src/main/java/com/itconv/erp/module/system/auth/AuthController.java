package com.itconv.erp.module.system.auth;

import java.time.Duration;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.itconv.erp.common.config.ErpProperties;
import com.itconv.erp.common.response.ApiResponse;
import com.itconv.erp.common.security.AuthUser;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "시스템 - 로그인")
@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    private final ErpProperties properties;

    @Operation(summary = "로그인. 성공하면 로그인 쿠키가 설정된다")
    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthDto.Me>> login(@Valid @RequestBody AuthDto.LoginRequest request) {
        AuthDto.LoginResult result = authService.login(request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie(result.token(), properties.auth().tokenTtl()).toString())
                .body(ApiResponse.ok(result.me()));
    }

    @Operation(summary = "로그아웃")
    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout() {
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO).toString())
                .body(ApiResponse.ok(null));
    }

    @Operation(summary = "본인 비밀번호 변경. 기존 토큰은 무효가 되고 새 로그인 쿠키가 설정된다")
    @PostMapping("/password")
    public ResponseEntity<ApiResponse<AuthDto.Me>> changePassword(
            @AuthenticationPrincipal AuthUser user, @Valid @RequestBody AuthDto.ChangePasswordRequest request) {
        AuthDto.LoginResult result = authService.changePassword(user, request);
        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, cookie(result.token(), properties.auth().tokenTtl()).toString())
                .body(ApiResponse.ok(result.me()));
    }

    @Operation(summary = "현재 로그인한 사용자")
    @GetMapping("/me")
    public ApiResponse<AuthDto.Me> me(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(authService.me(user));
    }

    /** 자바스크립트에서 읽을 수 없고(HttpOnly), 다른 사이트에서 보낸 요청에는 붙지 않는(SameSite) 쿠키 */
    private ResponseCookie cookie(String value, Duration maxAge) {
        return ResponseCookie.from(properties.auth().cookieName(), value)
                .httpOnly(true)
                .secure(properties.auth().cookieSecure())
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAge)
                .build();
    }
}
