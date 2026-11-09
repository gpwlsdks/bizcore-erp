import { useEffect, useMemo, useRef, useState } from 'react';
import ErpGrid, { type ErpColumn, type ErpGridHandle } from '../../components/grid/ErpGrid';
import {
  ROW_STATUS_LABEL,
  rowStatusClass,
  useGridChanges,
  type EditRow,
} from '../../components/grid/useGridChanges';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import { useToast } from '../../components/toast/Toast';
import { usePageActions, usePageDirty } from '../../layouts/pageScope';
import { roleApi, type MenuFlagKey, type PermissionKey, type Role, type RoleMenu } from './roleApi';

type RoleRow = EditRow<Role>;
type MenuRow = EditRow<RoleMenu>;
type TreeNode = MenuRow & { _children?: TreeNode[] };

const ACTIONS: { key: PermissionKey; menu: MenuFlagKey; label: string }[] = [
  { key: 'inquiryYn', menu: 'menuInquiryYn', label: '조회' },
  { key: 'saveYn', menu: 'menuSaveYn', label: '저장' },
  { key: 'excelYn', menu: 'menuExcelYn', label: '엑셀' },
  { key: 'printYn', menu: 'menuPrintYn', label: '출력' },
  { key: 'chargeYn', menu: 'menuChargeYn', label: '담당' },
  { key: 'approvalYn', menu: 'menuApprovalYn', label: '결재' },
  { key: 'privacyYn', menu: 'menuPrivacyYn', label: '개인정보' },
];

const notDeleted = (row: { status: string }) => row.status !== 'deleted';
const isAdminRole = (row: { adminYn: string }) => row.adminYn === 'Y';

const ROLE_COLUMNS: ErpColumn<RoleRow>[] = [
  { field: 'status', title: '상태', width: 64, render: (r) => ROW_STATUS_LABEL[r.status] },
  { field: 'roleCode', title: '역할 코드 *', minWidth: 110, editable: (r) => r.status === 'new' },
  { field: 'roleName', title: '역할명 *', minWidth: 110, editable: notDeleted },
  { field: 'description', title: '설명', minWidth: 140, editable: notDeleted },
  { field: 'sortOrder', title: '순서', type: 'number', width: 70, editable: notDeleted },
  { field: 'useYn', title: '사용', type: 'yn', width: 64, disabled: (r) => r.status === 'deleted' || isAdminRole(r) },
  { field: 'userCount', title: '사용자', type: 'number', width: 74 },
];

const MENU_COLUMNS: ErpColumn<TreeNode>[] = [
  { field: 'menuName', title: '메뉴', minWidth: 180, frozen: true },
  ...ACTIONS.map((a) => ({
    field: a.key,
    title: a.label,
    type: 'yn' as const,
    width: a.label.length > 2 ? 80 : 64,
    disabled: (row: TreeNode) => !row.path || row[a.menu] !== 'Y',
  })),
];

function buildTree(rows: MenuRow[]): TreeNode[] {
  const byParent = new Map<string | null, MenuRow[]>();
  const codes = new Set(rows.map((r) => r.menuCode));
  for (const row of rows) {
    const parent = row.parentMenuCode && codes.has(row.parentMenuCode) ? row.parentMenuCode : null;
    byParent.set(parent, [...(byParent.get(parent) ?? []), row]);
  }
  const build = (parent: string | null): TreeNode[] =>
    (byParent.get(parent) ?? []).map((row) => {
      const children = build(row.menuCode);
      return children.length > 0 ? { ...row, _children: children } : { ...row };
    });
  return build(null);
}

const roleKey = (r: Role) => `r-${r.roleCode}`;
const cleanRoleCode = (v: unknown) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9_]/g, '');

