package com.itconv.erp.module.system.code;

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
 * 공통코드 상세 (예: UNIT 그룹의 EA, BOX, KG).
 */
@Getter
@Entity
@Table(name = "sys_code")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Code extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "group_code", nullable = false, updatable = false)
    private String groupCode;

    @Column(name = "code", nullable = false, updatable = false)
    private String code;

    @Column(name = "code_name", nullable = false)
    private String codeName;

    @Column(name = "sort_order", nullable = false)
    private Integer sortOrder;

    @Column(name = "use_yn", nullable = false)
    private String useYn;

    public static Code create(String tenantId, String groupCode, CodeDto.CodeSave request) {
        Code code = new Code();
        code.tenantId = tenantId;
        code.groupCode = groupCode;
        code.code = request.code();
        code.update(request);
        return code;
    }

    /** 코드값은 바꾸지 않는다 (업무 데이터에 코드값이 저장되므로) */
    public void update(CodeDto.CodeSave request) {
        this.codeName = request.codeName();
        this.sortOrder = request.sortOrder();
        this.useYn = request.useYn();
    }
}
