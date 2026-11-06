package com.itconv.erp.module.system.menu;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface MenuRepository extends JpaRepository<Menu, Long> {

    List<Menu> findByTenantIdAndUseYnOrderBySortOrderAscMenuCodeAsc(String tenantId, String useYn);

    List<Menu> findByTenantIdOrderBySortOrderAscMenuCodeAsc(String tenantId);

    Optional<Menu> findByIdAndTenantId(Long id, String tenantId);

    boolean existsByTenantIdAndMenuCode(String tenantId, String menuCode);
}
