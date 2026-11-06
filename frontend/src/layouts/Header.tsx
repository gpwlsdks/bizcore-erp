import type { RefObject } from 'react';
import { Link } from 'react-router-dom';

interface HeaderProps {
  menuOpen: boolean;
  onMenuClick: () => void;
  menuButtonRef: RefObject<HTMLButtonElement>;
}

/** 맨 위 줄. 높이는 사이드바 로고 영역과 같다 */
export default function Header({ menuOpen, onMenuClick, menuButtonRef }: HeaderProps) {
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

      {/* 로그인 도입 시 실제 사용자 정보와 메뉴로 교체 */}
      <div className="header-user">
        <span className="header-avatar" aria-hidden="true">
          U
        </span>
        <span className="header-user-name">사용자</span>
      </div>
    </header>
  );
}
