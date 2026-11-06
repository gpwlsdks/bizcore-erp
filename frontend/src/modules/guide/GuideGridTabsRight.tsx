import { useMemo } from 'react';
import ErpGrid from '../../components/grid/ErpGrid';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import Tabs from '../../components/layout/Tabs';
import { usePageActions } from '../../layouts/pageScope';
import { ordersOf, searchCustomers } from './sampleData';
import {
  CUSTOMER_COLUMNS,
  CustomerForm,
  GuideSearch,
  ORDER_COLUMNS,
  useCustomerEditor,
  useGuideSearch,
} from './shared';

/** 견본 8. 1그리드 + 우측 탭: 목록에서 고른 행의 여러 정보를 탭으로 나눠 본다 */
export default function GuideGridTabsRight() {
  const editor = useCustomerEditor();
  const { draft, setDraft, applied, search } = useGuideSearch(editor.clear);
  const customers = useMemo(() => searchCustomers(editor.customers, applied), [editor.customers, applied]);
  const customerCode = editor.draft?.customerCode;
  const orders = useMemo(() => (customerCode ? ordersOf(customerCode, applied) : []), [customerCode, applied]);

  const runSearch = () => {
    if (editor.dirty && !window.confirm('저장하지 않은 변경을 버리고 다시 조회할까요?')) return;
    search();
  };

  usePageActions({
    search: { onClick: runSearch },
    save: { onClick: editor.save, disabled: !editor.dirty },
    excel: { onClick: () => void editor.gridRef.current?.exportExcel('거래처목록', '거래처'), disabled: customers.length === 0 },
  });

  const pickFirst = <p className="muted">목록에서 거래처를 선택하세요.</p>;

  return (
    <PageLayout
      search={
        <GuideSearch value={draft} onChange={setDraft} onSearch={runSearch} fields={['keyword', 'region', 'period', 'status']} />
      }
    >
      <Split direction="horizontal" sizes={[2, 3]}>
        <Panel title={`거래처 (${customers.length}곳)`}>
          <ErpGrid
            gridRef={editor.gridRef}
            fill
            ariaLabel="거래처 목록"
            columns={CUSTOMER_COLUMNS}
            data={customers}
            rowKey="customerCode"
            placeholder="조건에 맞는 거래처가 없습니다."
            onRowClick={editor.select}
          />
        </Panel>
        <Panel title={editor.draft ? `${editor.draft.customerName}${editor.dirty ? ' (수정 중)' : ''}` : '거래처 상세'}>
          <Tabs
            tabs={[
              {
                key: 'info',
                title: '기본정보',
                content: (
                  <div className="tab-scroll">
                    <CustomerForm value={editor.draft} onChange={editor.setDraft} />
                  </div>
                ),
              },
              {
                key: 'orders',
                title: `주문 내역${editor.draft ? ` (${orders.length})` : ''}`,
                content: editor.draft ? (
                  <ErpGrid
                    fill
                    ariaLabel="거래처 주문 내역"
                    columns={ORDER_COLUMNS}
                    data={orders}
                    rowKey="orderNo"
                    placeholder="기간 안에 주문이 없습니다."
                  />
                ) : (
                  pickFirst
                ),
              },
              {
                key: 'memo',
                title: '메모',
                content: editor.draft ? (
                  <label className="field memo-field">
                    <span>비고 (기본정보 탭의 비고와 같은 값)</span>
                    <textarea
                      className="input textarea"
                      value={editor.draft.remark}
                      maxLength={500}
                      onChange={(e) => editor.setDraft({ ...editor.draft!, remark: e.target.value })}
                    />
                  </label>
                ) : (
                  pickFirst
                ),
              },
            ]}
          />
        </Panel>
      </Split>
    </PageLayout>
  );
}
