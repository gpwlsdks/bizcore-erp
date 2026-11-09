import { useEffect, useRef, useState } from 'react';
import ErpGrid, { type ErpColumn, type ErpGridHandle } from '../../components/grid/ErpGrid';
import {
  ROW_STATUS_LABEL,
  rowStatusClass,
  useGridChanges,
  type EditRow,
} from '../../components/grid/useGridChanges';
import { PageLayout, Panel, SearchField, SearchPanel, Split } from '../../components/layout/PageLayout';
import { useToast } from '../../components/toast/Toast';
import { usePageActions, usePageDirty } from '../../layouts/pageScope';
import IssuedPasswordDialog from './IssuedPasswordDialog';
import { roleApi } from './roleApi';
import { userApi, type IssuedPassword, type User, type UserRole, type UserSearch } from './userApi';

type UserRow = EditRow<User>;
type RoleRow = EditRow<UserRole>;

const LOGIN_ID_PATTERN = /^[A-Za-z0-9._@-]+$/;

function accountState(row: UserRow) {
  if (row.lockedYn === 'Y') return '잠김';
  if (row.mustChangePasswordYn === 'Y') return '비밀번호 변경 대기';
  return '';
}

const USER_COLUMNS: ErpColumn<UserRow>[] = [
  { field: 'status', title: '상태', width: 64, noExport: true, render: (r) => ROW_STATUS_LABEL[r.status] },
  { field: 'loginId', title: '아이디 *', minWidth: 110, editable: (r) => r.status === 'new' },
  { field: 'userName', title: '이름 *', minWidth: 90, editable: () => true },
  { field: 'empNo', title: '사번', width: 90, editable: () => true },
  { field: 'empName', title: '사원명', width: 90 },
  { field: 'email', title: '이메일', minWidth: 150, editable: () => true },
  { field: 'mobileNo', title: '휴대폰', width: 120, editable: () => true },
  { field: 'useYn', title: '사용', type: 'yn', width: 64 },
  { field: 'lockedYn', title: '계정', width: 130, render: accountState },
  { field: 'roleNames', title: '역할', minWidth: 120 },
  { field: 'lastLoginAt', title: '최근 로그인', width: 130 },
];

const ROLE_COLUMNS: ErpColumn<RoleRow>[] = [
  { field: 'assignedYn', title: '부여', type: 'yn', width: 64 },
  { field: 'roleName', title: '역할', minWidth: 110, render: (r) => (r.adminYn === 'Y' ? `${r.roleName} (관리자)` : r.roleName) },
  { field: 'description', title: '설명', minWidth: 140 },
];

const roleKey = (r: UserRole) => `r-${r.roleCode}`;
const userKey = (u: User) => `u-${u.loginId}`;

