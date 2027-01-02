import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { rankLabel, type Game } from '../engine/game';
import { loadSavedTheme } from '../adapters/themeStorage';
import { playSound } from '../adapters/soundEngine';
import { useModalDialog } from '../hooks/useModalDialog';
import { useOptionalToast } from './ToastProvider';

export type FeedbackCategory = '버그 제보' | '밸런스 의견' | '기능 제안' | 'UI/UX 개선';

const FEEDBACK_CATEGORIES: readonly FeedbackCategory[] = [
  '버그 제보',
  '밸런스 의견',
  '기능 제안',
  'UI/UX 개선',
] as const;

const REPO_ISSUES_URL = 'https://github.com/CyCle03/from-iron-to-fame/issues/new';

export function buildFeedbackBody(
  category: FeedbackCategory,
  message: string,
  game: Game | null,
  includeContext: boolean,
): string {
  const lines = [`## 유형\n${category}`, `## 내용\n${message.trim()}`];
  if (includeContext) {
    const contextLines = [
      `- 테마: ${loadSavedTheme()}`,
      `- 화면: ${typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown'}`,
    ];
    if (game) {
      contextLines.unshift(
        `- 시즌/리그: S${game.season} · ${game.careerLeague}`,
        `- 랭크/RP: ${rankLabel(game.rp)} (${game.rp} RP)`,
        `- 역할군/주력: ${game.role} · ${game.main}`,
        `- 소속 팀/인지도: ${game.teamName ?? '무소속'} · 인지도 ${game.fame}`,
      );
    } else {
      contextLines.unshift('- 상태: 선수 생성 화면');
    }
    lines.push(`## 게임 상태 요약\n${contextLines.join('\n')}`);
  }
  return lines.join('\n\n');
}

export function buildFeedbackIssueUrl(category: FeedbackCategory, title: string, body: string): string {
  const cleanTitle = title.trim() || `${category} 피드백`;
  const params = new URLSearchParams({
    title: `[${category}] ${cleanTitle}`,
    body,
  });
  return `${REPO_ISSUES_URL}?${params.toString()}`;
}

type FeedbackModalProps = {
  game: Game | null;
  triggerLabel?: string;
  triggerClassName?: string;
};

export function FeedbackModal({
  game,
  triggerLabel = '💬 피드백 보내기',
  triggerClassName,
}: FeedbackModalProps) {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<FeedbackCategory>('기능 제안');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [includeContext, setIncludeContext] = useState(true);
  const [error, setError] = useState('');
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const toast = useOptionalToast();
  const notify = (msg: string) => toast?.notify(msg);

  const { ref: dialogRef, onBackdropMouseDown } = useModalDialog<HTMLDivElement>(open, () => setOpen(false), {
    initialFocusRef: closeButtonRef,
  });

  const openModal = () => {
    playSound('click');
    setError('');
    setOpen(true);
  };

  const handleSendGithub = () => {
    if (!message.trim()) {
      setError('피드백 내용을 입력해 주세요.');
      return;
    }
    playSound('click');
    const body = buildFeedbackBody(category, message, game, includeContext);
    const url = buildFeedbackIssueUrl(category, title, body);
    window.open(url, '_blank', 'noopener,noreferrer');
    notify('GitHub 피드백 작성 창을 열었습니다.');
    setError('');
    setTitle('');
    setMessage('');
    setOpen(false);
  };

  const handleCopy = async () => {
    if (!message.trim()) {
      setError('피드백 내용을 입력해 주세요.');
      return;
    }
    playSound('click');
    const body = buildFeedbackBody(category, message, game, includeContext);
    const fullText = `[${category}] ${title.trim() || '피드백'}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(fullText);
      notify('피드백 내용을 클립보드에 복사했습니다.');
      setError('');
      setOpen(false);
    } catch {
      setError('클립보드 복사에 실패했습니다. GitHub 이슈 보내기를 이용해 주세요.');
    }
  };

  return (
    <>
      <button type="button" className={triggerClassName} onClick={openModal}>
        {triggerLabel}
      </button>
      {open &&
        createPortal(
          <div className="modal-backdrop" onMouseDown={onBackdropMouseDown}>
            <div
              ref={dialogRef}
              className="save-modal feedback-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="feedback-modal-title"
              tabIndex={-1}
            >
              <div className="modal-header">
                <div>
                  <p className="eyebrow">PLAYER FEEDBACK</p>
                  <h2 id="feedback-modal-title">피드백 보내기</h2>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  className="modal-close"
                  aria-label="피드백 창 닫기"
                  onClick={() => setOpen(false)}
                >
                  닫기
                </button>
              </div>
              <p className="feedback-lead">불편한 점, 밸런스 의견, 원하는 기능을 바로 보내실 수 있습니다.</p>
              <div className="feedback-categories" role="group" aria-label="피드백 유형">
                {FEEDBACK_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={category === item ? 'selected' : ''}
                    aria-pressed={category === item}
                    onClick={() => setCategory(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <label className="feedback-field">
                제목 (선택)
                <input
                  type="text"
                  value={title}
                  maxLength={60}
                  placeholder="예: 시즌 전환 애니메이션 속도 조절"
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <label className="feedback-field">
                내용
                <textarea
                  rows={4}
                  value={message}
                  maxLength={1000}
                  placeholder="겪으신 상황이나 개선 아이디어를 자유롭게 적어 주세요."
                  onChange={(event) => {
                    setMessage(event.target.value);
                    if (error) setError('');
                  }}
                />
              </label>
              <label className="feedback-checkbox">
                <input
                  type="checkbox"
                  checked={includeContext}
                  onChange={(event) => setIncludeContext(event.target.checked)}
                />
                <span>현재 게임 상태 요약 자동 첨부 (시즌·랭크·역할군·테마·화면 크기)</span>
              </label>
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
              <div className="feedback-actions">
                <button type="button" className="primary" onClick={handleSendGithub}>
                  GitHub 이슈로 바로 보내기
                </button>
                <button type="button" onClick={() => void handleCopy()}>
                  피드백 내용 복사
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
