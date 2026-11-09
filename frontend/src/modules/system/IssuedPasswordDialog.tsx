import Modal from '../../components/Modal';
import { useToast } from '../../components/toast/Toast';
import type { IssuedPassword } from './userApi';

interface IssuedPasswordDialogProps {
  issued: IssuedPassword[];
  onClose: () => void;
}

/** 새로 발급한 임시 비밀번호를 한 번만 보여 준다. 서버에 평문이 없어서 닫으면 다시 볼 수 없다 */
export default function IssuedPasswordDialog({ issued, onClose }: IssuedPasswordDialogProps) {
  const toast = useToast();

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('복사했습니다.');
    } catch {
      toast.error('복사할 수 없습니다. 값을 직접 선택해서 복사하세요.');
    }
  };

  return (
    <Modal title="임시 비밀번호">
      <p className="muted issued-message">
        이 창을 닫으면 다시 볼 수 없습니다. 사용자에게 전달하면 첫 로그인 때 비밀번호를 바꾸게 됩니다.
      </p>
      <ul className="issued-list">
        {issued.map((item) => (
          <li key={item.loginId}>
            <span className="issued-id">{item.loginId}</span>
            <code className="issued-password">{item.temporaryPassword}</code>
            <button type="button" className="btn btn-small" onClick={() => void copy(item.temporaryPassword)}>
              복사
            </button>
          </li>
        ))}
      </ul>
      <div className="modal-actions">
        <button type="button" className="btn btn-primary" onClick={onClose}>
          확인
        </button>
      </div>
    </Modal>
  );
}
