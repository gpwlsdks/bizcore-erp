import { useEffect, useId, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  title: string;
  children: ReactNode;
  /** 없으면 Esc 로 닫히지 않는다 (임시 비밀번호처럼 놓치면 안 되는 내용) */
  onClose?: () => void;
}

/** 화면 위에 띄우는 창. 바깥을 눌러도 닫히지 않는다 (입력 중인 내용을 잃지 않게) */
export default function Modal({ title, children, onClose }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    if (!onClose) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return createPortal(
    <div className="modal-backdrop">
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 className="modal-title" id={titleId}>
          {title}
        </h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}
