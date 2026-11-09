import { api } from '../../api/client';

export type YN = 'Y' | 'N';

export interface PaySetting {
  payMonthType: 'CURRENT' | 'NEXT';
  /** 말일 지급이면 null */
  payDay: number | null;
  payDayLastYn: YN;
  holidayRule: 'BEFORE' | 'AFTER' | 'NONE';
  insuranceBasis: 'REPORTED_MONTHLY';
  taxReductionTiming: 'MONTHLY' | 'YEAR_END';
  empInsuranceBasis: 'TAXABLE_TOTAL' | 'REPORTED_MONTHLY';
  ceoEmpInsuranceYn: YN;
  durunuriYn: YN;
  severanceCalcMethod: 'DAILY' | 'MONTHLY';
}

export interface AccountRow {
  accountKind: string;
  accountKindName: string;
  accountCode: string | null;
}

export interface VoucherRow {
  incomeType: string;
  incomeTypeName: string;
  debitGroupBy: 'ALL' | 'DEPT' | 'EMPLOYEE';
  creditMode: 'SUM' | 'BY_ITEM';
}

export interface VoucherItemRow {
  incomeType: string;
  payItemId: number;
  itemName: string;
  sortOrder: number;
  summaryText: string | null;
  customerCode: string | null;
}

export type PayScope = 'SALARY' | 'SEVERANCE';
export type EmployeeKind = 'REGULAR' | 'DAILY' | 'ALL';
export type PayItemType = 'PAY' | 'DEDUCT';

export interface PayItem {
  /** null 이면 저장 전 신규 */
  id: number | null;
  scope: PayScope;
  employeeKind: EmployeeKind;
  itemType: PayItemType;
  itemCode: string | null;
  itemName: string;
  taxType: 'TAXABLE' | 'NONTAX' | null;
  nontaxCode: string | null;
  limitAmount: number | null;
  limitPeriod: 'MONTH' | 'YEAR' | null;
  calcType: 'SYSTEM' | 'FORMULA' | 'INPUT';
  calcFormula: string | null;
  baseYn: YN;
  ordinaryWageYn: YN;
  severanceYn: YN;
  useYn: YN;
  sortOrder: number;
}

export interface PaySettingData {
  setting: PaySetting;
  accounts: AccountRow[];
  vouchers: VoucherRow[];
  voucherItems: VoucherItemRow[];
  items: PayItem[];
}

export interface PaySaveRequest {
  setting: PaySetting;
  accounts: { accountKind: string; accountCode: string | null }[];
  vouchers: { incomeType: string; debitGroupBy: string; creditMode: string }[];
  voucherItems: { incomeType: string; payItemId: number; summaryText: string | null; customerCode: string | null }[];
  items: PayItem[];
  deletedItemIds: number[];
}

export const payApi = {
  find: () => api.get<PaySettingData>('/api/hr/pay-settings'),
  save: (request: PaySaveRequest) => api.post<null>('/api/hr/pay-settings', request),
};
