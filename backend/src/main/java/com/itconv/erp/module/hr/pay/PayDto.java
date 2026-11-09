package com.itconv.erp.module.hr.pay;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 급여 설정 화면 (시스템관리 > 업무관리 > 급여관리) 의 요청·응답 */
public final class PayDto {

    static final String YN = "^[YN]$";
    static final String INCOME_TYPE = "^(REGULAR|DAILY|BUSINESS|OTHER|INTEREST_DIVIDEND)$";

    private PayDto() {
    }

    /* ---------- 조회 ---------- */

    /** 급여 기본 설정 (조회·저장 공용) */
    public record Setting(
            @NotNull @Pattern(regexp = "^(CURRENT|NEXT)$") String payMonthType,
            @Min(1) @Max(31) Integer payDay,
            @NotNull @Pattern(regexp = YN) String payDayLastYn,
            @NotNull @Pattern(regexp = "^(BEFORE|AFTER|NONE)$") String holidayRule,
            @NotNull @Pattern(regexp = "^(REPORTED_MONTHLY)$") String insuranceBasis,
            @NotNull @Pattern(regexp = "^(MONTHLY|YEAR_END)$") String taxReductionTiming,
            @NotNull @Pattern(regexp = "^(TAXABLE_TOTAL|REPORTED_MONTHLY)$") String empInsuranceBasis,
            @NotNull @Pattern(regexp = YN) String ceoEmpInsuranceYn,
            @NotNull @Pattern(regexp = YN) String durunuriYn,
            @NotNull @Pattern(regexp = "^(DAILY|MONTHLY)$") String severanceCalcMethod) {

        static Setting from(PaySetting s) {
            return new Setting(s.getPayMonthType(), s.getPayDay(), s.getPayDayLastYn(), s.getHolidayRule(),
                    s.getInsuranceBasis(), s.getTaxReductionTiming(), s.getEmpInsuranceBasis(),
                    s.getCeoEmpInsuranceYn(), s.getDurunuriYn(), s.getSeveranceCalcMethod());
        }
    }

    /** 소득 종류별 계정과목 (MyBatis 조회 결과) */
    public record AccountRow(String accountKind, String accountKindName, String accountCode) {
    }

    /** 소득 구분별 전표 집계 기준 (MyBatis 조회 결과) */
    public record VoucherRow(String incomeType, String incomeTypeName, String debitGroupBy, String creditMode) {
    }

    /** 소득 구분별 공제항목 적요·거래처 (MyBatis 조회 결과) */
    public record VoucherItemRow(
            String incomeType, Long payItemId, String itemName, Integer sortOrder,
            String summaryText, String customerCode) {
    }

    public record ItemRow(
            Long id, String scope, String employeeKind, String itemType, String itemCode, String itemName,
            String taxType, String nontaxCode, Long limitAmount, String limitPeriod,
            String calcType, String calcFormula, String baseYn, String ordinaryWageYn, String severanceYn,
            String useYn, Integer sortOrder) {

        static ItemRow from(PayItem i) {
            return new ItemRow(i.getId(), i.getScope(), i.getEmployeeKind(), i.getItemType(), i.getItemCode(),
                    i.getItemName(), i.getTaxType(), i.getNontaxCode(), i.getLimitAmount(), i.getLimitPeriod(),
                    i.getCalcType(), i.getCalcFormula(), i.getBaseYn(), i.getOrdinaryWageYn(), i.getSeveranceYn(),
                    i.getUseYn(), i.getSortOrder());
        }
    }

    public record PaySettingResponse(
            Setting setting,
            List<AccountRow> accounts,
            List<VoucherRow> vouchers,
            List<VoucherItemRow> voucherItems,
            List<ItemRow> items) {
    }

    /* ---------- 저장 ---------- */

    public record AccountSave(
            @NotBlank @Size(max = 30) String accountKind,
            @Size(max = 10) @Pattern(regexp = "^[0-9A-Za-z]*$", message = "영문과 숫자만 사용할 수 있습니다.") String accountCode) {
    }

    public record VoucherSave(
            @NotNull @Pattern(regexp = INCOME_TYPE) String incomeType,
            @NotNull @Pattern(regexp = "^(ALL|DEPT|EMPLOYEE)$") String debitGroupBy,
            @NotNull @Pattern(regexp = "^(SUM|BY_ITEM)$") String creditMode) {
    }

    public record VoucherItemSave(
            @NotNull @Pattern(regexp = INCOME_TYPE) String incomeType,
            @NotNull Long payItemId,
            @Size(max = 200) String summaryText,
            @Size(max = 30) String customerCode) {
    }

    /** id 가 없으면 신규. 기본 항목은 이름·과세 구분 등 일부 값이 바뀌지 않는다 */
    public record ItemSave(
            Long id,
            @Pattern(regexp = "^(SALARY|SEVERANCE)$") String scope,
            @Pattern(regexp = "^(REGULAR|DAILY|ALL)$") String employeeKind,
            @Pattern(regexp = "^(PAY|DEDUCT)$") String itemType,
            @NotBlank @Size(max = 50) String itemName,
            @Pattern(regexp = "^(TAXABLE|NONTAX)$") String taxType,
            @Size(max = 10) String nontaxCode,
            @Min(0) Long limitAmount,
            @Pattern(regexp = "^(MONTH|YEAR)$") String limitPeriod,
            @Pattern(regexp = "^(SYSTEM|FORMULA|INPUT)$") String calcType,
            @Size(max = 500) String calcFormula,
            @NotNull @Pattern(regexp = YN) String ordinaryWageYn,
            @NotNull @Pattern(regexp = YN) String severanceYn,
            @NotNull @Pattern(regexp = YN) String useYn,
            @NotNull @Min(0) Integer sortOrder) {
    }

    /** 화면 전체를 한 번에 저장한다 (전부 성공하거나 전부 취소) */
    public record SaveRequest(
            @NotNull @Valid Setting setting,
            @Valid List<AccountSave> accounts,
            @Valid List<VoucherSave> vouchers,
            @Valid List<VoucherItemSave> voucherItems,
            @Valid List<ItemSave> items,
            List<@NotNull Long> deletedItemIds) {

        static <T> List<T> orEmpty(List<T> list) {
            return list == null ? List.of() : list;
        }
    }
}
