-- =========================================================
-- 인사: 부서, 사원, 사원 상세, 부양가족
-- 규칙: 드롭다운 값은 sys_code 로 관리하고 서비스 코드에서 검증한다
--       주민등록번호, 계좌번호는 애플리케이션에서 암호화해 저장한다 (키는 DB 밖에 보관)
-- =========================================================

create table hr_department (
    id                bigserial    primary key,
    tenant_id         varchar(20)  not null references sys_tenant (tenant_id),
    dept_code         varchar(20)  not null,
    dept_name         varchar(100) not null,
    parent_dept_code  varchar(20),
    sort_order        integer      not null default 0,
    use_yn            varchar(1)   not null default 'Y',
    created_at        timestamp    not null default now(),
    created_by        varchar(50),
    updated_at        timestamp,
    updated_by        varchar(50),
    constraint uk_hr_department unique (tenant_id, dept_code),
    constraint fk_hr_department_parent foreign key (tenant_id, parent_dept_code)
        references hr_department (tenant_id, dept_code)
);

comment on table hr_department is '부서';
comment on column hr_department.id is '내부 식별자';
comment on column hr_department.tenant_id is '고객사 ID';
comment on column hr_department.dept_code is '부서코드';
comment on column hr_department.dept_name is '부서명';
comment on column hr_department.parent_dept_code is '상위 부서코드';
comment on column hr_department.sort_order is '정렬 순서';
comment on column hr_department.use_yn is '사용 여부 (Y/N)';
comment on column hr_department.created_at is '생성 일시';
comment on column hr_department.created_by is '생성자';
comment on column hr_department.updated_at is '수정 일시';
comment on column hr_department.updated_by is '수정자';

create table hr_employee (
    id                     bigserial    primary key,
    tenant_id              varchar(20)  not null references sys_tenant (tenant_id),
    emp_no                 varchar(20)  not null,
    emp_name               varchar(50)  not null,
    employment_type        varchar(20)  not null,
    foreigner_type         varchar(20)  not null,
    flat_tax_yn            varchar(1)   not null default 'N',
    residence_type         varchar(20)  not null,
    residence_detail_code  varchar(20),
    nationality_code       varchar(2)   not null,
    rrn_enc                text         not null,
    rrn_hash               varchar(64)  not null,
    rrn_masked             varchar(14)  not null,
    hire_date              date         not null,
    resign_date            date,
    household_head_yn      varchar(1),
    homeless_yn            varchar(1),
    dept_code              varchar(20),
    position_code          varchar(20),
    duty_code              varchar(20),
    zip_code               varchar(10),
    address                varchar(200),
    address_detail         varchar(200),
    email                  varchar(254),
    mobile_no              varchar(20),
    created_at             timestamp    not null default now(),
    created_by             varchar(50),
    updated_at             timestamp,
    updated_by             varchar(50),
    constraint uk_hr_employee unique (tenant_id, emp_no),
    constraint uk_hr_employee_tenant_id unique (tenant_id, id),
    constraint fk_hr_employee_dept foreign key (tenant_id, dept_code)
        references hr_department (tenant_id, dept_code)
);

create index ix_hr_employee_rrn_hash on hr_employee (tenant_id, rrn_hash);
create index ix_hr_employee_dept on hr_employee (tenant_id, dept_code);

comment on table hr_employee is '사원 (사원 등록 화면의 기본정보 탭)';
comment on column hr_employee.id is '내부 식별자';
comment on column hr_employee.tenant_id is '고객사 ID';
comment on column hr_employee.emp_no is '사원번호 (고객사 내 유일)';
comment on column hr_employee.emp_name is '사원명';
comment on column hr_employee.employment_type is '근무유형 (정규직/계약직, 공통코드)';
comment on column hr_employee.foreigner_type is '내/외국인 (공통코드)';
comment on column hr_employee.flat_tax_yn is '단일세율 적용 여부 (Y/N)';
comment on column hr_employee.residence_type is '국내거주여부 (공통코드)';
comment on column hr_employee.residence_detail_code is '국내거주여부 옆 선택값 (임시 컬럼, 의미 확인 필요)';
comment on column hr_employee.nationality_code is '국적 코드 (예: KR)';
comment on column hr_employee.rrn_enc is '주민등록번호 암호문';
comment on column hr_employee.rrn_hash is '주민등록번호 HMAC 해시 (중복 확인용, 재입사가 있어 유니크 아님)';
comment on column hr_employee.rrn_masked is '주민등록번호 마스킹 값 (목록 표시용, 예: 870430-2******)';
comment on column hr_employee.hire_date is '입사일';
comment on column hr_employee.resign_date is '퇴사일 (값이 있으면 퇴사자)';
comment on column hr_employee.household_head_yn is '세대주 여부 (Y/N, 미선택 시 null)';
comment on column hr_employee.homeless_yn is '무주택자 여부 (Y/N, 미선택 시 null)';
comment on column hr_employee.dept_code is '부서코드';
comment on column hr_employee.position_code is '직급 (공통코드)';
comment on column hr_employee.duty_code is '직책 (공통코드)';
comment on column hr_employee.zip_code is '우편번호';
comment on column hr_employee.address is '기본주소';
comment on column hr_employee.address_detail is '상세주소';
comment on column hr_employee.email is '이메일';
comment on column hr_employee.mobile_no is '휴대폰번호';
comment on column hr_employee.created_at is '생성 일시';
comment on column hr_employee.created_by is '생성자';
comment on column hr_employee.updated_at is '수정 일시';
comment on column hr_employee.updated_by is '수정자';

