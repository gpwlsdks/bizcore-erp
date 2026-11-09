# BizCore ERP

패키지 판매를 목표로 하는 ERP 샘플 프로젝트. (`bizcore`는 코드네임)

| 영역 | 기술 |
|---|---|
| Frontend | React 18 + TypeScript + Vite 8, 그리드 Tabulator 6 (엑셀 내보내기 SheetJS) |
| Backend | Spring Boot 4.1 + Java 21 (Maven), JPA + MyBatis |
| DB | PostgreSQL 16 + Flyway |

## 폴더 구조

```
bizcore-erp/
├─ frontend/                 React 앱
│  └─ src/
│     ├─ api/client.ts       공통 fetch 래퍼 (ApiResponse 해석, 테넌트 헤더)
│     ├─ components/grid/    공통 그리드 ErpGrid (내부 구현 Tabulator)
│     ├─ layouts/            메인 레이아웃 (사이드바, 헤더, 본문)
│     ├─ modules/{업무}/      업무 모듈별 화면 + API (백엔드 module 과 1:1)
│     └─ pages/              공용 페이지
├─ backend/                  Spring Boot 앱
│  └─ src/main/
│     ├─ java/com/itconv/erp/
│     │  ├─ common/          설정, 공통 응답, 예외, 감사 컬럼, 테넌트
│     │  └─ module/          업무 모듈 (system, accounting, hr, purchase, inventory)
│     └─ resources/
│        ├─ db/migration/{업무}/   Flyway SQL (V{n}__설명.sql, 번호는 폴더가 달라도 전체에서 하나씩)
│        └─ mapper/{업무}/         MyBatis 조회 SQL (XML)
├─ docker/docker-compose.yml PostgreSQL (로컬 개발용)
└─ docs/
```

## 로컬 실행

### 사전 설치
- **JDK 21** (Spring Boot 4 는 Java 17 이상 필요)
- **Node.js 22.12** 이상 (Vite 8 요구사항)
- **PostgreSQL 16**: Docker Desktop 으로 띄우거나 직접 설치

### 1. DB
```bash
docker compose -f docker/docker-compose.yml up -d
```
Docker 없이 직접 설치했다면 DB `bizcore`, 사용자 `bizcore` / 비밀번호 `bizcore` 를 만든다.
접속 정보는 환경변수 `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` 로 바꿀 수 있다.

### 2. Backend
IntelliJ 에서 `backend/pom.xml` 을 프로젝트로 열고 `ErpApplication` 실행.
또는 Maven 이 설치되어 있다면:
```bash
cd backend
mvn spring-boot:run
```
첫 실행 시 Flyway 가 테이블 생성과 샘플 데이터 입력을 자동으로 한다.

- API 문서: http://localhost:8080/swagger-ui.html
- 헬스체크: http://localhost:8080/actuator/health

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
http://localhost:5173 접속 → 시스템관리 › 공통코드 화면에서 백엔드 연동 확인.

## 개발 규칙

- **멀티테넌시**: 한 DB 에서 `tenant_id` 컬럼으로 고객사 데이터를 분리한다.
  모든 업무 테이블에 `tenant_id` 를 두고, 조회는 반드시 `TenantContext.get()` 으로 필터링한다.
  고객사는 로그인 토큰에서만 정해진다. 요청 헤더나 파라미터로 받은 고객사 값을 쓰면 안 된다.
- **스키마 변경은 Flyway 로만** 한다. JPA 는 `ddl-auto: validate`.
  이미 배포된 마이그레이션 파일은 수정하지 말고 새 버전 파일을 추가한다.
- **공통 컬럼**: `created_at`, `created_by`, `updated_at`, `updated_by` (엔티티는 `BaseEntity` 상속)
- **API 응답**: 모두 `ApiResponse` 형식 `{ success, data, error }`. 업무 오류는 `BusinessException(ErrorCode)` 로 던진다.
- **모듈 추가**: 백엔드 `module/{업무}/{기능}` 패키지와 프론트엔드 `modules/{업무}` 를 같은 이름으로 만든다.
  샘플은 `module/system/code` (공통코드) 참고.

### 로그인

- `POST /api/auth/login` 으로 회사코드·아이디·비밀번호를 확인하고, 서명된 토큰(JWT)을 `HttpOnly`·`SameSite=Strict` 쿠키로 내려준다. 유지 시간은 8시간.
- `/api/auth/login`, `/api/auth/logout`, `/actuator/health` 외의 모든 요청은 로그인이 필요하다. Swagger 는 `local` 프로필에서만 공개된다.
- 요청마다 계정·고객사 상태를 확인하므로 사용 중지는 바로 적용된다. 비밀번호를 5번 연속 틀리면 잠긴다 (`sys_user.locked_at`).
- 컨트롤러에서 로그인 사용자가 필요하면 `@AuthenticationPrincipal AuthUser user` 로 받는다.
- **로컬 첫 계정**: `local` 프로필로 처음 실행할 때 회사코드 `DEFAULT`, 아이디 `admin` 을 만들고 비밀번호를 콘솔에 한 번만 보여 준다. 환경변수 `ERP_ADMIN_PASSWORD` 로 지정할 수도 있다.
- **운영 배포**: `SPRING_PROFILES_ACTIVE` 를 `local` 이 아닌 값으로 지정하고, `ERP_JWT_SECRET` 에 32바이트 이상의 무작위 값을 넣는다. 없으면 서버가 시작되지 않는다. 쿠키는 HTTPS 에서만 전송되므로 HTTPS 가 필요하다.

