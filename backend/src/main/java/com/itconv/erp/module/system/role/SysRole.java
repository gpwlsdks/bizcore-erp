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

/** 역할. 관리자 역할(admin_yn = Y)은 화면에서 만들 수 없고 삭제·중지할 수 없다 */
@Getter
@Entity
@Table(name = "sys_role")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SysRole extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "role_code", nullable = false, updatable = false)
    private String roleCode;

    @Column(name = "role_name", nullable = false)
    private String roleName;

    @Column(name = "description")
    private String description;

    @Column(name = "admin_yn", nullable = false, updatable = false)
    private String adminYn;

    @Column(name = "use_yn", nullable = false)
    private String useYn;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    public static SysRole create(String tenantId, RoleDto.RoleSave r) {
        SysRole role = new SysRole();
        role.tenantId = tenantId;
        role.roleCode = r.roleCode();
        role.adminYn = "N";
        role.update(r);
        return role;
    }

    public boolean isAdmin() {
        return "Y".equals(adminYn);
    }

    public void update(RoleDto.RoleSave r) {
        this.roleName = r.roleName();
        this.description = r.description();
        this.sortOrder = r.sortOrder();
        this.useYn = isAdmin() ? "Y" : r.useYn();
    }
}
