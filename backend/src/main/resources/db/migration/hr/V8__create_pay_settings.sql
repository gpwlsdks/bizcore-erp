-- =========================================================
-- 급여 설정: 기본 설정, 계정과목, 전표처리, 지급·공제 항목
-- 화면: 시스템관리 > 업무관리 > 급여관리
-- 프로그램 계산 로직이 값마다 다르게 동작하는 선택지는 check 제약으로 값을 고정한다.
-- 사용자가 늘리는 목록(소득 종류 등)은 공통코드로 관리한다.
-- =========================================================

-- 1. 급여 기본 설정 (고객사당 1행)
create table pay_setting (
    tenant_id              varchar(20)  primary key references sys_tenant (tenant_id),
    pay_month_type         varchar(10)  not null default 'CURRENT',
    pay_day                integer,
    pay_day_last_yn        varchar(1)   not null default 'Y',
    holiday_rule           varchar(10)  not null default 'BEFORE',
    insurance_basis        varchar(20)  not null default 'REPORTED_MONTHLY',
    tax_reduction_timing   varchar(10)  not null default 'MONTHLY',
    emp_insurance_basis    varchar(20)  not null default 'TAXABLE_TOTAL',
    ceo_emp_insurance_yn   varchar(1)   not null default 'N',
    durunuri_yn            varchar(1)   not null default 'N',
    severance_calc_method  varchar(10)  not null default 'DAILY',
    created_at             timestamp    not null default now(),
    created_by             varchar(50),
    updated_at             timestamp,
    updated_by             varchar(50),
    constraint ck_pay_setting_month   check (pay_month_type in ('CURRENT', 'NEXT')),
    constraint ck_pay_setting_day     check (pay_day between 1 and 31),
    constraint ck_pay_setting_last    check (pay_day_last_yn in ('Y', 'N')),
    constraint ck_pay_setting_day_set check (pay_day_last_yn = 'Y' or pay_day is not null),
    constraint ck_pay_setting_holiday check (holiday_rule in ('BEFORE', 'AFTER', 'NONE')),
    constraint ck_pay_setting_ins     check (insurance_basis in ('REPORTED_MONTHLY')),
    constraint ck_pay_setting_tax     check (tax_reduction_timing in ('MONTHLY', 'YEAR_END')),
    constraint ck_pay_setting_emp_ins check (emp_insurance_basis in ('TAXABLE_TOTAL', 'REPORTED_MONTHLY')),
    constraint ck_pay_setting_ceo     check (ceo_emp_insurance_yn in ('Y', 'N')),
    constraint ck_pay_setting_durunuri check (durunuri_yn in ('Y', 'N')),
    constraint ck_pay_setting_sev     check (severance_calc_method in ('DAILY', 'MONTHLY'))
);

comment on table pay_setting is '급여 기본 설정 (고객사당 1행)';
comment on column pay_setting.tenant_id is '고객사 ID';
comment on column pay_setting.pay_month_type is '급여 지급월 (CURRENT 당월 / NEXT 익월)';
comment on column pay_setting.pay_day is '급여 지급일 (1~31, 말일 지급이면 비움)';
comment on column pay_setting.pay_day_last_yn is '말일 지급 여부 (Y/N)';
comment on column pay_setting.holiday_rule is '지급일이 휴일일 때 (BEFORE 휴일 전 / AFTER 휴일 후 / NONE 그대로)';
comment on column pay_setting.insurance_basis is '사회보험료 공제기준 (REPORTED_MONTHLY 보수월액 기준)';
comment on column pay_setting.tax_reduction_timing is '소득세 감면시기 (MONTHLY 매월 급여지급 시 / YEAR_END 연말정산 시)';
comment on column pay_setting.emp_insurance_basis is '고용보험 산정기준 (TAXABLE_TOTAL 과세총액 / REPORTED_MONTHLY 월 보수액 신고)';
comment on column pay_setting.ceo_emp_insurance_yn is '대표자 고용보험 공제 여부 (Y/N)';
comment on column pay_setting.durunuri_yn is '두루누리 지원 사업장 대상 여부 (Y/N)';
comment on column pay_setting.severance_calc_method is '퇴직금 계산방법 (DAILY 일할(노동부) / MONTHLY 월할)';
comment on column pay_setting.created_at is '생성 일시';
comment on column pay_setting.created_by is '생성자';
comment on column pay_setting.updated_at is '수정 일시';
comment on column pay_setting.updated_by is '수정자';

