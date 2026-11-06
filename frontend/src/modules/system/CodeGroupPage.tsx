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
import { codeApi, type Code, type CodeGroup, type GroupSearch } from './codeApi';

type GroupRow = EditRow<CodeGroup>;
type CodeRow = EditRow<Code>;

const notDeleted = (row: { status: string }) => row.status !== 'deleted';

const GROUP_COLUMNS: ErpColumn<GroupRow>[] = [
  { field: 'status', title: '상태', width: 64, noExport: true, render: (r) => ROW_STATUS_LABEL[r.status] },
  { field: 'groupCode', title: '그룹코드 *', minWidth: 120, editable: (r) => r.status === 'new' },
  { field: 'groupName', title: '그룹명 *', minWidth: 120, editable: notDeleted },
  { field: 'description', title: '설명', minWidth: 160, editable: notDeleted },
  { field: 'useYn', title: '사용', type: 'yn', width: 64, disabled: (r) => r.status === 'deleted' },
  { field: 'activeCodeCount', title: '사용 코드', type: 'number', width: 90 },
  { field: 'codeCount', title: '전체 코드', type: 'number', width: 90 },
];

const CODE_COLUMNS: ErpColumn<CodeRow>[] = [
  { field: 'status', title: '상태', width: 64, noExport: true, render: (r) => ROW_STATUS_LABEL[r.status] },
  { field: 'code', title: '코드 *', minWidth: 100, editable: (r) => r.status === 'new' },
  { field: 'codeName', title: '코드명 *', minWidth: 140, editable: notDeleted },
  { field: 'sortOrder', title: '순서', type: 'number', width: 80, editable: notDeleted },
  { field: 'useYn', title: '사용', type: 'yn', width: 64, disabled: (r) => r.status === 'deleted' },
];

/** 입력 중 허용하지 않는 글자를 걸러 낸다 */
const cleanGroupCode = (v: unknown) => String(v ?? '').toUpperCase().replace(/[^A-Z0-9_]/g, '');
const cleanCode = (v: unknown) => String(v ?? '').replace(/[^A-Za-z0-9_-]/g, '');

