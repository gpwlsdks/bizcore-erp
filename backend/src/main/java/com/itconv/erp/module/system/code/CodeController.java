package com.itconv.erp.module.system.code;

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
import com.itconv.erp.common.security.PermissionChecker;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;

@Tag(name = "시스템 - 공통코드")
@RestController
@RequestMapping("/api/system/code-groups")
@RequiredArgsConstructor
public class CodeController {

    private final CodeService codeService;
    private final PermissionChecker permissionChecker;

    @Operation(summary = "코드그룹 목록 (그룹별 코드 수 포함). keyword 는 그룹코드·그룹명 일부, useYn 은 Y/N")
    @MenuPermission(menu = "SYS_CODE")
    @GetMapping
    public ApiResponse<List<CodeDto.GroupSummary>> groups(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String useYn) {
        return ApiResponse.ok(codeService.findGroups(keyword, useYn));
    }

    @Operation(summary = "그룹의 코드 목록. includeUnused=true 면 사용 안 함 코드도 포함")
    @GetMapping("/{groupCode}/codes")
    public ApiResponse<List<CodeDto.CodeResponse>> codes(
            @PathVariable String groupCode,
            @RequestParam(defaultValue = "false") boolean includeUnused,
            @AuthenticationPrincipal AuthUser user) {
        if (includeUnused) {
            permissionChecker.require(user, "SYS_CODE", PermissionAction.INQUIRY);
        }
        return ApiResponse.ok(codeService.findCodes(groupCode, includeUnused));
    }

    @Operation(summary = "코드그룹·코드 일괄 저장 (추가·수정·삭제). 저장한 건수를 돌려준다")
    @MenuPermission(menu = "SYS_CODE", action = PermissionAction.SAVE)
    @PostMapping("/save")
    public ApiResponse<Integer> save(@Valid @RequestBody CodeDto.SaveRequest request) {
        return ApiResponse.ok(codeService.save(request));
    }
}
