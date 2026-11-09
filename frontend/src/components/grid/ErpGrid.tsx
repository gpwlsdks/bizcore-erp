import { useContext, useEffect, useImperativeHandle, useRef, type Ref } from 'react';
import {
  TabulatorFull,
  type CellComponent,
  type ColumnDefinition,
  type Options,
  type RowComponent,
} from 'tabulator-tables';
import 'tabulator-tables/dist/css/tabulator_simple.min.css';
import { VisibleContext } from '../layout/visibility';

/**
 * 모든 화면이 함께 쓰는 공통 그리드 (내부 구현: Tabulator).
 * 화면에서는 Tabulator 를 직접 쓰지 말고 이 컴포넌트만 쓴다.
 * 나중에 그리드 제품을 바꾸더라도 이 파일만 고치면 되도록 하기 위해서다.
 */

type FieldOf<T> = Extract<keyof T, string>;

export interface ErpColumn<T> {
  field: FieldOf<T>;
  title: string;
  /**
   * text: 글자, number: 오른쪽 정렬 숫자, amount: 천 단위 쉼표 금액,
   * yn: Y/N 체크박스 (누르면 바로 바뀜), select: options 중에서 고르는 칸
   */
  type?: 'text' | 'number' | 'amount' | 'yn' | 'select';
  /** select 칸의 선택지. 값은 value 로 저장되고 화면·엑셀에는 label 이 보인다 */
  options?: { value: string; label: string }[];
  /** 맨 아래 합계 줄에 이 칸의 합계를 보인다 (number, amount) */
  sum?: boolean;
  width?: number;
  minWidth?: number;
  /** 가로 스크롤해도 왼쪽에 고정 */
  frozen?: boolean;
  /** 기본 글자 대신 보여줄 내용. 문자열은 글자로만 들어간다 (HTML 해석 안 함) */
  render?: (row: T) => string | HTMLElement;
  /** yn 칸을 잠글 조건 */
  disabled?: (row: T) => boolean;
  /**
   * 셀을 더블클릭(또는 선택 후 Enter)해서 고칠 수 있는지. 함수면 행마다 판단한다.
   * 고친 값은 onCellChange 로 전달된다. (yn 칸은 editable 없이 항상 클릭으로 바뀐다)
   */
  editable?: boolean | ((row: T) => boolean);
  /** 엑셀 내보내기에서 뺄 칸 */
  noExport?: boolean;
}

export interface ErpColumnGroup<T> {
  title: string;
  columns: ErpColumn<T>[];
}

export interface ErpGridHandle<T> {
  /** 행 값을 바꾸고 다시 그린다 (트리 하위 행도 찾는다) */
  updateRow: (key: unknown, patch: Partial<T>) => void;
  /** 행 추가. parentKey 가 있으면 그 행의 하위로 넣는다 (tree 모드) */
  addRow: (row: T, parentKey?: unknown) => Promise<void>;
  /** 행 삭제 (그리드에서만 지운다. 서버 삭제는 화면이 저장할 때 따로 한다) */
  deleteRow: (key: unknown) => void;
  /** 선택 표시할 행 (null 이면 선택 해제) */
  selectRow: (key: unknown) => void;
  /** 화면에 보이는 칸 그대로 엑셀 파일로 내려받는다 */
  exportExcel: (fileName: string, sheetName?: string) => Promise<void>;
}

interface ErpGridProps<T> {
  columns: (ErpColumn<T> | ErpColumnGroup<T>)[];
  data: T[];
  /** 행을 구분하는 필드 */
  rowKey: FieldOf<T>;
  /** true 면 각 행의 _children 배열을 하위 행으로 그린다 */
  tree?: boolean;
  /** 이 높이를 넘으면 그리드 안에서 스크롤 (많은 행도 빠르게 그린다) */
  maxHeight?: number | string;
  /** true 면 감싼 영역(Panel 등)의 높이를 꽉 채운다. maxHeight 는 무시된다 */
  fill?: boolean;
  placeholder?: string;
  /** 엑셀처럼 셀 범위를 끌어서 선택하고 Ctrl+C 로 복사 */
  rangeCopy?: boolean;
  ariaLabel?: string;
  onRowClick?: (row: T) => void;
  /** yn 칸이나 편집 칸에서 값이 바뀌었을 때 (row 는 바뀐 뒤의 값) */
  onCellChange?: (row: T, field: FieldOf<T>, value: unknown) => void;
  /** 행에 붙일 class (예: 신규·수정·삭제 행 색 구분). 행 값이 바뀌면 다시 계산된다 */
  rowClass?: (row: T) => string | undefined;
  gridRef?: Ref<ErpGridHandle<T>>;
}

const SELECTED_CLASS = 'erp-row-selected';

