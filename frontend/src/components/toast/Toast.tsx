import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

/**
 * 화면 오른쪽 아래에 잠깐 떴다 사라지는 알림.
 * 화면 안에 메시지 줄을 따로 두지 않고, 저장 결과나 오류는 모두 이걸로 알린다.
 *
 *   const toast = useToast();
 *   toast.success('3건을 저장했습니다.');
 *   toast.error('그룹코드를 입력하세요.');
 */

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  type: ToastType;
  text: string;
}

export interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
  info: (text: string) => void;
}

/** 오류는 읽을 시간을 더 준다 */
const DURATION: Record<ToastType, number> = { success: 3000, info: 3000, error: 6000 };
/** 한 번에 보이는 최대 개수 (넘으면 오래된 것부터 사라짐) */
const MAX_VISIBLE = 4;

const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const toast = useContext(ToastContext);
  if (!toast) throw new Error('ToastProvider 안에서만 쓸 수 있습니다.');
  return toast;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());
  const seq = useRef(0);
  const visible = useRef(new Set<string>());
  const keys = useRef(new Map<number, string>());

  const remove = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    visible.current.delete(keys.current.get(id) ?? '');
    keys.current.delete(id);
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const show = useCallback(
    (type: ToastType, text: string) => {
      // 같은 알림이 이미 떠 있으면 또 띄우지 않는다 (여러 요청이 같은 이유로 실패할 때)
      const key = `${type}:${text}`;
      if (visible.current.has(key)) return;
      visible.current.add(key);
      seq.current += 1;
      const id = seq.current;
      keys.current.set(id, key);
      setItems((prev) => [...prev, { id, type, text }].slice(-MAX_VISIBLE));
      timers.current.set(
        id,
        setTimeout(() => remove(id), DURATION[type]),
      );
    },
    [remove],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({
      success: (text) => show('success', text),
      error: (text) => show('error', text),
      info: (text) => show('info', text),
    }),
    [show],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-region" aria-label="알림">
        {items.map((t) => (
          <div
            key={t.id}
            className={`toast toast-${t.type}`}
            // 오류는 화면 읽기 프로그램이 바로 읽고, 나머지는 하던 일을 마친 뒤 읽는다
            role={t.type === 'error' ? 'alert' : 'status'}
          >
            <span className="toast-icon" aria-hidden="true">
              {t.type === 'success' ? '✓' : t.type === 'error' ? '!' : 'i'}
            </span>
            <span className="toast-text">{t.text}</span>
            <button type="button" className="toast-close" aria-label="알림 닫기" onClick={() => remove(t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
