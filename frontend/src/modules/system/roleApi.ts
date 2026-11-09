import { api } from '../../api/client';
import type { YN } from './codeApi';

export interface Role {
  roleCode: string;
  roleName: string;
  description: string | null;
  adminYn: YN;
  useYn: YN;
  sortOrder: number;
  /** 이 역할을 가진 사용자 수 */
  userCount: number;
}

/** 역할에 줄 수 있는 권한 */
export type PermissionKey =
  | 'inquiryYn'
  | 'saveYn'
  | 'excelYn'
  | 'printYn'
  | 'chargeYn'
  | 'approvalYn'
  | 'privacyYn';

/** 메뉴에 그 기능이 있는지 */
export type MenuFlagKey =
  | 'menuInquiryYn'
  | 'menuSaveYn'
  | 'menuExcelYn'
  | 'menuPrintYn'
  | 'menuChargeYn'
  | 'menuApprovalYn'
  | 'menuPrivacyYn';

export type RoleMenu = {
  menuCode: string;
  parentMenuCode: string | null;
  menuName: string;
  /** 없으면 하위 메뉴를 묶는 그룹 */
  path: string | null;
  sortOrder: number;
} & Record<PermissionKey | MenuFlagKey, YN>;

export interface RoleSave {
  added: boolean;
  roleCode: string;
  roleName: string;
  description: string | null;
  useYn: YN;
  sortOrder: number;
}

export type PermissionSave = { menuCode: string } & Record<PermissionKey, YN>;

export interface RoleSaveRequest {
  roles: RoleSave[];
  deletedRoles: string[];
  /** 값이 있으면 이 역할의 메뉴 권한을 permissions 로 통째로 바꾼다 */
  permissionRoleCode: string | null;
  permissions: PermissionSave[];
}

export const roleApi = {
  roles: () => api.get<Role[]>('/api/system/roles'),
  menus: (roleCode: string) => api.get<RoleMenu[]>(`/api/system/roles/${encodeURIComponent(roleCode)}/menus`),
  save: (request: RoleSaveRequest) => api.post<null>('/api/system/roles/save', request),
};
