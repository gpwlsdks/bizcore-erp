package com.itconv.erp.common.tenant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import com.itconv.erp.common.exception.BusinessException;

class TenantContextTest {

    @AfterEach
    void tearDown() {
        TenantContext.clear();
    }

    @Test
    void returnsTenantThatWasSet() {
        TenantContext.set("ACME");

        assertThat(TenantContext.get()).isEqualTo("ACME");
    }

    @Test
    void throwsWhenTenantIsMissing() {
        assertThatThrownBy(TenantContext::get).isInstanceOf(BusinessException.class);
    }
}
