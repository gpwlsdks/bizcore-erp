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

/** 역할별 메뉴 권한 */
@Getter
@Entity
@Table(name = "sys_role_menu")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SysRoleMenu extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "role_id", nullable = false, updatable = false)
    private Long roleId;

    @Column(name = "menu_code", nullable = false, updatable = false)
    private String menuCode;

    @Column(name = "inquiry_yn", nullable = false)
    private String inquiryYn;

    @Column(name = "save_yn", nullable = false)
    private String saveYn;

    @Column(name = "excel_yn", nullable = false)
    private String excelYn;

    @Column(name = "print_yn", nullable = false)
    private String printYn;

    @Column(name = "charge_yn", nullable = false)
    private String chargeYn;

    @Column(name = "approval_yn", nullable = false)
    private String approvalYn;

    @Column(name = "privacy_yn", nullable = false)
    private String privacyYn;

    public static SysRoleMenu create(String tenantId, Long roleId, RoleDto.PermissionSave p) {
        SysRoleMenu menu = new SysRoleMenu();
        menu.tenantId = tenantId;
        menu.roleId = roleId;
        menu.menuCode = p.menuCode();
        menu.inquiryYn = p.inquiryYn();
        menu.saveYn = p.saveYn();
        menu.excelYn = p.excelYn();
        menu.printYn = p.printYn();
        menu.chargeYn = p.chargeYn();
        menu.approvalYn = p.approvalYn();
        menu.privacyYn = p.privacyYn();
        return menu;
    }
}
