import { useMemo } from 'react';
import ErpGrid, { type ErpColumn } from '../../components/grid/ErpGrid';
import Tabs from '../../components/layout/Tabs';
import type { PaySetting, PaySettingData, VoucherItemRow, VoucherRow } from './payApi';

/** 라디오 버튼 묶음 */
export function RadioGroup<V extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: V;
  options: { value: V; label: string; hint?: string }[];
  onChange: (value: V) => void;
}) {
  return (
    <div className="radio-group" role="radiogroup">
      {options.map((o) => (
        <label key={o.value} className="radio">
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
          {o.hint && <span className="muted radio-hint">{o.hint}</span>}
        </label>
      ))}
    </div>
  );
}

/** 설정 한 묶음 (제목, 설명, 내용) */
export function SettingSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="setting-section">
      <h3>{title}</h3>
      {description && <p className="muted setting-desc">{description}</p>}
      {children}
    </section>
  );
}

const VOUCHER_ITEM_COLUMNS: ErpColumn<VoucherItemRow & { key: string }>[] = [
  { field: 'itemName', title: '공제항목', width: 120 },
  { field: 'summaryText', title: '적요내용', minWidth: 220, editable: true },
  { field: 'customerCode', title: '거래처', width: 140, editable: true },
];

const EMPTY: (VoucherItemRow & { key: string })[] = [];

interface PayBasicTabProps {
  data: PaySettingData;
  onSetting: (patch: Partial<PaySetting>) => void;
  onAccount: (accountKind: string, accountCode: string) => void;
  onVoucher: (incomeType: string, patch: Partial<VoucherRow>) => void;
  onVoucherItem: (incomeType: string, payItemId: number, patch: Partial<VoucherItemRow>) => void;
}