function isGroup<T>(c: ErpColumn<T> | ErpColumnGroup<T>): c is ErpColumnGroup<T> {
  return 'columns' in c;
}

function textElement(text: string) {
  const span = document.createElement('span');
  span.textContent = text;
  return span;
}

/**
 * Tabulator 는 받은 행 객체를 그대로 고쳐 쓴다 (셀을 고치면 원본 객체 값이 바뀜).
 * 화면이 가진 원본(서버 값)과 비교할 수 있도록 항상 복사본을 넘긴다.
 */
function cloneRows<R>(rows: R[]): R[] {
  return rows.map((row) => {
    const copy = { ...row } as R & { _children?: unknown };
    if (Array.isArray(copy._children)) copy._children = cloneRows(copy._children);
    return copy;
  });
}

/** select 칸의 값을 화면 글자로 */
function labelOf(column: { options?: { value: string; label: string }[] }, value: unknown) {
  if (value === null || value === undefined || value === '') return '';
  return column.options?.find((o) => o.value === value)?.label ?? String(value);
}

const formatNumber = (value: unknown) =>
  value === null || value === undefined || value === '' ? '' : Number(value).toLocaleString('ko-KR');

export default function ErpGrid<T extends object>({
  columns,
  data,
  rowKey,
  tree = false,
  maxHeight = 520,
  fill = false,
  placeholder = '데이터가 없습니다.',
  rangeCopy = false,
  ariaLabel,
  onRowClick,
  onCellChange,
  rowClass,
  gridRef,
}: ErpGridProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<TabulatorFull | null>(null);
  const builtRef = useRef(false);
  /** 숨겨진 동안 받은 data 를 아직 그리드에 넘기지 않았는지 */
  const pendingDataRef = useRef(false);
  const selectedKeyRef = useRef<unknown>(null);

  // Tabulator 이벤트는 처음 한 번만 연결하므로, 최신 값은 ref 로 읽는다
  const dataRef = useRef(data);
  const callbacksRef = useRef({ onRowClick, onCellChange, rowClass });
  const placeholderRef = useRef(placeholder);
  dataRef.current = data;
  callbacksRef.current = { onRowClick, onCellChange, rowClass };
  placeholderRef.current = placeholder;

  // 숨겨진 탭 안에서 데이터를 받은 Tabulator 는 다시 보여도 행을 그리지 못한다.
  // 그래서 숨겨져 있는 동안은 데이터를 보관만 하고(pending), 보이는 순간에 넘긴다.
  const visible = useContext(VisibleContext);
  const visibleRef = useRef(visible);
  visibleRef.current = visible;

  const isShown = () => {
    const wrap = containerRef.current?.parentElement;
    return visibleRef.current && !!wrap && wrap.offsetWidth > 0;
  };

  /** 보이는 상태라면: 보관한 데이터가 있으면 넘기고, 없으면 크기에 맞게 다시 그린다 */
  const syncWhenShown = () => {
    const table = tableRef.current;
    if (!table || !builtRef.current || !isShown()) return;
    if (pendingDataRef.current) {
      pendingDataRef.current = false;
      void table.replaceData(cloneRows(dataRef.current));
    } else {
      table.redraw(true);
    }
  };

  const keyOf = (row: RowComponent) => (row.getData() as Record<string, unknown>)[rowKey];

  /** Tabulator 기본 검색은 최상위 행만 보므로 트리 하위까지 직접 찾는다 */
  const findRow = (key: unknown): RowComponent | undefined => {
    const table = tableRef.current;
    if (!table || key === null || key === undefined) return undefined;
    const walk = (rows: RowComponent[]): RowComponent | undefined => {
      for (const row of rows) {
        if (keyOf(row) === key) return row;
        const child = tree ? walk(row.getTreeChildren()) : undefined;
        if (child) return child;
      }
      return undefined;
    };
    return walk(table.getRows());
  };

  // 선택 표시는 행을 다시 그리지 않고 class 만 바꾼다.
  // 다시 그리면 방금 누른 체크박스가 바뀌기 전에 교체되어 클릭이 사라진다.
  // (스크롤로 다시 그려지는 행은 rowFormatter 가 같은 class 를 붙인다)
  const selectRow = (key: unknown) => {
    if (key === selectedKeyRef.current) return;
    findRow(selectedKeyRef.current)?.getElement().classList.remove(SELECTED_CLASS);
    selectedKeyRef.current = key;
    findRow(key)?.getElement().classList.add(SELECTED_CLASS);
  };

  useImperativeHandle(gridRef, () => ({
    updateRow: (key, patch) => {
      const row = findRow(key);
      if (!row) return;
      void row.update(patch).then(() => row.reformat());
    },
    addRow: async (newRow, parentKey) => {
      const table = tableRef.current;
      if (!table) return;
      const key = (newRow as Record<string, unknown>)[rowKey];
      const parent = parentKey === undefined || parentKey === null ? undefined : findRow(parentKey);
      // 화면이 가진 객체가 그리드 편집으로 바뀌지 않도록 복사본을 넣는다
      const [copy] = cloneRows([newRow]);
      if (parent) {
        parent.addTreeChild(copy);
        parent.treeExpand();
      } else {
        await table.addRow(copy);
      }
      selectRow(key);
      void findRow(key)?.scrollTo();
    },
    deleteRow: (key) => {
      if (selectedKeyRef.current === key) selectedKeyRef.current = null;
      void findRow(key)?.delete();
    },
    selectRow,
    exportExcel: async (fileName, sheetName = 'Sheet1') => {
      const table = tableRef.current;
      if (!table) return;
      // 엑셀 라이브러리는 크기가 커서 처음 내보낼 때만 불러온다
      const XLSX = await import('xlsx');
      (window as unknown as { XLSX: unknown }).XLSX = XLSX;
      table.download('xlsx', `${fileName}.xlsx`, { sheetName });
    },
  }));

  useEffect(() => {
    if (!containerRef.current) return;

    const toDefinition = (c: ErpColumn<T>): ColumnDefinition => {
      const definition: ColumnDefinition = {
        title: c.title,
        field: c.field,
        width: c.width,
        minWidth: c.minWidth ?? 60,
        frozen: c.frozen,
        download: !c.noExport,
        // 빈 값이 엑셀에 "null" 글자로 들어가지 않도록, select 칸은 값 대신 글자로
        accessorDownload: (value: unknown) => (c.type === 'select' ? labelOf(c, value) : value ?? ''),
        hozAlign:
          c.type === 'number' || c.type === 'amount' ? 'right' : c.type === 'yn' || c.type === 'select' ? 'center' : 'left',
        headerHozAlign: c.type === 'yn' || c.type === 'select' ? 'center' : 'left',
        headerSort: !tree && c.type !== 'yn',
      };

      if (c.sum) {
        definition.bottomCalc = 'sum';
        definition.bottomCalcFormatter = (cell: CellComponent) => textElement(formatNumber(cell.getValue()));
      }

      if (c.type === 'select') {
        definition.formatter = (cell: CellComponent) => textElement(labelOf(c, cell.getValue()));
      } else if (c.type === 'amount') {
        // 화면에는 쉼표를 넣고, 엑셀에는 숫자 그대로 내보낸다
        definition.formatter = (cell: CellComponent) => textElement(formatNumber(cell.getValue()));
      } else if (c.type === 'yn') {
        definition.formatter = (cell: CellComponent) => {
          const row = cell.getRow().getData() as T;
          const input = document.createElement('input');
          input.type = 'checkbox';
          input.checked = cell.getValue() === 'Y';
          input.disabled = c.disabled?.(row) ?? false;
          input.setAttribute('aria-label', c.title);
          // 마우스와 키보드(스페이스) 모두 change 이벤트로 받는다
          input.addEventListener('change', () => {
            const value = input.checked ? 'Y' : 'N';
            const hadFocus = document.activeElement === input;
            const rowComponent = cell.getRow();
            void rowComponent.update({ [c.field]: value }).then(() => {
              callbacksRef.current.onCellChange?.(rowComponent.getData() as T, c.field, value);
              // 키보드로 바꿨다면 다시 그려진 체크박스에 포커스를 돌려준다
              if (!hadFocus) return;
              requestAnimationFrame(() => {
                const element = cell.getElement();
                if (element instanceof HTMLElement) element.querySelector('input')?.focus();
              });
            });
          });
          return input;
        };
      } else if (c.render) {
        const render = c.render;
        definition.formatter = (cell: CellComponent) => {
          const result = render(cell.getRow().getData() as T);
          return typeof result === 'string' ? textElement(result) : result;
        };
      }

      if (c.editable && c.type !== 'yn') {
        const editable = c.editable;
        if (c.type === 'select') {
          definition.editor = 'list';
          definition.editorParams = { values: Object.fromEntries((c.options ?? []).map((o) => [o.value, o.label])) };
        } else {
          definition.editor = c.type === 'number' || c.type === 'amount' ? 'number' : 'input';
        }
        definition.editable =
          typeof editable === 'function' ? (cell: CellComponent) => editable(cell.getRow().getData() as T) : true;
      }
      return definition;
    };

    const rowClassOf = (row: RowComponent) => callbacksRef.current.rowClass?.(row.getData() as T) ?? '';
    const hasEditable = columns.some((c) =>
      (isGroup(c) ? c.columns : [c]).some((col) => col.editable && col.type !== 'yn'),
    );

    const options: Options = {
      index: rowKey,
      columns: columns.map((c) =>
        isGroup(c) ? { title: c.title, headerHozAlign: 'center', columns: c.columns.map(toDefinition) } : toDefinition(c),
      ),
      layout: 'fitDataStretch',
      ...(fill ? { height: '100%' } : { maxHeight }),
      // 빈 표를 그릴 때마다 최신 문구를 읽는다
      placeholder: () => placeholderRef.current,
      rowFormatter: (row) => {
        const element = row.getElement();
        element.classList.toggle(SELECTED_CLASS, keyOf(row) === selectedKeyRef.current);
        // 화면이 정한 행 class (이전에 붙인 것은 떼고 새로 붙인다)
        const previous = element.dataset.erpRowClass;
        if (previous) element.classList.remove(...previous.split(' '));
        const next = rowClassOf(row);
        if (next) element.classList.add(...next.split(' '));
        element.dataset.erpRowClass = next;
      },
      // 편집 칸은 더블클릭으로 고친다 (한 번 클릭은 행 선택·범위 선택)
      ...(hasEditable && ({ editTriggerEvent: 'dblclick' } as Options)),
      ...(tree && {
        dataTree: true,
        dataTreeStartExpanded: true,
        dataTreeChildIndent: 18,
        dataTreeElementColumn: (isGroup(columns[0]) ? columns[0].columns[0] : columns[0]).field,
      }),
      ...(rangeCopy && {
        selectableRange: 1,
        selectableRangeColumns: false,
        clipboard: 'copy',
        clipboardCopyRowRange: 'range',
        clipboardCopyStyled: false,
        clipboardCopyConfig: { columnHeaders: false, columnGroups: false },
      }),
    };

    const visibleAtStart = isShown();
    pendingDataRef.current = !visibleAtStart;

    const table = new TabulatorFull(containerRef.current, {
      ...options,
      data: visibleAtStart ? cloneRows(dataRef.current) : [],
    });
    tableRef.current = table;
    const initialData = dataRef.current;

    table.on('tableBuilt', () => {
      // React 개발 모드는 화면을 두 번 만들었다 지우므로, 이미 버린 그리드의 이벤트는 무시한다
      if (tableRef.current !== table) return;
      builtRef.current = true;
      if (pendingDataRef.current) syncWhenShown();
      // 만드는 도중에 data 가 바뀌었으면 반영
      else if (dataRef.current !== initialData) void table.replaceData(cloneRows(dataRef.current));
    });
    table.on('rowClick', (_e, row) => {
      selectRow(keyOf(row));
      callbacksRef.current.onRowClick?.(row.getData() as T);
    });
    table.on('cellEdited', (cell) => {
      callbacksRef.current.onCellChange?.(
        cell.getRow().getData() as T,
        cell.getField() as FieldOf<T>,
        cell.getValue(),
      );
    });

    // 탭이 아닌 다른 이유로 숨겨졌다 보이는 경우를 위해 크기 변화도 함께 본다
    const wrap = containerRef.current.parentElement;
    let wasShown = visibleAtStart;
    let syncTimer: ReturnType<typeof setTimeout> | undefined;
    const visibilityObserver = new ResizeObserver(() => {
      const shown = isShown();
      if (shown && !wasShown) {
        clearTimeout(syncTimer);
        syncTimer = setTimeout(syncWhenShown, 0);
      }
      wasShown = shown;
    });
    if (wrap) visibilityObserver.observe(wrap);

    return () => {
      clearTimeout(syncTimer);
      visibilityObserver.disconnect();
      builtRef.current = false;
      tableRef.current = null;
      try {
        table.destroy();
      } catch (e) {
        // 정리 중 오류로 화면 전체가 깨지지 않도록 기록만 한다
        console.warn('그리드 정리 중 오류', e);
      }
    };
    // 칸 구성과 모드는 처음 만들 때만 정한다 (화면마다 고정)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 화면에서 data 를 새로 넘기면 (조회, 저장 후) 통째로 다시 그린다. 숨겨져 있으면 보일 때까지 미룬다
  useEffect(() => {
    const table = tableRef.current;
    if (!table || !builtRef.current) return;
    if (!isShown()) {
      pendingDataRef.current = true;
      return;
    }
    void table.replaceData(cloneRows(data));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  // 탭이 바뀌어 이 그리드가 보이게 되면 맞춰 준다 (화면 반영이 끝난 뒤에 실행)
  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(syncWhenShown, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Tabulator 는 정리할 때 그리드의 상위 요소를 찾는다.
  // 화면을 떠날 때도 상위 요소가 남아 있도록 한 겹 감싼다.
  return (
    <div className={fill ? 'erp-grid-wrap fill' : 'erp-grid-wrap'} role="region" aria-label={ariaLabel}>
      <div ref={containerRef} className="erp-grid" />
    </div>
  );
}
