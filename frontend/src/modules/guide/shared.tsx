import { useRef, useState } from 'react';
import type { ErpColumn, ErpGridHandle } from '../../components/grid/ErpGrid';
import { SearchField, SearchPanel } from '../../components/layout/PageLayout';
import { useToast } from '../../components/toast/Toast';
import { usePageDirty } from '../../layouts/pageScope';
import {
  REGIONS,
  SAMPLE,
  STATUSES,
  defaultCondition,
  type Customer,
  type Order,
  type OrderHistory,
  type OrderItem,
  type SearchCondition,
} from './sampleData';

/* ---------- 그리드 칸 구성 ---------- */

export const ORDER_COLUMNS: ErpColumn<Order>[] = [
  { field: 'orderNo', title: '주문번호', minWidth: 130 },
  { field: 'customerName', title: '거래처', minWidth: 100 },
  { field: 'orderDate', title: '주문일자', width: 110 },
  { field: 'status', title: '상태', width: 70 },
  { field: 'itemCount', title: '품목수', type: 'number', width: 80, sum: true },
  { field: 'amount', title: '주문금액', type: 'amount', minWidth: 120, sum: true },
];

export const ITEM_COLUMNS: ErpColumn<OrderItem>[] = [
  { field: 'lineNo', title: '순번', type: 'number', width: 70 },
  { field: 'itemCode', title: '품목코드', width: 100 },
  { field: 'itemName', title: '품목명', minWidth: 140 },
  { field: 'qty', title: '수량', type: 'number', width: 80, sum: true },
  { field: 'unitPrice', title: '단가', type: 'amount', width: 110 },
  { field: 'amount', title: '금액', type: 'amount', minWidth: 120, sum: true },
];

export const HISTORY_COLUMNS: ErpColumn<OrderHistory>[] = [
  { field: 'seq', title: '순번', type: 'number', width: 70 },
  { field: 'date', title: '처리일자', width: 110 },
  { field: 'action', title: '처리내용', minWidth: 140 },
  { field: 'userName', title: '처리자', width: 100 },
];

export const CUSTOMER_COLUMNS: ErpColumn<Customer>[] = [
  { field: 'customerCode', title: '거래처코드', width: 110 },
  { field: 'customerName', title: '거래처명', minWidth: 110 },
  { field: 'ceoName', title: '대표자', width: 90 },
  { field: 'region', title: '지역', width: 70 },
  { field: 'useYn', title: '사용', width: 70, render: (row) => (row.useYn === 'Y' ? '사용' : '중지') },
];

/* ---------- 조회조건 ---------- */

type SearchFieldKey = 'period' | 'keyword' | 'status' | 'region';

/** 입력 중인 조건(draft)과 마지막으로 조회한 조건(applied)을 따로 둔다 */
export function useGuideSearch(onSearched?: () => void) {
  const [draft, setDraft] = useState<SearchCondition>(defaultCondition);
  const [applied, setApplied] = useState<SearchCondition>(defaultCondition);
  const search = () => {
    setApplied({ ...draft });
    onSearched?.();
  };
  return { draft, setDraft, applied, search };
}

