-- =========================================================
-- 시스템: 사용자 계정, 메뉴
-- 사용자 계정은 사원과 별개로 관리하고, 사원이면 사번으로 연결한다
--   (관리자, 외부 협력사 등 사원이 아닌 계정은 사번 없이 만든다)
--   퇴사해도 FK 로는 막히지 않으므로 퇴사 처리 시 계정 use_yn 을 N 으로 바꾼다
-- 메뉴는 고객사별로 관리해 고객사마다 쓰는 메뉴를 켜고 끌 수 있게 한다
-- =========================================================

create table sys_user (
    id                   bigserial    primary key,
    tenant_id            varchar(20)  not null references sys_tenant (tenant_id),
    login_id             varchar(50)  not null,
    password_hash        varchar(255) not null,
    user_name            varchar(50)  not null,
    emp_no               varchar(20),
    email                varchar(254),
    mobile_no            varchar(20),
    use_yn               varchar(1)   not null default 'Y',
    login_fail_count     integer      not null default 0,
    locked_at            timestamp,
    last_login_at        timestamp,
    password_changed_at  timestamp,
    created_at           timestamp    not null default now(),
    created_by           varchar(50),
    updated_at           timestamp,
    updated_by           varchar(50),
    constraint uk_sys_user unique (tenant_id, login_id),
    constraint fk_sys_user_employee foreign key (tenant_id, emp_no)
        references hr_employee (tenant_id, emp_no) on update cascade
);

-- 사원 한 명당 계정 하나 (사번 없는 계정은 제한 없음)
create unique index uk_sys_user_emp_no on sys_user (tenant_id, emp_no) where emp_no is not null;

comment on table sys_user is '사용자 계정 (사원과 별개)';
comment on column sys_user.id is '내부 식별자';
comment on column sys_user.tenant_id is '고객사 ID';
comment on column sys_user.login_id is '로그인 ID (고객사 내 유일)';
comment on column sys_user.password_hash is '비밀번호 해시 (BCrypt 등, 평문 저장 금지)';
comment on column sys_user.user_name is '사용자명';
comment on column sys_user.emp_no is '연결된 사원의 사번 (사원이 아닌 계정은 null, 사번이 바뀌면 자동 반영)';
comment on column sys_user.email is '이메일';
comment on column sys_user.mobile_no is '휴대폰번호';
comment on column sys_user.use_yn is '사용 여부 (Y/N, N 이면 로그인 불가)';
comment on column sys_user.login_fail_count is '연속 로그인 실패 횟수 (성공 시 0으로 초기화)';
comment on column sys_user.locked_at is '계정 잠금 일시 (값이 있으면 잠김)';
comment on column sys_user.last_login_at is '마지막 로그인 일시';
comment on column sys_user.password_changed_at is '비밀번호 변경 일시';
comment on column sys_user.created_at is '생성 일시';
comment on column sys_user.created_by is '생성자';
comment on column sys_user.updated_at is '수정 일시';
comment on column sys_user.updated_by is '수정자';

create table sys_menu (
    id                bigserial    primary key,
    tenant_id         varchar(20)  not null references sys_tenant (tenant_id),
    menu_code         varchar(30)  not null,
    parent_menu_code  varchar(30),
    menu_name         varchar(100) not null,
    menu_path         varchar(200),
    sort_order        integer      not null default 0,
    use_yn            varchar(1)   not null default 'Y',
    created_at        timestamp    not null default now(),
    created_by        varchar(50),
    updated_at        timestamp,
    updated_by        varchar(50),
    constraint uk_sys_menu unique (tenant_id, menu_code),
    constraint fk_sys_menu_parent foreign key (tenant_id, parent_menu_code)
        references sys_menu (tenant_id, menu_code),
    constraint ck_sys_menu_path check (menu_path like '/%')
);

comment on table sys_menu is '메뉴 (사이드바 구성)';
comment on column sys_menu.id is '내부 식별자';
comment on column sys_menu.tenant_id is '고객사 ID';
comment on column sys_menu.menu_code is '메뉴코드 (고객사 내 유일)';
comment on column sys_menu.parent_menu_code is '상위 메뉴코드 (최상위는 null)';
comment on column sys_menu.menu_name is '메뉴명';
comment on column sys_menu.menu_path is '화면 경로 (예: /system/codes, 하위 메뉴만 묶는 그룹은 null)';
comment on column sys_menu.sort_order is '같은 상위 메뉴 안에서의 정렬 순서';
comment on column sys_menu.use_yn is '사용 여부 (Y/N, N 이면 하위 메뉴까지 사이드바에서 숨김)';
comment on column sys_menu.created_at is '생성 일시';
comment on column sys_menu.created_by is '생성자';
comment on column sys_menu.updated_at is '수정 일시';
comment on column sys_menu.updated_by is '수정자';

-- 샘플 고객사의 기본 메뉴 (기존 사이드바와 동일)
insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order, created_by) values
    ('DEFAULT', 'SYSTEM',      null,         '시스템관리', null,                   10, 'system'),
    ('DEFAULT', 'ACCOUNTING',  null,         '회계',       null,                   20, 'system'),
    ('DEFAULT', 'HR',          null,         '인사/급여',  null,                   30, 'system'),
    ('DEFAULT', 'PURCHASE',    null,         '구매',       null,                   40, 'system'),
    ('DEFAULT', 'INVENTORY',   null,         '재고',       null,                   50, 'system'),
    ('DEFAULT', 'SYS_CODE',    'SYSTEM',     '공통코드',   '/system/codes',        10, 'system'),
    ('DEFAULT', 'ACC_VOUCHER', 'ACCOUNTING', '전표입력',   '/accounting/vouchers', 10, 'system'),
    ('DEFAULT', 'HR_EMPLOYEE', 'HR',         '사원관리',   '/hr/employees',        10, 'system'),
    ('DEFAULT', 'PUR_ORDER',   'PURCHASE',   '발주관리',   '/purchase/orders',     10, 'system'),
    ('DEFAULT', 'INV_STOCK',   'INVENTORY',  '재고현황',   '/inventory/stocks',    10, 'system');
