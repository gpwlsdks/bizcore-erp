-- =========================================================
-- 메뉴별 기능 사용 여부, 비고, 옵션 컬럼 추가 + 메뉴관리 메뉴 등록
-- 권한 컬럼은 "이 메뉴에 그 기능이 있는지"를 뜻한다.
-- 사용자에게 실제로 허용할지는 추후 역할별 권한 테이블에서 이 범위 안에서 정한다.
-- =========================================================

alter table sys_menu
    add column inquiry_yn   varchar(1)   not null default 'Y',
    add column save_yn      varchar(1)   not null default 'N',
    add column excel_yn     varchar(1)   not null default 'N',
    add column print_yn     varchar(1)   not null default 'N',
    add column charge_yn    varchar(1)   not null default 'N',
    add column approval_yn  varchar(1)   not null default 'N',
    add column privacy_yn   varchar(1)   not null default 'N',
    add column remark       varchar(500),
    add column opt1_yn      varchar(1)   not null default 'N',
    add column opt2_yn      varchar(1)   not null default 'N',
    add column opt3_yn      varchar(1)   not null default 'N',
    add column opt4_yn      varchar(1)   not null default 'N',
    add column opt5_yn      varchar(1)   not null default 'N';

comment on column sys_menu.inquiry_yn is '조회 권한 사용 여부 (Y/N)';
comment on column sys_menu.save_yn is '저장 권한 사용 여부 (Y/N)';
comment on column sys_menu.excel_yn is '엑셀 권한 사용 여부 (Y/N)';
comment on column sys_menu.print_yn is '출력 권한 사용 여부 (Y/N)';
comment on column sys_menu.charge_yn is '담당 권한 사용 여부 (Y/N)';
comment on column sys_menu.approval_yn is '결재 권한 사용 여부 (Y/N)';
comment on column sys_menu.privacy_yn is '개인정보 권한 사용 여부 (Y/N)';
comment on column sys_menu.remark is '비고';
comment on column sys_menu.opt1_yn is '옵션1 (Y/N, 메뉴별로 의미를 정해 사용)';
comment on column sys_menu.opt2_yn is '옵션2 (Y/N, 메뉴별로 의미를 정해 사용)';
comment on column sys_menu.opt3_yn is '옵션3 (Y/N, 메뉴별로 의미를 정해 사용)';
comment on column sys_menu.opt4_yn is '옵션4 (Y/N, 메뉴별로 의미를 정해 사용)';
comment on column sys_menu.opt5_yn is '옵션5 (Y/N, 메뉴별로 의미를 정해 사용)';

-- 메뉴관리 화면 (시스템관리 아래)
insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order, save_yn, created_by)
values ('DEFAULT', 'SYS_MENU', 'SYSTEM', '메뉴관리', '/system/menus', 20, 'Y', 'system');
