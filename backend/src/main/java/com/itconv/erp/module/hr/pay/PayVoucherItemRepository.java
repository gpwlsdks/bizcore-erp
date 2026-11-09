package com.itconv.erp.module.hr.pay;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PayVoucherItemRepository extends JpaRepository<PayVoucherItem, Long> {

    Optional<PayVoucherItem> findByTenantIdAndIncomeTypeAndPayItemId(String tenantId, String incomeType, Long payItemId);
}
