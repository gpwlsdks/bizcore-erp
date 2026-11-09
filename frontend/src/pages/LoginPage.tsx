import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { useToast } from '../components/toast/Toast';

const TENANT_STORAGE_KEY = 'erp.lastTenantId';

/** 다음 로그인 때 회사코드를 다시 치지 않도록 기억한다 (없어도 동작해야 하는 편의 기능) */
function readLastTenant() {
  try {
    return localStorage.getItem(TENANT_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function saveLastTenant(tenantId: string) {
  try {
    localStorage.setItem(TENANT_STORAGE_KEY, tenantId);
  } catch {
    // 저장할 수 없는 환경이면 다음에 다시 입력한다
  }
}

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const [tenantId, setTenantId] = useState(readLastTenant);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (loading) return <div className="app-loading">불러오는 중…</div>;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? '/';
    return <Navigate to={from} replace />;
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!tenantId.trim() || !loginId.trim() || !password) {
      toast.error('회사코드, 아이디, 비밀번호를 입력하세요.');
      return;
    }
    setSubmitting(true);
    try {
      await login(tenantId.trim(), loginId.trim(), password);
      saveLastTenant(tenantId.trim());
    } catch (err) {
      toast.error((err as Error).message);
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <h1 className="login-brand">ITCONV ERP</h1>
        <label className="field">
          <span>회사코드</span>
          <input
            className="input"
            value={tenantId}
            maxLength={20}
            autoComplete="organization"
            autoFocus={!tenantId}
            onChange={(e) => setTenantId(e.target.value.toUpperCase())}
          />
        </label>
        <label className="field">
          <span>아이디</span>
          <input
            className="input"
            value={loginId}
            maxLength={50}
            autoComplete="username"
            autoFocus={!!tenantId}
            onChange={(e) => setLoginId(e.target.value)}
          />
        </label>
        <label className="field">
          <span>비밀번호</span>
          <input
            className="input"
            type="password"
            value={password}
            maxLength={72}
            autoComplete="current-password"
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <div className="login-actions">
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? '로그인 중…' : '로그인'}
          </button>
        </div>
      </form>
    </main>
  );
}
