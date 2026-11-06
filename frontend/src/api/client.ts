/**
 * 백엔드 공통 응답 형식(ApiResponse)에 맞춘 fetch 래퍼.
 * 성공 시 data 만 반환하고, 실패 시 ApiError 를 던진다.
 */

const TENANT_HEADER = 'X-Tenant-Id';

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

// 로그인 기능이 붙으면 사용자 세션의 테넌트로 교체
function currentTenantId(): string {
  return 'DEFAULT';
}

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      [TENANT_HEADER]: currentTenantId(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    // 서버가 꺼져 있거나 JSON 이 아닌 응답
  }

  if (!res.ok || !payload?.success) {
    throw new ApiError(
      payload?.error?.code ?? 'NETWORK_ERROR',
      payload?.error?.message ?? `요청에 실패했습니다. (HTTP ${res.status})`,
      res.status,
    );
  }
  return payload.data as T;
}

export const api = {
  get: <T>(url: string) => request<T>('GET', url),
  post: <T>(url: string, body: unknown) => request<T>('POST', url, body),
  put: <T>(url: string, body: unknown) => request<T>('PUT', url, body),
  delete: <T>(url: string) => request<T>('DELETE', url),
};
