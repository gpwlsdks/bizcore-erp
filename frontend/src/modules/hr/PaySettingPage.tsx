import { useEffect, useMemo, useRef, useState } from 'react';
import { PageLayout, Split } from '../../components/layout/PageLayout';
import Tabs from '../../components/layout/Tabs';
import { useToast } from '../../components/toast/Toast';
import { usePageActions, usePageDirty } from '../../layouts/pageScope';
import PayBasicTab, { RadioGroup, SettingSection } from './PayBasicTab';
import PayItemPanel, { type PayItemRow, type PayItemVariant } from './PayItemPanel';
import {
  payApi,
  type EmployeeKind,
  type PayItem,
  type PayItemType,
  type PayScope,
  type PaySetting,
  type PaySettingData,
  type VoucherItemRow,
  type VoucherRow,
} from './payApi';

/** 화면에서 고치는 데이터 (항목마다 화면 안 식별자 key 를 붙인다) */
type Editable = Omit<PaySettingData, 'items'> & { items: (PayItem & { key: string })[] };

const groupKey = (scope: PayScope, kind: EmployeeKind, type: PayItemType) => `${scope}/${kind}/${type}`;
const EMPTY_ROWS: PayItemRow[] = [];

/** 그리드에서 바뀐 값을 저장용 값으로 (빈 글자는 null, 금액은 숫자) */
function normalizeItemPatch(patch: Partial<PayItem>): Partial<PayItem> {
  const result = { ...patch } as Record<string, unknown>;
  for (const [field, value] of Object.entries(result)) {
    if (field === 'limitAmount') result[field] = value === '' || value === null || value === undefined ? null : Number(value);
    else if (field === 'nontaxCode' || field === 'calcFormula') result[field] = value === '' ? null : value;
  }
  return result as Partial<PayItem>;
}

