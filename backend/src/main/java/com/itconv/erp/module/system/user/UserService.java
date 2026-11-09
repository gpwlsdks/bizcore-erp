package com.itconv.erp.module.system.user;

import java.util.ArrayList;
import java.util.List;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.security.AuthUser;
import com.itconv.erp.common.tenant.TenantContext;
import com.itconv.erp.module.system.auth.SysUser;
import com.itconv.erp.module.system.auth.SysUserRepository;
import com.itconv.erp.module.system.auth.TemporaryPassword;
import com.itconv.erp.module.system.role.SysRole;
import com.itconv.erp.module.system.role.SysRoleRepository;
import com.itconv.erp.module.system.role.SysUserRole;
import com.itconv.erp.module.system.role.SysUserRoleRepository;

import lombok.RequiredArgsConstructor;

/** 사용자 관리. 계정은 이력을 위해 지우지 않고 사용 중지한다 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class UserService {

    private final SysUserRepository userRepository;
    private final SysRoleRepository roleRepository;
    private final SysUserRoleRepository userRoleRepository;
    private final UserQueryMapper queryMapper;
    private final PasswordEncoder passwordEncoder;

    public List<UserDto.UserRow> findUsers(String keyword, String useYn, String lockedYn) {
        return queryMapper.findUsers(TenantContext.get(), blankToNull(keyword), blankToNull(useYn), blankToNull(lockedYn));
    }

    public List<UserDto.UserRoleRow> findUserRoles(String loginId) {
        String tenantId = TenantContext.get();
        findUser(tenantId, loginId);
        return queryMapper.findUserRoles(tenantId, loginId);
    }

    /** 사용자 추가·수정과 역할을 한 트랜잭션으로 저장하고, 새 계정의 임시 비밀번호를 돌려준다 */
    @Transactional
    public List<UserDto.IssuedPassword> save(UserDto.SaveRequest request, AuthUser actor) {
        String tenantId = TenantContext.get();
        List<UserDto.IssuedPassword> issued = new ArrayList<>();

        for (UserDto.UserSave u : UserDto.SaveRequest.orEmpty(request.users())) {
            String empNo = blankToNull(u.empNo());
            if (u.added()) {
                if (userRepository.existsByTenantIdAndLoginId(tenantId, u.loginId())) {
                    throw new BusinessException(ErrorCode.DUPLICATE, "이미 있는 아이디입니다: " + u.loginId());
                }
                checkEmployee(tenantId, empNo, null);
                String temporary = TemporaryPassword.generate();
                SysUser user = SysUser.createWithTemporaryPassword(
                        tenantId, u.loginId(), passwordEncoder.encode(temporary), u.userName());
                user.updateProfile(u.userName(), empNo, blankToNull(u.email()), blankToNull(u.mobileNo()), u.useYn());
                userRepository.save(user);
                issued.add(new UserDto.IssuedPassword(u.loginId(), temporary));
            } else {
                SysUser user = findUser(tenantId, u.loginId());
                if (user.getId().equals(actor.userId()) && "N".equals(u.useYn())) {
                    throw new BusinessException(ErrorCode.INVALID_INPUT, "본인 계정은 사용 중지할 수 없습니다.");
                }
                checkEmployee(tenantId, empNo, user.getId());
                user.updateProfile(u.userName(), empNo, blankToNull(u.email()), blankToNull(u.mobileNo()), u.useYn());
            }
        }

        if (StringUtils.hasText(request.roleLoginId())) {
            SysUser user = findUser(tenantId, request.roleLoginId());
            userRoleRepository.deleteAllOfUser(tenantId, user.getId());
            for (String roleCode : UserDto.SaveRequest.orEmpty(request.roleCodes()).stream().distinct().toList()) {
                SysRole role = roleRepository.findByTenantIdAndRoleCode(tenantId, roleCode)
                        .orElseThrow(() -> new BusinessException(ErrorCode.INVALID_INPUT, "역할이 없습니다: " + roleCode));
                userRoleRepository.save(SysUserRole.create(tenantId, user.getId(), role.getId()));
            }
        }

        // 관리자가 한 명도 안 남으면 사용자·권한을 고칠 사람이 없어진다
        userRepository.flush();
        if (roleRepository.countActiveAdmins(tenantId) == 0) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "관리자 역할을 가진 사용 중인 계정이 한 명 이상 있어야 합니다.");
        }
        return issued;
    }

    /** 임시 비밀번호를 새로 발급한다. 잠금도 풀리고, 그 사용자의 기존 로그인은 끊긴다 */
    @Transactional
    public UserDto.IssuedPassword resetPassword(String loginId, AuthUser actor) {
        SysUser user = findUser(TenantContext.get(), loginId);
        if (user.getId().equals(actor.userId())) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "본인 비밀번호는 상단의 비밀번호 변경에서 바꾸세요.");
        }
        String temporary = TemporaryPassword.generate();
        user.resetPassword(passwordEncoder.encode(temporary));
        return new UserDto.IssuedPassword(loginId, temporary);
    }

    @Transactional
    public void unlock(String loginId) {
        findUser(TenantContext.get(), loginId).unlock();
    }

    private SysUser findUser(String tenantId, String loginId) {
        return userRepository.findByTenantIdAndLoginId(tenantId, loginId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "사용자가 없습니다: " + loginId));
    }

    /** 사번은 사원에 있어야 하고, 한 사원에 계정은 하나만 연결한다 */
    private void checkEmployee(String tenantId, String empNo, Long userId) {
        if (empNo == null) {
            return;
        }
        if (!queryMapper.existsEmployee(tenantId, empNo)) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "없는 사번입니다: " + empNo);
        }
        userRepository.findByTenantIdAndEmpNo(tenantId, empNo)
                .filter(other -> !other.getId().equals(userId))
                .ifPresent(other -> {
                    throw new BusinessException(ErrorCode.DUPLICATE,
                            "이미 다른 계정에 연결된 사번입니다: " + empNo + " (" + other.getLoginId() + ")");
                });
    }

    private static String blankToNull(String value) {
        return StringUtils.hasText(value) ? value.trim() : null;
    }
}
