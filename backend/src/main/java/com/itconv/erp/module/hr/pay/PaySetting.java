package com.itconv.erp.module.hr.pay;

import com.itconv.erp.common.entity.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 급여 기본 설정 (고객사당 1행, 키는 tenant_id) */
@Getter
@Entity
@Table(name = "pay_setting")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PaySetting extends BaseEntity {

    @Id
    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "pay_month_type", nullable = false)
    private String payMonthType;

    @Column(name = "pay_day")
    private Integer payDay;

    @Column(name = "pay_day_last_yn", nullable = false)
    private String payDayLastYn;

    @Column(name = "holiday_rule", nullable = false)
    private String holidayRule;

    @Column(name = "insurance_basis", nullable = false)
    private String insuranceBasis;

    @Column(name = "tax_reduction_timing", nullable = false)
    private String taxReductionTiming;

    @Column(name = "emp_insurance_basis", nullable = false)
    private String empInsuranceBasis;

    @Column(name = "ceo_emp_insurance_yn", nullable = false)
    private String ceoEmpInsuranceYn;

    @Column(name = "durunuri_yn", nullable = false)
    private String durunuriYn;

    @Column(name = "severance_calc_method", nullable = false)
    private String severanceCalcMethod;

    /** 아직 저장된 설정이 없는 고객사의 기본값 (V8 의 컬럼 기본값과 같다) */
    public static PaySetting defaults(String tenantId) {
        PaySetting s = new PaySetting();
        s.tenantId = tenantId;
        s.payMonthType = "CURRENT";
        s.payDayLastYn = "Y";
        s.holidayRule = "BEFORE";
        s.insuranceBasis = "REPORTED_MONTHLY";
        s.taxReductionTiming = "MONTHLY";
        s.empInsuranceBasis = "TAXABLE_TOTAL";
        s.ceoEmpInsuranceYn = "N";
        s.durunuriYn = "N";
        s.severanceCalcMethod = "DAILY";
        return s;
    }

    public void update(PayDto.Setting s) {
        this.payMonthType = s.payMonthType();
        this.payDayLastYn = s.payDayLastYn();
        // 말일 지급이면 지급일은 쓰지 않는다
        this.payDay = "Y".equals(s.payDayLastYn()) ? null : s.payDay();
        this.holidayRule = s.holidayRule();
        this.insuranceBasis = s.insuranceBasis();
        this.taxReductionTiming = s.taxReductionTiming();
        this.empInsuranceBasis = s.empInsuranceBasis();
        this.ceoEmpInsuranceYn = s.ceoEmpInsuranceYn();
        this.durunuriYn = s.durunuriYn();
        this.severanceCalcMethod = s.severanceCalcMethod();
    }
}
