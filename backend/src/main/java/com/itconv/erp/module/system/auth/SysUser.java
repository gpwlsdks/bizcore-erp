package com.itconv.erp.module.system.auth;

import java.time.LocalDateTime;

import com.itconv.erp.common.entity.BaseEntity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

/** 사용자 계정 (사원과 별개, 사원이면 사번으로 연결) */
@Getter
@Entity
@Table(name = "sys_user")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class SysUser extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "login_id", nullable = false, updatable = false)
    private String loginId;

    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    @Column(name = "user_name", nullable = false)
    private String userName;

    @Column(name = "emp_no")
    private String empNo;

    @Column(name = "email")
    private String email;

    @Column(name = "mobile_no")
    private String mobileNo;

    @Column(name = "use_yn", nullable = false)
    private String useYn;

    @Column(name = "login_fail_count", nullable = false)
    private Integer loginFailCount;

    @Column(name = "locked_at")
    private LocalDateTime lockedAt;

    @Column(name = "last_login_at")
    private LocalDateTime lastLoginAt;

    @Column(name = "password_changed_at")
    private LocalDateTime passwordChangedAt;

    @Column(name = "must_change_password_yn", nullable = false)
    private String mustChangePasswordYn;

    public static SysUser create(String tenantId, String loginId, String passwordHash, String userName) {
        SysUser user = new SysUser();
        user.tenantId = tenantId;
        user.loginId = loginId;
        user.passwordHash = passwordHash;
        user.userName = userName;
        user.useYn = "Y";
        user.loginFailCount = 0;
        user.passwordChangedAt = LocalDateTime.now();
        user.mustChangePasswordYn = "N";
        return user;
    }

    /** 관리자가 만든 계정: 본인이 첫 로그인 때 비밀번호를 바꿔야 한다 */
    public static SysUser createWithTemporaryPassword(String tenantId, String loginId, String passwordHash, String userName) {
        SysUser user = create(tenantId, loginId, passwordHash, userName);
        user.mustChangePasswordYn = "Y";
        return user;
    }

    public void updateProfile(String userName, String empNo, String email, String mobileNo, String useYn) {
        this.userName = userName;
        this.empNo = empNo;
        this.email = email;
        this.mobileNo = mobileNo;
        this.useYn = useYn;
    }

    /** 본인이 비밀번호를 바꿨을 때 */
    public void changePassword(String passwordHash) {
        this.passwordHash = passwordHash;
        this.passwordChangedAt = LocalDateTime.now();
        this.mustChangePasswordYn = "N";
    }

    /** 관리자가 임시 비밀번호를 발급했을 때 */
    public void resetPassword(String passwordHash) {
        changePassword(passwordHash);
        this.mustChangePasswordYn = "Y";
        unlock();
    }

    public void unlock() {
        this.lockedAt = null;
        this.loginFailCount = 0;
    }

    public boolean isMustChangePassword() {
        return "Y".equals(mustChangePasswordYn);
    }

    public boolean isLocked() {
        return lockedAt != null;
    }

    public boolean isEnabled() {
        return "Y".equals(useYn);
    }
}
