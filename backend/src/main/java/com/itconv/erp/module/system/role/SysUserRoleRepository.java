package com.itconv.erp.module.system.role;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SysUserRoleRepository extends JpaRepository<SysUserRole, Long> {

    boolean existsByTenantIdAndRoleId(String tenantId, Long roleId);

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("delete from SysUserRole ur where ur.tenantId = :tenantId and ur.userId = :userId")
    void deleteAllOfUser(@Param("tenantId") String tenantId, @Param("userId") Long userId);
}
