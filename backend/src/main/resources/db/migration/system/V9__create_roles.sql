-- =========================================================
-- 권한: 역할, 사용자별 역할, 역할별 메뉴 권한
-- 사용자가 메뉴에서 할 수 있는 일 = 메뉴에 있는 기능(sys_menu) ∩ 역할에 허용된 기능(sys_role_menu)
-- 관리자 역할(admin_yn = Y)은 메뉴별 설정 없이 모든 메뉴를 쓴다.
-- =========================================================

alter table sys_user
    add column must_change_password_yn varchar(1) not null default 'N';

comment on column sys_user.must_change_password_yn is '다음 로그인 때 비밀번호를 바꿔야 하는지 (Y/N, 관리자가 만들거나 초기화한 계정은 Y)';

alter table sys_user
    add constraint uk_sys_user_tenant_id unique (tenant_id, id);

create table sys_role (
    id           bigserial    primary key,
    tenant_id    varchar(20)  not null references sys_tenant (tenant_id),
    role_code    varchar(30)  not null,
    role_name    varchar(100) not null,
    description  varchar(500),
    admin_yn     varchar(1)   not null default 'N',
    use_yn       varchar(1)   not null default 'Y',
    sort_order   integer      not null default 0,
    created_at   timestamp    not null default now(),
    created_by   varchar(50),
    updated_at   timestamp,
    updated_by   varchar(50),
    constraint uk_sys_role unique (tenant_id, role_code),
    constraint uk_sys_role_tenant_id unique (tenant_id, id),
    constraint ck_sys_role_admin check (admin_yn in ('Y', 'N')),
    constraint ck_sys_role_use check (use_yn in ('Y', 'N'))
);

comment on table sys_role is '역할 (메뉴 권한의 묶음)';
comment on column sys_role.id is '내부 식별자';
comment on column sys_role.tenant_id is '고객사 ID';
comment on column sys_role.role_code is '역할 코드 (고객사 내 유일)';
comment on column sys_role.role_name is '역할명';
comment on column sys_role.description is '설명';
comment on column sys_role.admin_yn is '관리자 역할 여부 (Y 면 모든 메뉴 사용, 삭제·중지 불가)';
comment on column sys_role.use_yn is '사용 여부 (Y/N)';
comment on column sys_role.sort_order is '정렬 순서';
comment on column sys_role.created_at is '생성 일시';
comment on column sys_role.created_by is '생성자';
comment on column sys_role.updated_at is '수정 일시';
comment on column sys_role.updated_by is '수정자';

create table sys_user_role (
    id          bigserial   primary key,
    tenant_id   varchar(20) not null,
    user_id     bigint      not null,
    role_id     bigint      not null,
    created_at  timestamp   not null default now(),
    created_by  varchar(50),
    updated_at  timestamp,
    updated_by  varchar(50),
    constraint uk_sys_user_role unique (tenant_id, user_id, role_id),
    constraint fk_sys_user_role_user foreign key (tenant_id, user_id)
        references sys_user (tenant_id, id) on delete cascade,
    constraint fk_sys_user_role_role foreign key (tenant_id, role_id)
        references sys_role (tenant_id, id)
);

create index ix_sys_user_role_role on sys_user_role (tenant_id, role_id);

comment on table sys_user_role is '사용자별 역할';
comment on column sys_user_role.id is '내부 식별자';
comment on column sys_user_role.tenant_id is '고객사 ID';
comment on column sys_user_role.user_id is '사용자';
comment on column sys_user_role.role_id is '역할';
comment on column sys_user_role.created_at is '생성 일시';
comment on column sys_user_role.created_by is '생성자';
comment on column sys_user_role.updated_at is '수정 일시';
comment on column sys_user_role.updated_by is '수정자';

