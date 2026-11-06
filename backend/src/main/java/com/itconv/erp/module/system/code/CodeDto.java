package com.itconv.erp.module.system.code;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class CodeDto {

    private static final String YN = "^[YN]$";
    private static final String YN_MESSAGE = "Y 또는 N 이어야 합니다.";

    private CodeDto() {
    }

    /** 코드그룹 목록 화면용 (MyBatis 조회 결과를 그대로 받는다) */
    public record GroupSummary(
            String groupCode, String groupName, String description, String useYn,
            Long codeCount, Long activeCodeCount) {
    }

    public record CodeResponse(String code, String codeName, Integer sortOrder, String useYn) {
        static CodeResponse from(Code c) {
            return new CodeResponse(c.getCode(), c.getCodeName(), c.getSortOrder(), c.getUseYn());
        }
    }

    /** 코드그룹 한 건. added 가 true 면 신규, false 면 수정 */
    public record GroupSave(
            boolean added,
            @NotBlank @Size(max = 30) @Pattern(regexp = "^[A-Z0-9_]+$", message = "영문 대문자, 숫자, _ 만 사용할 수 있습니다.")
            String groupCode,
            @NotBlank @Size(max = 100)
            String groupName,
            @Size(max = 500)
            String description,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE)
            String useYn) {
    }

    /** 코드 한 건. added 가 true 면 신규, false 면 수정 */
    public record CodeSave(
            boolean added,
            @NotBlank @Size(max = 30) @Pattern(regexp = "^[A-Za-z0-9_-]+$", message = "영문, 숫자, _, - 만 사용할 수 있습니다.")
            String code,
            @NotBlank @Size(max = 100)
            String codeName,
            @NotNull @Min(0) @Max(99999)
            Integer sortOrder,
            @NotNull @Pattern(regexp = YN, message = YN_MESSAGE)
            String useYn) {
    }

    /**
     * 화면의 변경을 한 번에 저장한다 (전부 성공하거나 전부 취소).
     * 코드는 한 번에 한 그룹(codeGroupCode)만 저장한다.
     */
    public record SaveRequest(
            @Valid List<GroupSave> groups,
            List<@NotBlank String> deletedGroups,
            String codeGroupCode,
            @Valid List<CodeSave> codes,
            List<@NotBlank String> deletedCodes) {

        List<GroupSave> groupsOrEmpty() {
            return groups == null ? List.of() : groups;
        }

        List<String> deletedGroupsOrEmpty() {
            return deletedGroups == null ? List.of() : deletedGroups;
        }

        List<CodeSave> codesOrEmpty() {
            return codes == null ? List.of() : codes;
        }

        List<String> deletedCodesOrEmpty() {
            return deletedCodes == null ? List.of() : deletedCodes;
        }
    }
}
