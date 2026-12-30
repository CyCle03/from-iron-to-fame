import { useCallback, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { ELCHERLAB_ACCOUNT_URL, type AuthActionResult, type AuthUser } from '../adapters/elcherlabAuth';
import { useModalDialog } from '../hooks/useModalDialog';

export type AuthControlsProps = {
  user: AuthUser | null;
  loading?: boolean;
  onLogin: (username: string, password: string) => Promise<AuthActionResult>;
  onSignup: (username: string, password: string, ageConfirm: boolean) => Promise<AuthActionResult>;
  onLogout: () => Promise<void>;
  compactLabel?: string;
};

export function AuthControls({
  user,
  loading = false,
  onLogin,
  onSignup,
  onLogout,
  compactLabel,
}: AuthControlsProps) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [ageConfirm, setAgeConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  const closeModal = useCallback(() => {
    setOpen(false);
    setError(null);
    setPassword('');
  }, []);

  const { ref: dialogRef, onBackdropMouseDown } = useModalDialog(open, closeModal, {
    initialFocusRef: closeRef,
    restoreFocusRef: triggerRef,
  });

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (!username.trim() || !password) {
      setError('아이디와 비밀번호를 입력해 주세요.');
      return;
    }
    if (mode === 'signup' && !ageConfirm) {
      setError('만 14세 이상 확인에 동의해 주세요.');
      return;
    }
    setSubmitting(true);
    const result =
      mode === 'login' ? await onLogin(username, password) : await onSignup(username, password, ageConfirm);
    setSubmitting(false);
    if (result.ok) {
      closeModal();
    } else {
      setError(result.error);
    }
  };

  const handleLogout = async () => {
    setSubmitting(true);
    await onLogout();
    setSubmitting(false);
    closeModal();
  };

  const buttonLabel = user
    ? `@${user.username}`
    : loading
      ? '계정 확인 중…'
      : (compactLabel ?? 'Elcherlab 로그인');

  return (
    <>
      <button type="button" ref={triggerRef} className="auth-trigger" onClick={() => setOpen(true)}>
        {buttonLabel}
      </button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onMouseDown={onBackdropMouseDown}>
            <section
              ref={dialogRef}
              className="save-modal auth-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="auth-modal-title"
            >
              <div className="modal-heading">
                <div>
                  <p className="eyebrow">ELCHERLAB ACCOUNT</p>
                  <h2 id="auth-modal-title">{user ? '통합 계정 연결됨' : 'Elcherlab 통합 로그인'}</h2>
                </div>
                <button type="button" ref={closeRef} aria-label="계정 창 닫기" onClick={closeModal}>
                  ×
                </button>
              </div>

              {user ? (
                <div className="auth-connected">
                  <div className="save-summary">
                    <span>
                      <small>계정</small>
                      <b>@{user.username}</b>
                    </span>
                    <span>
                      <small>인증</small>
                      <b>auth.elcherlab.com</b>
                    </span>
                  </div>
                  <p className="official-note">
                    현재 계정의 전용 프로필 슬롯에 커리어가 자동 저장됩니다. 비밀번호 변경·계정 관리는 통합
                    계정 페이지에서 할 수 있습니다.
                  </p>
                  <div className="save-actions">
                    <a
                      className="auth-account-link"
                      href={ELCHERLAB_ACCOUNT_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      통합 계정 관리 ↗
                    </a>
                    <button
                      type="button"
                      className="danger"
                      disabled={submitting}
                      onClick={() => void handleLogout()}
                    >
                      로그아웃
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="auth-mode-tabs" role="tablist">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'login'}
                      className={mode === 'login' ? 'active' : ''}
                      onClick={() => {
                        setMode('login');
                        setError(null);
                      }}
                    >
                      로그인
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={mode === 'signup'}
                      className={mode === 'signup' ? 'active' : ''}
                      onClick={() => {
                        setMode('signup');
                        setError(null);
                      }}
                    >
                      회원가입
                    </button>
                  </div>
                  <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
                    <label>
                      아이디
                      <input
                        type="text"
                        autoComplete="username"
                        value={username}
                        onChange={(event) => setUsername(event.target.value)}
                        placeholder="영문·숫자·밑줄 3~20자"
                        maxLength={20}
                      />
                    </label>
                    <label>
                      비밀번호
                      <input
                        type="password"
                        autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder="6자 이상"
                      />
                    </label>
                    {mode === 'signup' && (
                      <label className="auth-checkbox">
                        <input
                          type="checkbox"
                          checked={ageConfirm}
                          onChange={(event) => setAgeConfirm(event.target.checked)}
                        />
                        <span>만 14세 이상임을 확인합니다.</span>
                      </label>
                    )}
                    {error && (
                      <p className="form-error" role="alert">
                        {error}
                      </p>
                    )}
                    <button type="submit" className="primary" disabled={submitting}>
                      {submitting ? '처리 중…' : mode === 'login' ? '로그인' : '가입하고 시작'}
                    </button>
                  </form>
                  <p className="official-note">
                    Elcherlab 통합 계정(auth.elcherlab.com)으로 로그인하면 계정별 프로필 슬롯이 분리되어
                    관리됩니다. 로그인하지 않아도 게스트 모드로 모든 기능을 플레이할 수 있습니다.
                  </p>
                </>
              )}
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
