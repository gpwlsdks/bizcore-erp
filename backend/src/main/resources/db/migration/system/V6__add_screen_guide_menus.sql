-- =========================================================
-- 화면 가이드 메뉴: 화면 배치 유형별 견본 화면 8개
-- 새 화면을 만들 때 가장 비슷한 견본을 복사해서 시작한다.
-- 상위 메뉴 TEMP 는 로컬 DB 에 화면으로 먼저 만들어 두었으므로, 없을 때만 만든다.
-- =========================================================

insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order, created_by)
values ('DEFAULT', 'TEMP', null, '화면 가이드', null, 60, 'system')
on conflict (tenant_id, menu_code) do nothing;

insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order,
                      inquiry_yn, save_yn, excel_yn, remark, created_by)
values
    ('DEFAULT', 'TEMP_V2',     'TEMP', '상하 2그리드',     '/guide/vertical-2',       10, 'Y', 'N', 'Y', '목록 → 상세 목록', 'system'),
    ('DEFAULT', 'TEMP_V3',     'TEMP', '상하 3그리드',     '/guide/vertical-3',       20, 'Y', 'N', 'Y', '목록 → 상세 → 이력', 'system'),
    ('DEFAULT', 'TEMP_H2',     'TEMP', '좌우 2그리드',     '/guide/horizontal-2',     30, 'Y', 'N', 'Y', '기준 목록 → 관련 목록', 'system'),
    ('DEFAULT', 'TEMP_H3',     'TEMP', '좌우 3그리드',     '/guide/horizontal-3',     40, 'Y', 'N', 'Y', '기준 → 목록 → 상세', 'system'),
    ('DEFAULT', 'TEMP_FORM_R', 'TEMP', '1그리드 + 우측 폼', '/guide/grid-form-right',  50, 'Y', 'Y', 'Y', '목록 + 선택한 행 수정', 'system'),
    ('DEFAULT', 'TEMP_FORM_B', 'TEMP', '1그리드 + 하단 폼', '/guide/grid-form-bottom', 60, 'Y', 'Y', 'Y', '목록 + 선택한 행 수정', 'system'),
    ('DEFAULT', 'TEMP_TABS',   'TEMP', '탭',               '/guide/tabs',             70, 'Y', 'N', 'Y', '같은 조건으로 여러 관점 보기', 'system'),
    ('DEFAULT', 'TEMP_TABS_R', 'TEMP', '1그리드 + 우측 탭', '/guide/grid-tabs-right',  80, 'Y', 'Y', 'Y', '목록 + 선택한 행의 여러 정보', 'system')
on conflict (tenant_id, menu_code) do nothing;
