import type { RefObject } from 'react';
import { NavLink } from 'react-router-dom';
import type { Menu } from '../modules/system/menuApi';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  closeButtonRef: RefObject<HTMLButtonElement>;
  menus: Menu[];
  menuLoading: boolean;
  menuError: string | null;
}

export default function Sidebar({
  open,
  onClose,
  closeButtonRef,
  menus,
  menuLoading,
  menuError,
}: SidebarProps) {
  return (
    <aside id="app-sidebar" className={open ? 'sidebar open' : 'sidebar'}>
      <div className="sidebar-head">
        <NavLink to="/" className="brand" onClick={onClose}>
          ITCONV ERP
        </NavLink>
        <button
          ref={closeButtonRef}
          type="button"
          className="icon-button sidebar-close"
          aria-label="메뉴 닫기"
          onClick={onClose}
        >
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path
              d="M6 6l12 12M18 6L6 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
      <nav aria-label="주 메뉴">
        {/* 대시보드는 첫 화면이라 메뉴 테이블과 상관없이 항상 보인다 */}
        <NavLink to="/" end className="menu-link" onClick={onClose}>
          대시보드
        </NavLink>
        {menuLoading && <div className="sidebar-status">메뉴를 불러오는 중…</div>}
        {menuError && <div className="sidebar-status">메뉴를 불러오지 못했습니다. {menuError}</div>}
        <MenuTree nodes={menus} depth={0} onNavigate={onClose} />
      </nav>
    </aside>
  );
}

interface MenuTreeProps {
  nodes: Menu[];
  depth: number;
  onNavigate: () => void;
}

// 2단계(그룹 › 메뉴)까지는 기존 모양 그대로, 3단계부터 들여쓴다
function indent(depth: number) {
  return depth > 1 ? { paddingLeft: 20 + (depth - 1) * 12 } : undefined;
}

function MenuTree({ nodes, depth, onNavigate }: MenuTreeProps) {
  return (
    <>
      {nodes.map((menu) => (
        <div key={menu.menuCode} className={depth === 0 ? 'menu-group' : undefined}>
          {menu.path ? (
            <NavLink to={menu.path} className="menu-link" style={indent(depth)} onClick={onNavigate}>
              {menu.menuName}
            </NavLink>
          ) : (
            <div className="menu-group-title" style={indent(depth)}>
              {menu.menuName}
            </div>
          )}
          {menu.children.length > 0 && (
            <MenuTree nodes={menu.children} depth={depth + 1} onNavigate={onNavigate} />
          )}
        </div>
      ))}
    </>
  );
}
