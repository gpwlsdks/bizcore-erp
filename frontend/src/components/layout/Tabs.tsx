import { useContext, useId, useState, type ReactNode } from 'react';
import { VisibleContext } from './visibility';

export interface TabDef {
  key: string;
  title: string;
  content: ReactNode;
}

/**
 * 화면 안의 탭. 탭을 바꿔도 내용은 살아 있다 (입력·스크롤 유지).
 * 안에 ErpGrid 가 있어도 다시 보일 때 그리드가 알아서 다시 그려진다.
 */
export default function Tabs({
  tabs,
  defaultKey,
  onChange,
}: {
  tabs: TabDef[];
  defaultKey?: string;
  /** 탭을 바꿀 때 (예: 엑셀 버튼이 지금 보이는 탭의 그리드를 내보내도록) */
  onChange?: (key: string) => void;
}) {
  const [active, setActiveState] = useState(defaultKey ?? tabs[0]?.key);
  const setActive = (key: string) => {
    setActiveState(key);
    onChange?.(key);
  };
  const id = useId();
  // 이 탭 묶음 자체가 숨겨진 본문 탭 안에 있으면 어떤 탭도 보이지 않는다
  const parentVisible = useContext(VisibleContext);

  return (
    <div className="inner-tabs">
      <div className="inner-tablist" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            type="button"
            role="tab"
            id={`${id}-tab-${tab.key}`}
            aria-selected={tab.key === active}
            aria-controls={`${id}-panel-${tab.key}`}
            className={tab.key === active ? 'inner-tab active' : 'inner-tab'}
            onClick={() => setActive(tab.key)}
          >
            {tab.title}
          </button>
        ))}
      </div>
      {tabs.map((tab) => (
        <div
          key={tab.key}
          id={`${id}-panel-${tab.key}`}
          role="tabpanel"
          aria-labelledby={`${id}-tab-${tab.key}`}
          className="inner-tabpanel"
          hidden={tab.key !== active}
        >
          <VisibleContext.Provider value={parentVisible && tab.key === active}>{tab.content}</VisibleContext.Provider>
        </div>
      ))}
    </div>
  );
}
