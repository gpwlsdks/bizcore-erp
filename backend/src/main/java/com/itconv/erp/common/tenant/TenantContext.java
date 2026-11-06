package com.itconv.erp.common.tenant;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;

/**
 * 요청 단위로 현재 고객사(테넌트) ID 를 보관한다.
 * 업무 테이블은 모두 tenant_id 컬럼을 가지며, 조회 시 반드시 이 값으로 필터링한다.
 */
public final class TenantContext {

    private static final ThreadLocal<String> CURRENT = new ThreadLocal<>();

    private TenantContext() {
    }

    public static void set(String tenantId) {
        CURRENT.set(tenantId);
    }

    public static String get() {
        String tenantId = CURRENT.get();
        if (tenantId == null) {
            throw new BusinessException(ErrorCode.TENANT_REQUIRED);
        }
        return tenantId;
    }

    public static void clear() {
        CURRENT.remove();
    }
}
