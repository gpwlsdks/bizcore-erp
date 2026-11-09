package com.itconv.erp.common.security;

import java.nio.charset.StandardCharsets;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationServiceException;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import com.itconv.erp.common.config.ErpProperties;
import com.itconv.erp.common.exception.ErrorCode;

import jakarta.servlet.DispatcherType;

/**
 * 로그인 없이 쓸 수 있는 주소를 제외한 모든 요청은 로그인이 필요하다.
 */
@Configuration
public class SecurityConfig {

    @Bean
    SecurityFilterChain securityFilterChain(
            HttpSecurity http,
            ErpProperties properties,
            AuthTokenService tokenService,
            AccountStatusChecker statusChecker) throws Exception {
        http
                // 로그인 쿠키가 SameSite=Strict 라 다른 사이트에서 보낸 요청에는 쿠키가 붙지 않는다
                .csrf(AbstractHttpConfigurer::disable)
                .cors(Customizer.withDefaults())
                .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .logout(AbstractHttpConfigurer::disable)
                .authorizeHttpRequests(auth -> {
                    auth.dispatcherTypeMatchers(DispatcherType.ERROR).permitAll();
                    auth.requestMatchers(HttpMethod.POST, "/api/auth/login", "/api/auth/logout").permitAll();
                    auth.requestMatchers("/actuator/health").permitAll();
                    if (properties.auth().publicApiDocs()) {
                        auth.requestMatchers("/swagger-ui.html", "/swagger-ui/**", "/v3/api-docs/**").permitAll();
                    }
                    auth.anyRequest().authenticated();
                })
                .exceptionHandling(e -> e.authenticationEntryPoint(unauthorizedJson()))
                .addFilterBefore(
                        new AuthTokenFilter(properties.auth().cookieName(), tokenService, statusChecker),
                        UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    /** 로그인이 필요할 때 다른 API 와 같은 형식({ success, error })으로 401 응답 */
    private AuthenticationEntryPoint unauthorizedJson() {
        ErrorCode code = ErrorCode.UNAUTHORIZED;
        String body = "{\"success\":false,\"error\":{\"code\":\"" + code.name() + "\",\"message\":\"" + code.getMessage() + "\"}}";
        return (request, response, exception) -> {
            response.setStatus(code.getStatus().value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            response.setCharacterEncoding(StandardCharsets.UTF_8.name());
            response.getWriter().write(body);
        };
    }

    /** 저장 형식에 알고리즘 표시가 붙어 나중에 해시 방식을 바꿔도 기존 비밀번호가 동작한다 (기본 BCrypt) */
    @Bean
    PasswordEncoder passwordEncoder() {
        return PasswordEncoderFactories.createDelegatingPasswordEncoder();
    }

    /** 로그인은 AuthService 가 처리한다. 이 빈이 있어야 Spring 이 임시 계정을 자동으로 만들지 않는다 */
    @Bean
    AuthenticationManager authenticationManager() {
        return authentication -> {
            throw new AuthenticationServiceException("사용하지 않습니다.");
        };
    }
}
