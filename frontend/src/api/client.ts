/**
 * 백엔드 공통 응답 형식(ApiResponse)에 맞춘 fetch 래퍼.
 * 성공 시 data 만 반환하고, 실패 시 ApiError 를 던진다.
 * 로그인 정보와 고객사는 브라우저가 자동으로 보내는 로그인 쿠키로 서버가 판단한다.
 */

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

/** 사용 중에 로그인이 끝났을 때(401) 발생하는 이벤트. AuthProvider 가 받아 로그인 화면으로 보낸다 */
export const SESSION_EXPIRED_EVENT = 'erp:session-expired';
export const SESSION_EXPIRED_MESSAGE = '로그인이 만료되었습니다. 다시 로그인하세요.';

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  let payload: ApiResponse<T> | null = null;
  try {
    payload = (await res.json()) as ApiResponse<T>;
  } catch {
    // 서버가 꺼져 있거나 JSON 이 아닌 응답
  }

  if (!res.ok || !payload?.success) {
    // 로그인 API 자체의 401 은 "비밀번호 틀림"·"로그인 안 함"이라 만료로 보지 않는다
    if (res.status === 401 && !url.startsWith('/api/auth/')) {
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      throw new ApiError('UNAUTHORIZED', SESSION_EXPIRED_MESSAGE, res.status);
    }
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
