package com.itconv.erp.module.system.user;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class UserDto {

    private UserDto() {
    }

    public record UserRow(
            String loginId, String userName, String empNo, String empName, String email, String mobileNo,
            String useYn, String lockedYn, Integer loginFailCount, String mustChangePasswordYn,
            String lastLoginAt, String roleNames) {
    }

    /** 사용자에게 줄 수 있는 역할과 지금 가지고 있는지 */
    public record UserRoleRow(
            String roleCode, String roleName, String description, String adminYn, String assignedYn) {
    }

    public record UserSave(
            boolean added,
            @NotBlank @Size(max = 50)
            @Pattern(regexp = "^[A-Za-z0-9._@-]+$", message = "아이디는 영문, 숫자, . _ @ - 만 사용할 수 있습니다.")
            String loginId,
            @NotBlank @Size(max = 50) String userName,
            @Size(max = 20) String empNo,
            @Email(message = "이메일 형식이 올바르지 않습니다.") @Size(max = 254) String email,
            @Size(max = 20) String mobileNo,
            @NotNull @Pattern(regexp = "^[YN]$") String useYn) {
    }

    /** 사용자와 (선택한 한 사용자의) 역할을 한 번에 저장한다. roleLoginId 가 있으면 그 사용자의 역할을 통째로 바꾼다 */
    public record SaveRequest(
            @Valid List<UserSave> users,
            String roleLoginId,
            List<@NotBlank String> roleCodes) {

        static <T> List<T> orEmpty(List<T> list) {
            return list == null ? List.of() : list;
        }
    }

    /** 새로 발급한 임시 비밀번호. 이 응답에서 한 번만 내려가고 어디에도 평문으로 저장하지 않는다 */
    public record IssuedPassword(String loginId, String temporaryPassword) {
    }
}
