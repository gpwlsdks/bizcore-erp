package com.itconv.erp.module.system.role;

import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.security.AuthUser;
import com.itconv.erp.common.security.PermissionAction;
import com.itconv.erp.common.security.PermissionChecker;
import com.itconv.erp.module.system.auth.SysUserRepository;

import lombok.RequiredArgsConstructor;

/**
 * 메뉴 권한 판단. 요청마다 DB 를 보므로 권한을 바꾸면 다음 요청부터 적용된다.
 * 관리자 역할은 메뉴 설정과 상관없이 통과한다 (메뉴 설정을 잘못 바꿔 스스로 잠기지 않도록).
 * 시스템관리 아래 메뉴는 관리자만 쓴다. 역할에 줄 수 있으면 자기 권한을 스스로 높일 수 있기 때문이다.
 */
@Service
@RequiredArgsConstructor
public class PermissionService implements PermissionChecker {

    private final RoleQueryMapper roleQueryMapper;
    private final SysUserRepository userRepository;

    @Override
    public void requirePasswordChanged(AuthUser user) {
        if (userRepository.mustChangePassword(user.userId())) {
            throw new BusinessException(ErrorCode.FORBIDDEN, "비밀번호를 변경한 뒤에 이용할 수 있습니다.");
        }
    }

    @Override
    public void require(AuthUser user, String menuCode, PermissionAction action) {
        if (isAdmin(user)) {
            return;
        }
        if (roleQueryMapper.isSystemMenu(user.tenantId(), menuCode)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        boolean allowed = roleQueryMapper.findPermissions(user.tenantId(), user.userId(), menuCode).stream()
                .anyMatch(p -> p.allows(action));
        if (!allowed) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
    }

    public boolean isAdmin(AuthUser user) {
        return roleQueryMapper.isAdmin(user.tenantId(), user.userId());
    }

    public Map<String, MenuPermissionRow> permissionsOf(AuthUser user) {
        return roleQueryMapper.findPermissions(user.tenantId(), user.userId(), null).stream()
                .collect(Collectors.toMap(MenuPermissionRow::menuCode, Function.identity()));
    }
}
