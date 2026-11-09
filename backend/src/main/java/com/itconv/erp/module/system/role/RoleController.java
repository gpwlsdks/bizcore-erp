package com.itconv.erp.module.system.role;

import java.util.List;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.itconv.erp.common.response.ApiResponse;
import com.itconv.erp.common.security.MenuPermission;
import com.itconv.erp.common.security.PermissionAction;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "시스템 - 권한")
@RestController
@RequestMapping("/api/system/roles")
@RequiredArgsConstructor
public class RoleController {

    private final RoleService roleService;

    @Operation(summary = "역할 목록")
    @MenuPermission(menu = "SYS_ROLE")
    @GetMapping
    public ApiResponse<List<RoleDto.RoleRow>> roles() {
        return ApiResponse.ok(roleService.findRoles());
    }

    @Operation(summary = "역할의 메뉴별 권한")
    @MenuPermission(menu = "SYS_ROLE")
    @GetMapping("/{roleCode}/menus")
    public ApiResponse<List<RoleDto.RoleMenuRow>> roleMenus(@PathVariable String roleCode) {
        return ApiResponse.ok(roleService.findRoleMenus(roleCode));
    }

    @Operation(summary = "역할과 메뉴 권한 저장 (한 트랜잭션)")
    @MenuPermission(menu = "SYS_ROLE", action = PermissionAction.SAVE)
    @PostMapping("/save")
    public ApiResponse<Void> save(@Valid @RequestBody RoleDto.SaveRequest request) {
        roleService.save(request);
        return ApiResponse.ok(null);
    }
}
