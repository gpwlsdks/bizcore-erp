import { useRef, useState, type RefObject } from 'react';
import type { ErpGridHandle } from './ErpGrid';

/**
 * 그리드에서 추가·수정·삭제한 행을 모아 두었다가 한 번에 저장하는 화면용 훅.
 *
 * - rows: 서버에서 받은 그대로의 목록 (그리드 data 로 넘긴다)
 * - 고친 내용은 그리드 안에서 바로 보이고, 이 훅은 바뀐 행(changes)만 따로 기억한다
 * - 값을 고쳤다가 원래대로 돌려놓으면 변경 목록에서 빠진다
 */

export type RowStatus = 'clean' | 'new' | 'dirty' | 'deleted';

export type EditRow<T> = T & { key: string; status: RowStatus };

export const ROW_STATUS_LABEL: Record<RowStatus, string> = {
  clean: '',
  new: '신규',
  dirty: '수정',
  deleted: '삭제',
};

/** 신규·수정·삭제 행에 색을 입히는 class (ErpGrid rowClass 에 넘긴다) */
export const rowStatusClass = (row: { status: RowStatus }) =>
  row.status === 'clean' ? undefined : `row-${row.status}`;

const sameValues = <T extends object>(a: T, b: T) =>
  (Object.keys(a) as (keyof T)[]).every((k) => k === 'status' || a[k] === b[k]);

export function useGridChanges<T extends object>(gridRef: RefObject<ErpGridHandle<EditRow<T>>>) {
  const [rows, setRows] = useState<EditRow<T>[]>([]);
  const [changes, setChanges] = useState<Map<string, EditRow<T>>>(new Map());
  const seq = useRef(0);

  const original = (key: string) => rows.find((r) => r.key === key);

  /** 지금 값 (바뀐 행이면 바뀐 값, 아니면 서버 값) */
  const current = (key: string) => changes.get(key) ?? original(key);

  /** 서버에서 새로 받은 목록으로 바꾼다. 바뀐 행 기록은 모두 지운다 */
  const load = (list: T[], keyOf: (row: T) => string) => {
    setRows(list.map((row) => ({ ...row, key: keyOf(row), status: 'clean' as const })));
    setChanges(new Map());
  };

  const record = (row: EditRow<T>) => {
    setChanges((prev) => {
      const next = new Map(prev);
      if (row.status === 'clean') next.delete(row.key);
      else next.set(row.key, row);
      return next;
    });
    gridRef.current?.updateRow(row.key, { ...row });
  };

  /** 그리드 칸이나 폼에서 값이 바뀌었을 때 */
  const update = (key: string, patch: Partial<T>) => {
    const base = current(key);
    if (!base || base.status === 'deleted') return;
    const merged = { ...base, ...patch } as EditRow<T>;
    const before = original(key);
    const status: RowStatus =
      base.status === 'new' ? 'new' : before && sameValues(before, merged) ? 'clean' : 'dirty';
    record({ ...merged, status });
  };

  /** 새 행을 그리드 맨 아래에 추가하고 돌려준다 */
  const add = (row: T): EditRow<T> => {
    seq.current += 1;
    const added = { ...row, key: `new-${seq.current}`, status: 'new' as const } as EditRow<T>;
    setChanges((prev) => new Map(prev).set(added.key, added));
    void gridRef.current?.addRow(added);
    return added;
  };

  /** 삭제 표시를 켜고 끈다. 저장 전 신규 행은 바로 없어진다 */
  const toggleDelete = (key: string) => {
    const row = current(key);
    if (!row) return;
    if (row.status === 'new') {
      setChanges((prev) => {
        const next = new Map(prev);
        next.delete(key);
        return next;
      });
      gridRef.current?.deleteRow(key);
      return;
    }
    if (row.status === 'deleted') {
      const before = original(key);
      record({ ...row, status: before && sameValues(before, row) ? 'clean' : 'dirty' });
    } else {
      record({ ...row, status: 'deleted' });
    }
  };

  const changed = [...changes.values()];

  /** 서버 행과 신규 행을 합친 지금 화면의 전체 목록 (중복 검사 등에 쓴다) */
  const all = () => [...rows.map((r) => changes.get(r.key) ?? r), ...changed.filter((r) => r.status === 'new')];

  return { rows, changed, current, all, load, update, add, toggleDelete };
}