export default function UserPage() {
  const userGridRef = useRef<ErpGridHandle<UserRow>>(null);
  const roleGridRef = useRef<ErpGridHandle<RoleRow>>(null);
  const users = useGridChanges<User>(userGridRef);
  const roles = useGridChanges<UserRole>(roleGridRef);

  const [draft, setDraft] = useState<UserSearch>({ keyword: '', useYn: '', lockedYn: '' });
  const [applied, setApplied] = useState<UserSearch>(draft);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [issued, setIssued] = useState<IssuedPassword[]>([]);
  const roleRequest = useRef(0);
  const toast = useToast();

  const selected = selectedKey ? users.current(selectedKey) ?? null : null;
  const changeCount = users.changed.length + roles.changed.length;
  usePageDirty(changeCount > 0);

  /** 선택한 사용자의 역할을 불러온다. 신규 사용자는 아직 역할이 없으므로 줄 수 있는 역할만 보여 준다 */
  const loadRoles = async (row: UserRow | null) => {
    roleRequest.current += 1;
    const request = roleRequest.current;
    let list: UserRole[] = [];
    if (row?.status === 'new') {
      list = (await roleApi.roles())
        .filter((r) => r.useYn === 'Y')
        .map((r) => ({
          roleCode: r.roleCode,
          roleName: r.roleName,
          description: r.description,
          adminYn: r.adminYn,
          assignedYn: 'N' as const,
        }));
    } else if (row) {
      list = await userApi.roles(row.loginId);
    }
    // 그사이 다른 사용자를 눌렀으면 늦게 도착한 응답은 버린다
    if (request === roleRequest.current) roles.load(list, roleKey);
  };

  /** 목록을 다시 불러온다. keepLoginId 가 목록에 있으면 그 사용자를 다시 선택한다 */
  const loadUsers = async (search: UserSearch, keepLoginId?: string) => {
    setLoading(true);
    try {
      const list = await userApi.users(search);
      users.load(list, userKey);
      const keep = keepLoginId ? list.find((u) => u.loginId === keepLoginId) : undefined;
      const key = keep ? userKey(keep) : null;
      setSelectedKey(key);
      userGridRef.current?.selectRow(key);
      await loadRoles(keep ? { ...keep, key: userKey(keep), status: 'clean' } : null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers(applied);
  }, []);

  const search = () => {
    if (changeCount > 0 && !window.confirm('저장하지 않은 변경을 버리고 다시 조회할까요?')) return;
    setApplied(draft);
    void loadUsers(draft, selected?.status === 'new' ? undefined : selected?.loginId);
  };

  const showRoles = (row: UserRow | null) => {
    loadRoles(row).catch((e: Error) => toast.error(e.message));
  };

  const selectUser = (row: UserRow) => {
    if (row.key === selectedKey) return;
    if (roles.changed.length > 0 && !window.confirm('저장하지 않은 역할 변경을 버리고 다른 사용자를 볼까요?')) {
      userGridRef.current?.selectRow(selectedKey);
      return;
    }
    setSelectedKey(row.key);
    showRoles(users.current(row.key) ?? row);
  };

  const addUser = () => {
    if (roles.changed.length > 0 && !window.confirm('저장하지 않은 역할 변경을 버리고 새 사용자를 추가할까요?')) return;
    const row = users.add({
      loginId: '',
      userName: '',
      empNo: null,
      empName: null,
      email: null,
      mobileNo: null,
      useYn: 'Y',
      lockedYn: 'N',
      loginFailCount: 0,
      mustChangePasswordYn: 'Y',
      lastLoginAt: null,
      roleNames: null,
    });
    setSelectedKey(row.key);
    showRoles(row);
  };

  const cancelAdd = () => {
    if (selected?.status !== 'new') return;
    users.toggleDelete(selected.key);
    setSelectedKey(null);
    showRoles(null);
  };

  /** 저장 전 검사. 문제가 있으면 그 행을 선택하고 메시지를 돌려준다 */
  const validate = (): string | null => {
    const fail = (row: UserRow, message: string) => {
      userGridRef.current?.selectRow(row.key);
      return message;
    };
    for (const u of users.changed) {
      if (!u.loginId || !u.userName.trim()) return fail(u, '아이디와 이름을 입력하세요.');
      if (!LOGIN_ID_PATTERN.test(u.loginId)) return fail(u, '아이디는 영문, 숫자, . _ @ - 만 사용할 수 있습니다.');
      if (users.all().filter((x) => x.loginId === u.loginId).length > 1) return fail(u, `아이디가 중복됩니다: ${u.loginId}`);
    }
    return null;
  };

  const save = async () => {
    const problem = validate();
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      const rolesChanged = roles.changed.length > 0 && selected !== null;
      const result = await userApi.save({
        users: users.changed.map((u) => ({
          added: u.status === 'new',
          loginId: u.loginId,
          userName: u.userName.trim(),
          empNo: u.empNo?.trim() || null,
          email: u.email?.trim() || null,
          mobileNo: u.mobileNo?.trim() || null,
          useYn: u.useYn,
        })),
        roleLoginId: rolesChanged ? selected.loginId : null,
        roleCodes: rolesChanged ? roles.all().filter((r) => r.assignedYn === 'Y').map((r) => r.roleCode) : [],
      });
      const count = changeCount;
      await loadUsers(applied, selected?.loginId);
      setIssued(result);
      toast.success(`${count}건을 저장했습니다.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  /** 저장 안 한 변경이 있으면 다시 조회하면서 사라지므로 계정 작업을 막는다 */
  const accountActionBlocked = !selected || selected.status !== 'clean' || changeCount > 0 || saving;
  const blockedTitle = changeCount > 0 ? '변경 내용을 먼저 저장하세요.' : undefined;

  const resetPassword = async () => {
    if (!selected) return;
    if (!window.confirm(`${selected.userName}(${selected.loginId})의 비밀번호를 초기화할까요? 사용 중인 로그인은 끊어집니다.`)) return;
    try {
      const result = await userApi.resetPassword(selected.loginId);
      await loadUsers(applied, selected.loginId);
      setIssued([result]);
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  const unlock = async () => {
    if (!selected) return;
    try {
      await userApi.unlock(selected.loginId);
      await loadUsers(applied, selected.loginId);
      toast.success('잠금을 해제했습니다.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  };

  usePageActions({
    search: { onClick: search, disabled: loading || saving },
    save: {
      onClick: () => void save(),
      disabled: changeCount === 0 || saving,
      label: saving ? '저장 중…' : `저장${changeCount > 0 ? ` (${changeCount})` : ''}`,
    },
    excel: {
      onClick: () => void userGridRef.current?.exportExcel('사용자목록', '사용자'),
      disabled: users.rows.length === 0,
    },
  });

  return (
    <PageLayout
      search={
        <SearchPanel onSearch={search}>
          <SearchField label="사용자">
            <input
              className="input"
              value={draft.keyword}
              placeholder="아이디, 이름, 사번"
              onChange={(e) => setDraft({ ...draft, keyword: e.target.value })}
            />
          </SearchField>
          <SearchField label="사용 여부">
            <select
              className="input"
              value={draft.useYn}
              onChange={(e) => setDraft({ ...draft, useYn: e.target.value as UserSearch['useYn'] })}
            >
              <option value="">전체</option>
              <option value="Y">사용</option>
              <option value="N">사용 안 함</option>
            </select>
          </SearchField>
          <SearchField label="잠금">
            <select
              className="input"
              value={draft.lockedYn}
              onChange={(e) => setDraft({ ...draft, lockedYn: e.target.value as UserSearch['lockedYn'] })}
            >
              <option value="">전체</option>
              <option value="Y">잠김</option>
              <option value="N">정상</option>
            </select>
          </SearchField>
        </SearchPanel>
      }
    >
      <Split direction="horizontal" sizes={[3, 1.2]}>
        <Panel
          title={`사용자 (${users.rows.length})`}
          actions={
            <>
              <button type="button" className="btn btn-small" onClick={addUser} disabled={loading || saving}>
                추가
              </button>
              {selected?.status === 'new' && (
                <button type="button" className="btn btn-small" onClick={cancelAdd} disabled={saving}>
                  추가 취소
                </button>
              )}
              <button
                type="button"
                className="btn btn-small"
                onClick={() => void resetPassword()}
                disabled={accountActionBlocked}
                title={blockedTitle}
              >
                비밀번호 초기화
              </button>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => void unlock()}
                disabled={accountActionBlocked || selected?.lockedYn !== 'Y'}
                title={blockedTitle}
              >
                잠금 해제
              </button>
            </>
          }
        >
          <ErpGrid
            gridRef={userGridRef}
            fill
            rangeCopy
            ariaLabel="사용자 목록"
            columns={USER_COLUMNS}
            data={users.rows}
            rowKey="key"
            rowClass={rowStatusClass}
            placeholder={loading ? '불러오는 중…' : '조건에 맞는 사용자가 없습니다.'}
            onRowClick={selectUser}
            onCellChange={(row, field, value) => {
              if (field === 'loginId') {
                users.update(row.key, { loginId: String(value ?? '').replace(/[^A-Za-z0-9._@-]/g, '') });
              } else if (field === 'empNo' || field === 'email' || field === 'mobileNo') {
                users.update(row.key, { [field]: value === '' ? null : (value as string | null) });
              } else {
                users.update(row.key, { [field]: value });
              }
            }}
          />
        </Panel>
        <Panel title={selected ? `${selected.userName || '(새 사용자)'} 역할` : '역할'}>
          <ErpGrid
            gridRef={roleGridRef}
            fill
            ariaLabel="사용자 역할"
            columns={ROLE_COLUMNS}
            data={roles.rows}
            rowKey="key"
            placeholder={selected ? '줄 수 있는 역할이 없습니다.' : '왼쪽에서 사용자를 선택하세요.'}
            onCellChange={(row, field, value) => roles.update(row.key, { [field]: value })}
          />
        </Panel>
      </Split>
      {issued.length > 0 && <IssuedPasswordDialog issued={issued} onClose={() => setIssued([])} />}
    </PageLayout>
  );
}
