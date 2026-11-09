package com.itconv.erp.module.system.role;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class RoleDto {

    private static final String YN = "^[YN]$";

    private RoleDto() {
    }

    public record RoleRow(
            String roleCode, String roleName, String description, String adminYn, String useYn,
            Integer sortOrder, Long userCount) {
    }

    /** 권한관리 화면의 메뉴 한 줄. menu* 는 메뉴에 그 기능이 있는지, 나머지는 이 역할의 허용 여부 */
    public record RoleMenuRow(
            String menuCode, String parentMenuCode, String menuName, String path, Integer sortOrder,
            String menuInquiryYn, String menuSaveYn, String menuExcelYn, String menuPrintYn,
            String menuChargeYn, String menuApprovalYn, String menuPrivacyYn,
            String inquiryYn, String saveYn, String excelYn, String printYn,
            String chargeYn, String approvalYn, String privacyYn) {
    }

    public record RoleSave(
            boolean added,
            @NotBlank @Size(max = 30) @Pattern(regexp = "^[A-Z0-9_]+$", message = "영문 대문자, 숫자, _ 만 사용할 수 있습니다.")
            String roleCode,
            @NotBlank @Size(max = 100) String roleName,
            @Size(max = 500) String description,
            @NotNull @Pattern(regexp = YN) String useYn,
            @NotNull @Min(0) @Max(99999) Integer sortOrder) {
    }

    public record PermissionSave(
            @NotBlank @Size(max = 30) String menuCode,
            @NotNull @Pattern(regexp = YN) String inquiryYn,
            @NotNull @Pattern(regexp = YN) String saveYn,
            @NotNull @Pattern(regexp = YN) String excelYn,
            @NotNull @Pattern(regexp = YN) String printYn,
            @NotNull @Pattern(regexp = YN) String chargeYn,
            @NotNull @Pattern(regexp = YN) String approvalYn,
            @NotNull @Pattern(regexp = YN) String privacyYn) {

        boolean anyAllowed() {
            return List.of(inquiryYn, saveYn, excelYn, printYn, chargeYn, approvalYn, privacyYn).contains("Y");
        }
    }

    /** 역할과 (선택한 한 역할의) 메뉴 권한을 한 번에 저장한다. permissionRoleCode 가 있으면 그 역할의 권한을 통째로 바꾼다 */
    public record SaveRequest(
            @Valid List<RoleSave> roles,
            List<@NotBlank String> deletedRoles,
            String permissionRoleCode,
            @Valid List<PermissionSave> permissions) {

        static <T> List<T> orEmpty(List<T> list) {
            return list == null ? List.of() : list;
        }
    }
}
