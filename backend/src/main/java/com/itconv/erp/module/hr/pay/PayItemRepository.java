package com.itconv.erp.module.hr.pay;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/** 지급·공제 항목 등록·수정용 (급여 설정 화면의 조인 조회는 PayQueryMapper) */
public interface PayItemRepository extends JpaRepository<PayItem, Long> {

    List<PayItem> findByTenantIdOrderByScopeAscEmployeeKindAscItemTypeAscSortOrderAscIdAsc(String tenantId);

    Optional<PayItem> findByIdAndTenantId(Long id, String tenantId);

    boolean existsByIdAndTenantId(Long id, String tenantId);
}
