-- =========================================================
-- 시스템 공통 테이블
-- 규칙: 업무 테이블은 모두 tenant_id 를 가진다 (고객사 단위 데이터 분리)
--       감사 컬럼 created_at / created_by / updated_at / updated_by 공통
-- =========================================================

create table sys_tenant (
    tenant_id    varchar(20)  primary key,
    tenant_name  varchar(100) not null,
    biz_reg_no   varchar(20),
    use_yn       varchar(1)   not null default 'Y',
    created_at   timestamp    not null default now(),
    created_by   varchar(50),
    updated_at   timestamp,
    updated_by   varchar(50)
);
comment on table sys_tenant is '고객사(테넌트)';

create table sys_code_group (
    id           bigserial    primary key,
    tenant_id    varchar(20)  not null references sys_tenant (tenant_id),
    group_code   varchar(30)  not null,
    group_name   varchar(100) not null,
    description  varchar(500),
    use_yn       varchar(1)   not null default 'Y',
    created_at   timestamp    not null default now(),
    created_by   varchar(50),
    updated_at   timestamp,
    updated_by   varchar(50),
    constraint uk_sys_code_group unique (tenant_id, group_code)
);
comment on table sys_code_group is '공통코드 그룹';

create table sys_code (
    id           bigserial    primary key,
    tenant_id    varchar(20)  not null,
    group_code   varchar(30)  not null,
    code         varchar(30)  not null,
    code_name    varchar(100) not null,
    sort_order   integer      not null default 0,
    use_yn       varchar(1)   not null default 'Y',
    created_at   timestamp    not null default now(),
    created_by   varchar(50),
    updated_at   timestamp,
    updated_by   varchar(50),
    constraint uk_sys_code unique (tenant_id, group_code, code),
    constraint fk_sys_code_group foreign key (tenant_id, group_code)
        references sys_code_group (tenant_id, group_code)
);
comment on table sys_code is '공통코드 상세';
