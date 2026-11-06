import { useMemo, useRef, useState } from 'react';
import ErpGrid, { type ErpGridHandle } from '../../components/grid/ErpGrid';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import { usePageActions } from '../../layouts/pageScope';
import { itemsOf, searchOrders, type Order } from './sampleData';
import { GuideSearch, ITEM_COLUMNS, ORDER_COLUMNS, useGuideSearch } from './shared';

/** 견본 1. 상하 2그리드: 위 목록에서 고르면 아래에 상세 목록 */
export default function GuideVertical2() {
  const orderGridRef = useRef<ErpGridHandle<Order>>(null);
  const [selected, setSelected] = useState<Order | null>(null);
  const { draft, setDraft, applied, search } = useGuideSearch(() => {
    setSelected(null);
    orderGridRef.current?.selectRow(null);
  });

  const orders = useMemo(() => searchOrders(applied), [applied]);
  const items = useMemo(() => (selected ? itemsOf(selected.orderNo) : []), [selected]);

  usePageActions({
    search: { onClick: search },
    excel: { onClick: () => void orderGridRef.current?.exportExcel('주문목록', '주문'), disabled: orders.length === 0 },
  });

  return (
    <PageLayout
      search={<GuideSearch value={draft} onChange={setDraft} onSearch={search} fields={['period', 'keyword', 'status']} />}
    >
      <Split direction="vertical" sizes={[3, 2]}>
        <Panel title={`주문 목록 (${orders.length}건)`}>
          <ErpGrid
            gridRef={orderGridRef}
            fill
            rangeCopy
            ariaLabel="주문 목록"
            columns={ORDER_COLUMNS}
            data={orders}
            rowKey="orderNo"
            placeholder="조건에 맞는 주문이 없습니다."
            onRowClick={setSelected}
          />
        </Panel>
        <Panel title={selected ? `${selected.orderNo} 품목` : '주문 품목'}>
          <ErpGrid
            fill
            ariaLabel="주문 품목"
            columns={ITEM_COLUMNS}
            data={items}
            rowKey="key"
            placeholder={selected ? '품목이 없습니다.' : '위에서 주문을 선택하세요.'}
          />
        </Panel>
      </Split>
    </PageLayout>
  );
}