create table hr_employee_detail (
    employee_id            bigint       primary key,
    tenant_id              varchar(20)  not null,
    pay_type               varchar(20),
    pay_basis              varchar(20),
    staff_type             varchar(20),
    bank_code              varchar(20),
    account_holder         varchar(50),
    account_no_enc         text,
    emp_insurance_yn       varchar(1)   not null default 'Y',
    simple_tax_rate        smallint     not null default 100,
    tax_reduction_code     varchar(20),
    tax_reduction_rate     numeric(5,2),
    tax_reduction_from     date,
    tax_reduction_to       date,
    durunuri_pension_code  varchar(20),
    durunuri_emp_ins_code  varchar(20),
    durunuri_from          date,
    durunuri_to            date,
    memo                   text,
    created_at             timestamp    not null default now(),
    created_by             varchar(50),
    updated_at             timestamp,
    updated_by             varchar(50),
    constraint fk_hr_employee_detail foreign key (tenant_id, employee_id)
        references hr_employee (tenant_id, id)
);

comment on table hr_employee_detail is '사원 상세 (사원 등록 화면의 상세정보 탭, 사원과 1:1)';
comment on column hr_employee_detail.employee_id is '사원 내부 식별자';
comment on column hr_employee_detail.tenant_id is '고객사 ID';
comment on column hr_employee_detail.pay_type is '급여형태 (공통코드)';
comment on column hr_employee_detail.pay_basis is '급여형태 옆 월 기준 값 (임시 컬럼, 의미 확인 필요)';
comment on column hr_employee_detail.staff_type is '직원구분 (공통코드)';
comment on column hr_employee_detail.bank_code is '은행 (공통코드)';
comment on column hr_employee_detail.account_holder is '예금주명';
comment on column hr_employee_detail.account_no_enc is '계좌번호 암호문';
comment on column hr_employee_detail.emp_insurance_yn is '고용보험 대상 여부 (Y/N)';
comment on column hr_employee_detail.simple_tax_rate is '간이세액 비율 (%)';
comment on column hr_employee_detail.tax_reduction_code is '감면코드';
comment on column hr_employee_detail.tax_reduction_rate is '감면율 (%)';
comment on column hr_employee_detail.tax_reduction_from is '감면 시작일';
comment on column hr_employee_detail.tax_reduction_to is '감면 종료일';
comment on column hr_employee_detail.durunuri_pension_code is '두루누리 국민연금 (공통코드)';
comment on column hr_employee_detail.durunuri_emp_ins_code is '두루누리 고용보험 (공통코드)';
comment on column hr_employee_detail.durunuri_from is '두루누리 적용 시작일';
comment on column hr_employee_detail.durunuri_to is '두루누리 적용 종료일';
comment on column hr_employee_detail.memo is '메모';
comment on column hr_employee_detail.created_at is '생성 일시';
comment on column hr_employee_detail.created_by is '생성자';
comment on column hr_employee_detail.updated_at is '수정 일시';
comment on column hr_employee_detail.updated_by is '수정자';

create table hr_employee_family (
    id                     bigserial    primary key,
    tenant_id              varchar(20)  not null,
    employee_id            bigint       not null,
    relation_code          varchar(20)  not null,
    family_name            varchar(50)  not null,
    rrn_enc                text         not null,
    rrn_masked             varchar(14)  not null,
    basic_deduction_code   varchar(20),
    woman_yn               varchar(1)   not null default 'N',
    single_parent_yn       varchar(1)   not null default 'N',
    senior_yn              varchar(1)   not null default 'N',
    disability_code        varchar(20),
    child_yn               varchar(1)   not null default 'N',
    created_at             timestamp    not null default now(),
    created_by             varchar(50),
    updated_at             timestamp,
    updated_by             varchar(50),
    constraint fk_hr_employee_family foreign key (tenant_id, employee_id)
        references hr_employee (tenant_id, id)
);

create index ix_hr_employee_family on hr_employee_family (tenant_id, employee_id);
create unique index uk_hr_employee_family_self
    on hr_employee_family (tenant_id, employee_id) where relation_code = 'SELF';

comment on table hr_employee_family is '부양가족 (사원 등록 화면의 부양가족 탭, 본인 행 포함)';
comment on column hr_employee_family.id is '내부 식별자';
comment on column hr_employee_family.tenant_id is '고객사 ID';
comment on column hr_employee_family.employee_id is '사원 내부 식별자';
comment on column hr_employee_family.relation_code is '관계 (본인은 SELF, 공통코드)';
comment on column hr_employee_family.family_name is '성명';
comment on column hr_employee_family.rrn_enc is '주민등록번호 암호문';
comment on column hr_employee_family.rrn_masked is '주민등록번호 마스킹 값 (표시용)';
comment on column hr_employee_family.basic_deduction_code is '기본공제 (공통코드)';
comment on column hr_employee_family.woman_yn is '부녀자 공제 여부 (Y/N)';
comment on column hr_employee_family.single_parent_yn is '한부모 공제 여부 (Y/N)';
comment on column hr_employee_family.senior_yn is '경로우대 공제 여부 (Y/N)';
comment on column hr_employee_family.disability_code is '장애인 구분 (공통코드, 해당 없으면 null)';
comment on column hr_employee_family.child_yn is '자녀 공제 여부 (Y/N)';
comment on column hr_employee_family.created_at is '생성 일시';
comment on column hr_employee_family.created_by is '생성자';
comment on column hr_employee_family.updated_at is '수정 일시';
comment on column hr_employee_family.updated_by is '수정자';
