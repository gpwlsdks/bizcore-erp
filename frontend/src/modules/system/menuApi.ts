import { api } from '../../api/client';

export type YN = 'Y' | 'N';

/** 메뉴관리 화면에서 체크박스로 보여주는 컬럼 */
export const PERMISSION_COLUMNS = [
  { key: 'inquiryYn', label: '조회' },
  { key: 'saveYn', label: '저장' },
  { key: 'excelYn', label: '엑셀' },
  { key: 'printYn', label: '출력' },
  { key: 'chargeYn', label: '담당' },
  { key: 'approvalYn', label: '결재' },
  { key: 'privacyYn', label: '개인정보' },
] as const;

export const OPTION_COLUMNS = [
  { key: 'opt1Yn', label: '옵션1' },
  { key: 'opt2Yn', label: '옵션2' },
  { key: 'opt3Yn', label: '옵션3' },
  { key: 'opt4Yn', label: '옵션4' },
  { key: 'opt5Yn', label: '옵션5' },
] as const;

export type FlagKey =
  | (typeof PERMISSION_COLUMNS)[number]['key']
  | (typeof OPTION_COLUMNS)[number]['key'];

/** 사이드바용 메뉴 트리. 권한·옵션 값은 화면 상단 공통 버튼을 정한다 */
export type Menu = {
  menuCode: string;
  menuName: string;
  /** 화면 경로. 하위 메뉴만 묶는 그룹이면 null */
  path: string | null;
  children: Menu[];
} & Record<FlagKey, YN>;

/** 메뉴관리 화면용 메뉴 한 건 (id 가 null 이면 아직 저장 안 된 신규) */
export type MenuDetail = {
  id: number | null;
  menuCode: string;
  parentMenuCode: string | null;
  menuName: string;
  path: string | null;
  sortOrder: number;
  useYn: YN;
  remark: string | null;
} & Record<FlagKey, YN>;

export const menuApi = {
  tree: () => api.get<Menu[]>('/api/system/menus'),
  all: () => api.get<MenuDetail[]>('/api/system/menus/manage'),
  save: (menus: MenuDetail[]) => api.post<MenuDetail[]>('/api/system/menus/manage', { menus }),
};
