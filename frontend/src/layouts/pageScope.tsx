import { createContext, useContext, useEffect } from 'react';

/**
 * 탭으로 열린 화면과 레이아웃이 주고받는 것들.
 * 화면은 아래 훅만 쓰고, 레이아웃 내부 구현은 몰라도 된다.
 */

/** 화면 상단 공통 버튼 종류 */
export type ActionKey = 'search' | 'save' | 'excel' | 'print' | 'approval' | 'privacy';

export interface PageAction {
  onClick: () => void;
  disabled?: boolean;
  /** 기본 글자 대신 보여줄 글자 (예: "저장 (3)") */
  label?: string;
}

export type PageActions = Partial<Record<ActionKey, PageAction>>;

export interface PageScope {
  path: string;
  setActions: (actions: PageActions | null) => void;
  setDirty: (dirty: boolean) => void;
}

export const PageScopeContext = createContext<PageScope | null>(null);

function usePageScope() {
  const scope = useContext(PageScopeContext);
  if (!scope) throw new Error('탭으로 열린 화면 안에서만 쓸 수 있습니다.');
  return scope;
}

/**
 * 화면 상단 공통 버튼을 눌렀을 때 할 일을 등록한다.
 * 버튼을 보여줄지는 메뉴관리의 권한 체크(조회·저장·엑셀 등)가 정한다.
 * 권한은 켜져 있는데 화면이 등록하지 않은 버튼은 비활성으로 보인다.
 */
export function usePageActions(actions: PageActions) {
  const { setActions } = usePageScope();
  // 매번 최신 함수로 바꿔 끼운다 (레이아웃은 글자·비활성 여부가 바뀔 때만 다시 그린다)
  useEffect(() => {
    setActions(actions);
  });
  useEffect(() => () => setActions(null), [setActions]);
}

/** 저장하지 않은 변경이 있으면 탭을 닫거나 창을 닫을 때 확인한다 */
export function usePageDirty(dirty: boolean) {
  const { setDirty } = usePageScope();
  useEffect(() => {
    setDirty(dirty);
  }, [dirty, setDirty]);
  useEffect(() => () => setDirty(false), [setDirty]);
}

/** 화면에서 쓰는 레이아웃 기능 */
export interface LayoutContextValue {
  /** 메뉴를 바꾼 뒤 사이드바와 공통 버튼을 다시 불러온다 */
  reloadMenus: () => void;
}

export const LayoutContext = createContext<LayoutContextValue>({ reloadMenus: () => {} });

export const useLayout = () => useContext(LayoutContext);
