import { lazy, type ComponentType } from 'react';
import NotReadyPage from '../pages/NotReadyPage';
import { HOME_PATH } from './menus';

/**
 * 메뉴 경로 → 화면. 새 화면을 만들면 여기에 한 줄 추가한다.
 * 화면 코드는 탭을 처음 열 때 내려받는다 (화면이 많아져도 첫 로딩이 느려지지 않게).
 */
const PAGES: Record<string, ComponentType> = {
  [HOME_PATH]: lazy(() => import('../pages/DashboardPage')),
  '/system/codes': lazy(() => import('../modules/system/CodeGroupPage')),
  '/system/menus': lazy(() => import('../modules/system/MenuPage')),
  '/system/users': lazy(() => import('../modules/system/UserPage')),
  '/system/roles': lazy(() => import('../modules/system/RolePage')),
  '/system/pay-settings': lazy(() => import('../modules/hr/PaySettingPage')),

  // 화면 가이드 (배치 유형별 견본)
  '/guide/vertical-2': lazy(() => import('../modules/guide/GuideVertical2')),
  '/guide/vertical-3': lazy(() => import('../modules/guide/GuideVertical3')),
  '/guide/horizontal-2': lazy(() => import('../modules/guide/GuideHorizontal2')),
  '/guide/horizontal-3': lazy(() => import('../modules/guide/GuideHorizontal3')),
  '/guide/grid-form-right': lazy(() => import('../modules/guide/GuideGridFormRight')),
  '/guide/grid-form-bottom': lazy(() => import('../modules/guide/GuideGridFormBottom')),
  '/guide/tabs': lazy(() => import('../modules/guide/GuideTabs')),
  '/guide/grid-tabs-right': lazy(() => import('../modules/guide/GuideGridTabsRight')),
};

export function PageFor({ path, title }: { path: string; title: string }) {
  const Page = PAGES[path];
  return Page ? <Page /> : <NotReadyPage title={title} />;
}
