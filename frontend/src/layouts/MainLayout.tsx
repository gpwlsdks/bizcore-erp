import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import type { RegisteredActions } from '../components/CommonButtons';
import { VisibleContext } from '../components/layout/visibility';
import { menuApi, type Menu } from '../modules/system/menuApi';
import Header from './Header';
import { HOME_PATH, HOME_TITLE, findMenuPath } from './menus';
import PageHeader from './PageHeader';
import { PageFor } from './pages';
import {
  LayoutContext,
  PageScopeContext,
  type ActionKey,
  type PageActions,
  type PageScope,
} from './pageScope';
import Sidebar from './Sidebar';
import TabBar, { tabPanelId } from './TabBar';

// styles.css 의 모바일 기준(max-width: 900px)과 맞춘다
const DESKTOP_QUERY = '(min-width: 901px)';

function lastOf<T>(list: T[]): T | undefined {
  return list[list.length - 1];
}

export default function MainLayout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const mainAreaRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const [menus, setMenus] = useState<Menu[]>([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState<string | null>(null);

  /** 열린 탭 (경로 목록, 메인은 항상 첫 번째) */
  const [tabs, setTabs] = useState<string[]>([HOME_PATH]);
  /** 저장하지 않은 변경이 있는 탭 */
  const [dirtyPaths, setDirtyPaths] = useState<Set<string>>(new Set());
  /** 탭별 공통 버튼 동작 (함수는 ref 에, 화면에 보일 상태는 state 에) */
  const actionHandlersRef = useRef(new Map<string, PageActions>());
  const [actionStates, setActionStates] = useState<Record<string, string>>({});

  const closeDrawer = () => setDrawerOpen(false);

  // 사이드바 메뉴는 sys_menu 테이블에서 받아온다
  const loadMenus = useCallback(() => {
    setMenuError(null);
    menuApi
      .tree()
      .then(setMenus)
      .catch((e: Error) => setMenuError(e.message))
      .finally(() => setMenuLoading(false));
  }, []);

  useEffect(() => {
    loadMenus();
  }, [loadMenus]);

  // 주소가 바뀌면 그 화면을 탭으로 연다 (이미 열려 있으면 그 탭으로 이동만)
  const openTabs = tabs.includes(pathname) ? tabs : [...tabs, pathname];
  useEffect(() => {
    setTabs((prev) => (prev.includes(pathname) ? prev : [...prev, pathname]));
    setDrawerOpen(false);
  }, [pathname]);

  const titleOf = useCallback(
    (path: string) => {
      if (path === HOME_PATH) return HOME_TITLE;
      const menu = lastOf(findMenuPath(menus, path));
      if (menu) return menu.menuName;
      return menuLoading ? '불러오는 중…' : '페이지를 찾을 수 없습니다';
    },
    [menus, menuLoading],
  );

  // 탭마다 화면이 쓰는 연결 객체 (경로별로 한 번만 만든다)
  const scopesRef = useRef(new Map<string, PageScope>());
  const scopeFor = (path: string): PageScope => {
    let scope = scopesRef.current.get(path);
    if (!scope) {
      scope = {
        path,
        setActions: (actions) => {
          if (actions) actionHandlersRef.current.set(path, actions);
          else actionHandlersRef.current.delete(path);
          const state = actions
            ? JSON.stringify(
                Object.fromEntries(
                  Object.entries(actions).map(([k, a]) => [k, { disabled: !!a?.disabled, label: a?.label }]),
                ),
              )
            : '';
          setActionStates((prev) => (prev[path] === state ? prev : { ...prev, [path]: state }));
        },
        setDirty: (dirty) =>
          setDirtyPaths((prev) => {
            if (prev.has(path) === dirty) return prev;
            const next = new Set(prev);
            if (dirty) next.add(path);
            else next.delete(path);
            return next;
          }),
      };
      scopesRef.current.set(path, scope);
    }
    return scope;
  };

  const closeTab = (path: string) => {
    if (path === HOME_PATH) return;
    if (dirtyPaths.has(path) && !window.confirm(`'${titleOf(path)}' 화면에 저장하지 않은 변경이 있습니다. 닫을까요?`)) {
      return;
    }
    const index = openTabs.indexOf(path);
    const remaining = openTabs.filter((p) => p !== path);
    if (path === pathname) navigate(remaining[index] ?? remaining[index - 1] ?? HOME_PATH);
    setTabs(remaining);
    scopesRef.current.delete(path);
  };

  const closeAll = () => {
    const dirty = openTabs.filter((p) => dirtyPaths.has(p));
    if (dirty.length > 0 && !window.confirm(`저장하지 않은 화면이 ${dirty.length}개 있습니다. 모두 닫을까요?`)) {
      return;
    }
    navigate(HOME_PATH);
    setTabs([HOME_PATH]);
    scopesRef.current.clear();
  };

  const confirmLogout = () => {
    if (dirtyPaths.size > 0 && !window.confirm(`저장하지 않은 화면이 ${dirtyPaths.size}개 있습니다. 로그아웃할까요?`)) return;
    void logout();
  };

  // 저장하지 않은 탭이 있으면 브라우저를 닫거나 새로고침할 때 확인한다
  useEffect(() => {
    if (dirtyPaths.size === 0) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirtyPaths.size]);

  // 모바일 메뉴가 열린 동안: 뒤쪽 화면 비활성화, Esc 로 닫기, 넓은 화면으로 바뀌면 닫기
  useEffect(() => {
    if (!drawerOpen) return;

    const mainArea = mainAreaRef.current;
    const menuButton = menuButtonRef.current;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };

    mainArea?.setAttribute('inert', '');
    closeButtonRef.current?.focus();
    window.addEventListener('keydown', onKeyDown);
    desktop.addEventListener('change', closeDrawer);

    return () => {
      mainArea?.removeAttribute('inert');
      window.removeEventListener('keydown', onKeyDown);
      desktop.removeEventListener('change', closeDrawer);
      menuButton?.focus();
    };
  }, [drawerOpen]);

  const activeTrail = findMenuPath(menus, pathname);
  const activeMenu = lastOf(activeTrail) ?? null;
  const breadcrumb =
    pathname === HOME_PATH ? [HOME_TITLE] : activeTrail.length > 0 ? activeTrail.map((m) => m.menuName) : [titleOf(pathname)];
  const registered = useMemo<RegisteredActions>(
    () => (actionStates[pathname] ? JSON.parse(actionStates[pathname]) : {}),
    [actionStates, pathname],
  );
  const runAction = (key: ActionKey) => actionHandlersRef.current.get(pathname)?.[key]?.onClick();

  const layoutValue = useMemo(() => ({ reloadMenus: loadMenus }), [loadMenus]);

  return (
    <LayoutContext.Provider value={layoutValue}>
      <div className="layout">
        <Sidebar
          open={drawerOpen}
          onClose={closeDrawer}
          closeButtonRef={closeButtonRef}
          menus={menus}
          menuLoading={menuLoading}
          menuError={menuError}
        />
        {drawerOpen && <div className="scrim" onClick={closeDrawer} />}
        <div ref={mainAreaRef} className="main-area">
          <Header
            menuOpen={drawerOpen}
            onMenuClick={() => setDrawerOpen(true)}
            menuButtonRef={menuButtonRef}
            onLogout={confirmLogout}
          />
          <TabBar
            tabs={openTabs.map((path) => ({
              path,
              title: titleOf(path),
              closable: path !== HOME_PATH,
              dirty: dirtyPaths.has(path),
            }))}
            activePath={pathname}
            onSelect={(path) => navigate(path)}
            onClose={closeTab}
            onCloseAll={closeAll}
          />
          <PageHeader trail={breadcrumb} menu={activeMenu} registered={registered} onAction={runAction} />
          <main className="content">
            {/* 열린 탭은 모두 살려 두고 보이는 것만 바꾼다 (탭을 옮겨도 입력하던 내용이 유지됨) */}
            {openTabs.map((path) => (
              <div
                key={path}
                id={tabPanelId(path)}
                role="tabpanel"
                className="tab-page"
                hidden={path !== pathname}
              >
                <VisibleContext.Provider value={path === pathname}>
                  <PageScopeContext.Provider value={scopeFor(path)}>
                    <Suspense fallback={<p className="muted">화면을 불러오는 중…</p>}>
                      <PageFor path={path} title={titleOf(path)} />
                    </Suspense>
                  </PageScopeContext.Provider>
                </VisibleContext.Provider>
              </div>
            ))}
          </main>
        </div>
      </div>
    </LayoutContext.Provider>
  );
}
