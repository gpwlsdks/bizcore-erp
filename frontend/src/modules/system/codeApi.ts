import { api } from '../../api/client';

export type YN = 'Y' | 'N';

export interface CodeGroup {
  groupCode: string;
  groupName: string;
  description: string | null;
  useYn: YN;
  /** 그룹에 속한 코드 수 (사용 안 함 포함) */
  codeCount: number;
  /** 그중 사용 중인 코드 수 */
  activeCodeCount: number;
}

export interface Code {
  code: string;
  codeName: string;
  sortOrder: number;
  useYn: YN;
}

export interface GroupSearch {
  /** 그룹코드 또는 그룹명 일부 */
  keyword: string;
  useYn: '' | YN;
}

export interface GroupSave {
  added: boolean;
  groupCode: string;
  groupName: string;
  description: string | null;
  useYn: YN;
}

export interface CodeSave {
  added: boolean;
  code: string;
  codeName: string;
  sortOrder: number;
  useYn: YN;
}

/** 그룹과 (선택한 한 그룹의) 코드 변경을 한 번에 저장한다 */
export interface CodeSaveRequest {
  groups: GroupSave[];
  deletedGroups: string[];
  codeGroupCode: string | null;
  codes: CodeSave[];
  deletedCodes: string[];
}

export const codeApi = {
  groups: (search: GroupSearch) => {
    const params = new URLSearchParams();
    if (search.keyword.trim()) params.set('keyword', search.keyword.trim());
    if (search.useYn) params.set('useYn', search.useYn);
    const query = params.toString();
    return api.get<CodeGroup[]>(`/api/system/code-groups${query ? `?${query}` : ''}`);
  },
  /** includeUnused 가 true 면 사용 안 함 코드도 포함 (관리 화면용) */
  codes: (groupCode: string, includeUnused = false) =>
    api.get<Code[]>(
      `/api/system/code-groups/${encodeURIComponent(groupCode)}/codes${includeUnused ? '?includeUnused=true' : ''}`,
    ),
  save: (request: CodeSaveRequest) => api.post<number>('/api/system/code-groups/save', request),
};
