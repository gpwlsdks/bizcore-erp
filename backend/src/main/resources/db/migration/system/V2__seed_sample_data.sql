-- 샘플 고객사 및 공통코드

insert into sys_tenant (tenant_id, tenant_name, created_by)
values ('DEFAULT', '샘플 주식회사', 'system');

insert into sys_code_group (tenant_id, group_code, group_name, description, created_by) values
    ('DEFAULT', 'UNIT',      '단위',     '품목 수량 단위', 'system'),
    ('DEFAULT', 'ITEM_TYPE', '품목구분', '원자재/반제품/제품/상품', 'system');

insert into sys_code (tenant_id, group_code, code, code_name, sort_order, created_by) values
    ('DEFAULT', 'UNIT',      'EA',  '개',     1, 'system'),
    ('DEFAULT', 'UNIT',      'BOX', '박스',   2, 'system'),
    ('DEFAULT', 'UNIT',      'KG',  '킬로그램', 3, 'system'),
    ('DEFAULT', 'ITEM_TYPE', 'RAW', '원자재', 1, 'system'),
    ('DEFAULT', 'ITEM_TYPE', 'SEMI', '반제품', 2, 'system'),
    ('DEFAULT', 'ITEM_TYPE', 'FG',  '제품',   3, 'system'),
    ('DEFAULT', 'ITEM_TYPE', 'MER', '상품',   4, 'system');
