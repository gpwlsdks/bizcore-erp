import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { api, SESSION_EXPIRED_EVENT, SESSION_EXPIRED_MESSAGE } from '../api/client';
import { useToast } from '../components/toast/Toast';
import ChangePasswordForm from './ChangePasswordForm';

export interface LoginUser {
  tenantId: string;
  tenantName: string;
  loginId: string;
  userName: string;
  /** 임시 비밀번호로 로그인한 상태. 비밀번호를 바꾸기 전에는 다른 화면을 쓸 수 없다 */
  mustChangePassword: boolean;
}

interface AuthValue {
  /** 로그인 안 했으면 null */
  user: LoginUser | null;
  /** 로그인 여부를 확인하는 중 (처음 한 번) */
  loading: boolean;
  login: (tenantId: string, loginId: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('AuthProvider 안에서만 쓸 수 있습니다.');
  return value;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUserState] = useState<LoginUser | null>(null);
  const [loading, setLoading] = useState(true);
  const userRef = useRef<LoginUser | null>(null);

  const setUser = useCallback((next: LoginUser | null) => {
    userRef.current = next;
    setUserState(next);
  }, []);

  // 새로고침해도 쿠키가 유효하면 로그인 상태를 유지한다
  useEffect(() => {
    api
      .get<LoginUser>('/api/auth/me')
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, [setUser]);

  // 사용 중에 로그인이 끝나면 (토큰 만료, 계정 정지) 로그인 화면으로 보낸다
  useEffect(() => {
    const onExpired = () => {
      if (!userRef.current) return;
      setUser(null);
      toast.error(SESSION_EXPIRED_MESSAGE);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [setUser, toast]);

  const login = useCallback(
    async (tenantId: string, loginId: string, password: string) => {
      setUser(await api.post<LoginUser>('/api/auth/login', { tenantId, loginId, password }));
    },
    [setUser],
  );

  const logout = useCallback(async () => {
    try {
      await api.post<null>('/api/auth/logout', {});
    } finally {
      setUser(null);
    }
  }, [setUser]);

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string) => {
      setUser(await api.post<LoginUser>('/api/auth/password', { currentPassword, newPassword }));
    },
    [setUser],
  );

  const value = useMemo(
    () => ({ user, loading, login, logout, changePassword }),
    [user, loading, login, logout, changePassword],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** 임시 비밀번호로 로그인했을 때 다른 화면 대신 보여 준다 */
function ForcedPasswordChange() {
  const { logout } = useAuth();
  return (
    <main className="login-page">
      <div className="login-card">
        <h1 className="login-brand">비밀번호 변경</h1>
        <p className="muted login-message">임시 비밀번호로 로그인했습니다. 사용할 비밀번호로 바꿔 주세요.</p>
        <ChangePasswordForm cancel={{ label: '로그아웃', onClick: () => void logout() }} />
      </div>
    </main>
  );
}

/** 로그인한 사용자만 볼 수 있는 화면을 감싼다. 안 했으면 로그인 후 돌아올 주소를 들고 로그인 화면으로 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <div className="app-loading">불러오는 중…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword) return <ForcedPasswordChange />;
  return <>{children}</>;
}
