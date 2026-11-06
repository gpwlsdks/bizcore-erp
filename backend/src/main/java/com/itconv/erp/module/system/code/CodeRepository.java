package com.itconv.erp.module.system.code;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface CodeRepository extends JpaRepository<Code, Long> {

    /** 사용 중인 코드만 (화면의 선택 목록 등) */
    List<Code> findByTenantIdAndGroupCodeAndUseYnOrderBySortOrderAscCodeAsc(String tenantId, String groupCode, String useYn);

    /** 사용 안 함 포함 전체 (공통코드 관리 화면) */
    List<Code> findByTenantIdAndGroupCodeOrderBySortOrderAscCodeAsc(String tenantId, String groupCode);

    Optional<Code> findByTenantIdAndGroupCodeAndCode(String tenantId, String groupCode, String code);

    boolean existsByTenantIdAndGroupCode(String tenantId, String groupCode);

    boolean existsByTenantIdAndGroupCodeAndCode(String tenantId, String groupCode, String code);
}
