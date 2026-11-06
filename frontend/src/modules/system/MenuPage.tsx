import { useEffect, useMemo, useRef, useState } from 'react';
import ErpGrid, {
  type ErpColumn,
  type ErpColumnGroup,
  type ErpGridHandle,
} from '../../components/grid/ErpGrid';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import { useToast } from '../../components/toast/Toast';
import { useLayout, usePageActions, usePageDirty } from '../../layouts/pageScope';
import {
  OPTION_COLUMNS,
  PERMISSION_COLUMNS,
  menuApi,
  type FlagKey,
  type MenuDetail,
} from './menuApi';

type RowStatus = 'clean' | 'new' | 'dirty';

interface Row extends MenuDetail {
  /** 화면 안에서만 쓰는 식별자 (신규 행은 id 가 없으므로) */
  key: string;
  status: RowStatus;
}

/** 그리드에 넘기는 트리 노드 */
interface TreeNode extends Row {
  _children?: TreeNode[];
}

const FLAG_COLUMNS = [...PERMISSION_COLUMNS, ...OPTION_COLUMNS];

let newRowSeq = 0;

const toRow = (m: MenuDetail): Row => ({ ...m, key: `db-${m.id}`, status: 'clean' });

/** 그리드가 돌려준 값에서 화면용 필드(_children)를 뺀다 */
function plain({ _children: _ignored, ...row }: TreeNode): Row {
  return row;
}

function newRow(parent: Row | null, sortOrder: number): Row {
  const flags = Object.fromEntries(FLAG_COLUMNS.map((c) => [c.key, 'N'])) as Record<FlagKey, 'N'>;
  return {
    ...flags,
    inquiryYn: 'Y',
    id: null,
    menuCode: '',
    parentMenuCode: parent?.menuCode ?? null,
    menuName: '',
    path: null,
    sortOrder,
    useYn: 'Y',
    remark: null,
    key: `new-${++newRowSeq}`,
    status: 'new',
  };
}

/** 평평한 메뉴 목록을 상위 메뉴코드 기준 트리로 만든다 */
function buildTree(rows: Row[]): TreeNode[] {
  const byParent = new Map<string | null, Row[]>();
  for (const row of rows) {
    const list = byParent.get(row.parentMenuCode) ?? [];
    list.push(row);
    byParent.set(row.parentMenuCode, list);
  }
  const seen = new Set<string>();
  const build = (parentCode: string | null): TreeNode[] =>
    (byParent.get(parentCode) ?? [])
      .slice()
      .sort((a, b) => a.sortOrder - b.sortOrder || a.menuCode.localeCompare(b.menuCode))
      .filter((row) => !seen.has(row.key) && seen.add(row.key))
      .map((row) => {
        const children = build(row.menuCode);
        return children.length > 0 ? { ...row, _children: children } : { ...row };
      });
  return build(null);
}

function renderName(row: Row) {
  const wrap = document.createElement('span');
  wrap.className = 'tree-name';
  const name = document.createElement('span');
  name.textContent = row.menuName || '(새 메뉴)';
  if (!row.path) name.className = 'strong';
  wrap.append(name);
  if (row.status !== 'clean') {
    const badge = document.createElement('span');
    badge.className = row.status === 'new' ? 'badge' : 'badge badge-dirty';
    badge.textContent = row.status === 'new' ? '신규' : '수정';
    wrap.append(badge);
  }
  return wrap;
}

const isGroupMenu = (row: Row) => !row.path;

const COLUMNS: (ErpColumn<TreeNode> | ErpColumnGroup<TreeNode>)[] = [
  { field: 'menuName', title: '메뉴명', minWidth: 220, frozen: true, render: renderName },
  { field: 'menuCode', title: '메뉴코드', minWidth: 120 },
  { field: 'path', title: '화면 경로', minWidth: 150, render: (row) => row.path ?? '그룹' },
  { field: 'useYn', title: '사용', type: 'yn', width: 64 },
  {
    title: '권한',
    columns: PERMISSION_COLUMNS.map((c) => ({
      field: c.key,
      title: c.label,
      type: 'yn' as const,
      width: c.label.length > 2 ? 80 : 64,
      disabled: isGroupMenu,
    })),
  },
  {
    title: '옵션',
    columns: OPTION_COLUMNS.map((c) => ({
      field: c.key,
      title: c.label,
      type: 'yn' as const,
      width: 68,
      disabled: isGroupMenu,
    })),
  },
  { field: 'remark', title: '비고', minWidth: 160 },
];