create table sys_role_menu (
    id           bigserial   primary key,
    tenant_id    varchar(20) not null,
    role_id      bigint      not null,
    menu_code    varchar(30) not null,
    inquiry_yn   varchar(1)  not null default 'N',
    save_yn      varchar(1)  not null default 'N',
    excel_yn     varchar(1)  not null default 'N',
    print_yn     varchar(1)  not null default 'N',
    charge_yn    varchar(1)  not null default 'N',
    approval_yn  varchar(1)  not null default 'N',
    privacy_yn   varchar(1)  not null default 'N',
    created_at   timestamp   not null default now(),
    created_by   varchar(50),
    updated_at   timestamp,
    updated_by   varchar(50),
    constraint uk_sys_role_menu unique (tenant_id, role_id, menu_code),
    constraint fk_sys_role_menu_role foreign key (tenant_id, role_id)
        references sys_role (tenant_id, id) on delete cascade,
    constraint fk_sys_role_menu_menu foreign key (tenant_id, menu_code)
        references sys_menu (tenant_id, menu_code)
);

comment on table sys_role_menu is '역할별 메뉴 권한 (메뉴에 있는 기능 안에서만 효력이 있다)';
comment on column sys_role_menu.id is '내부 식별자';
comment on column sys_role_menu.tenant_id is '고객사 ID';
comment on column sys_role_menu.role_id is '역할';
comment on column sys_role_menu.menu_code is '메뉴코드';
comment on column sys_role_menu.inquiry_yn is '조회 허용 (Y/N, N 이면 사이드바에도 나오지 않음)';
comment on column sys_role_menu.save_yn is '저장 허용 (Y/N)';
comment on column sys_role_menu.excel_yn is '엑셀 허용 (Y/N)';
comment on column sys_role_menu.print_yn is '출력 허용 (Y/N)';
comment on column sys_role_menu.charge_yn is '담당 허용 (Y/N)';
comment on column sys_role_menu.approval_yn is '결재 허용 (Y/N)';
comment on column sys_role_menu.privacy_yn is '개인정보 허용 (Y/N)';
comment on column sys_role_menu.created_at is '생성 일시';
comment on column sys_role_menu.created_by is '생성자';
comment on column sys_role_menu.updated_at is '수정 일시';
comment on column sys_role_menu.updated_by is '수정자';

-- 샘플 고객사 기본 역할
insert into sys_role (tenant_id, role_code, role_name, description, admin_yn, sort_order, created_by) values
    ('DEFAULT', 'ADMIN', '관리자',      '모든 메뉴를 사용합니다.', 'Y', 10, 'system'),
    ('DEFAULT', 'USER',  '일반 사용자', '업무 메뉴 조회만 가능한 기본 역할입니다.', 'N', 20, 'system');

insert into sys_role_menu (tenant_id, role_id, menu_code, inquiry_yn, created_by)
select r.tenant_id, r.id, m.menu_code, 'Y', 'system'
  from sys_role r
  join sys_menu m on m.tenant_id = r.tenant_id
 where r.tenant_id = 'DEFAULT'
   and r.role_code = 'USER'
   and m.menu_code in ('ACC_VOUCHER', 'HR_EMPLOYEE', 'PUR_ORDER', 'INV_STOCK');

-- 이미 만들어진 로컬 관리자 계정에 관리자 역할 부여
insert into sys_user_role (tenant_id, user_id, role_id, created_by)
select u.tenant_id, u.id, r.id, 'system'
  from sys_user u
  join sys_role r on r.tenant_id = u.tenant_id and r.role_code = 'ADMIN'
 where u.tenant_id = 'DEFAULT'
   and u.login_id = 'admin';

-- 메뉴: 시스템관리 > 사용자관리, 권한관리
insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order, save_yn, excel_yn, created_by) values
    ('DEFAULT', 'SYS_USER', 'SYSTEM', '사용자관리', '/system/users', 40, 'Y', 'Y', 'system'),
    ('DEFAULT', 'SYS_ROLE', 'SYSTEM', '권한관리',   '/system/roles', 50, 'Y', 'N', 'system')
on conflict (tenant_id, menu_code) do nothing;
