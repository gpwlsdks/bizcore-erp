package com.itconv.erp.module.system.role;

import com.itconv.erp.common.security.PermissionAction;

/** 사용자가 메뉴에서 쓸 수 있는 기능 (메뉴에 있는 기능 ∩ 역할에 허용된 기능, 역할이 여럿이면 합집합) */
public record MenuPermissionRow(
        String menuCode, String inquiryYn, String saveYn, String excelYn, String printYn,
        String chargeYn, String approvalYn, String privacyYn) {

    public boolean allows(PermissionAction action) {
        String value = switch (action) {
            case INQUIRY -> inquiryYn;
            case SAVE -> saveYn;
            case EXCEL -> excelYn;
            case PRINT -> printYn;
            case CHARGE -> chargeYn;
            case APPROVAL -> approvalYn;
            case PRIVACY -> privacyYn;
        };
        return "Y".equals(value);
    }
}