export default function MenuPage() {
  const { reloadMenus } = useLayout();
  const toast = useToast();
  const gridRef = useRef<ErpGridHandle<TreeNode>>(null);
  /** 서버에서 받은 그대로의 목록 */
  const [serverRows, setServerRows] = useState<Row[]>([]);
  /** 저장 전 바뀐 행 (key → 바뀐 뒤 값) */
  const [changes, setChanges] = useState<Map<string, Row>>(new Map());
  const [selected, setSelected] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // 그리드는 조회·저장할 때만 새 데이터를 받고, 그 사이 변경은 그리드 안에서 직접 반영한다
  const treeData = useMemo(() => buildTree(serverRows), [serverRows]);

  const load = () => {
    setLoading(true);
    menuApi
      .all()
      .then((list) => {
        setServerRows(list.map(toRow));
        setChanges(new Map());
        setSelected(null);
        gridRef.current?.selectRow(null);
      })
      .catch((e: Error) => toast.error(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
  }, []);

  // 저장하지 않은 변경이 있으면 탭을 닫거나 창을 닫을 때 레이아웃이 확인한다
  usePageDirty(changes.size > 0);

  /** 바뀐 행을 기록하고, 그리드와 상세 칸에 함께 반영한다 */
  const applyChange = (base: Row, patch: Partial<MenuDetail>, updateGrid: boolean) => {
    const merged: Row = { ...base, ...patch };
    // 값을 바꿨다가 원래대로 돌려놓으면 변경 목록에서 뺀다
    const original = serverRows.find((r) => r.key === merged.key);
    const backToOriginal =
      base.status !== 'new' &&
      original !== undefined &&
      (Object.keys(original) as (keyof Row)[]).every((k) => k === 'status' || original[k] === merged[k]);
    const status: RowStatus = base.status === 'new' ? 'new' : backToOriginal ? 'clean' : 'dirty';
    const updated: Row = { ...merged, status };
    setChanges((prev) => {
      const next = new Map(prev);
      if (status === 'clean') next.delete(updated.key);
      else next.set(updated.key, updated);
      return next;
    });
    setSelected((prev) => (prev?.key === updated.key ? updated : prev));
    gridRef.current?.updateRow(updated.key, updateGrid ? { ...patch, status } : { status });
  };

  const addMenu = (parent: Row | null) => {
    const parentCode = parent?.menuCode ?? null;
    const allRows = [...serverRows.map((r) => changes.get(r.key) ?? r), ...[...changes.values()].filter((r) => r.status === 'new')];
    const maxOrder = allRows
      .filter((r) => r.parentMenuCode === parentCode)
      .reduce((max, r) => Math.max(max, r.sortOrder), 0);
    const row = newRow(parent, maxOrder + 10);
    setChanges((prev) => new Map(prev).set(row.key, row));
    setSelected(row);
    void gridRef.current?.addRow({ ...row }, parent?.key);
  };

  const save = async () => {
    const changed = [...changes.values()];
    const invalid = changed.find((r) => !r.menuCode.trim() || !r.menuName.trim());
    if (invalid) {
      setSelected(invalid);
      gridRef.current?.selectRow(invalid.key);
      toast.error('메뉴코드와 메뉴명을 입력하세요.');
      return;
    }

    setSaving(true);
    try {
      // 새 메뉴의 하위 메뉴는 저장 후에만 추가할 수 있으므로 순서는 상관없다
      const payload = changed.map(({ key: _key, status: _status, ...menu }) => ({
        ...menu,
        menuCode: menu.menuCode.trim(),
        menuName: menu.menuName.trim(),
        path: menu.path?.trim() || null,
        remark: menu.remark?.trim() || null,
      }));
      const selectedCode = selected?.menuCode.trim();
      const saved = (await menuApi.save(payload)).map(toRow);
      const reselected = saved.find((r) => r.menuCode === selectedCode) ?? null;
      gridRef.current?.selectRow(reselected?.key ?? null);
      setServerRows(saved);
      setChanges(new Map());
      setSelected(reselected);
      toast.success(`${payload.length}건을 저장했습니다.`);
      reloadMenus();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const parentOfSelected = selected?.parentMenuCode
    ? serverRows.find((r) => r.menuCode === selected.parentMenuCode)
    : null;

  // 화면 상단 공통 버튼 (보일지는 메뉴관리의 조회·저장·엑셀 체크가 정한다)
  usePageActions({
    search: {
      onClick: () => {
        if (changes.size > 0 && !window.confirm('저장하지 않은 변경을 버리고 다시 조회할까요?')) return;
        load();
      },
      disabled: loading || saving,
    },
    save: {
      onClick: () => void save(),
      disabled: changes.size === 0 || saving,
      label: saving ? '저장 중…' : `저장${changes.size > 0 ? ` (${changes.size})` : ''}`,
    },
    excel: {
      onClick: () => void gridRef.current?.exportExcel('메뉴목록', '메뉴'),
      disabled: loading,
    },
  });

  const field = (label: string, input: JSX.Element, wide = false) => (
    <label className={wide ? 'field field-wide' : 'field'}>
      <span>{label}</span>
      {input}
    </label>
  );

  return (
    <PageLayout>
      <Split direction="horizontal" sizes={[3, 1.2]}>
        <Panel
          title={`메뉴 목록 (${serverRows.length})`}
          actions={
            <>
              {changes.size > 0 && (
                <button type="button" className="btn btn-small" onClick={load} disabled={saving}>
                  변경 취소
                </button>
              )}
              <button type="button" className="btn btn-small" onClick={() => addMenu(null)} disabled={loading}>
                최상위 추가
              </button>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => addMenu(selected)}
                disabled={!selected || selected.status === 'new'}
                title={selected?.status === 'new' ? '새 메뉴는 저장한 뒤에 하위 메뉴를 추가할 수 있습니다.' : undefined}
              >
                하위 추가
              </button>
            </>
          }
        >
          <ErpGrid
            gridRef={gridRef}
            fill
            ariaLabel="메뉴 목록"
            columns={COLUMNS}
            data={treeData}
            rowKey="key"
            tree
            placeholder={loading ? '불러오는 중…' : '메뉴가 없습니다.'}
            onRowClick={(row) => setSelected(changes.get(row.key) ?? plain(row))}
            onCellChange={(row, field, value) =>
              applyChange(changes.get(row.key) ?? plain(row), { [field]: value }, false)
            }
          />
        </Panel>

        <Panel title={selected?.status === 'new' ? '새 메뉴' : '메뉴 정보'} scroll>
          {selected ? (
            <>
              <div className="form-grid">
                {field(
                  '상위 메뉴',
                  <input
                    className="input"
                    value={parentOfSelected ? `${parentOfSelected.menuName} (${parentOfSelected.menuCode})` : '최상위'}
                    readOnly
                  />,
                  true,
                )}
                {field(
                  '메뉴코드 *',
                  <input
                    className="input"
                    value={selected.menuCode}
                    readOnly={selected.status !== 'new'}
                    maxLength={30}
                    placeholder="예: SYS_USER"
                    onChange={(e) =>
                      applyChange(selected, { menuCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, '') }, true)
                    }
                  />,
                )}
                {field(
                  '메뉴명 *',
                  <input
                    className="input"
                    value={selected.menuName}
                    maxLength={100}
                    onChange={(e) => applyChange(selected, { menuName: e.target.value }, true)}
                  />,
                )}
                {field(
                  '화면 경로',
                  <input
                    className="input"
                    value={selected.path ?? ''}
                    maxLength={200}
                    placeholder="그룹이면 비움"
                    onChange={(e) => applyChange(selected, { path: e.target.value || null }, true)}
                  />,
                )}
                {field(
                  '정렬 순서',
                  <input
                    className="input"
                    type="number"
                    min={0}
                    value={selected.sortOrder}
                    onChange={(e) =>
                      applyChange(selected, { sortOrder: Math.max(0, Number(e.target.value) || 0) }, true)
                    }
                  />,
                )}
                {field(
                  '비고',
                  <input
                    className="input"
                    value={selected.remark ?? ''}
                    maxLength={500}
                    onChange={(e) => applyChange(selected, { remark: e.target.value || null }, true)}
                  />,
                  true,
                )}
              </div>
              <p className="muted hint">
                메뉴코드와 상위 메뉴는 저장한 뒤에는 바꿀 수 없습니다. 메뉴를 없애려면 사용을 해제하세요. 정렬 순서는
                저장한 뒤 목록에 반영됩니다.
              </p>
            </>
          ) : (
            <p className="muted">왼쪽에서 메뉴를 선택하면 상세 정보를 고칠 수 있습니다.</p>
          )}
        </Panel>
      </Split>
    </PageLayout>
  );
}
