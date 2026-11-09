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

/** 소득 구분별 전표 집계 기준 */
@Getter
@Entity
@Table(name = "pay_voucher_setting")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PayVoucherSetting extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "income_type", nullable = false, updatable = false)
    private String incomeType;

    @Column(name = "debit_group_by", nullable = false)
    private String debitGroupBy;

    @Column(name = "credit_mode", nullable = false)
    private String creditMode;

    public static PayVoucherSetting create(String tenantId, String incomeType) {
        PayVoucherSetting setting = new PayVoucherSetting();
        setting.tenantId = tenantId;
        setting.incomeType = incomeType;
        return setting;
    }

    public void update(PayDto.VoucherSave request) {
        this.debitGroupBy = request.debitGroupBy();
        this.creditMode = request.creditMode();
    }
}