export default function RolePage() {
  const roleGridRef = useRef<ErpGridHandle<RoleRow>>(null);
  const menuGridRef = useRef<ErpGridHandle<MenuRow>>(null);
  const roles = useGridChanges<Role>(roleGridRef);
  const menus = useGridChanges<RoleMenu>(menuGridRef);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const menuRequest = useRef(0);
  const toast = useToast();

  const selected = selectedKey ? roles.current(selectedKey) ?? null : null;
  const changeCount = roles.changed.length + menus.changed.length;
  usePageDirty(changeCount > 0);

  // 그리드는 조회할 때만 새 트리를 받고, 체크 변경은 그리드 안에서 직접 반영한다
  const treeData = useMemo(() => buildTree(menus.rows), [menus.rows]);

  const loadMenus = async (row: RoleRow | null) => {
    menuRequest.current += 1;
    const request = menuRequest.current;
    // 관리자 역할은 모든 메뉴를 쓰고, 저장 전 신규 역할은 아직 권한을 줄 수 없다
    const list = row && row.status !== 'new' && !isAdminRole(row) ? await roleApi.menus(row.roleCode) : [];
    if (request === menuRequest.current) menus.load(list, (m) => `m-${m.menuCode}`);
  };

  const showMenus = (row: RoleRow | null) => {
    loadMenus(row).catch((e: Error) => toast.error(e.message));
  };

  const loadRoles = async (keepRoleCode?: string) => {
    setLoading(true);
    try {
      const list = await roleApi.roles();
      roles.load(list, roleKey);
      const keep = keepRoleCode ? list.find((r) => r.roleCode === keepRoleCode) : undefined;
      const key = keep ? roleKey(keep) : null;
      setSelectedKey(key);
      roleGridRef.current?.selectRow(key);
      await loadMenus(keep ? { ...keep, key: roleKey(keep), status: 'clean' } : null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRoles();
  }, []);

  const search = () => {
    if (changeCount > 0 && !window.confirm('저장하지 않은 변경을 버리고 다시 조회할까요?')) return;
    void loadRoles(selected?.status === 'new' ? undefined : selected?.roleCode);
  };

  const selectRole = (row: RoleRow) => {
    if (row.key === selectedKey) return;
    if (menus.changed.length > 0 && !window.confirm('저장하지 않은 권한 변경을 버리고 다른 역할을 볼까요?')) {
      roleGridRef.current?.selectRow(selectedKey);
      return;
    }
    setSelectedKey(row.key);
    showMenus(roles.current(row.key) ?? row);
  };

  const addRole = () => {
    if (menus.changed.length > 0 && !window.confirm('저장하지 않은 권한 변경을 버리고 새 역할을 추가할까요?')) return;
    const maxOrder = roles.all().reduce((max, r) => Math.max(max, r.sortOrder), 0);
    const row = roles.add({
      roleCode: '',
      roleName: '',
      description: null,
      adminYn: 'N',
      useYn: 'Y',
      sortOrder: maxOrder + 10,
      userCount: 0,
    });
    setSelectedKey(row.key);
    showMenus(row);
  };

  const toggleDelete = () => {
    if (!selected) return;
    if (isAdminRole(selected)) {
      toast.error('관리자 역할은 삭제할 수 없습니다.');
      return;
    }
    if (selected.status === 'clean' && selected.userCount > 0) {
      toast.error(`'${selected.roleName}' 역할을 가진 사용자가 ${selected.userCount}명 있어 삭제할 수 없습니다.`);
      return;
    }
    roles.toggleDelete(selected.key);
    if (selected.status === 'new') {
      setSelectedKey(null);
      showMenus(null);
    }
  };

  /** 조회가 없으면 메뉴가 보이지 않으므로, 다른 기능을 켜면 조회도 켜고 조회를 끄면 전부 끈다 */
  const changePermission = (row: MenuRow, field: string, value: unknown) => {
    if (field === 'inquiryYn' && value === 'N') {
      menus.update(row.key, Object.fromEntries(ACTIONS.map((a) => [a.key, 'N'])) as Partial<RoleMenu>);
    } else if (value === 'Y') {
      menus.update(row.key, { [field]: 'Y', inquiryYn: 'Y' } as Partial<RoleMenu>);
    } else {
      menus.update(row.key, { [field]: value } as Partial<RoleMenu>);
    }
  };

  const validate = (): string | null => {
    for (const r of roles.changed.filter(notDeleted)) {
      if (!r.roleCode || !r.roleName.trim()) {
        roleGridRef.current?.selectRow(r.key);
        return '역할 코드와 역할명을 입력하세요.';
      }
      if (roles.all().filter(notDeleted).filter((x) => x.roleCode === r.roleCode).length > 1) {
        roleGridRef.current?.selectRow(r.key);
        return `역할 코드가 중복됩니다: ${r.roleCode}`;
      }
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
      const menusChanged = menus.changed.length > 0 && selected !== null;
      await roleApi.save({
        roles: roles.changed.filter(notDeleted).map((r) => ({
          added: r.status === 'new',
          roleCode: r.roleCode,
          roleName: r.roleName.trim(),
          description: r.description?.trim() || null,
          useYn: r.useYn,
          sortOrder: Number(r.sortOrder) || 0,
        })),
        deletedRoles: roles.changed.filter((r) => r.status === 'deleted').map((r) => r.roleCode),
        permissionRoleCode: menusChanged ? selected.roleCode : null,
        permissions: menusChanged
          ? menus
              .all()
              .filter((m) => m.path)
              .map((m) => ({
                menuCode: m.menuCode,
                inquiryYn: m.inquiryYn,
                saveYn: m.saveYn,
                excelYn: m.excelYn,
                printYn: m.printYn,
                chargeYn: m.chargeYn,
                approvalYn: m.approvalYn,
                privacyYn: m.privacyYn,
              }))
          : [],
      });
      const count = changeCount;
      await loadRoles(selected?.status === 'deleted' ? undefined : selected?.roleCode);
      toast.success(`${count}건을 저장했습니다.`);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  usePageActions({
    search: { onClick: search, disabled: loading || saving },
    save: {
      onClick: () => void save(),
      disabled: changeCount === 0 || saving,
      label: saving ? '저장 중…' : `저장${changeCount > 0 ? ` (${changeCount})` : ''}`,
    },
  });

  const menuPlaceholder = !selected
    ? '왼쪽에서 역할을 선택하세요.'
    : isAdminRole(selected)
      ? '관리자 역할은 모든 메뉴를 사용합니다.'
      : selected.status === 'new'
        ? '새 역할은 저장한 뒤에 권한을 지정할 수 있습니다.'
        : '권한을 줄 수 있는 메뉴가 없습니다.';

  return (
    <PageLayout>
      <Split direction="horizontal" sizes={[2, 3]}>
        <Panel
          title={`역할 (${roles.rows.length})`}
          actions={
            <>
              <button type="button" className="btn btn-small" onClick={addRole} disabled={loading || saving}>
                추가
              </button>
              <button type="button" className="btn btn-small" onClick={toggleDelete} disabled={!selected || saving}>
                {selected?.status === 'deleted' ? '삭제 취소' : '삭제'}
              </button>
            </>
          }
        >
          <ErpGrid
            gridRef={roleGridRef}
            fill
            ariaLabel="역할 목록"
            columns={ROLE_COLUMNS}
            data={roles.rows}
            rowKey="key"
            rowClass={rowStatusClass}
            placeholder={loading ? '불러오는 중…' : '역할이 없습니다.'}
            onRowClick={selectRole}
            onCellChange={(row, field, value) =>
              roles.update(row.key, {
                [field]: field === 'roleCode' ? cleanRoleCode(value) : field === 'sortOrder' ? Number(value) || 0 : value,
              })
            }
          />
        </Panel>
        <Panel title={selected ? `${selected.roleName || '(새 역할)'} 메뉴 권한` : '메뉴 권한'}>
          <ErpGrid
            gridRef={menuGridRef}
            fill
            tree
            ariaLabel="메뉴 권한"
            columns={MENU_COLUMNS as ErpColumn<MenuRow>[]}
            data={treeData}
            rowKey="key"
            placeholder={menuPlaceholder}
            onCellChange={changePermission}
          />
        </Panel>
      </Split>
    </PageLayout>
  );
}
