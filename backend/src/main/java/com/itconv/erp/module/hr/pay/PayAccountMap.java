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

/** 소득 종류별 계정과목 */
@Getter
@Entity
@Table(name = "pay_account_map")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class PayAccountMap extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "account_kind", nullable = false, updatable = false)
    private String accountKind;

    @Column(name = "account_code")
    private String accountCode;

    public static PayAccountMap create(String tenantId, String accountKind) {
        PayAccountMap map = new PayAccountMap();
        map.tenantId = tenantId;
        map.accountKind = accountKind;
        return map;
    }

    public void changeAccountCode(String accountCode) {
        this.accountCode = accountCode;
    }
}
