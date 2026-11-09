import { api } from '../../api/client';
import type { YN } from './codeApi';

export interface User {
  loginId: string;
  userName: string;
  empNo: string | null;
  /** 사번으로 연결된 사원 이름 */
  empName: string | null;
  email: string | null;
  mobileNo: string | null;
  useYn: YN;
  lockedYn: YN;
  loginFailCount: number;
  mustChangePasswordYn: YN;
  lastLoginAt: string | null;
  roleNames: string | null;
}

export interface UserRole {
  roleCode: string;
  roleName: string;
  description: string | null;
  adminYn: YN;
  assignedYn: YN;
}

export interface UserSearch {
  /** 아이디, 이름, 사번 일부 */
  keyword: string;
  useYn: '' | YN;
  lockedYn: '' | YN;
}

export interface UserSave {
  added: boolean;
  loginId: string;
  userName: string;
  empNo: string | null;
  email: string | null;
  mobileNo: string | null;
  useYn: YN;
}

export interface UserSaveRequest {
  users: UserSave[];
  /** 값이 있으면 이 사용자의 역할을 roleCodes 로 통째로 바꾼다 */
  roleLoginId: string | null;
  roleCodes: string[];
}

/** 이 응답에서 한 번만 받을 수 있는 임시 비밀번호 */
export interface IssuedPassword {
  loginId: string;
  temporaryPassword: string;
}

const path = (loginId: string) => `/api/system/users/${encodeURIComponent(loginId)}`;

export const userApi = {
  users: (search: UserSearch) => {
    const params = new URLSearchParams();
    if (search.keyword.trim()) params.set('keyword', search.keyword.trim());
    if (search.useYn) params.set('useYn', search.useYn);
    if (search.lockedYn) params.set('lockedYn', search.lockedYn);
    const query = params.toString();
    return api.get<User[]>(`/api/system/users${query ? `?${query}` : ''}`);
  },
  roles: (loginId: string) => api.get<UserRole[]>(`${path(loginId)}/roles`),
  save: (request: UserSaveRequest) => api.post<IssuedPassword[]>('/api/system/users/save', request),
  resetPassword: (loginId: string) => api.post<IssuedPassword>(`${path(loginId)}/reset-password`, {}),
  unlock: (loginId: string) => api.post<null>(`${path(loginId)}/unlock`, {}),
};
