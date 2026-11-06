import { useMemo, useRef, useState } from 'react';
import ErpGrid, { type ErpGridHandle } from '../../components/grid/ErpGrid';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import { usePageActions } from '../../layouts/pageScope';
import { ordersOf, SAMPLE, searchCustomers, type Customer } from './sampleData';
import { CUSTOMER_COLUMNS, GuideSearch, ORDER_COLUMNS, useGuideSearch } from './shared';

/** 견본 3. 좌우 2그리드: 왼쪽 기준 목록에서 고르면 오른쪽에 관련 목록 */
export default function GuideHorizontal2() {
  const customerGridRef = useRef<ErpGridHandle<Customer>>(null);
  const [selected, setSelected] = useState<Customer | null>(null);
  const { draft, setDraft, applied, search } = useGuideSearch(() => {
    setSelected(null);
    customerGridRef.current?.selectRow(null);
  });

  const customers = useMemo(() => searchCustomers(SAMPLE.customers, applied), [applied]);
  const orders = useMemo(() => (selected ? ordersOf(selected.customerCode, applied) : []), [selected, applied]);

  usePageActions({
    search: { onClick: search },
    excel: {
      onClick: () => void customerGridRef.current?.exportExcel('거래처목록', '거래처'),
      disabled: customers.length === 0,
    },
  });

  return (
    <PageLayout
      search={
        <GuideSearch value={draft} onChange={setDraft} onSearch={search} fields={['keyword', 'region', 'period', 'status']} />
      }
    >
      <Split direction="horizontal" sizes={[2, 3]}>
        <Panel title={`거래처 (${customers.length}곳)`}>
          <ErpGrid
            gridRef={customerGridRef}
            fill
            rangeCopy
            ariaLabel="거래처 목록"
            columns={CUSTOMER_COLUMNS}
            data={customers}
            rowKey="customerCode"
            placeholder="조건에 맞는 거래처가 없습니다."
            onRowClick={setSelected}
          />
        </Panel>
        <Panel title={selected ? `${selected.customerName} 주문 (${orders.length}건)` : '주문'}>
          <ErpGrid
            fill
            rangeCopy
            ariaLabel="거래처 주문 목록"
            columns={ORDER_COLUMNS}
            data={orders}
            rowKey="orderNo"
            placeholder={selected ? '기간 안에 주문이 없습니다.' : '왼쪽에서 거래처를 선택하세요.'}
          />
        </Panel>
      </Split>
    </PageLayout>
  );
}
