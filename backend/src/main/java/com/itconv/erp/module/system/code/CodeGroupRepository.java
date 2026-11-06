package com.itconv.erp.module.system.code;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

/** 등록·수정·삭제용. 목록 조회는 CodeQueryMapper(MyBatis)가 맡는다. */
public interface CodeGroupRepository extends JpaRepository<CodeGroup, Long> {

    boolean existsByTenantIdAndGroupCode(String tenantId, String groupCode);

    Optional<CodeGroup> findByTenantIdAndGroupCode(String tenantId, String groupCode);
}
