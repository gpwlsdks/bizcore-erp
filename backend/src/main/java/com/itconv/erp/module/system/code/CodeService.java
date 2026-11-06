package com.itconv.erp.module.system.code;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.itconv.erp.common.exception.BusinessException;
import com.itconv.erp.common.exception.ErrorCode;
import com.itconv.erp.common.tenant.TenantContext;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CodeService {

    private final CodeGroupRepository codeGroupRepository;
    private final CodeRepository codeRepository;
    private final CodeQueryMapper codeQueryMapper;

    /** 조인·집계·검색조건이 있는 조회는 MyBatis 로 한다 */
    public List<CodeDto.GroupSummary> findGroups(String keyword, String useYn) {
        if (useYn != null && !useYn.isBlank() && !useYn.equals("Y") && !useYn.equals("N")) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "사용 여부는 Y 또는 N 이어야 합니다.");
        }
        String trimmed = keyword == null || keyword.isBlank() ? null : keyword.trim();
        String yn = useYn == null || useYn.isBlank() ? null : useYn;
        return codeQueryMapper.findGroupSummaries(TenantContext.get(), trimmed, yn);
    }

    /**
     * 그룹의 코드 목록.
     * includeUnused 가 false 면 사용 중인 코드만 (다른 화면의 선택 목록용), true 면 전체 (관리 화면용).
     */
    public List<CodeDto.CodeResponse> findCodes(String groupCode, boolean includeUnused) {
        String tenantId = TenantContext.get();
        List<Code> codes = includeUnused
                ? codeRepository.findByTenantIdAndGroupCodeOrderBySortOrderAscCodeAsc(tenantId, groupCode)
                : codeRepository.findByTenantIdAndGroupCodeAndUseYnOrderBySortOrderAscCodeAsc(tenantId, groupCode, "Y");
        return codes.stream().map(CodeDto.CodeResponse::from).toList();
    }

    /**
     * 그룹·코드의 추가·수정·삭제를 한 트랜잭션으로 저장한다. 하나라도 실패하면 전부 취소된다.
     * 순서: 코드 삭제 → 그룹 추가·수정 → 코드 추가·수정 → 그룹 삭제 (코드가 남은 그룹은 삭제 거부)
     *
     * @return 저장한 건수
     */
    @Transactional
    public int save(CodeDto.SaveRequest request) {
        String tenantId = TenantContext.get();
        String codeGroup = request.codeGroupCode();
        boolean hasCodeChanges = !request.codesOrEmpty().isEmpty() || !request.deletedCodesOrEmpty().isEmpty();
        if (hasCodeChanges && (codeGroup == null || codeGroup.isBlank())) {
            throw new BusinessException(ErrorCode.INVALID_INPUT, "코드를 저장할 코드그룹이 지정되지 않았습니다.");
        }
        int count = 0;

        for (String code : request.deletedCodesOrEmpty()) {
            codeRepository.delete(findCode(tenantId, codeGroup, code));
            count++;
        }

        for (CodeDto.GroupSave group : request.groupsOrEmpty()) {
            if (group.added()) {
                if (codeGroupRepository.existsByTenantIdAndGroupCode(tenantId, group.groupCode())) {
                    throw new BusinessException(ErrorCode.DUPLICATE, "이미 있는 그룹코드입니다: " + group.groupCode());
                }
                codeGroupRepository.save(CodeGroup.create(tenantId, group));
            } else {
                findGroup(tenantId, group.groupCode()).update(group);
            }
            count++;
        }

        if (!request.codesOrEmpty().isEmpty()) {
            findGroup(tenantId, codeGroup); // 그룹이 있는지 확인
            for (CodeDto.CodeSave code : request.codesOrEmpty()) {
                if (code.added()) {
                    if (codeRepository.existsByTenantIdAndGroupCodeAndCode(tenantId, codeGroup, code.code())) {
                        throw new BusinessException(ErrorCode.DUPLICATE, "이미 있는 코드입니다: " + codeGroup + " / " + code.code());
                    }
                    codeRepository.save(Code.create(tenantId, codeGroup, code));
                } else {
                    findCode(tenantId, codeGroup, code.code()).update(code);
                }
                count++;
            }
        }

        for (String groupCode : request.deletedGroupsOrEmpty()) {
            CodeGroup group = findGroup(tenantId, groupCode);
            if (codeRepository.existsByTenantIdAndGroupCode(tenantId, groupCode)) {
                throw new BusinessException(ErrorCode.INVALID_INPUT,
                        "코드가 남아 있는 그룹은 삭제할 수 없습니다: " + groupCode + " (코드를 먼저 삭제하세요)");
            }
            codeGroupRepository.delete(group);
            count++;
        }

        return count;
    }

    private CodeGroup findGroup(String tenantId, String groupCode) {
        return codeGroupRepository.findByTenantIdAndGroupCode(tenantId, groupCode)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "코드그룹이 없습니다: " + groupCode));
    }

    private Code findCode(String tenantId, String groupCode, String code) {
        return codeRepository.findByTenantIdAndGroupCodeAndCode(tenantId, groupCode, code)
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "코드가 없습니다: " + groupCode + " / " + code));
    }
}
