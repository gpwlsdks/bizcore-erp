import { useMemo } from 'react';
import ErpGrid from '../../components/grid/ErpGrid';
import { PageLayout, Panel, Split } from '../../components/layout/PageLayout';
import { usePageActions } from '../../layouts/pageScope';
import { searchCustomers } from './sampleData';
import { CUSTOMER_COLUMNS, CustomerForm, GuideSearch, useCustomerEditor, useGuideSearch } from './shared';

/** 견본 5. 1그리드 + 우측 폼: 목록에서 고른 행을 오른쪽에서 고치고 저장 */
export default function GuideGridFormRight() {
  const editor = useCustomerEditor();
  const { draft, setDraft, applied, search } = useGuideSearch(editor.clear);
  const customers = useMemo(() => searchCustomers(editor.customers, applied), [editor.customers, applied]);

  const runSearch = () => {
    if (editor.dirty && !window.confirm('저장하지 않은 변경을 버리고 다시 조회할까요?')) return;
    search();
  };

  usePageActions({
    search: { onClick: runSearch },
    save: { onClick: editor.save, disabled: !editor.dirty },
    excel: { onClick: () => void editor.gridRef.current?.exportExcel('거래처목록', '거래처'), disabled: customers.length === 0 },
  });

  return (
    <PageLayout
      search={<GuideSearch value={draft} onChange={setDraft} onSearch={runSearch} fields={['keyword', 'region']} />}
    >
      <Split direction="horizontal" sizes={[3, 2]}>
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
        <Panel title={editor.dirty ? '거래처 정보 (수정 중)' : '거래처 정보'} scroll>
          <CustomerForm value={editor.draft} onChange={editor.setDraft} />
        </Panel>
      </Split>
    </PageLayout>
  );
}