-- 2. 급여 계정과목 설정 (소득 종류별 계정과목)
create table pay_account_map (
    id            bigserial    primary key,
    tenant_id     varchar(20)  not null references sys_tenant (tenant_id),
    account_kind  varchar(30)  not null,
    account_code  varchar(10),
    created_at    timestamp    not null default now(),
    created_by    varchar(50),
    updated_at    timestamp,
    updated_by    varchar(50),
    constraint uk_pay_account_map unique (tenant_id, account_kind)
);

comment on table pay_account_map is '급여 계정과목 설정 (전표처리 시 소득 종류별로 쓰는 계정과목)';
comment on column pay_account_map.id is '내부 식별자';
comment on column pay_account_map.tenant_id is '고객사 ID';
comment on column pay_account_map.account_kind is '소득 종류 (공통코드 PAY_ACCOUNT_KIND)';
comment on column pay_account_map.account_code is '계정과목 코드 (예: 80200, 회계 모듈의 계정과목 테이블이 생기면 FK)';
comment on column pay_account_map.created_at is '생성 일시';
comment on column pay_account_map.created_by is '생성자';
comment on column pay_account_map.updated_at is '수정 일시';
comment on column pay_account_map.updated_by is '수정자';

-- 3. 급여 전표처리 설정 (소득 구분별 집계 기준)
create table pay_voucher_setting (
    id              bigserial    primary key,
    tenant_id       varchar(20)  not null references sys_tenant (tenant_id),
    income_type     varchar(30)  not null,
    debit_group_by  varchar(10)  not null default 'ALL',
    credit_mode     varchar(10)  not null default 'BY_ITEM',
    created_at      timestamp    not null default now(),
    created_by      varchar(50),
    updated_at      timestamp,
    updated_by      varchar(50),
    constraint uk_pay_voucher_setting unique (tenant_id, income_type),
    constraint ck_pay_voucher_debit check (debit_group_by in ('ALL', 'DEPT', 'EMPLOYEE')),
    constraint ck_pay_voucher_credit check (credit_mode in ('SUM', 'BY_ITEM'))
);

comment on table pay_voucher_setting is '급여 전표처리 설정 (소득 구분별 차변·대변 집계 기준)';
comment on column pay_voucher_setting.id is '내부 식별자';
comment on column pay_voucher_setting.tenant_id is '고객사 ID';
comment on column pay_voucher_setting.income_type is '소득 구분 (공통코드 INCOME_TYPE)';
comment on column pay_voucher_setting.debit_group_by is '차변 계정과목 집계 기준 (ALL 전체 / DEPT 부서 단위 / EMPLOYEE 사원 단위)';
comment on column pay_voucher_setting.credit_mode is '대변 계정과목 집계 기준 (SUM 예수금 합산 / BY_ITEM 공제항목별 구분)';
comment on column pay_voucher_setting.created_at is '생성 일시';
comment on column pay_voucher_setting.created_by is '생성자';
comment on column pay_voucher_setting.updated_at is '수정 일시';
comment on column pay_voucher_setting.updated_by is '수정자';

-- 4. 지급·공제 항목 (급여·퇴직금)
create table pay_item (
    id                bigserial      primary key,
    tenant_id         varchar(20)    not null references sys_tenant (tenant_id),
    scope             varchar(10)    not null,
    employee_kind     varchar(10)    not null,
    item_type         varchar(10)    not null,
    item_code         varchar(30),
    item_name         varchar(50)    not null,
    tax_type          varchar(10),
    nontax_code       varchar(10),
    limit_amount      bigint,
    limit_period      varchar(10),
    calc_type         varchar(10)    not null default 'INPUT',
    calc_formula      varchar(500),
    base_yn           varchar(1)     not null default 'N',
    ordinary_wage_yn  varchar(1)     not null default 'N',
    severance_yn      varchar(1)     not null default 'N',
    use_yn            varchar(1)     not null default 'Y',
    sort_order        integer        not null default 0,
    created_at        timestamp      not null default now(),
    created_by        varchar(50),
    updated_at        timestamp,
    updated_by        varchar(50),
    constraint uk_pay_item unique (tenant_id, scope, employee_kind, item_type, item_code),
    constraint uk_pay_item_tenant_id unique (tenant_id, id),
    constraint ck_pay_item_scope  check (scope in ('SALARY', 'SEVERANCE')),
    constraint ck_pay_item_kind   check (employee_kind in ('REGULAR', 'DAILY', 'ALL')),
    constraint ck_pay_item_type   check (item_type in ('PAY', 'DEDUCT')),
    constraint ck_pay_item_tax    check (tax_type in ('TAXABLE', 'NONTAX')),
    constraint ck_pay_item_period check (limit_period in ('MONTH', 'YEAR')),
    constraint ck_pay_item_calc   check (calc_type in ('SYSTEM', 'FORMULA', 'INPUT')),
    constraint ck_pay_item_limit  check (limit_amount >= 0)
);

