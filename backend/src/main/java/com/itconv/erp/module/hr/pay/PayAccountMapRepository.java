package com.itconv.erp.module.hr.pay;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PayAccountMapRepository extends JpaRepository<PayAccountMap, Long> {

    Optional<PayAccountMap> findByTenantIdAndAccountKind(String tenantId, String accountKind);
}
