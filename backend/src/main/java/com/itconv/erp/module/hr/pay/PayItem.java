package com.itconv.erp.module.hr.pay;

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

/**
 * 지급·공제 항목 (급여·퇴직금, 정규직·일용직).
 * 기본 항목(base_yn = Y)은 제품이 처음부터 넣어 둔 항목이라 삭제할 수 없고,
 * 이름·과세 구분·비과세 코드·계산 방식은 바꿀 수 없다. 법정 자동계산(SYSTEM) 항목은 사용 여부도 끌 수 없다.
 */
@Getter
@Entity
@Table(name = "pay_item")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PayItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "scope", nullable = false, updatable = false)
    private String scope;

    @Column(name = "employee_kind", nullable = false, updatable = false)
    private String employeeKind;

    @Column(name = "item_type", nullable = false, updatable = false)
    private String itemType;

    @Column(name = "item_code", updatable = false)
    private String itemCode;

    @Column(name = "item_name", nullable = false)
    private String itemName;

    @Column(name = "tax_type")
    private String taxType;

    @Column(name = "nontax_code")
    private String nontaxCode;

    @Column(name = "limit_amount")
    private Long limitAmount;

    @Column(name = "limit_period")
    private String limitPeriod;

    @Column(name = "calc_type", nullable = false)
    private String calcType;

    @Column(name = "calc_formula")
    private String calcFormula;

    @Column(name = "base_yn", nullable = false, updatable = false)
    private String baseYn;

    @Column(name = "ordinary_wage_yn", nullable = false)
    private String ordinaryWageYn;

    @Column(name = "severance_yn", nullable = false)
    private String severanceYn;

    @Column(name = "use_yn", nullable = false)
    private String useYn;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    /** 사용자가 추가하는 항목. 항목 코드는 비우고, 법정 자동계산(SYSTEM)으로는 만들 수 없다 */
    public static PayItem create(String tenantId, PayDto.ItemSave r) {
        PayItem item = new PayItem();
        item.tenantId = tenantId;
        item.scope = r.scope();
        item.employeeKind = r.employeeKind();
        item.itemType = r.itemType();
        item.baseYn = "N";
        item.calcType = "INPUT";
        item.update(r);
        return item;
    }

    public boolean isBase() {
        return "Y".equals(baseYn);
    }

    public boolean isSystemCalc() {
        return "SYSTEM".equals(calcType);
    }

    public void update(PayDto.ItemSave r) {
        if (!isBase()) {
            this.itemName = r.itemName();
            this.taxType = r.taxType();
            this.nontaxCode = r.nontaxCode();
            this.calcType = "SYSTEM".equals(r.calcType()) || r.calcType() == null ? "INPUT" : r.calcType();
        }
        if (!isSystemCalc()) {
            this.useYn = r.useYn();
        }
        this.calcFormula = r.calcFormula();
        this.limitAmount = r.limitAmount();
        this.limitPeriod = r.limitPeriod();
        this.ordinaryWageYn = r.ordinaryWageYn();
        this.severanceYn = r.severanceYn();
        this.sortOrder = r.sortOrder();
        normalize();
    }

    /** 의미 없는 값은 비운다 (공제항목의 과세 구분, 과세 항목의 비과세 코드·한도 등) */
    private void normalize() {
        if ("DEDUCT".equals(itemType)) {
            this.taxType = null;
            this.ordinaryWageYn = "N";
            this.severanceYn = "N";
        }
        if (!"NONTAX".equals(taxType)) {
            this.nontaxCode = null;
            this.limitAmount = null;
            this.limitPeriod = null;
        } else if (limitAmount == null) {
            this.limitPeriod = null;
        } else if (limitPeriod == null) {
            this.limitPeriod = "MONTH";
        }
        if (useYn == null) {
            this.useYn = "Y";
        }
    }
}
