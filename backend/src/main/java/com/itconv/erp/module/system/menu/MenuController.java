package com.itconv.erp.module.system.menu;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.itconv.erp.common.response.ApiResponse;
import com.itconv.erp.common.security.AuthUser;
import com.itconv.erp.common.security.MenuPermission;
import com.itconv.erp.common.security.PermissionAction;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "시스템 - 메뉴")
@RestController
@RequestMapping("/api/system/menus")
@RequiredArgsConstructor
public class MenuController {

    private final MenuService menuService;

    @Operation(summary = "사이드바 메뉴 트리 (사용 중인 메뉴만)")
    @GetMapping
    public ApiResponse<List<MenuDto.MenuResponse>> tree(@AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(menuService.findMenuTree(user));
    }

    @Operation(summary = "메뉴관리: 전체 메뉴 목록 (사용 안 함 포함)")
    @MenuPermission(menu = "SYS_MENU")
    @GetMapping("/manage")
    public ApiResponse<List<MenuDto.MenuDetail>> all() {
        return ApiResponse.ok(menuService.findAll());
    }

    @Operation(summary = "메뉴관리: 신규·수정 메뉴 일괄 저장")
    @MenuPermission(menu = "SYS_MENU", action = PermissionAction.SAVE)
    @PostMapping("/manage")
    public ApiResponse<List<MenuDto.MenuDetail>> saveAll(@Valid @RequestBody MenuDto.SaveAllRequest request) {
        return ApiResponse.ok(menuService.saveAll(request.menus()));
    }
}
