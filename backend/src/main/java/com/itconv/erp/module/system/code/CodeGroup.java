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
 * 공통코드 그룹 (예: UNIT 단위, ITEM_TYPE 품목구분).
 */
@Getter
@Entity
@Table(name = "sys_code_group")
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class CodeGroup extends BaseEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tenant_id", nullable = false, updatable = false)
    private String tenantId;

    @Column(name = "group_code", nullable = false, updatable = false)
    private String groupCode;

    @Column(name = "group_name", nullable = false)
    private String groupName;

    @Column(name = "description")
    private String description;

    @Column(name = "use_yn", nullable = false)
    private String useYn;

    public static CodeGroup create(String tenantId, CodeDto.GroupSave request) {
        CodeGroup group = new CodeGroup();
        group.tenantId = tenantId;
        group.groupCode = request.groupCode();
        group.update(request);
        return group;
    }

    /** 그룹코드는 바꾸지 않는다 (코드들이 그룹코드로 연결되어 있으므로) */
    public void update(CodeDto.GroupSave request) {
        this.groupName = request.groupName();
        this.description = request.description();
        this.useYn = request.useYn();
    }
}
