package com.itconv.erp.module.system.role;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SysRoleRepository extends JpaRepository<SysRole, Long> {

    Optional<SysRole> findByTenantIdAndRoleCode(String tenantId, String roleCode);

    boolean existsByTenantIdAndRoleCode(String tenantId, String roleCode);

    List<SysRole> findByTenantIdAndIdIn(String tenantId, List<Long> ids);

    List<SysRole> findByTenantIdAndUseYnOrderBySortOrderAscRoleCodeAsc(String tenantId, String useYn);

    /** 로그인할 수 있고 관리자 역할을 가진 사용자 수 */
    @Query(value = """
            select count(distinct u.id)
              from sys_user u
              join sys_user_role ur on ur.tenant_id = u.tenant_id and ur.user_id = u.id
              join sys_role r on r.tenant_id = ur.tenant_id and r.id = ur.role_id
             where u.tenant_id = :tenantId
               and u.use_yn = 'Y'
               and u.locked_at is null
               and r.admin_yn = 'Y'
               and r.use_yn = 'Y'
            """, nativeQuery = true)
    long countActiveAdmins(@Param("tenantId") String tenantId);
}