export default function PaySettingPage() {
  const toast = useToast();
  const [loaded, setLoaded] = useState<Editable | null>(null);
  const [data, setData] = useState<Editable | null>(null);
  const [deletedIds, setDeletedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const newSeq = useRef(0);

  const load = async () => {
    setLoading(true);
    try {
      const res = await payApi.find();
      const editable: Editable = { ...res, items: res.items.map((i) => ({ ...i, key: `i-${i.id}` })) };
      setLoaded(editable);
      setData(structuredClone(editable));
      setDeletedIds([]);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const dirty = !!data && !!loaded && (deletedIds.length > 0 || JSON.stringify(data) !== JSON.stringify(loaded));
  usePageDirty(dirty);

  const change = (fn: (d: Editable) => Editable) => setData((d) => (d ? fn(d) : d));

  /* ---------- 급여설정 탭 ---------- */

  const onSetting = (patch: Partial<PaySetting>) => change((d) => ({ ...d, setting: { ...d.setting, ...patch } }));
  const onAccount = (accountKind: string, accountCode: string) =>
    change((d) => ({
      ...d,
      accounts: d.accounts.map((a) => (a.accountKind === accountKind ? { ...a, accountCode: accountCode || null } : a)),
    }));
  const onVoucher = (incomeType: string, patch: Partial<VoucherRow>) =>
    change((d) => ({ ...d, vouchers: d.vouchers.map((v) => (v.incomeType === incomeType ? { ...v, ...patch } : v)) }));
  const onVoucherItem = (incomeType: string, payItemId: number, patch: Partial<VoucherItemRow>) =>
    change((d) => ({
      ...d,
      voucherItems: d.voucherItems.map((v) =>
        v.incomeType === incomeType && v.payItemId === payItemId ? { ...v, ...patch } : v,
      ),
    }));

  /* ---------- 지급·공제 항목 ---------- */

  // 서버 값과 비교해 신규·수정 표시를 붙이고, 구분별로 나눠 순서대로 정렬한다
  const loadedItems = useMemo(() => new Map(loaded?.items.map((i) => [i.key, JSON.stringify(i)])), [loaded]);
  const groups = useMemo(() => {
    const map = new Map<string, PayItemRow[]>();
    for (const item of data?.items ?? []) {
      const status = item.id === null ? 'new' : loadedItems.get(item.key) !== JSON.stringify(item) ? 'dirty' : 'clean';
      const key = groupKey(item.scope, item.employeeKind, item.itemType);
      const list = map.get(key) ?? [];
      list.push({ ...item, status });
      map.set(key, list);
    }
    for (const list of map.values()) list.sort((a, b) => a.sortOrder - b.sortOrder || a.key.localeCompare(b.key));
    return map;
  }, [data?.items, loadedItems]);
  const rowsOf = (scope: PayScope, kind: EmployeeKind, type: PayItemType) => groups.get(groupKey(scope, kind, type)) ?? EMPTY_ROWS;

  const updateItem = (key: string, patch: Partial<PayItem>) =>
    change((d) => ({ ...d, items: d.items.map((i) => (i.key === key ? { ...i, ...normalizeItemPatch(patch) } : i)) }));

  const addItem = (scope: PayScope, kind: EmployeeKind, type: PayItemType) => {
    newSeq.current += 1;
    const siblings = rowsOf(scope, kind, type);
    const item: PayItem & { key: string } = {
      key: `new-${newSeq.current}`,
      id: null,
      scope,
      employeeKind: kind,
      itemType: type,
      itemCode: null,
      itemName: '',
      taxType: type === 'PAY' ? 'TAXABLE' : null,
      nontaxCode: null,
      limitAmount: null,
      limitPeriod: null,
      calcType: 'INPUT',
      calcFormula: null,
      baseYn: 'N',
      ordinaryWageYn: 'N',
      severanceYn: 'N',
      useYn: 'Y',
      sortOrder: siblings.reduce((max, r) => Math.max(max, r.sortOrder), 0) + 10,
    };
    change((d) => ({ ...d, items: [...d.items, item] }));
  };

  const deleteItem = (key: string) => {
    const item = data?.items.find((i) => i.key === key);
    if (!item) return;
    if (item.baseYn === 'Y') {
      toast.error('기본 항목은 삭제할 수 없습니다. 사용을 해제하세요.');
      return;
    }
    change((d) => ({
      ...d,
      items: d.items.filter((i) => i.key !== key),
      voucherItems: d.voucherItems.filter((v) => v.payItemId !== item.id),
    }));
    if (item.id !== null) setDeletedIds((prev) => [...prev, item.id as number]);
  };

  /** 같은 구분 안에서 위아래 항목과 순서를 바꾼다 */
  const moveItem = (key: string, direction: -1 | 1) => {
    const item = data?.items.find((i) => i.key === key);
    if (!item) return;
    const list = rowsOf(item.scope, item.employeeKind, item.itemType);
    const index = list.findIndex((r) => r.key === key);
    const target = list[index + direction];
    if (!target) return;
    // 순서 값이 겹쳐 있을 수 있으니 10 단위로 다시 매긴 뒤 두 항목을 바꾼다
    const order = new Map(list.map((r, i) => [r.key, (i + 1) * 10]));
    order.set(key, (index + direction + 1) * 10);
    order.set(target.key, (index + 1) * 10);
    change((d) => ({ ...d, items: d.items.map((i) => (order.has(i.key) ? { ...i, sortOrder: order.get(i.key)! } : i)) }));
  };

  const itemPanel = (title: string, variant: PayItemVariant, scope: PayScope, kind: EmployeeKind, type: PayItemType) => (
    <PayItemPanel
      title={title}
      variant={variant}
      rows={rowsOf(scope, kind, type)}
      onChange={updateItem}
      onAdd={() => addItem(scope, kind, type)}
      onDelete={deleteItem}
      onMove={moveItem}
    />
  );

  /* ---------- 저장 ---------- */

  const validate = (d: Editable): string | null => {
    if (d.setting.payDayLastYn === 'N' && !d.setting.payDay) return '급여 지급일을 입력하거나 말일을 선택하세요.';
    const unnamed = d.items.find((i) => !i.itemName.trim());
    if (unnamed) return '항목명을 입력하지 않은 지급·공제 항목이 있습니다.';
    return null;
  };

  const save = async () => {
    if (!data) return;
    const problem = validate(data);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      await payApi.save({
        setting: data.setting,
        accounts: data.accounts.map((a) => ({ accountKind: a.accountKind, accountCode: a.accountCode })),
        vouchers: data.vouchers.map((v) => ({ incomeType: v.incomeType, debitGroupBy: v.debitGroupBy, creditMode: v.creditMode })),
        voucherItems: data.voucherItems.map((v) => ({
          incomeType: v.incomeType,
          payItemId: v.payItemId,
          summaryText: v.summaryText,
          customerCode: v.customerCode,
        })),
        items: data.items.map(({ key: _key, ...item }) => ({ ...item, itemName: item.itemName.trim() })),
        deletedItemIds: deletedIds,
      });
      toast.success('급여 설정을 저장했습니다.');
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  usePageActions({
    search: {
      onClick: () => {
        if (dirty && !window.confirm('저장하지 않은 변경을 버리고 다시 불러올까요?')) return;
        void load();
      },
      disabled: loading || saving,
    },
    save: { onClick: () => void save(), disabled: !dirty || saving, label: saving ? '저장 중…' : '저장' },
  });

  if (!data) return <p className="muted">{loading ? '불러오는 중…' : '급여 설정을 불러오지 못했습니다.'}</p>;

  const itemHint = (
    <p className="muted hint">
      셀을 더블클릭해서 고칩니다. 기본 항목(●)은 삭제할 수 없고 이름·과세 구분을 바꿀 수 없습니다. 법정 자동계산 항목은 사용을 끌 수
      없습니다.
    </p>
  );

  return (
    <PageLayout>
      <Tabs
        tabs={[
          {
            key: 'basic',
            title: '급여설정',
            content: (
              <PayBasicTab
                data={data}
                onSetting={onSetting}
                onAccount={onAccount}
                onVoucher={onVoucher}
                onVoucherItem={onVoucherItem}
              />
            ),
          },
          {
            key: 'items',
            title: '지급/공제항목설정',
            content: (
              <div className="stack-fill">
                <Tabs
                  tabs={[
                    {
                      key: 'REGULAR',
                      title: '정규직',
                      content: (
                        <Split direction="horizontal" sizes={[3, 2]}>
                          {itemPanel('지급항목', 'salaryPay', 'SALARY', 'REGULAR', 'PAY')}
                          {itemPanel('공제항목', 'salaryDeduct', 'SALARY', 'REGULAR', 'DEDUCT')}
                        </Split>
                      ),
                    },
                    {
                      key: 'DAILY',
                      title: '일용직',
                      content: (
                        <Split direction="horizontal" sizes={[3, 2]}>
                          {itemPanel('지급항목', 'salaryPay', 'SALARY', 'DAILY', 'PAY')}
                          {itemPanel('공제항목', 'salaryDeduct', 'SALARY', 'DAILY', 'DEDUCT')}
                        </Split>
                      ),
                    },
                  ]}
                />
                {itemHint}
              </div>
            ),
          },
          {
            key: 'severance',
            title: '퇴직금설정',
            content: (
              <div className="stack-fill">
                <SettingSection title="퇴직금 계산방법">
                  <RadioGroup
                    name="severanceCalcMethod"
                    value={data.setting.severanceCalcMethod}
                    options={[
                      { value: 'DAILY', label: '일할(노동부) 계산' },
                      { value: 'MONTHLY', label: '월할 계산' },
                    ]}
                    onChange={(severanceCalcMethod) => onSetting({ severanceCalcMethod })}
                  />
                  <div className="formula-box">
                    <div>월할: {'{'}(최근 3개월 급여총액 + 연간 상여총액 × 3/12) ÷ 3{'}'} × 근속일수 ÷ 365(366)</div>
                    <div>
                      일할: {'{'}(최근 3개월 급여총액 + 연간 상여총액 × 3/12) ÷ 3개월 일수{'}'} × 30 × 근속일수 ÷ 365(366)
                    </div>
                  </div>
                </SettingSection>
                <Split direction="horizontal" sizes={[1, 1]}>
                  {itemPanel('퇴직금 지급항목', 'severancePay', 'SEVERANCE', 'ALL', 'PAY')}
                  {itemPanel('퇴직금 공제항목', 'severanceDeduct', 'SEVERANCE', 'ALL', 'DEDUCT')}
                </Split>
              </div>
            ),
          },
        ]}
      />
    </PageLayout>
  );
}