comment on table pay_item is '지급·공제 항목 (급여와 퇴직금, 정규직과 일용직을 함께 관리)';
comment on column pay_item.id is '내부 식별자';
comment on column pay_item.tenant_id is '고객사 ID';
comment on column pay_item.scope is '쓰이는 곳 (SALARY 급여 / SEVERANCE 퇴직금)';
comment on column pay_item.employee_kind is '근무 구분 (REGULAR 정규직 / DAILY 일용직 / ALL 구분 없음, 퇴직금)';
comment on column pay_item.item_type is '항목 종류 (PAY 지급 / DEDUCT 공제)';
comment on column pay_item.item_code is '항목 코드 (기본 항목만. 계산 로직이 찾는 키, 사용자가 추가한 항목은 비움)';
comment on column pay_item.item_name is '항목명';
comment on column pay_item.tax_type is '과세 구분 (TAXABLE 과세 / NONTAX 비과세, 공제항목은 비움)';
comment on column pay_item.nontax_code is '비과세 코드 (국세청 코드, 예: P01 식대)';
comment on column pay_item.limit_amount is '비과세 한도 금액';
comment on column pay_item.limit_period is '한도 기간 (MONTH 월 / YEAR 연)';
comment on column pay_item.calc_type is '계산 방식 (SYSTEM 법정 자동계산 / FORMULA 산출식 / INPUT 매달 입력)';
comment on column pay_item.calc_formula is '산출 방법 (계산식 또는 설명)';
comment on column pay_item.base_yn is '기본 항목 여부 (Y 면 삭제 불가, 이름·과세 구분 변경 불가)';
comment on column pay_item.ordinary_wage_yn is '통상임금 포함 여부 (Y/N)';
comment on column pay_item.severance_yn is '퇴직금 평균임금 포함 여부 (Y/N)';
comment on column pay_item.use_yn is '사용 여부 (Y/N)';
comment on column pay_item.sort_order is '같은 구분 안에서의 정렬 순서';
comment on column pay_item.created_at is '생성 일시';
comment on column pay_item.created_by is '생성자';
comment on column pay_item.updated_at is '수정 일시';
comment on column pay_item.updated_by is '수정자';

-- 5. 공제항목별 전표 적요·거래처
create table pay_voucher_item (
    id             bigserial     primary key,
    tenant_id      varchar(20)   not null,
    income_type    varchar(30)   not null,
    pay_item_id    bigint        not null,
    summary_text   varchar(200),
    customer_code  varchar(30),
    created_at     timestamp     not null default now(),
    created_by     varchar(50),
    updated_at     timestamp,
    updated_by     varchar(50),
    constraint uk_pay_voucher_item unique (tenant_id, income_type, pay_item_id),
    constraint fk_pay_voucher_item foreign key (tenant_id, pay_item_id)
        references pay_item (tenant_id, id) on delete cascade
);

comment on table pay_voucher_item is '급여 전표처리 시 공제항목별 적요와 거래처';
comment on column pay_voucher_item.id is '내부 식별자';
comment on column pay_voucher_item.tenant_id is '고객사 ID';
comment on column pay_voucher_item.income_type is '소득 구분 (공통코드 INCOME_TYPE)';
comment on column pay_voucher_item.pay_item_id is '공제항목 (pay_item, 항목을 지우면 함께 지워짐)';
comment on column pay_voucher_item.summary_text is '적요 내용';
comment on column pay_voucher_item.customer_code is '거래처 코드 (거래처 테이블이 생기면 FK)';
comment on column pay_voucher_item.created_at is '생성 일시';
comment on column pay_voucher_item.created_by is '생성자';
comment on column pay_voucher_item.updated_at is '수정 일시';
comment on column pay_voucher_item.updated_by is '수정자';

-- =========================================================
-- 샘플 고객사 기본값
-- 새 고객사를 등록할 때도 같은 기본값을 넣어야 한다 (고객사 등록 기능에서 처리 예정)
-- =========================================================

