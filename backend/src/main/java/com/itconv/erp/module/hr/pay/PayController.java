package com.itconv.erp.module.hr.pay;

import org.springframework.web.bind.annotation.GetMapping;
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

@Tag(name = "인사 - 급여 설정")
@RestController
@RequestMapping("/api/hr/pay-settings")
@RequiredArgsConstructor
public class PayController {

    private final PayService payService;

    @Operation(summary = "급여 설정 전체 (기본 설정, 계정과목, 전표처리, 지급·공제 항목)")
    @MenuPermission(menu = "SYS_PAY")
    @GetMapping
    public ApiResponse<PayDto.PaySettingResponse> find() {
        return ApiResponse.ok(payService.find());
    }

    @Operation(summary = "급여 설정 전체 저장 (한 트랜잭션)")
    @MenuPermission(menu = "SYS_PAY", action = PermissionAction.SAVE)
    @PostMapping
    public ApiResponse<Void> save(@Valid @RequestBody PayDto.SaveRequest request) {
        payService.save(request);
        return ApiResponse.ok(null);
    }
}
