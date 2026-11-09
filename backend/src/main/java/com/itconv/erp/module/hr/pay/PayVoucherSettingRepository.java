package com.itconv.erp.module.hr.pay;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PayVoucherSettingRepository extends JpaRepository<PayVoucherSetting, Long> {

    Optional<PayVoucherSetting> findByTenantIdAndIncomeType(String tenantId, String incomeType);
}
