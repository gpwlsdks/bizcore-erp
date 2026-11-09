package com.itconv.erp.common.config;

import java.util.Optional;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.AuditorAware;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

import com.itconv.erp.common.security.AuthUser;

@Configuration
@EnableJpaAuditing
public class JpaConfig {

    /**
     * 생성자/수정자 자동 기록. 로그인한 사용자의 ID, 로그인 전 작업(초기 데이터 등)은 system.
     */
    @Bean
    public AuditorAware<String> auditorAware() {
        return () -> {
            Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
            if (authentication != null && authentication.getPrincipal() instanceof AuthUser user) {
                return Optional.of(user.loginId());
            }
            return Optional.of("system");
        };
    }
}
