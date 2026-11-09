package com.itconv.erp.module.system.auth;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.Optional;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.security.AccountStatusChecker;
import com.itconv.erp.common.security.AuthTokenService;
import com.itconv.erp.common.security.AuthUser;

/**
 * 로그인 처리. 실패 기록은 예외를 던져도 남아야 하므로 이 클래스에는 트랜잭션을 걸지 않고,
 * 저장은 리포지토리 메서드 단위로 커밋한다.
 */
@Service
public class AuthService implements AccountStatusChecker {

    /** 이 횟수만큼 연속으로 틀리면 계정을 잠근다 */
    static final int MAX_LOGIN_FAILURES = 5;
    private static final int MIN_PASSWORD_LENGTH = 8;
    /** BCrypt 가 처리할 수 있는 최대 길이 */
    private static final int MAX_PASSWORD_BYTES = 72;

    private final SysUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthTokenService tokenService;
    /** 없는 아이디도 같은 시간이 걸리게 비교하는 값 (응답 시간으로 아이디 존재를 알아내지 못하게) */
    private final String dummyHash;

    public AuthService(SysUserRepository userRepository, PasswordEncoder passwordEncoder, AuthTokenService tokenService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.tokenService = tokenService;
        this.dummyHash = passwordEncoder.encode(UUID.randomUUID().toString());
    }

    AuthDto.LoginResult login(AuthDto.LoginRequest request) {
        Optional<String> tenantName = userRepository.findActiveTenantName(request.tenantId());
        Optional<SysUser> found = tenantName.isPresent()
                ? userRepository.findByTenantIdAndLoginId(request.tenantId(), request.loginId())
                : Optional.empty();

        boolean matches = passwordEncoder.matches(request.password(), found.map(SysUser::getPasswordHash).orElse(dummyHash));
        if (found.isEmpty()) {
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }

        SysUser user = found.get();
        if (!matches) {
            // 이미 잠긴 계정은 횟수를 더 올리지 않는다
            if (!user.isLocked()) {
                userRepository.recordFailure(user.getId(), MAX_LOGIN_FAILURES, LocalDateTime.now());
            }
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }
        // 비밀번호가 맞을 때만 계정 상태를 알려 준다
        if (user.isLocked()) {
            throw new BusinessException(ErrorCode.ACCOUNT_LOCKED);
        }
        if (!user.isEnabled()) {
            throw new BusinessException(ErrorCode.LOGIN_FAILED);
        }

        userRepository.recordSuccess(user.getId(), LocalDateTime.now());
        AuthUser authUser = new AuthUser(user.getId(), user.getTenantId(), user.getLoginId(), user.getUserName(), null);
        return new AuthDto.LoginResult(tokenService.issue(authUser), toMe(authUser, tenantName.get(), user.isMustChangePassword()));
    }

    /**
     * 본인 비밀번호 변경. 변경 전에 발급된 토큰은 무효가 되므로 새 토큰을 돌려준다.
     * 현재 비밀번호를 틀리면 로그인 실패와 똑같이 센다 (열어 둔 화면에서 비밀번호를 맞혀 보지 못하게).
     */
    AuthDto.LoginResult changePassword(AuthUser actor, AuthDto.ChangePasswordRequest request) {
        SysUser user = userRepository.findById(actor.userId())
                .filter(u -> u.getTenantId().equals(actor.tenantId()))
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            userRepository.recordFailure(user.getId(), MAX_LOGIN_FAILURES, LocalDateTime.now());
            throw new BusinessException(ErrorCode.INVALID_INPUT, "현재 비밀번호가 올바르지 않습니다.");
        }
        checkPasswordRule(request.newPassword());
        if (request.newPassword().equals(request.currentPassword())) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "현재 비밀번호와 다른 비밀번호를 입력하세요.");
        }

        user.changePassword(passwordEncoder.encode(request.newPassword()));
        userRepository.save(user);

        String tenantName = userRepository.findActiveTenantName(actor.tenantId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        AuthUser renewed = new AuthUser(user.getId(), user.getTenantId(), user.getLoginId(), user.getUserName(), null);
        return new AuthDto.LoginResult(tokenService.issue(renewed), toMe(renewed, tenantName, false));
    }

    private static void checkPasswordRule(String password) {
        boolean hasLetter = password.chars().anyMatch(Character::isLetter);
        boolean hasDigit = password.chars().anyMatch(Character::isDigit);
        if (password.length() < MIN_PASSWORD_LENGTH || !hasLetter || !hasDigit) {
            throw new BusinessException(ErrorCode.INVALID_INPUT,
                    "비밀번호는 영문과 숫자를 포함해 " + MIN_PASSWORD_LENGTH + "자 이상으로 입력하세요.");
        }
        if (password.getBytes(StandardCharsets.UTF_8).length > MAX_PASSWORD_BYTES) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "비밀번호가 너무 깁니다.");
        }
    }

    AuthDto.Me me(AuthUser user) {
        String tenantName = userRepository.findActiveTenantName(user.tenantId())
                .orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        return toMe(user, tenantName, userRepository.mustChangePassword(user.userId()));
    }

    @Override
    public boolean isActive(AuthUser user) {
        if (user.issuedAt() == null) {
            return false;
        }
        LocalDateTime issuedAt = LocalDateTime.ofInstant(user.issuedAt(), ZoneId.systemDefault());
        return userRepository.isActive(user.userId(), user.tenantId(), issuedAt);
    }

    private static AuthDto.Me toMe(AuthUser user, String tenantName, boolean mustChangePassword) {
        return new AuthDto.Me(user.tenantId(), tenantName, user.loginId(), user.userName(), mustChangePassword);
    }
}
