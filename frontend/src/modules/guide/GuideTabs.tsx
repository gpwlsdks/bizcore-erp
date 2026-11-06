import { useMemo, useRef, useState } from 'react';
import ErpGrid, { type ErpColumn, type ErpGridHandle } from '../../components/grid/ErpGrid';
import { PageLayout } from '../../components/layout/PageLayout';
import Tabs from '../../components/layout/Tabs';
import { usePageActions } from '../../layouts/pageScope';
import { SAMPLE, searchOrders, type Order } from './sampleData';
import { GuideSearch, ORDER_COLUMNS, useGuideSearch } from './shared';

interface ItemSummary {
  itemCode: string;
  itemName: string;
  orderCount: number;
  qty: number;
  amount: number;
}

interface CustomerSummary {
  customerCode: string;
  customerName: string;
  orderCount: number;
  amount: number;
}

const ITEM_SUMMARY_COLUMNS: ErpColumn<ItemSummary>[] = [
  { field: 'itemCode', title: '품목코드', width: 100 },
  { field: 'itemName', title: '품목명', minWidth: 140 },
  { field: 'orderCount', title: '주문 건수', type: 'number', width: 100, sum: true },
  { field: 'qty', title: '수량', type: 'number', width: 90, sum: true },
  { field: 'amount', title: '금액', type: 'amount', minWidth: 130, sum: true },
];

const CUSTOMER_SUMMARY_COLUMNS: ErpColumn<CustomerSummary>[] = [
  { field: 'customerCode', title: '거래처코드', width: 110 },
  { field: 'customerName', title: '거래처명', minWidth: 120 },
  { field: 'orderCount', title: '주문 건수', type: 'number', width: 100, sum: true },
  { field: 'amount', title: '주문금액', type: 'amount', minWidth: 130, sum: true },
];

/** 견본 7. 탭: 같은 조회조건을 여러 관점(목록, 품목별, 거래처별)으로 본다 */
export default function GuideTabs() {
  const orderGridRef = useRef<ErpGridHandle<Order>>(null);
  const itemGridRef = useRef<ErpGridHandle<ItemSummary>>(null);
  const customerGridRef = useRef<ErpGridHandle<CustomerSummary>>(null);
  const [activeTab, setActiveTab] = useState('orders');
  const { draft, setDraft, applied, search } = useGuideSearch();

  const orders = useMemo(() => searchOrders(applied), [applied]);

  const itemSummary = useMemo(() => {
    const orderNos = new Set(orders.map((o) => o.orderNo));
    const map = new Map<string, ItemSummary>();
    for (const item of SAMPLE.items) {
      if (!orderNos.has(item.orderNo)) continue;
      const row = map.get(item.itemCode) ?? { itemCode: item.itemCode, itemName: item.itemName, orderCount: 0, qty: 0, amount: 0 };
      row.orderCount += 1;
      row.qty += item.qty;
      row.amount += item.amount;
      map.set(item.itemCode, row);
    }
    return [...map.values()].sort((a, b) => b.amount - a.amount);
  }, [orders]);

  const customerSummary = useMemo(() => {
    const map = new Map<string, CustomerSummary>();
    for (const o of orders) {
      const row = map.get(o.customerCode) ?? { customerCode: o.customerCode, customerName: o.customerName, orderCount: 0, amount: 0 };
      row.orderCount += 1;
      row.amount += o.amount;
      map.set(o.customerCode, row);
    }
    return [...map.values()].sort((a, b) => b.amount - a.amount);
  }, [orders]);

  // 엑셀은 지금 보고 있는 탭의 목록을 내보낸다
  const exportActive = () => {
    if (activeTab === 'items') void itemGridRef.current?.exportExcel('품목별집계', '품목별');
    else if (activeTab === 'customers') void customerGridRef.current?.exportExcel('거래처별집계', '거래처별');
    else void orderGridRef.current?.exportExcel('주문목록', '주문');
  };

  usePageActions({
    search: { onClick: search },
    excel: { onClick: exportActive, disabled: orders.length === 0 },
  });

  return (
    <PageLayout
      search={<GuideSearch value={draft} onChange={setDraft} onSearch={search} fields={['period', 'keyword', 'status']} />}
    >
      <Tabs
        onChange={setActiveTab}
        tabs={[
          {
            key: 'orders',
            title: `주문 목록 (${orders.length})`,
            content: (
              <ErpGrid
                gridRef={orderGridRef}
                fill
                rangeCopy
                ariaLabel="주문 목록"
                columns={ORDER_COLUMNS}
                data={orders}
                rowKey="orderNo"
                placeholder="조건에 맞는 주문이 없습니다."
              />
            ),
          },
          {
            key: 'items',
            title: '품목별 집계',
            content: (
              <ErpGrid
                gridRef={itemGridRef}
                fill
                rangeCopy
                ariaLabel="품목별 집계"
                columns={ITEM_SUMMARY_COLUMNS}
                data={itemSummary}
                rowKey="itemCode"
              />
            ),
          },
          {
            key: 'customers',
            title: '거래처별 집계',
            content: (
              <ErpGrid
                gridRef={customerGridRef}
                fill
                rangeCopy
                ariaLabel="거래처별 집계"
                columns={CUSTOMER_SUMMARY_COLUMNS}
                data={customerSummary}
                rowKey="customerCode"
              />
            ),
          },
        ]}
      />
    </PageLayout>
  );
}
