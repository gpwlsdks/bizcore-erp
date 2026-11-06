import { createContext } from 'react';

/**
 * 이 영역이 지금 화면에 보이는지. 본문 탭과 화면 안의 탭(Tabs)이 알려 준다.
 * 숨겨진 탭 안의 그리드(ErpGrid)는 이 값이 true 가 되는 순간 데이터를 넘기고 다시 그린다.
 * (브라우저 크기 감지에만 기대면, 창이 가려져 있을 때 등 감지가 늦거나 빠지는 경우가 있다)
 */
export const VisibleContext = createContext(true);
