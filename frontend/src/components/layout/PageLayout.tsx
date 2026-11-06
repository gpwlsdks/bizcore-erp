import type { FormEvent, ReactNode } from 'react';

/**
 * 화면 기본 틀: 맨 위 조회조건, 그 아래 본문(남은 높이를 모두 채움).
 * 모든 업무 화면은 이 틀로 시작한다.
 */
export function PageLayout({ search, children }: { search?: ReactNode; children: ReactNode }) {
  return (
    <div className="page-layout">
      {search}
      <div className="page-body">{children}</div>
    </div>
  );
}

/**
 * 조회조건 영역. 입력칸에서 Enter 를 누르면 onSearch 가 실행된다.
 * 조회 버튼은 화면 상단 공통 버튼(조회)을 쓴다.
 */
export function SearchPanel({ onSearch, children }: { onSearch: () => void; children: ReactNode }) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSearch();
  };
  return (
    <form className="search-panel" onSubmit={submit} role="search" aria-label="조회조건">
      {children}
      {/* Enter 로 조회하기 위한 숨은 버튼 */}
      <button type="submit" hidden />
    </form>
  );
}

export function SearchField({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={wide ? 'search-field wide' : 'search-field'}>
      <span>{label}</span>
      {children}
    </label>
  );
}

/**
 * 영역 나누기. vertical 은 위아래, horizontal 은 좌우.
 * sizes 는 각 칸의 비율 (예: [2, 1] 이면 첫 칸이 두 배). 모바일에서는 항상 위아래로 쌓인다.
 */
export function Split({
  direction,
  sizes,
  children,
}: {
  direction: 'vertical' | 'horizontal';
  sizes?: number[];
  children: ReactNode[];
}) {
  const template = (sizes ?? children.map(() => 1)).map((s) => `minmax(0, ${s}fr)`).join(' ');
  return (
    <div
      className={`split-layout ${direction}`}
      style={direction === 'vertical' ? { gridTemplateRows: template } : { gridTemplateColumns: template }}
    >
      {children}
    </div>
  );
}

/** 제목과 버튼이 있는 칸. 안의 그리드나 폼이 남은 높이를 채운다 */
export function Panel({
  title,
  actions,
  children,
  scroll,
}: {
  title: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  /** 폼처럼 내용이 길어질 수 있으면 칸 안에서 스크롤 */
  scroll?: boolean;
}) {
  return (
    <section className="panel-box">
      <div className="panel-head">
        <h2>{title}</h2>
        {actions && <div className="panel-actions">{actions}</div>}
      </div>
      <div className={scroll ? 'panel-body scroll' : 'panel-body'}>{children}</div>
    </section>
  );
}
