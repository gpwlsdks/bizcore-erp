package com.itconv.erp.module.system.menu;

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

/**
 * 사이드바 메뉴. 화면 경로가 없는 메뉴는 하위 메뉴를 묶는 그룹이다.
 * 권한 컬럼(*_yn)은 이 메뉴에 해당 기능이 있는지를 뜻한다.
 */
@Getter
@Entity
@Table(name = "sys_menu")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Menu extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "menu_code", nullable = false, updatable = false)
    private String menuCode;

    @Column(name = "parent_menu_code", updatable = false)
    private String parentMenuCode;

    @Column(name = "menu_name", nullable = false)
    private String menuName;

    @Column(name = "menu_path")
    private String menuPath;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "use_yn", nullable = false)
    private String useYn;

    @Column(name = "inquiry_yn", nullable = false)
    private String inquiryYn;

    @Column(name = "save_yn", nullable = false)
    private String saveYn;

    @Column(name = "excel_yn", nullable = false)
    private String excelYn;

    @Column(name = "print_yn", nullable = false)
    private String printYn;

    @Column(name = "charge_yn", nullable = false)
    private String chargeYn;

    @Column(name = "approval_yn", nullable = false)
    private String approvalYn;

    @Column(name = "privacy_yn", nullable = false)
    private String privacyYn;

    @Column(name = "remark")
    private String remark;

    @Column(name = "opt1_yn", nullable = false)
    private String opt1Yn;

    @Column(name = "opt2_yn", nullable = false)
    private String opt2Yn;

    @Column(name = "opt3_yn", nullable = false)
    private String opt3Yn;

    @Column(name = "opt4_yn", nullable = false)
    private String opt4Yn;

    @Column(name = "opt5_yn", nullable = false)
    private String opt5Yn;

    public static Menu create(String tenantId, MenuDto.SaveRequest request) {
        Menu menu = new Menu();
        menu.tenantId = tenantId;
        menu.menuCode = request.menuCode();
        menu.parentMenuCode = request.parentMenuCode();
        menu.update(request);
        return menu;
    }

    /** 메뉴코드와 상위 메뉴는 바꾸지 않는다 (트리가 꼬이지 않도록). */
    public void update(MenuDto.SaveRequest request) {
        this.menuName = request.menuName();
        this.menuPath = request.path();
        this.sortOrder = request.sortOrder();
        this.useYn = request.useYn();
        this.inquiryYn = request.inquiryYn();
        this.saveYn = request.saveYn();
        this.excelYn = request.excelYn();
        this.printYn = request.printYn();
        this.chargeYn = request.chargeYn();
        this.approvalYn = request.approvalYn();
        this.privacyYn = request.privacyYn();
        this.remark = request.remark();
        this.opt1Yn = request.opt1Yn();
        this.opt2Yn = request.opt2Yn();
        this.opt3Yn = request.opt3Yn();
        this.opt4Yn = request.opt4Yn();
        this.opt5Yn = request.opt5Yn();
    }
}
