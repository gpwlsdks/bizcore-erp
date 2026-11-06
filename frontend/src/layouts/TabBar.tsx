export interface TabItem {
  path: string;
  title: string;
  closable: boolean;
  dirty: boolean;
}

interface TabBarProps {
  tabs: TabItem[];
  activePath: string;
  onSelect: (path: string) => void;
  onClose: (path: string) => void;
  onCloseAll: () => void;
}

export const tabPanelId = (path: string) => `tab-panel-${path.replace(/[^a-zA-Z0-9]/g, '_')}`;

export default function TabBar({ tabs, activePath, onSelect, onClose, onCloseAll }: TabBarProps) {
  return (
    <div className="tabbar">
      <div className="tabbar-tabs" role="tablist" aria-label="열린 화면">
        {tabs.map((tab) => {
          const active = tab.path === activePath;
          return (
            <div key={tab.path} className={active ? 'tab active' : 'tab'}>
              <button
                type="button"
                role="tab"
                className="tab-title"
                aria-selected={active}
                aria-controls={tabPanelId(tab.path)}
                onClick={() => onSelect(tab.path)}
                // 마우스 가운데 버튼으로 닫기
                onAuxClick={(e) => {
                  if (e.button === 1 && tab.closable) onClose(tab.path);
                }}
              >
                {tab.title}
                {tab.dirty && (
                  <span className="tab-dirty" title="저장하지 않은 변경이 있습니다">
                    ●
                  </span>
                )}
              </button>
              {tab.closable && (
                <button
                  type="button"
                  className="tab-close"
                  aria-label={`${tab.title} 닫기`}
                  onClick={() => onClose(tab.path)}
                >
                  ×
                </button>
              )}
            </div>
          );
        })}
      </div>
      <button
        type="button"
        className="btn btn-small tabbar-close-all"
        onClick={onCloseAll}
        disabled={tabs.every((t) => !t.closable)}
      >
        모두닫기
      </button>
    </div>
  );
}
