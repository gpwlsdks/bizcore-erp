package com.itconv.erp.module.hr.pay;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.tenant.TenantContext;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PayService {

    private final PaySettingRepository settingRepository;
    private final PayAccountMapRepository accountRepository;
    private final PayVoucherSettingRepository voucherRepository;
    private final PayVoucherItemRepository voucherItemRepository;
    private final PayItemRepository itemRepository;
    private final PayQueryMapper queryMapper;

    /** 급여 설정 화면 전체 */
    public PayDto.PaySettingResponse find() {
        String tenantId = TenantContext.get();
        PaySetting setting = settingRepository.findById(tenantId).orElseGet(() -> PaySetting.defaults(tenantId));
        return new PayDto.PaySettingResponse(
                PayDto.Setting.from(setting),
                queryMapper.findAccounts(tenantId),
                queryMapper.findVouchers(tenantId),
                queryMapper.findVoucherItems(tenantId),
                itemRepository.findByTenantIdOrderByScopeAscEmployeeKindAscItemTypeAscSortOrderAscIdAsc(tenantId)
                        .stream().map(PayDto.ItemRow::from).toList());
    }

    /**
     * 화면 전체를 한 트랜잭션으로 저장한다. 하나라도 실패하면 전부 취소된다.
     * 순서: 기본 설정 → 계정과목 → 전표 집계 기준 → 항목 삭제 → 항목 추가·수정 → 공제항목 적요·거래처
     */
    @Transactional
    public void save(PayDto.SaveRequest request) {
        String tenantId = TenantContext.get();

        PayDto.Setting s = request.setting();
        if ("N".equals(s.payDayLastYn()) && s.payDay() == null) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "급여 지급일을 입력하거나 말일을 선택하세요.");
        }
        PaySetting setting = settingRepository.findById(tenantId).orElseGet(() -> PaySetting.defaults(tenantId));
        setting.update(s);
        settingRepository.save(setting);

        for (PayDto.AccountSave a : PayDto.SaveRequest.orEmpty(request.accounts())) {
            PayAccountMap map = accountRepository.findByTenantIdAndAccountKind(tenantId, a.accountKind())
                    .orElseGet(() -> PayAccountMap.create(tenantId, a.accountKind()));
            map.changeAccountCode(blankToNull(a.accountCode()));
            accountRepository.save(map);
        }

        for (PayDto.VoucherSave v : PayDto.SaveRequest.orEmpty(request.vouchers())) {
            PayVoucherSetting voucher = voucherRepository.findByTenantIdAndIncomeType(tenantId, v.incomeType())
                    .orElseGet(() -> PayVoucherSetting.create(tenantId, v.incomeType()));
            voucher.update(v);
            voucherRepository.save(voucher);
        }

        for (Long id : PayDto.SaveRequest.orEmpty(request.deletedItemIds())) {
            PayItem item = findItem(tenantId, id);
            if (item.isBase()) {
                throw new BusinessException(ErrorCode.INVALID_INPUT, "기본 항목은 삭제할 수 없습니다: " + item.getItemName());
            }
            // 공제항목의 적요·거래처(pay_voucher_item)는 FK 의 on delete cascade 로 함께 지워진다
            itemRepository.delete(item);
        }
        itemRepository.flush();

        for (PayDto.ItemSave i : PayDto.SaveRequest.orEmpty(request.items())) {
            if (i.id() == null) {
                if (i.scope() == null || i.employeeKind() == null || i.itemType() == null) {
                    throw new BusinessException(ErrorCode.INVALID_INPUT, "새 항목의 구분 값이 없습니다: " + i.itemName());
                }
                itemRepository.save(PayItem.create(tenantId, i));
            } else {
                findItem(tenantId, i.id()).update(i);
            }
        }

        for (PayDto.VoucherItemSave vi : PayDto.SaveRequest.orEmpty(request.voucherItems())) {
            // 같은 요청에서 지운 공제항목은 건너뛴다
            if (!itemRepository.existsByIdAndTenantId(vi.payItemId(), tenantId)) {
                continue;
            }
            PayVoucherItem item = voucherItemRepository
                    .findByTenantIdAndIncomeTypeAndPayItemId(tenantId, vi.incomeType(), vi.payItemId())
                    .orElseGet(() -> PayVoucherItem.create(tenantId, vi.incomeType(), vi.payItemId()));
            item.update(blankToNull(vi.summaryText()), blankToNull(vi.customerCode()));
            voucherItemRepository.save(item);
        }
    }

    private PayItem findItem(String tenantId, Long id) {
        return itemRepository.findByIdAndTenantId(id, tenantId)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "지급·공제 항목이 없습니다: " + id));
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
