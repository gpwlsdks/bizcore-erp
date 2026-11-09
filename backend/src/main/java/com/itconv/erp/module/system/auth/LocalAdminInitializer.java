package com.itconv.erp.module.system.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;

import com.itconv.erp.module.system.role.SysRoleRepository;
import com.itconv.erp.module.system.role.SysUserRole;
import com.itconv.erp.module.system.role.SysUserRoleRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * 로컬 개발용 첫 관리자 계정. 비밀번호를 SQL 이나 코드에 적지 않기 위해 처음 실행할 때 만든다.
 * 환경변수 ERP_ADMIN_PASSWORD 가 없으면 무작위 비밀번호를 만들어 콘솔에 한 번만 보여 준다.
 * 운영 계정은 본사 관리자 기능에서 고객사를 등록할 때 발급한다.
 */
@Slf4j
@Component
@Profile("local")
@RequiredArgsConstructor
public class LocalAdminInitializer implements ApplicationRunner {

    private static final String TENANT_ID = "DEFAULT";
    private static final String LOGIN_ID = "admin";
    private static final String ADMIN_ROLE = "ADMIN";

    private final SysUserRepository userRepository;
    private final SysRoleRepository roleRepository;
    private final SysUserRoleRepository userRoleRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${ERP_ADMIN_PASSWORD:}")
    private String configuredPassword;

    @Override
    public void run(ApplicationArguments args) {
        if (userRepository.existsByTenantIdAndLoginId(TENANT_ID, LOGIN_ID)) {
            return;
        }
        boolean generated = !StringUtils.hasText(configuredPassword);
        String password = generated ? TemporaryPassword.generate() : configuredPassword;
        SysUser admin = userRepository.save(SysUser.create(TENANT_ID, LOGIN_ID, passwordEncoder.encode(password), "관리자"));
        roleRepository.findByTenantIdAndRoleCode(TENANT_ID, ADMIN_ROLE)
                .ifPresent(role -> userRoleRepository.save(SysUserRole.create(TENANT_ID, admin.getId(), role.getId())));

        if (generated) {
            log.warn("""

                    ==================================================
                     로컬 첫 관리자 계정을 만들었습니다 (이번 한 번만 표시)
                     회사코드: {}   아이디: {}   비밀번호: {}
                    ==================================================""", TENANT_ID, LOGIN_ID, password);
        } else {
            log.warn("로컬 첫 관리자 계정을 만들었습니다. 회사코드: {} 아이디: {}", TENANT_ID, LOGIN_ID);
        }
    }
}
