import { useMemo, useState } from 'react';
import ErpGrid, { type ErpColumn } from '../../components/grid/ErpGrid';
import { rowStatusClass, type RowStatus } from '../../components/grid/useGridChanges';
import { Panel } from '../../components/layout/PageLayout';
import type { PayItem } from './payApi';

/** 화면에서 다루는 항목 한 줄 (key 는 화면 안 식별자, status 는 신규·수정 표시용) */
export type PayItemRow = PayItem & { key: string; status: RowStatus };

/** 어떤 목록인지에 따라 보여 주는 칸이 다르다 */
export type PayItemVariant = 'salaryPay' | 'salaryDeduct' | 'severancePay' | 'severanceDeduct';

const TAX_OPTIONS = [
  { value: 'TAXABLE', label: '과세' },
  { value: 'NONTAX', label: '비과세' },
];

const CALC_OPTIONS = [
  { value: 'SYSTEM', label: '법정 자동' },
  { value: 'FORMULA', label: '산출식' },
  { value: 'INPUT', label: '직접 입력' },
];

const isUser = (r: PayItemRow) => r.baseYn === 'N';
const isSystem = (r: PayItemRow) => r.calcType === 'SYSTEM';

const baseColumn: ErpColumn<PayItemRow> = {
  field: 'baseYn',
  title: '기본',
  width: 60,
  noExport: true,
  render: (r) => (r.baseYn === 'Y' ? '●' : ''),
};

function columnsOf(variant: PayItemVariant): ErpColumn<PayItemRow>[] {
  switch (variant) {
    case 'salaryPay':
      return [
        { field: 'taxType', title: '과세여부', type: 'select', options: TAX_OPTIONS, width: 84, editable: isUser },
        {
          field: 'nontaxCode',
          title: '코드',
          width: 64,
          editable: (r) => isUser(r) && r.taxType === 'NONTAX',
        },
        { field: 'itemName', title: '항목명 *', minWidth: 110, editable: isUser },
        {
          field: 'limitAmount',
          title: '월 한도',
          type: 'amount',
          width: 96,
          editable: (r) => r.taxType === 'NONTAX',
        },
        { field: 'useYn', title: '사용', type: 'yn', width: 56, disabled: isSystem },
        { field: 'calcFormula', title: '산출방법', minWidth: 110, editable: true },
        { field: 'ordinaryWageYn', title: '통상임금', type: 'yn', width: 72 },
        { field: 'severanceYn', title: '퇴직금', type: 'yn', width: 64 },
        baseColumn,
      ];
    case 'salaryDeduct':
      return [
        { field: 'itemName', title: '항목명 *', minWidth: 110, editable: isUser },
        {
          field: 'calcType',
          title: '계산',
          type: 'select',
          options: CALC_OPTIONS,
          width: 84,
          // 법정 자동계산은 기본 항목만 쓸 수 있다
          editable: (r) => isUser(r),
        },
        { field: 'useYn', title: '사용', type: 'yn', width: 56, disabled: isSystem },
        { field: 'calcFormula', title: '산출방법', minWidth: 120, editable: (r) => !isSystem(r) },
        baseColumn,
      ];
    case 'severancePay':
      return [
        { field: 'itemName', title: '항목명 *', minWidth: 120, editable: isUser },
        { field: 'taxType', title: '항목성격', type: 'select', options: TAX_OPTIONS, width: 90, editable: isUser },
        { field: 'useYn', title: '사용', type: 'yn', width: 56, disabled: isSystem },
        baseColumn,
      ];
    case 'severanceDeduct':
      return [
        { field: 'itemName', title: '항목명 *', minWidth: 120, editable: isUser },
        { field: 'useYn', title: '사용', type: 'yn', width: 56, disabled: isSystem },
        baseColumn,
      ];
  }
}

interface PayItemPanelProps {
  title: string;
  variant: PayItemVariant;
  rows: PayItemRow[];
  onChange: (key: string, patch: Partial<PayItem>) => void;
  onAdd: () => void;
  onDelete: (key: string) => void;
  onMove: (key: string, direction: -1 | 1) => void;
}

/** 지급·공제 항목 목록 한 칸 (▲▼ 순서, 추가, 삭제, 칸 편집) */
export default function PayItemPanel({ title, variant, rows, onChange, onAdd, onDelete, onMove }: PayItemPanelProps) {
  const columns = useMemo(() => columnsOf(variant), [variant]);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = rows.find((r) => r.key === selectedKey) ?? null;
  const index = selected ? rows.indexOf(selected) : -1;

  return (
    <Panel
      title={`${title} (${rows.length})`}
      actions={
        <>
          <button
            type="button"
            className="btn btn-small"
            aria-label="위로"
            title="위로"
            disabled={index <= 0}
            onClick={() => selected && onMove(selected.key, -1)}
          >
            ▲
          </button>
          <button
            type="button"
            className="btn btn-small"
            aria-label="아래로"
            title="아래로"
            disabled={index < 0 || index >= rows.length - 1}
            onClick={() => selected && onMove(selected.key, 1)}
          >
            ▼
          </button>
          <button type="button" className="btn btn-small" onClick={onAdd}>
            추가
          </button>
          <button
            type="button"
            className="btn btn-small"
            disabled={!selected || selected.baseYn === 'Y'}
            title={selected?.baseYn === 'Y' ? '기본 항목은 삭제할 수 없습니다. 사용을 해제하세요.' : undefined}
            onClick={() => {
              if (!selected) return;
              onDelete(selected.key);
              setSelectedKey(null);
            }}
          >
            삭제
          </button>
        </>
      }
    >
      <ErpGrid
        fill
        ariaLabel={title}
        columns={columns}
        data={rows}
        rowKey="key"
        rowClass={rowStatusClass}
        placeholder="항목이 없습니다."
        onRowClick={(row) => setSelectedKey(row.key)}
        onCellChange={(row, field, value) => onChange(row.key, { [field]: value } as Partial<PayItem>)}
      />
    </Panel>
  );
}