export function GuideSearch({
  value,
  onChange,
  onSearch,
  fields,
}: {
  value: SearchCondition;
  onChange: (value: SearchCondition) => void;
  onSearch: () => void;
  fields: SearchFieldKey[];
}) {
  const set = (patch: Partial<SearchCondition>) => onChange({ ...value, ...patch });
  return (
    <SearchPanel onSearch={onSearch}>
      {fields.includes('period') && (
        <SearchField label="주문일자" wide>
          <span className="search-range">
            <input
              type="date"
              className="input"
              aria-label="주문일자 시작"
              value={value.from}
              onChange={(e) => set({ from: e.target.value })}
            />
            <span aria-hidden="true">~</span>
            <input
              type="date"
              className="input"
              aria-label="주문일자 끝"
              value={value.to}
              onChange={(e) => set({ to: e.target.value })}
            />
          </span>
        </SearchField>
      )}
      {fields.includes('keyword') && (
        <SearchField label="거래처명">
          <input
            className="input"
            value={value.keyword}
            placeholder="일부만 입력해도 됩니다"
            onChange={(e) => set({ keyword: e.target.value })}
          />
        </SearchField>
      )}
      {fields.includes('region') && (
        <SearchField label="지역">
          <select className="input" value={value.region} onChange={(e) => set({ region: e.target.value })}>
            <option value="">전체</option>
            {REGIONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </SearchField>
      )}
      {fields.includes('status') && (
        <SearchField label="상태">
          <select
            className="input"
            value={value.status}
            onChange={(e) => set({ status: e.target.value as SearchCondition['status'] })}
          >
            <option value="">전체</option>
            {STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </SearchField>
      )}
    </SearchPanel>
  );
}

/* ---------- 거래처 수정 폼 (1그리드 + 폼 화면들이 함께 씀) ---------- */

/**
 * 목록에서 고른 거래처를 폼에서 고치고 저장하는 흐름.
 * 예시라서 저장은 화면 안의 목록만 바꾼다 (실제 화면에서는 저장 API 를 부른다).
 */
export function useCustomerEditor() {
  const gridRef = useRef<ErpGridHandle<Customer>>(null);
  const [customers, setCustomers] = useState<Customer[]>(() => SAMPLE.customers.map((c) => ({ ...c })));
  const [original, setOriginal] = useState<Customer | null>(null);
  const [draft, setDraft] = useState<Customer | null>(null);
  const toast = useToast();

  const dirty =
    !!original && !!draft && (Object.keys(original) as (keyof Customer)[]).some((k) => original[k] !== draft[k]);
  usePageDirty(dirty);

  const select = (customer: Customer) => {
    if (dirty && !window.confirm('저장하지 않은 변경을 버리고 다른 거래처를 볼까요?')) {
      gridRef.current?.selectRow(original?.customerCode ?? null);
      return;
    }
    setOriginal(customer);
    setDraft({ ...customer });
  };

  const clear = () => {
    setOriginal(null);
    setDraft(null);
    gridRef.current?.selectRow(null);
  };

  const save = () => {
    if (!draft) return;
    if (!draft.customerName.trim()) {
      toast.error('거래처명을 입력하세요.');
      return;
    }
    const saved = { ...draft, customerName: draft.customerName.trim() };
    setCustomers((prev) => prev.map((c) => (c.customerCode === saved.customerCode ? saved : c)));
    setOriginal(saved);
    setDraft({ ...saved });
    toast.success(`${saved.customerName} 정보를 저장했습니다. (예시 화면이라 새로고침하면 원래대로 돌아갑니다)`);
  };

  return { gridRef, customers, draft, setDraft, dirty, select, clear, save };
}

export function CustomerForm({
  value,
  onChange,
}: {
  value: Customer | null;
  onChange: (value: Customer) => void;
}) {
  if (!value) return <p className="muted">목록에서 거래처를 선택하세요.</p>;
  const set = (patch: Partial<Customer>) => onChange({ ...value, ...patch });
  return (
    <div className="form-grid">
      <label className="field">
        <span>거래처코드</span>
        <input className="input" value={value.customerCode} readOnly />
      </label>
      <label className="field">
        <span>거래처명 *</span>
        <input className="input" value={value.customerName} maxLength={100} onChange={(e) => set({ customerName: e.target.value })} />
      </label>
      <label className="field">
        <span>사업자번호</span>
        <input className="input" value={value.bizRegNo} maxLength={12} onChange={(e) => set({ bizRegNo: e.target.value })} />
      </label>
      <label className="field">
        <span>대표자</span>
        <input className="input" value={value.ceoName} maxLength={50} onChange={(e) => set({ ceoName: e.target.value })} />
      </label>
      <label className="field">
        <span>전화번호</span>
        <input className="input" value={value.phone} maxLength={20} onChange={(e) => set({ phone: e.target.value })} />
      </label>
      <label className="field">
        <span>지역</span>
        <select className="input" value={value.region} onChange={(e) => set({ region: e.target.value })}>
          {REGIONS.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
      </label>
      <label className="field">
        <span>사용 여부</span>
        <select className="input" value={value.useYn} onChange={(e) => set({ useYn: e.target.value as 'Y' | 'N' })}>
          <option value="Y">사용</option>
          <option value="N">중지</option>
        </select>
      </label>
      <label className="field field-wide">
        <span>비고</span>
        <input className="input" value={value.remark} maxLength={500} onChange={(e) => set({ remark: e.target.value })} />
      </label>
    </div>
  );
}