insert into sys_code_group (tenant_id, group_code, group_name, description, created_by) values
    ('DEFAULT', 'PAY_ACCOUNT_KIND', '급여 계정과목 구분', '급여 전표처리 시 계정과목을 정하는 소득 종류', 'system'),
    ('DEFAULT', 'INCOME_TYPE',      '소득 구분',         '급여 전표처리 설정의 소득 구분', 'system')
on conflict (tenant_id, group_code) do nothing;

insert into sys_code (tenant_id, group_code, code, code_name, sort_order, created_by) values
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'EMP_SALARY',        '직원급여',     1, 'system'),
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'EXEC_SALARY',       '임원급여',     2, 'system'),
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'BONUS',             '상여',         3, 'system'),
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'BUSINESS',          '사업소득',     4, 'system'),
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'OTHER',             '기타소득',     5, 'system'),
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'INTEREST_DIVIDEND', '이자배당소득', 6, 'system'),
    ('DEFAULT', 'PAY_ACCOUNT_KIND', 'DAILY',             '일용직(급여)', 7, 'system'),
    ('DEFAULT', 'INCOME_TYPE',      'REGULAR',           '정규직',       1, 'system'),
    ('DEFAULT', 'INCOME_TYPE',      'DAILY',             '일용직',       2, 'system'),
    ('DEFAULT', 'INCOME_TYPE',      'BUSINESS',          '사업소득',     3, 'system'),
    ('DEFAULT', 'INCOME_TYPE',      'OTHER',             '기타소득',     4, 'system'),
    ('DEFAULT', 'INCOME_TYPE',      'INTEREST_DIVIDEND', '이자배당소득', 5, 'system')
on conflict (tenant_id, group_code, code) do nothing;

insert into pay_setting (tenant_id, created_by) values ('DEFAULT', 'system');

insert into pay_account_map (tenant_id, account_kind, account_code, created_by) values
    ('DEFAULT', 'EMP_SALARY',        '80200', 'system'),
    ('DEFAULT', 'EXEC_SALARY',       '80100', 'system'),
    ('DEFAULT', 'BONUS',             '80300', 'system'),
    ('DEFAULT', 'BUSINESS',          '83100', 'system'),
    ('DEFAULT', 'OTHER',             '83100', 'system'),
    ('DEFAULT', 'INTEREST_DIVIDEND', '93100', 'system'),
    ('DEFAULT', 'DAILY',             '80500', 'system');

insert into pay_voucher_setting (tenant_id, income_type, created_by) values
    ('DEFAULT', 'REGULAR', 'system'),
    ('DEFAULT', 'DAILY', 'system'),
    ('DEFAULT', 'BUSINESS', 'system'),
    ('DEFAULT', 'OTHER', 'system'),
    ('DEFAULT', 'INTEREST_DIVIDEND', 'system');

-- 기본 지급·공제 항목
insert into pay_item (tenant_id, scope, employee_kind, item_type, item_code, item_name, tax_type, nontax_code,
                      limit_amount, limit_period, calc_type, base_yn, ordinary_wage_yn, severance_yn, sort_order, created_by)
