package com.itconv.erp.module.system.role;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface SysRoleMenuRepository extends JpaRepository<SysRoleMenu, Long> {

    @Modifying(flushAutomatically = true, clearAutomatically = false)
    @Query("delete from SysRoleMenu rm where rm.tenantId = :tenantId and rm.roleId = :roleId")
    void deleteAllOfRole(@Param("tenantId") String tenantId, @Param("roleId") Long roleId);
}
