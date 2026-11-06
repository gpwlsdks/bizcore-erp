import type { Menu } from '../modules/system/menuApi';

/** 첫 화면. 탭에서 닫을 수 없다 */
export const HOME_PATH = '/';
export const HOME_TITLE = '메인';

/**
 * 현재 경로에 해당하는 메뉴와 그 상위 메뉴들을 [최상위, ..., 해당 메뉴] 순서로 돌려준다.
 * 경로가 여러 메뉴에 걸리면 가장 구체적인(긴) 경로의 메뉴를 고른다. 없으면 빈 배열.
 */
export function findMenuPath(menus: Menu[], pathname: string): Menu[] {
  let best: Menu[] = [];
  let bestLength = -1;
  const visit = (nodes: Menu[], parents: Menu[]) => {
    for (const menu of nodes) {
      const trail = [...parents, menu];
      const matches = menu.path && (pathname === menu.path || pathname.startsWith(`${menu.path}/`));
      if (matches && menu.path!.length > bestLength) {
        best = trail;
        bestLength = menu.path!.length;
      }
      visit(menu.children, trail);
    }
  };
  visit(menus, []);
  return best;
}