### 사용자와 권한

- 사용자가 메뉴에서 할 수 있는 일 = **메뉴에 있는 기능(`sys_menu`) ∩ 역할에 허용된 기능(`sys_role_menu`)**. 역할이 여럿이면 합친다. 권한을 바꾸면 다음 요청부터 적용된다.
- 관리자 역할(`sys_role.admin_yn = Y`)은 모든 메뉴를 쓴다. **시스템관리 아래 메뉴는 관리자 전용**이라 다른 역할에 줄 수 없다 (메뉴코드가 아니라 메뉴 트리로 판단).
- 새 API 는 컨트롤러 메서드에 권한을 붙인다. 버튼을 숨기는 것은 편의이고 실제 차단은 여기서 한다.

  ```java
  @MenuPermission(menu = "HR_EMPLOYEE", action = PermissionAction.SAVE)
  ```

- 관리자가 계정을 만들거나 초기화하면 서버가 임시 비밀번호를 만들어 **한 번만** 보여 주고, 사용자는 첫 로그인 때 바꿔야 한다. 그 전에는 `/api/auth/**` 외의 API 를 쓸 수 없다.
- 비밀번호를 바꾸거나 초기화하면 그 전에 발급된 로그인은 끊어진다. 계정은 지우지 않고 사용 중지한다.
- 관리자 역할을 가진 사용 중 계정이 한 명도 남지 않게 되는 저장은 거부된다.

### JPA 와 MyBatis 나눠 쓰기

| 용도 | 사용 | 예시 |
|---|---|---|
| 등록·수정·삭제, 단건 조회 | JPA (엔티티 + `Repository`) | 메뉴 저장, 코드그룹 등록 |
| 조인·집계·검색조건이 많은 목록, 현황, 보고서 | MyBatis (`{기능}QueryMapper` + XML) | 코드그룹별 코드 수 |

- **매퍼 위치**: 인터페이스는 기능 패키지에 `@Mapper` 로 두고 (예: `module/system/code/CodeQueryMapper.java`),
  SQL 은 `resources/mapper/{업무}/{매퍼명}.xml` 에 둔다. XML 의 `namespace` 는 인터페이스 전체 이름.
- **고객사 필터 필수**: 매퍼 메서드는 `tenantId` 를 파라미터로 받고 SQL 에서 반드시 `tenant_id = #{tenantId}` 로 거른다.
  조인하는 테이블도 `tenant_id` 를 조인 조건에 넣는다. MyBatis 는 이를 자동으로 해 주지 않는다.
- **결과는 DTO(record)로 받는다**: `Map` 대신 `XxxDto` 안의 `record` 를 `resultType` 으로 쓴다.
  컬럼 `snake_case` 는 필드 `camelCase` 로 자동 매핑된다. 오타가 컴파일 때 잡히고 Swagger 문서에도 나온다.
- **값은 `#{}` 로만 넣는다**: `${}` 는 SQL 에 글자가 그대로 들어가 SQL 인젝션 위험이 있다.
  정렬 컬럼처럼 꼭 필요하면 서비스에서 허용 목록으로 검사한 값만 넣는다.
- **한 트랜잭션에서 섞을 때**: JPA 로 바꾼 직후 같은 트랜잭션에서 MyBatis 로 조회하면 아직 DB 에 반영 전일 수 있다.
  이때는 조회 전에 `repository.flush()` 를 호출한다.
- **SQL 로그**: 로컬(`local` 프로필)에서는 매퍼가 실행하는 SQL 과 파라미터가 로그에 찍힌다.

### 화면(탭) 추가

- 메뉴를 누르면 본문 안에 탭으로 열리고, 탭을 옮겨도 화면 상태가 유지된다 (열린 탭은 모두 살아 있음).
- 새 화면은 `layouts/pages.tsx` 의 `PAGES` 에 `경로: lazy(() => import(...))` 한 줄을 추가하고, 메뉴관리에서 같은 경로로 메뉴를 등록한다.
- 탭 아래 줄의 **공통 버튼**(조회·엑셀·출력·결재·개인정보 보기·저장)은 메뉴관리의 권한 체크가 켜진 것만 보인다.
  화면은 `usePageActions({ search: { onClick }, save: { onClick, disabled, label } ... })` 로 동작을 등록한다.
  체크는 켜져 있는데 화면이 등록하지 않은 버튼은 비활성으로 보인다.