values
    -- 정규직 지급
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'BASE_PAY',     '기본급',         'TAXABLE', null,  null,   null,    'INPUT', 'Y', 'Y', 'Y', 10, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'BONUS',        '상여',           'TAXABLE', null,  null,   null,    'INPUT', 'Y', 'N', 'Y', 20, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'ANNUAL_LEAVE', '연차수당',       'TAXABLE', null,  null,   null,    'INPUT', 'Y', 'N', 'Y', 30, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'OVERTIME',     '연장근무',       'TAXABLE', null,  null,   null,    'INPUT', 'Y', 'N', 'Y', 40, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'NIGHT',        '야간근무',       'TAXABLE', null,  null,   null,    'INPUT', 'Y', 'N', 'Y', 50, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'MEAL',         '식대',           'NONTAX',  'P01', 200000, 'MONTH', 'INPUT', 'Y', 'Y', 'Y', 60, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'CAR',          '자가운전보조금', 'NONTAX',  'H03', 200000, 'MONTH', 'INPUT', 'Y', 'Y', 'Y', 70, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'PAY', 'CHILDCARE',    '보육수당',       'NONTAX',  'Q02', 200000, 'MONTH', 'INPUT', 'Y', 'Y', 'Y', 80, 'system'),
    -- 정규직 공제 (법정 자동계산)
    ('DEFAULT', 'SALARY', 'REGULAR', 'DEDUCT', 'INCOME_TAX',       '소득세',       null, null, null, null, 'SYSTEM', 'Y', 'N', 'N', 10, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'DEDUCT', 'LOCAL_TAX',        '지방소득세',   null, null, null, null, 'SYSTEM', 'Y', 'N', 'N', 20, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'DEDUCT', 'NATIONAL_PENSION', '국민연금',     null, null, null, null, 'SYSTEM', 'Y', 'N', 'N', 30, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'DEDUCT', 'HEALTH_INS',       '건강보험',     null, null, null, null, 'SYSTEM', 'Y', 'N', 'N', 40, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'DEDUCT', 'LONG_TERM_CARE',   '장기요양보험', null, null, null, null, 'SYSTEM', 'Y', 'N', 'N', 50, 'system'),
    ('DEFAULT', 'SALARY', 'REGULAR', 'DEDUCT', 'EMP_INS',          '고용보험',     null, null, null, null, 'SYSTEM', 'Y', 'N', 'N', 60, 'system'),
    -- 일용직 지급·공제
    ('DEFAULT', 'SALARY', 'DAILY', 'PAY',    'DAILY_WAGE',       '일급',       'TAXABLE', null, null, null, 'INPUT',  'Y', 'N', 'N', 10, 'system'),
    ('DEFAULT', 'SALARY', 'DAILY', 'DEDUCT', 'INCOME_TAX',       '소득세',     null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 10, 'system'),
    ('DEFAULT', 'SALARY', 'DAILY', 'DEDUCT', 'LOCAL_TAX',        '지방소득세', null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 20, 'system'),
    ('DEFAULT', 'SALARY', 'DAILY', 'DEDUCT', 'NATIONAL_PENSION', '국민연금',   null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 30, 'system'),
    ('DEFAULT', 'SALARY', 'DAILY', 'DEDUCT', 'HEALTH_INS',       '건강보험',   null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 40, 'system'),
    ('DEFAULT', 'SALARY', 'DAILY', 'DEDUCT', 'EMP_INS',          '고용보험',   null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 50, 'system'),
    -- 퇴직금 지급·공제
    ('DEFAULT', 'SEVERANCE', 'ALL', 'PAY',    'SEVERANCE_PAY', '퇴직급여',   'TAXABLE', null, null, null, 'SYSTEM', 'Y', 'N', 'N', 10, 'system'),
    ('DEFAULT', 'SEVERANCE', 'ALL', 'DEDUCT', 'INCOME_TAX',    '소득세',     null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 10, 'system'),
    ('DEFAULT', 'SEVERANCE', 'ALL', 'DEDUCT', 'LOCAL_TAX',     '지방소득세', null,      null, null, null, 'SYSTEM', 'Y', 'N', 'N', 20, 'system');

-- 공제항목별 전표 적요 기본값 (정규직·일용직은 각자의 공제항목, 그 외 소득은 소득세·지방소득세)
insert into pay_voucher_item (tenant_id, income_type, pay_item_id, summary_text, created_by)
select i.tenant_id, t.income_type, i.id, '급여지급 시 ' || i.item_name || ' 예수금', 'system'
  from pay_item i
  join (values ('REGULAR', 'REGULAR'), ('DAILY', 'DAILY'),
               ('BUSINESS', 'REGULAR'), ('OTHER', 'REGULAR'), ('INTEREST_DIVIDEND', 'REGULAR'))
       as t (income_type, employee_kind)
    on i.employee_kind = t.employee_kind
 where i.tenant_id = 'DEFAULT'
   and i.scope = 'SALARY'
   and i.item_type = 'DEDUCT'
   and (t.income_type in ('REGULAR', 'DAILY') or i.item_code in ('INCOME_TAX', 'LOCAL_TAX'));

-- 메뉴: 시스템관리 > 업무관리 > 급여관리
insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order, created_by)
values ('DEFAULT', 'SYS_BIZ', 'SYSTEM', '업무관리', null, 30, 'system')
on conflict (tenant_id, menu_code) do nothing;

insert into sys_menu (tenant_id, menu_code, parent_menu_code, menu_name, menu_path, sort_order, inquiry_yn, save_yn, created_by)
values ('DEFAULT', 'SYS_PAY', 'SYS_BIZ', '급여관리', '/system/pay-settings', 10, 'Y', 'Y', 'system')
on conflict (tenant_id, menu_code) do nothing;