export default function CodeGroupPage() {
  const groupGridRef = useRef<ErpGridHandle<GroupRow>>(null);
  const codeGridRef = useRef<ErpGridHandle<CodeRow>>(null);
  const groups = useGridChanges<CodeGroup>(groupGridRef);
  const codes = useGridChanges<Code>(codeGridRef);

  const [draft, setDraft] = useState<GroupSearch>({ keyword: '', useYn: '' });
  const [applied, setApplied] = useState<GroupSearch>(draft);
  /** 오른쪽에 코드를 보여주는 그룹의 key */
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedCodeKey, setSelectedCodeKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const selected = selectedKey ? groups.current(selectedKey) ?? null : null;
  const selectedCode = selectedCodeKey ? codes.current(selectedCodeKey) ?? null : null;
  const changeCount = groups.changed.length + codes.changed.length;
  usePageDirty(changeCount > 0);

  const loadCodes = async (groupCode: string | null) => {
    setSelectedCodeKey(null);
    codes.load(groupCode ? await codeApi.codes(groupCode, true) : [], (c) => `c-${c.code}`);
  };

  /** 그룹 목록을 다시 불러온다. keepGroupCode 가 목록에 있으면 그 그룹을 다시 선택한다 */
  const loadGroups = async (search: GroupSearch, keepGroupCode?: string) => {
    setLoading(true);
    try {
      const list = await codeApi.groups(search);
      groups.load(list, (g) => `g-${g.groupCode}`);
      const keep = keepGroupCode ? list.find((g) => g.groupCode === keepGroupCode) : undefined;
      const key = keep ? `g-${keep.groupCode}` : null;
      setSelectedKey(key);
      groupGridRef.current?.selectRow(key);
      await loadCodes(keep?.groupCode ?? null);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadGroups(applied);
  }, []);

  const search = () => {
    if (changeCount > 0 && !window.confirm('저장하지 않은 변경을 버리고 다시 조회할까요?')) return;
    setApplied(draft);
    void loadGroups(draft, selected?.groupCode);
  };

  const selectGroup = (row: GroupRow) => {
    if (row.key === selectedKey) return;
    if (codes.changed.length > 0 && !window.confirm('저장하지 않은 코드 변경을 버리고 다른 그룹을 볼까요?')) {
      groupGridRef.current?.selectRow(selectedKey);
      return;
    }
    setSelectedKey(row.key);
    // 저장 전 신규 그룹은 아직 코드가 없다
    void loadCodes(row.status === 'new' ? null : row.groupCode);
  };

  const addGroup = () => {
    if (codes.changed.length > 0 && !window.confirm('저장하지 않은 코드 변경을 버리고 새 그룹을 추가할까요?')) return;
    const row = groups.add({ groupCode: '', groupName: '', description: null, useYn: 'Y', codeCount: 0, activeCodeCount: 0 });
    setSelectedKey(row.key);
    void loadCodes(null);
  };

  const toggleDeleteGroup = () => {
    if (!selected) return;
    if (selected.status !== 'deleted' && selected.status !== 'new' && selected.codeCount > 0) {
      toast.error(
        `'${selected.groupName}' 그룹에 코드가 ${selected.codeCount}개 있어 삭제할 수 없습니다. 오른쪽에서 코드를 먼저 삭제하고 저장하세요.`,
      );
      return;
    }
    groups.toggleDelete(selected.key);
    if (selected.status === 'new') setSelectedKey(null);
  };

  const addCode = () => {
    if (!selected || selected.status === 'new') return;
    const maxOrder = codes.all().reduce((max, c) => Math.max(max, c.sortOrder), 0);
    const row = codes.add({ code: '', codeName: '', sortOrder: maxOrder + 1, useYn: 'Y' });
    setSelectedCodeKey(row.key);
  };

  const toggleDeleteCode = () => {
    if (!selectedCode) return;
    codes.toggleDelete(selectedCode.key);
    if (selectedCode.status === 'new') setSelectedCodeKey(null);
  };

  /** 저장 전 검사: 필수값, 화면 안 중복. 문제가 있으면 그 행을 선택하고 메시지를 돌려준다 */
  const validate = (): string | null => {
    const liveGroups = groups.all().filter(notDeleted);
    for (const g of groups.changed.filter(notDeleted)) {
      if (!g.groupCode || !g.groupName.trim()) {
        setSelectedKey(g.key);
        groupGridRef.current?.selectRow(g.key);
        return '그룹코드와 그룹명을 입력하세요.';
      }
      if (liveGroups.filter((x) => x.groupCode === g.groupCode).length > 1) {
        groupGridRef.current?.selectRow(g.key);
        return `그룹코드가 중복됩니다: ${g.groupCode}`;
      }
    }
    const liveCodes = codes.all().filter(notDeleted);
    for (const c of codes.changed.filter(notDeleted)) {
      if (!c.code || !c.codeName.trim()) {
        setSelectedCodeKey(c.key);
        codeGridRef.current?.selectRow(c.key);
        return '코드와 코드명을 입력하세요.';
      }
      if (liveCodes.filter((x) => x.code === c.code).length > 1) {
        codeGridRef.current?.selectRow(c.key);
        return `코드가 중복됩니다: ${c.code}`;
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
      const count = await codeApi.save({
        groups: groups.changed
          .filter((g) => g.status === 'new' || g.status === 'dirty')
          .map((g) => ({
            added: g.status === 'new',
            groupCode: g.groupCode,
            groupName: g.groupName.trim(),
            description: g.description?.trim() || null,
            useYn: g.useYn,
          })),
        deletedGroups: groups.changed.filter((g) => g.status === 'deleted').map((g) => g.groupCode),
        codeGroupCode: selected && selected.status !== 'new' ? selected.groupCode : null,
        codes: codes.changed
          .filter((c) => c.status === 'new' || c.status === 'dirty')
          .map((c) => ({
            added: c.status === 'new',
            code: c.code,
            codeName: c.codeName.trim(),
            sortOrder: Number(c.sortOrder) || 0,
            useYn: c.useYn,
          })),
        deletedCodes: codes.changed.filter((c) => c.status === 'deleted').map((c) => c.code),
      });
      const keep = selected && selected.status !== 'deleted' ? selected.groupCode : undefined;
      await loadGroups(applied, keep);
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
    excel: {
      onClick: () => void groupGridRef.current?.exportExcel('공통코드그룹', '코드그룹'),
      disabled: groups.rows.length === 0,
    },
  });

  return (
    <PageLayout
      search={
        <SearchPanel onSearch={search}>
          <SearchField label="그룹">
            <input
              className="input"
              value={draft.keyword}
              placeholder="그룹코드 또는 그룹명"
              onChange={(e) => setDraft({ ...draft, keyword: e.target.value })}
            />
          </SearchField>
          <SearchField label="사용 여부">
            <select
              className="input"
              value={draft.useYn}
              onChange={(e) => setDraft({ ...draft, useYn: e.target.value as GroupSearch['useYn'] })}
            >
              <option value="">전체</option>
              <option value="Y">사용</option>
              <option value="N">사용 안 함</option>
            </select>
          </SearchField>
        </SearchPanel>
      }
    >
      <Split direction="horizontal" sizes={[3, 2]}>
        <Panel
          title={`코드그룹 (${groups.rows.length})`}
          actions={
            <>
              <button type="button" className="btn btn-small" onClick={addGroup} disabled={loading || saving}>
                추가
              </button>
              <button type="button" className="btn btn-small" onClick={toggleDeleteGroup} disabled={!selected || saving}>
                {selected?.status === 'deleted' ? '삭제 취소' : '삭제'}
              </button>
            </>
          }
        >
          <ErpGrid
            gridRef={groupGridRef}
            fill
            rangeCopy
            ariaLabel="코드그룹 목록"
            columns={GROUP_COLUMNS}
            data={groups.rows}
            rowKey="key"
            rowClass={rowStatusClass}
            placeholder={loading ? '불러오는 중…' : '조건에 맞는 코드그룹이 없습니다.'}
            onRowClick={selectGroup}
            onCellChange={(row, field, value) =>
              groups.update(row.key, { [field]: field === 'groupCode' ? cleanGroupCode(value) : value })
            }
          />
        </Panel>
        <Panel
          title={selected ? `${selected.groupName || '(새 그룹)'} 코드 (${codes.rows.length})` : '코드'}
          actions={
            <>
              <button
                type="button"
                className="btn btn-small"
                onClick={addCode}
                disabled={!selected || selected.status === 'new' || selected.status === 'deleted' || saving}
                title={selected?.status === 'new' ? '새 그룹은 저장한 뒤에 코드를 추가할 수 있습니다.' : undefined}
              >
                추가
              </button>
              <button type="button" className="btn btn-small" onClick={toggleDeleteCode} disabled={!selectedCode || saving}>
                {selectedCode?.status === 'deleted' ? '삭제 취소' : '삭제'}
              </button>
              <button
                type="button"
                className="btn btn-small"
                onClick={() => void codeGridRef.current?.exportExcel(`공통코드_${selected?.groupCode}`, selected?.groupName)}
                disabled={!selected || codes.rows.length === 0}
              >
                엑셀
              </button>
            </>
          }
        >
          <ErpGrid
            gridRef={codeGridRef}
            fill
            rangeCopy
            ariaLabel="코드 목록"
            columns={CODE_COLUMNS}
            data={codes.rows}
            rowKey="key"
            rowClass={rowStatusClass}
            placeholder={
              !selected
                ? '왼쪽에서 그룹을 선택하세요.'
                : selected.status === 'new'
                  ? '새 그룹은 저장한 뒤에 코드를 추가할 수 있습니다.'
                  : '코드가 없습니다.'
            }
            onRowClick={(row) => setSelectedCodeKey(row.key)}
            onCellChange={(row, field, value) =>
              codes.update(row.key, {
                [field]: field === 'code' ? cleanCode(value) : field === 'sortOrder' ? Number(value) || 0 : value,
              })
            }
          />
        </Panel>
      </Split>
      <p className="muted hint">
        셀을 더블클릭해서 고치고 상단 저장 버튼으로 한 번에 저장합니다. 그룹코드·코드는 저장한 뒤에는 바꿀 수 없습니다.
      </p>
    </PageLayout>
  );
}
