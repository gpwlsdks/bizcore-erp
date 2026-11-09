import { useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import ChangePasswordForm from '../auth/ChangePasswordForm';
import Modal from '../components/Modal';

interface HeaderProps {
  menuOpen: boolean;
  onMenuClick: () => void;
  menuButtonRef: RefObject<HTMLButtonElement>;
  onLogout: () => void;
}

/** 맨 위 줄. 높이는 사이드바 로고 영역과 같다 */
export default function Header({ menuOpen, onMenuClick, menuButtonRef, onLogout }: HeaderProps) {
  const { user } = useAuth();
  const [changingPassword, setChangingPassword] = useState(false);
  const closePassword = () => setChangingPassword(false);

  return (
    <header className="header">
      <button
        ref={menuButtonRef}
        type="button"
        className="icon-button menu-button"
        aria-label="메뉴 열기"
        aria-expanded={menuOpen}
        aria-controls="app-sidebar"
        onClick={onMenuClick}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
          <path
            d="M4 6h16M4 12h16M4 18h16"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      {/* 사이드바가 숨는 모바일에서만 로고를 헤더에 보인다 */}
      <Link to="/" className="header-brand">
        ITCONV ERP
      </Link>

      <div className="header-spacer" />

      <div className="header-user">
        <span className="header-tenant muted">{user?.tenantName}</span>
        <span className="header-avatar" aria-hidden="true">
          {user?.userName.charAt(0)}
        </span>
        <span className="header-user-name">{user?.userName}</span>
        <button type="button" className="btn btn-small" onClick={() => setChangingPassword(true)}>
          비밀번호
        </button>
        <button type="button" className="btn btn-small" onClick={onLogout}>
          로그아웃
        </button>
      </div>

      {changingPassword && (
        <Modal title="비밀번호 변경" onClose={closePassword}>
          <ChangePasswordForm onDone={closePassword} cancel={{ label: '취소', onClick: closePassword }} />
        </Modal>
      )}
    </header>
  );
}
