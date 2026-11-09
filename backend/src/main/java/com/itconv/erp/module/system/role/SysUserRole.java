package com.itconv.erp.module.system.role;

import com.itconv.erp.common.entity.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 사용자별 역할 */
@Getter
@Entity
@Table(name = "sys_user_role")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SysUserRole extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "user_id", nullable = false, updatable = false)
    private Long userId;

    @Column(name = "role_id", nullable = false, updatable = false)
    private Long roleId;

    public static SysUserRole create(String tenantId, Long userId, Long roleId) {
        SysUserRole userRole = new SysUserRole();
        userRole.tenantId = tenantId;
        userRole.userId = userId;
        userRole.roleId = roleId;
        return userRole;
    }
}