- 저장 전 변경이 있으면 `usePageDirty(true)` 를 호출한다. 탭을 닫거나 브라우저를 닫을 때 확인 창이 뜬다.
- 화면 제목(h1)은 두지 않는다. 탭 아래 줄의 메뉴 위치가 제목 역할을 한다.
- **저장 결과·오류 메시지는 화면 안에 넣지 않고 토스트로 띄운다.** `const toast = useToast();` 후
  `toast.success('3건을 저장했습니다.')`, `toast.error(메시지)`. 성공은 3초, 오류는 6초 뒤 사라지고 닫기 버튼이 있다.
  저장하지 않은 변경을 버릴지 묻는 것처럼 답이 필요한 경우만 확인 창(`window.confirm`)을 쓴다.

### 화면 배치

- 메뉴 **화면 가이드** 아래에 배치 유형별 견본 8개가 있다 (`modules/guide`). 새 화면은 가장 비슷한 견본을 복사해서 시작한다.
  상하 2·3그리드, 좌우 2·3그리드, 1그리드 + 우측·하단 폼, 탭, 1그리드 + 우측 탭.
  견본은 화면 안의 예시 데이터(`sampleData.ts`)를 쓰므로, 실제 화면에서는 API 호출로 바꾼다.
- 배치 부품은 `components/layout` 에 있다.
  - `PageLayout`: 맨 위 조회조건 + 남은 높이를 채우는 본문. **모든 업무 화면은 조회조건을 맨 위에 둔다.**
  - `SearchPanel` / `SearchField`: 조회조건. Enter 로 조회하고, 조회 버튼은 공통 버튼을 쓴다.
  - `Split`: 위아래(`vertical`) 또는 좌우(`horizontal`) 나누기, `sizes` 로 비율 지정. 모바일에서는 위아래로 쌓인다.
  - `Panel`: 제목이 있는 칸. 폼처럼 길어지는 내용은 `scroll`.
  - `Tabs`: 화면 안의 탭. 탭을 바꿔도 내용이 유지된다.
- 칸을 꽉 채우는 그리드는 `<ErpGrid fill ... />`. 금액은 `type: 'amount'`, 합계 줄은 `sum: true`.
- **버튼은 항상 오른쪽에 둔다.** 공통 버튼은 탭 아래 줄 오른쪽, 영역별 버튼은 `Panel` 의 `actions`(제목 줄 오른쪽).
- **데스크톱에서는 화면 전체 스크롤이 생기지 않게 만든다.** 영역을 `Split` 으로 나누고, 긴 목록은 그리드 안에서,
  긴 폼은 `Panel scroll` 안에서 스크롤한다. 버튼은 기본 28px(`btn`), 영역 안 버튼은 24px(`btn btn-small`).
  모바일에서는 누르기 쉽도록 더 크게 보이고, 영역이 위아래로 쌓여 화면 전체가 스크롤된다.

### 그리드에서 추가·수정·삭제 (CRUD)

- 샘플은 **시스템관리 › 공통코드** (`modules/system/CodeGroupPage.tsx`).
- 칸에 `editable: true` (또는 행마다 판단하는 함수)를 주면 더블클릭으로 고칠 수 있다. 키값처럼 신규일 때만 고치는 칸은 `editable: (r) => r.status === 'new'`.
- `components/grid/useGridChanges` 가 신규·수정·삭제 행을 모아 둔다. 값을 원래대로 돌리면 변경에서 빠진다.
  `rowClass={rowStatusClass}` 를 주면 신규(초록)·수정(노랑)·삭제(빨강, 취소선) 행에 색이 들어간다.
- 저장은 바뀐 행만 모아 **한 번의 요청, 한 트랜잭션**으로 보낸다 (하나라도 실패하면 전부 취소).
  신규·수정·삭제를 구분하는 값(`added`, `deleted...`)을 요청에 담는다.
- 저장 후에는 서버에서 목록을 다시 불러온다 (다른 사람이 바꾼 내용, 집계 값까지 반영).

### 화면 그리드

- 화면에서는 Tabulator 를 직접 쓰지 않고 `components/grid/ErpGrid` 만 쓴다. 그리드 제품을 바꿔도 이 파일만 고치면 되게 하기 위해서다.
- 엑셀 내보내기는 `gridRef.current.exportExcel(파일명, 시트명)`. 엑셀 라이브러리는 처음 내보낼 때만 불러온다.
- SheetJS 는 npm 레지스트리 버전(0.18.5)에 보안 취약점이 있어 공식 CDN 주소로 설치되어 있다 (`package.json` 참고).
  버전을 올릴 때도 https://cdn.sheetjs.com 의 주소를 쓴다.
