import { useState, type FormEvent } from 'react';
import { useToast } from '../components/toast/Toast';
import { useAuth } from './AuthContext';

interface ChangePasswordFormProps {
  /** 변경에 성공했을 때 */
  onDone?: () => void;
  /** 취소 버튼 자리의 동작과 글자 */
  cancel: { label: string; onClick: () => void };
}

export default function ChangePasswordForm({ onDone, cancel }: ChangePasswordFormProps) {
  const { changePassword } = useAuth();
  const toast = useToast();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!current || !next) {
      toast.error('현재 비밀번호와 새 비밀번호를 입력하세요.');
      return;
    }
    if (next !== confirm) {
      toast.error('새 비밀번호와 확인 값이 다릅니다.');
      return;
    }
    setSubmitting(true);
    try {
      await changePassword(current, next);
      toast.success('비밀번호를 변경했습니다.');
      onDone?.();
    } catch (err) {
      toast.error((err as Error).message);
      setCurrent('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="password-form" onSubmit={submit}>
      <label className="field">
        <span>현재 비밀번호</span>
        <input
          className="input"
          type="password"
          value={current}
          maxLength={72}
          autoComplete="current-password"
          autoFocus
          onChange={(e) => setCurrent(e.target.value)}
        />
      </label>
      <label className="field">
        <span>새 비밀번호 (영문·숫자 포함 8자 이상)</span>
        <input
          className="input"
          type="password"
          value={next}
          maxLength={72}
          autoComplete="new-password"
          onChange={(e) => setNext(e.target.value)}
        />
      </label>
      <label className="field">
        <span>새 비밀번호 확인</span>
        <input
          className="input"
          type="password"
          value={confirm}
          maxLength={72}
          autoComplete="new-password"
          onChange={(e) => setConfirm(e.target.value)}
        />
      </label>
      <div className="modal-actions">
        <button type="button" className="btn" onClick={cancel.onClick} disabled={submitting}>
          {cancel.label}
        </button>
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? '변경 중…' : '변경'}
        </button>
      </div>
    </form>
  );
}
