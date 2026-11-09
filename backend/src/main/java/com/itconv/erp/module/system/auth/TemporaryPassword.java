package com.itconv.erp.module.system.auth;

import java.security.SecureRandom;
import java.util.Base64;

/** 관리자가 계정을 만들거나 초기화할 때 발급하는 무작위 비밀번호 */
public final class TemporaryPassword {

    private static final SecureRandom RANDOM = new SecureRandom();

    private TemporaryPassword() {
    }

    public static String generate() {
        byte[] bytes = new byte[12];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
