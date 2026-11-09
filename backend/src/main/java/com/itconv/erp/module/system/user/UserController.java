package com.itconv.erp.module.system.user;

import java.util.List;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.itconv.erp.common.response.ApiResponse;
import com.itconv.erp.common.security.AuthUser;
import com.itconv.erp.common.security.MenuPermission;
import com.itconv.erp.common.security.PermissionAction;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "시스템 - 사용자")
@RestController
@RequestMapping("/api/system/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @Operation(summary = "사용자 목록. keyword 는 아이디·이름·사번 일부, useYn·lockedYn 은 Y/N")
    @MenuPermission(menu = "SYS_USER")
    @GetMapping
    public ApiResponse<List<UserDto.UserRow>> users(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String useYn,
            @RequestParam(required = false) String lockedYn) {
        return ApiResponse.ok(userService.findUsers(keyword, useYn, lockedYn));
    }

    @Operation(summary = "사용자의 역할")
    @MenuPermission(menu = "SYS_USER")
    @GetMapping("/{loginId}/roles")
    public ApiResponse<List<UserDto.UserRoleRow>> roles(@PathVariable String loginId) {
        return ApiResponse.ok(userService.findUserRoles(loginId));
    }

    @Operation(summary = "사용자·역할 저장 (한 트랜잭션). 새 계정의 임시 비밀번호를 돌려준다")
    @MenuPermission(menu = "SYS_USER", action = PermissionAction.SAVE)
    @PostMapping("/save")
    public ApiResponse<List<UserDto.IssuedPassword>> save(
            @Valid @RequestBody UserDto.SaveRequest request, @AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(userService.save(request, user));
    }

    @Operation(summary = "비밀번호 초기화. 임시 비밀번호를 돌려준다")
    @MenuPermission(menu = "SYS_USER", action = PermissionAction.SAVE)
    @PostMapping("/{loginId}/reset-password")
    public ApiResponse<UserDto.IssuedPassword> resetPassword(
            @PathVariable String loginId, @AuthenticationPrincipal AuthUser user) {
        return ApiResponse.ok(userService.resetPassword(loginId, user));
    }

    @Operation(summary = "계정 잠금 해제")
    @MenuPermission(menu = "SYS_USER", action = PermissionAction.SAVE)
    @PostMapping("/{loginId}/unlock")
    public ApiResponse<Void> unlock(@PathVariable String loginId) {
        userService.unlock(loginId);
        return ApiResponse.ok(null);
    }
}
