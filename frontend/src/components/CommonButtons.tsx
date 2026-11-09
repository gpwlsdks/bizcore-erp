import type { FlagKey, Menu } from '../modules/system/menuApi';
import type { ActionKey } from '../layouts/pageScope';

/**
 * 화면 상단 공통 버튼. 서버가 "메뉴에 있는 기능 ∩ 사용자에게 허용된 기능"으로 계산한 값(Y/N)에 따라 보인다.
 * 버튼을 숨기는 것은 편의일 뿐이고 실제 차단은 서버의 @MenuPermission 이 한다.
 * 담당 권한과 옵션1~5는 버튼이 아니라 화면 안의 동작을 정하는 값이라 여기서는 쓰지 않는다.
 */
const BUTTONS: { key: ActionKey; flag: FlagKey; label: string; primary?: boolean }[] = [
  { key: 'search', flag: 'inquiryYn', label: '조회' },
  { key: 'excel', flag: 'excelYn', label: '엑셀' },
  { key: 'print', flag: 'printYn', label: '출력' },
  { key: 'approval', flag: 'approvalYn', label: '결재' },
  { key: 'privacy', flag: 'privacyYn', label: '개인정보 보기' },
  { key: 'save', flag: 'saveYn', label: '저장', primary: true },
];

/** 화면이 등록한 버튼 상태 (글자, 비활성 여부) */
export type RegisteredActions = Partial<Record<ActionKey, { disabled: boolean; label?: string }>>;

interface CommonButtonsProps {
  menu: Menu | null;
  registered: RegisteredActions;
  onAction: (key: ActionKey) => void;
}

export default function CommonButtons({ menu, registered, onAction }: CommonButtonsProps) {
  if (!menu) return null;
  const visible = BUTTONS.filter((b) => menu[b.flag] === 'Y');
  if (visible.length === 0) return null;

  return (
    <div className="common-buttons" role="toolbar" aria-label="화면 기능">
      {visible.map((b) => {
        const action = registered[b.key];
        return (
          <button
            key={b.key}
            type="button"
            className={b.primary ? 'btn btn-primary' : 'btn'}
            disabled={!action || action.disabled}
            title={action ? undefined : '이 화면에서는 아직 지원하지 않는 기능입니다.'}
            onClick={() => onAction(b.key)}
          >
            {action?.label ?? b.label}
          </button>
        );
      })}
    </div>
  );
}
