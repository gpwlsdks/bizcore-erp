package com.itconv.erp.module.system.role;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/** 권한 조회용 MyBatis 매퍼. SQL 은 resources/mapper/system/RoleQueryMapper.xml */
@Mapper
public interface RoleQueryMapper {

    boolean isAdmin(@Param("tenantId") String tenantId, @Param("userId") Long userId);

    /** 시스템관리 메뉴이거나 그 아래 메뉴인지 */
    boolean isSystemMenu(@Param("tenantId") String tenantId, @Param("menuCode") String menuCode);

    /** menuCode 가 null 이면 사용자의 모든 메뉴 */
    List<MenuPermissionRow> findPermissions(
            @Param("tenantId") String tenantId, @Param("userId") Long userId, @Param("menuCode") String menuCode);

    List<RoleDto.RoleRow> findRoles(@Param("tenantId") String tenantId);

    List<RoleDto.RoleMenuRow> findRoleMenus(@Param("tenantId") String tenantId, @Param("roleCode") String roleCode);
}
