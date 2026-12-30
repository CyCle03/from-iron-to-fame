import { useCallback, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Game } from '../engine/game';
import { getSavePreview, serializeGameSave } from '../engine/save';
import { parseProfileJson } from '../adapters/careerStorage';
import { useModalDialog } from '../hooks/useModalDialog';
import { useToast } from './ToastProvider';

type SaveControlsProps = {
  game: Game;
  onImport: (game: Game) => void;
  onReset: () => void;
  onRetire?: () => void;
};

export function SaveControls({ game, onImport, onReset, onRetire }: SaveControlsProps) {
  const [open, setOpen] = useState(false);
  const [preview, setPreview] = useState<Game | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmRetire, setConfirmRetire] = useState(false);
  const { notify } = useToast();
  const triggerButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  const closeModal = useCallback(() => {
    setOpen(false);
    setConfirmReset(false);
    setConfirmRetire(false);
  }, []);

  const { ref: dialogRef, onBackdropMouseDown } = useModalDialog(open, closeModal, {
    initialFocusRef: closeButton,
    restoreFocusRef: triggerButton,
  });

  const exportSave = () => {
    const blob = new Blob([serializeGameSave(game)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `iron-to-fame-${game.name}-s${game.season}.json`;
    link.click();
    URL.revokeObjectURL(url);
    notify('현재 커리어 백업을 내려받았습니다.');
  };

  const inspectFile = async (file?: File) => {
    if (!file) return;
    const imported = parseProfileJson(await file.text());
    setPreview(imported);
    if (!imported) notify('불러올 수 없는 저장 파일입니다.', 'error');
    if (fileInput.current) fileInput.current.value = '';
  };

  const applyImport = () => {
    if (!preview) return;
    onImport(preview);
    setPreview(null);
    closeModal();
    notify('저장 파일을 적용했습니다.');
  };

  const reset = () => {
    onReset();
    closeModal();
  };

  const retire = () => {
    onRetire?.();
    closeModal();
  };

  const importSummary = preview ? getSavePreview(preview) : null;

  return (
    <>
      <button ref={triggerButton} onClick={() => setOpen(true)}>
        커리어 관리
      </button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onMouseDown={onBackdropMouseDown}>
            <section
              ref={dialogRef}
              className="save-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="save-modal-title"
            >
              <div className="modal-heading">
                <div>
                  <p className="eyebrow">CAREER MANAGER</p>
                  <h2 id="save-modal-title">커리어 관리</h2>
                </div>
                <button ref={closeButton} aria-label="커리어 관리 닫기" onClick={closeModal}>
                  ×
                </button>
              </div>
              <div className="save-summary">
                <span>
                  <small>선수</small>
                  <b>{game.name}</b>
                </span>
                <span>
                  <small>진행</small>
                  <b>
                    S{game.season} · {game.rank}
                  </b>
                </span>
                <span>
                  <small>팀</small>
                  <b>{game.teamName ?? '무소속'}</b>
                </span>
              </div>
              <p className="official-note">
                현재 로컬 브라우저 저장소를 사용 중입니다. JSON 백업·복원 포맷은 향후 계정 로그인 기반 프로필
                동기화와 호환됩니다.
              </p>
              <div className="save-actions">
                <button onClick={exportSave}>JSON 백업 내려받기</button>
                <button onClick={() => fileInput.current?.click()}>저장 파일 선택</button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(event) => void inspectFile(event.target.files?.[0])}
                />
              </div>
              {importSummary && preview && (
                <div className="import-preview">
                  <p className="eyebrow">IMPORT PREVIEW</p>
                  <h3>{importSummary.name}</h3>
                  <p>
                    S{importSummary.season} · {importSummary.rank} · {importSummary.main}
                  </p>
                  <small>
                    {importSummary.teamName ?? '무소속'} · 저장 버전 {importSummary.version}
                  </small>
                  <div className="import-diff" aria-label="현재 커리어와 비교">
                    <span>
                      <small>시즌</small>
                      <b>
                        S{game.season} → S{preview.season}
                      </b>
                    </span>
                    <span>
                      <small>RP</small>
                      <b>
                        {game.rp.toLocaleString()} → {preview.rp.toLocaleString()}
                      </b>
                    </span>
                    <span>
                      <small>트로피</small>
                      <b>
                        {game.trophies} → {preview.trophies}개
                      </b>
                    </span>
                  </div>
                  <div>
                    <button onClick={() => setPreview(null)}>취소</button>
                    <button className="primary" onClick={applyImport}>
                      이 저장 적용
                    </button>
                  </div>
                </div>
              )}
              {onRetire && !game.retired && (
                <div className="reset-zone">
                  <b>선수 은퇴</b>
                  <p>현재 커리어를 종료하되 통산 기록과 수상 내역은 이 브라우저에 그대로 보존합니다.</p>
                  {confirmRetire ? (
                    <div>
                      <button onClick={() => setConfirmRetire(false)}>취소</button>
                      <button className="danger" onClick={retire}>
                        은퇴 확정
                      </button>
                    </div>
                  ) : (
                    <button onClick={() => setConfirmRetire(true)}>선수 은퇴</button>
                  )}
                </div>
              )}
              <div className="reset-zone">
                <b>데이터 삭제</b>
                <p>
                  현재 브라우저의 저장 데이터를 삭제하고 선수 생성 화면으로 돌아갑니다. 필요하면 먼저 JSON
                  백업을 내려받으세요.
                </p>
                {confirmReset ? (
                  <div>
                    <button onClick={() => setConfirmReset(false)}>취소</button>
                    <button className="danger" onClick={reset}>
                      데이터 삭제 확정
                    </button>
                  </div>
                ) : (
                  <button onClick={() => setConfirmReset(true)}>데이터 삭제 후 새 커리어</button>
                )}
              </div>
            </section>
          </div>,
          document.body,
        )}
    </>
  );
}
