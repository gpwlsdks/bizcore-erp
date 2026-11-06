package com.itconv.erp.module.system.code;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/**
 * 공통코드 조회용 MyBatis 매퍼. SQL 은 resources/mapper/system/CodeQueryMapper.xml 에 있다.
 * 규칙: 모든 메서드는 tenantId 를 첫 번째 파라미터로 받아 SQL 에서 반드시 거른다.
 */
@Mapper
public interface CodeQueryMapper {

    /**
     * @param keyword 그룹코드 또는 그룹명 일부 (null 이면 전체)
     * @param useYn   Y / N (null 이면 전체)
     */
    List<CodeDto.GroupSummary> findGroupSummaries(
            @Param("tenantId") String tenantId,
            @Param("keyword") String keyword,
            @Param("useYn") String useYn);
}
