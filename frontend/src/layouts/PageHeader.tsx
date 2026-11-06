import CommonButtons, { type RegisteredActions } from '../components/CommonButtons';
import type { Menu } from '../modules/system/menuApi';
import type { ActionKey } from './pageScope';

interface PageHeaderProps {
  /** [상위 메뉴명, ..., 화면명] */
  trail: string[];
  menu: Menu | null;
  registered: RegisteredActions;
  onAction: (key: ActionKey) => void;
}

/** 탭 아래 줄: 왼쪽은 메뉴 위치, 오른쪽은 공통 버튼 */
export default function PageHeader({ trail, menu, registered, onAction }: PageHeaderProps) {
  return (
    <div className="page-header">
      <nav className="breadcrumb" aria-label="현재 위치">
        {trail.map((label, index) =>
          index === trail.length - 1 ? (
            <span key={`${index}-${label}`} className="breadcrumb-current" aria-current="page">
              {label}
            </span>
          ) : (
            <span key={`${index}-${label}`} className="breadcrumb-parent">
              {label}
              <span className="breadcrumb-sep" aria-hidden="true">
                ›
              </span>
            </span>
          ),
        )}
      </nav>
      <CommonButtons menu={menu} registered={registered} onAction={onAction} />
    </div>
  );
}
