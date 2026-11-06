import { useMemo, useRef, useState } from 'react';
import ErpGrid, { type ErpGridHandle } from '../../components/grid/ErpGrid';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import { usePageActions } from '../../layouts/pageScope';
import { itemsOf, ordersOf, SAMPLE, searchCustomers, type Customer, type Order } from './sampleData';
import { CUSTOMER_COLUMNS, GuideSearch, ITEM_COLUMNS, ORDER_COLUMNS, useGuideSearch } from './shared';

/** 견본 4. 좌우 3그리드: 기준 목록 → 관련 목록 → 상세 */
export default function GuideHorizontal3() {
  const customerGridRef = useRef<ErpGridHandle<Customer>>(null);
  const orderGridRef = useRef<ErpGridHandle<Order>>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [order, setOrder] = useState<Order | null>(null);
  const { draft, setDraft, applied, search } = useGuideSearch(() => {
    setCustomer(null);
    setOrder(null);
    customerGridRef.current?.selectRow(null);
  });

  const customers = useMemo(() => searchCustomers(SAMPLE.customers, applied), [applied]);
  const orders = useMemo(() => (customer ? ordersOf(customer.customerCode, applied) : []), [customer, applied]);
  const items = useMemo(() => (order ? itemsOf(order.orderNo) : []), [order]);

  const selectCustomer = (next: Customer) => {
    setCustomer(next);
    setOrder(null);
    orderGridRef.current?.selectRow(null);
  };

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
      <Split direction="horizontal" sizes={[2, 3, 3]}>
        <Panel title={`거래처 (${customers.length}곳)`}>
          <ErpGrid
            gridRef={customerGridRef}
            fill
            ariaLabel="거래처 목록"
            columns={CUSTOMER_COLUMNS}
            data={customers}
            rowKey="customerCode"
            placeholder="조건에 맞는 거래처가 없습니다."
            onRowClick={selectCustomer}
          />
        </Panel>
        <Panel title={customer ? `${customer.customerName} 주문` : '주문'}>
          <ErpGrid
            gridRef={orderGridRef}
            fill
            ariaLabel="주문 목록"
            columns={ORDER_COLUMNS}
            data={orders}
            rowKey="orderNo"
            placeholder={customer ? '기간 안에 주문이 없습니다.' : '왼쪽에서 거래처를 선택하세요.'}
            onRowClick={setOrder}
          />
        </Panel>
        <Panel title={order ? `${order.orderNo} 품목` : '품목'}>
          <ErpGrid
            fill
            ariaLabel="주문 품목"
            columns={ITEM_COLUMNS}
            data={items}
            rowKey="key"
            placeholder={order ? '품목이 없습니다.' : '가운데에서 주문을 선택하세요.'}
          />
        </Panel>
      </Split>
    </PageLayout>
  );
}
