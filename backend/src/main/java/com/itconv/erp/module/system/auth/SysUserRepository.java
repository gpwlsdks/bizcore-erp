package com.itconv.erp.module.system.auth;

import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

public interface SysUserRepository extends JpaRepository<SysUser, Long> {

    Optional<SysUser> findByTenantIdAndLoginId(String tenantId, String loginId);

    boolean existsByTenantIdAndLoginId(String tenantId, String loginId);

    Optional<SysUser> findByTenantIdAndEmpNo(String tenantId, String empNo);

    @Query(value = "select exists (select 1 from sys_user where id = :userId and must_change_password_yn = 'Y')", nativeQuery = true)
    boolean mustChangePassword(@Param("userId") Long userId);

    /** 사용 중인 고객사의 이름 (없거나 사용 중지면 빈 값) */
    @Query(value = "select tenant_name from sys_tenant where tenant_id = :tenantId and use_yn = 'Y'", nativeQuery = true)
    Optional<String> findActiveTenantName(@Param("tenantId") String tenantId);

    /**
     * 계정과 고객사가 모두 지금 쓸 수 있는 상태이고, 토큰이 마지막 비밀번호 변경 이후에 발급됐는지.
     * 토큰 발급 시각은 초 단위라서 변경 시각도 초로 맞춰 비교한다.
     */
    @Query(value = """
            select exists (
                select 1
                  from sys_user u
                  join sys_tenant t on t.tenant_id = u.tenant_id
                 where u.id = :userId
                   and u.tenant_id = :tenantId
                   and u.use_yn = 'Y'
                   and u.locked_at is null
                   and t.use_yn = 'Y'
                   and (u.password_changed_at is null or date_trunc('second', u.password_changed_at) <= :issuedAt))
            """, nativeQuery = true)
    boolean isActive(@Param("userId") Long userId, @Param("tenantId") String tenantId, @Param("issuedAt") LocalDateTime issuedAt);

    /** 실패 횟수를 DB 에서 직접 1 올린다 (동시에 시도해도 빠지지 않게). 한도에 닿으면 잠근다 */
    @Transactional
    @Modifying
    @Query("""
            update SysUser u
               set u.loginFailCount = u.loginFailCount + 1,
                   u.lockedAt = case when u.loginFailCount + 1 >= :maxFailures then :now else u.lockedAt end
             where u.id = :userId
            """)
    void recordFailure(@Param("userId") Long userId, @Param("maxFailures") int maxFailures, @Param("now") LocalDateTime now);

    @Transactional
    @Modifying
    @Query("update SysUser u set u.loginFailCount = 0, u.lastLoginAt = :now where u.id = :userId")
    void recordSuccess(@Param("userId") Long userId, @Param("now") LocalDateTime now);
}
