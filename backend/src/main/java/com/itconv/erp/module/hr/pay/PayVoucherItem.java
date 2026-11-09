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

/** 소득 구분별 공제항목 적요·거래처 */
@Getter
@Entity
@Table(name = "pay_voucher_item")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PayVoucherItem extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "income_type", nullable = false, updatable = false)
    private String incomeType;

    @Column(name = "pay_item_id", nullable = false, updatable = false)
    private Long payItemId;

    @Column(name = "summary_text")
    private String summaryText;

    @Column(name = "customer_code")
    private String customerCode;

    public static PayVoucherItem create(String tenantId, String incomeType, Long payItemId) {
        PayVoucherItem item = new PayVoucherItem();
        item.tenantId = tenantId;
        item.incomeType = incomeType;
        item.payItemId = payItemId;
        return item;
    }

    public void update(String summaryText, String customerCode) {
        this.summaryText = summaryText;
        this.customerCode = customerCode;
    }
}
