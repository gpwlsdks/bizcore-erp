package com.itconv.erp.module.hr.pay;

import java.util.List;

import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/**
 * 급여 설정 화면 조회용 MyBatis 매퍼 (공통코드와 조인). SQL 은 resources/mapper/hr/PayQueryMapper.xml.
 * 규칙: 모든 메서드는 tenantId 를 받아 SQL 에서 반드시 거른다.
 */
@Mapper
public interface PayQueryMapper {

    /** 공통코드 PAY_ACCOUNT_KIND 의 소득 종류마다 계정과목 (설정이 없으면 계정과목은 null) */
    List<PayDto.AccountRow> findAccounts(@Param("tenantId") String tenantId);

    /** 공통코드 INCOME_TYPE 의 소득 구분마다 전표 집계 기준 (설정이 없으면 기본값) */
    List<PayDto.VoucherRow> findVouchers(@Param("tenantId") String tenantId);

    /** 소득 구분마다 대상 공제항목과 적요·거래처 */
    List<PayDto.VoucherItemRow> findVoucherItems(@Param("tenantId") String tenantId);
}