/** 급여설정 탭: 급여일, 계정과목, 전표처리, 사회보험·소득세 기준 */
export default function PayBasicTab({ data, onSetting, onAccount, onVoucher, onVoucherItem }: PayBasicTabProps) {
  const s = data.setting;
  // 소득 구분별 공제항목 (적요·거래처가 바뀔 때만 다시 만든다. 그리드는 data 가 바뀌면 다시 그린다)
  const itemsByType = useMemo(() => {
    const map = new Map<string, (VoucherItemRow & { key: string })[]>();
    for (const i of data.voucherItems) {
      const list = map.get(i.incomeType) ?? [];
      list.push({ ...i, key: `${i.incomeType}-${i.payItemId}` });
      map.set(i.incomeType, list);
    }
    return map;
  }, [data.voucherItems]);

  return (
    <div className="tab-scroll setting-page">
      <SettingSection title="급여일 설정">
        <div className="setting-row">
          <select
            className="input"
            aria-label="지급월"
            value={s.payMonthType}
            onChange={(e) => onSetting({ payMonthType: e.target.value as PaySetting['payMonthType'] })}
          >
            <option value="CURRENT">당월지급</option>
            <option value="NEXT">익월지급</option>
          </select>
          <input
            className="input input-day"
            type="number"
            min={1}
            max={31}
            aria-label="지급일"
            value={s.payDay ?? ''}
            disabled={s.payDayLastYn === 'Y'}
            onChange={(e) => onSetting({ payDay: e.target.value ? Math.min(31, Math.max(1, Number(e.target.value))) : null })}
          />
          <span>일</span>
          <label className="check">
            <input
              type="checkbox"
              checked={s.payDayLastYn === 'Y'}
              onChange={(e) => onSetting({ payDayLastYn: e.target.checked ? 'Y' : 'N' })}
            />
            말일
          </label>
          <select
            className="input"
            aria-label="지급일이 휴일일 때"
            value={s.holidayRule}
            onChange={(e) => onSetting({ holidayRule: e.target.value as PaySetting['holidayRule'] })}
          >
            <option value="BEFORE">휴일 전</option>
            <option value="AFTER">휴일 후</option>
            <option value="NONE">휴일 무관</option>
          </select>
        </div>
      </SettingSection>

      <SettingSection title="계정과목 설정" description="지급·공제 항목을 전표처리할 때 쓰는 계정과목입니다.">
        <div className="account-grid">
          {data.accounts.map((a) => (
            <label key={a.accountKind} className="account-row">
              <span>{a.accountKindName}</span>
              <input
                className="input"
                value={a.accountCode ?? ''}
                maxLength={10}
                placeholder="계정과목 코드"
                onChange={(e) => onAccount(a.accountKind, e.target.value.replace(/[^0-9A-Za-z]/g, ''))}
              />
            </label>
          ))}
        </div>
        <p className="muted setting-desc">계정과목명은 회계 모듈의 계정과목을 만든 뒤 함께 보입니다.</p>
      </SettingSection>

      <SettingSection
        title="급여 전표처리 설정"
        description="전표처리 시 소득 구분별 계정과목 집계 방식과 공제항목의 적요·거래처를 정합니다."
      >
        <div className="voucher-tabs">
          <Tabs
            tabs={data.vouchers.map((v) => ({
              key: v.incomeType,
              title: v.incomeTypeName,
              content: (
                <div className="voucher-body">
                  <div className="setting-line">
                    <span className="setting-label">차변 계정과목 집계</span>
                    <RadioGroup
                      name={`debit-${v.incomeType}`}
                      value={v.debitGroupBy}
                      options={[
                        { value: 'ALL', label: '전체 집계' },
                        { value: 'DEPT', label: '부서 단위' },
                        { value: 'EMPLOYEE', label: '사원 단위' },
                      ]}
                      onChange={(debitGroupBy) => onVoucher(v.incomeType, { debitGroupBy })}
                    />
                  </div>
                  <div className="setting-line">
                    <span className="setting-label">대변 계정과목 집계</span>
                    <RadioGroup
                      name={`credit-${v.incomeType}`}
                      value={v.creditMode}
                      options={[
                        { value: 'SUM', label: '예수금 합산' },
                        { value: 'BY_ITEM', label: '공제항목별 구분' },
                      ]}
                      onChange={(creditMode) => onVoucher(v.incomeType, { creditMode })}
                    />
                  </div>
                  <ErpGrid
                    ariaLabel={`${v.incomeTypeName} 공제항목 적요`}
                    maxHeight={240}
                    columns={VOUCHER_ITEM_COLUMNS}
                    data={itemsByType.get(v.incomeType) ?? EMPTY}
                    rowKey="key"
                    placeholder="사용 중인 공제항목이 없습니다."
                    onCellChange={(row, field, value) =>
                      onVoucherItem(v.incomeType, row.payItemId, { [field]: value === '' ? null : value })
                    }
                  />
                </div>
              ),
            }))}
          />
        </div>
      </SettingSection>

      <SettingSection
        title="사회보험료 공제기준"
        description="공단에 신고한 보수월액을 기준으로 보험료를 계산합니다."
      >
        <RadioGroup
          name="insuranceBasis"
          value={s.insuranceBasis}
          options={[{ value: 'REPORTED_MONTHLY', label: '보수월액 기준' }]}
          onChange={(insuranceBasis) => onSetting({ insuranceBasis })}
        />
      </SettingSection>

      <SettingSection title="소득세 감면시기">
        <RadioGroup
          name="taxReductionTiming"
          value={s.taxReductionTiming}
          options={[
            { value: 'MONTHLY', label: '매월 급여지급 시' },
            { value: 'YEAR_END', label: '연말정산 시' },
          ]}
          onChange={(taxReductionTiming) => onSetting({ taxReductionTiming })}
        />
      </SettingSection>

      <SettingSection title="고용보험 산정기준">
        <RadioGroup
          name="empInsuranceBasis"
          value={s.empInsuranceBasis}
          options={[
            { value: 'TAXABLE_TOTAL', label: '과세총액 기준', hint: '급여의 과세항목 합계로 계산' },
            { value: 'REPORTED_MONTHLY', label: '월 보수액 신고 기준', hint: '공단 신고 금액으로 계산' },
          ]}
          onChange={(empInsuranceBasis) => onSetting({ empInsuranceBasis })}
        />
      </SettingSection>

      <SettingSection title="대표자 고용보험 공제여부">
        <RadioGroup
          name="ceoEmpInsuranceYn"
          value={s.ceoEmpInsuranceYn}
          options={[
            { value: 'Y', label: '공제' },
            { value: 'N', label: '미공제' },
          ]}
          onChange={(ceoEmpInsuranceYn) => onSetting({ ceoEmpInsuranceYn })}
        />
      </SettingSection>

      <SettingSection
        title="두루누리 지원 사업장 대상여부"
        description="소규모 사업장의 사업주와 근로자의 고용보험·국민연금 일부를 국가가 지원하는 제도입니다."
      >
        <RadioGroup
          name="durunuriYn"
          value={s.durunuriYn}
          options={[
            { value: 'Y', label: '지원대상' },
            { value: 'N', label: '대상아님' },
          ]}
          onChange={(durunuriYn) => onSetting({ durunuriYn })}
        />
      </SettingSection>
    </div>
  );
}
