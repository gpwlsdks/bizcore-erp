package com.itconv.erp.module.system.user;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/** 사용자 조회용 MyBatis 매퍼. SQL 은 resources/mapper/system/UserQueryMapper.xml */
@Mapper
public interface UserQueryMapper {

    List<UserDto.UserRow> findUsers(
            @Param("tenantId") String tenantId,
            @Param("keyword") String keyword,
            @Param("useYn") String useYn,
            @Param("lockedYn") String lockedYn);

    List<UserDto.UserRoleRow> findUserRoles(@Param("tenantId") String tenantId, @Param("loginId") String loginId);

    boolean existsEmployee(@Param("tenantId") String tenantId, @Param("empNo") String empNo);
}
