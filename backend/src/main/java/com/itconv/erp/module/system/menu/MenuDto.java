package com.itconv.erp.module.system.menu;

import java.util.List;

import com.itconv.erp.module.system.role.MenuPermissionRow;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class MenuDto {

    private static final String YN = "^[YN]$";
    private static final String YN_MESSAGE = "Y 또는 N 이어야 합니다.";

    private MenuDto() {
    }

    /** 사이드바용 트리. *_yn 은 화면 상단 공통 버튼을 보여줄지 정한다. */
    public record MenuResponse(
            String menuCode, String menuName, String path,
            String inquiryYn, String saveYn, String excelYn, String printYn, String chargeYn,
            String approvalYn, String privacyYn,
            String opt1Yn, String opt2Yn, String opt3Yn, String opt4Yn, String opt5Yn,
            List<MenuResponse> children) {

        /** permission 이 null 이면 메뉴에 있는 기능 그대로 (관리자, 그룹 메뉴) */
        static MenuResponse of(Menu m, List<MenuResponse> children, MenuPermissionRow p) {
            return new MenuResponse(
                    m.getMenuCode(), m.getMenuName(), m.getMenuPath(),
                    p == null ? m.getInquiryYn() : p.inquiryYn(),
                    p == null ? m.getSaveYn() : p.saveYn(),
                    p == null ? m.getExcelYn() : p.excelYn(),
                    p == null ? m.getPrintYn() : p.printYn(),
                    p == null ? m.getChargeYn() : p.chargeYn(),
                    p == null ? m.getApprovalYn() : p.approvalYn(),
                    p == null ? m.getPrivacyYn() : p.privacyYn(),
                    m.getOpt1Yn(), m.getOpt2Yn(), m.getOpt3Yn(), m.getOpt4Yn(), m.getOpt5Yn(),
                    children);
        }
    }

    /** 메뉴관리 화면용 (사용 안 함 메뉴 포함, 평평한 목록) */
    public record MenuDetail(
            Long id, String menuCode, String parentMenuCode, String menuName, String path, Integer sortOrder,
            String useYn, String inquiryYn, String saveYn, String excelYn, String printYn, String chargeYn,
            String approvalYn, String privacyYn, String remark,
            String opt1Yn, String opt2Yn, String opt3Yn, String opt4Yn, String opt5Yn) {

        static MenuDetail from(Menu m) {
            return new MenuDetail(
                    m.getId(), m.getMenuCode(), m.getParentMenuCode(), m.getMenuName(), m.getMenuPath(),
                    m.getSortOrder(), m.getUseYn(), m.getInquiryYn(), m.getSaveYn(), m.getExcelYn(),
                    m.getPrintYn(), m.getChargeYn(), m.getApprovalYn(), m.getPrivacyYn(), m.getRemark(),
                    m.getOpt1Yn(), m.getOpt2Yn(), m.getOpt3Yn(), m.getOpt4Yn(), m.getOpt5Yn());
        }
    }

    /** id 가 없으면 신규, 있으면 수정 */
    public record SaveRequest(
            Long id,
            @NotBlank @Size(max = 30) @Pattern(regexp = "^[A-Z0-9_]+$", message = "영문 대문자, 숫자, _ 만 사용할 수 있습니다.")
            String menuCode,
            @Size(max = 30)
            String parentMenuCode,
            @NotBlank @Size(max = 100)
            String menuName,
            @Size(max = 200) @Pattern(regexp = "^/.*", message = "/ 로 시작해야 합니다.")
            String path,
            @NotNull @Min(0)
            Integer sortOrder,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String useYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String inquiryYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String saveYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String excelYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String printYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String chargeYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String approvalYn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String privacyYn,
            @Size(max = 500)
            String remark,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String opt1Yn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String opt2Yn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String opt3Yn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String opt4Yn,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE) String opt5Yn) {
    }

    /** 바뀐 메뉴만 모아서 한 번에 저장한다 */
    public record SaveAllRequest(@NotEmpty List<@Valid SaveRequest> menus) {
    }
}
