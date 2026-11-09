package com.itconv.erp.common.security;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 컨트롤러 메서드에 붙여 메뉴 권한을 검사한다. 권한이 없으면 403.
 * 화면에서 버튼을 숨기는 것은 편의일 뿐이고, 실제 차단은 여기서 한다.
 *
 * <pre>
 * &#64;MenuPermission(menu = "SYS_CODE", action = PermissionAction.SAVE)
 * </pre>
 */
@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface MenuPermission {

    /** sys_menu.menu_code */
    String menu();

    PermissionAction action() default PermissionAction.INQUIRY;
}
