// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createGame } from '../engine/game';
import { ToastProvider } from './ToastProvider';
import { FeedbackModal, buildFeedbackBody, buildFeedbackIssueUrl } from './FeedbackModal';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('FeedbackModal', () => {
  it('builds GitHub issue URL with category, title, and game context summary', () => {
    const game = createGame('피드백 선수', '미스릴', '일반 유저', '원거리 딜러', '아야');
    const body = buildFeedbackBody('밸런스 의견', '랭크 보상이 좋아요', game, true);
    expect(body).toContain('밸런스 의견');
    expect(body).toContain('랭크 보상이 좋아요');
    expect(body).toContain('원거리 딜러 · 아야');

    const url = buildFeedbackIssueUrl('밸런스 의견', '랭크 보상', body);
    const parsed = new URL(url);
    expect(parsed.origin + parsed.pathname).toBe('https://github.com/CyCle03/from-iron-to-fame/issues/new');
    expect(parsed.searchParams.get('title')).toBe('[밸런스 의견] 랭크 보상');
    expect(parsed.searchParams.get('body')).toContain('랭크 보상이 좋아요');
  });

  it('validates empty feedback and opens GitHub issue window when submitted', async () => {
    const user = userEvent.setup();
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    const game = createGame('피드백 선수', '골드', '일반 유저', '근거리 딜러', '유키');

    render(
      <ToastProvider>
        <FeedbackModal game={game} />
      </ToastProvider>,
    );

    await user.click(screen.getByRole('button', { name: /피드백 보내기/ }));
    await user.click(screen.getByRole('button', { name: 'GitHub 이슈로 바로 보내기' }));
    expect(screen.getByRole('alert').textContent).toContain('피드백 내용을 입력해 주세요');
    expect(openSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText('내용'), '테마 기능 너무 좋습니다');
    await user.click(screen.getByRole('button', { name: 'GitHub 이슈로 바로 보내기' }));
    expect(openSpy).toHaveBeenCalledOnce();
    expect(openSpy.mock.calls[0]?.[0]).toContain('github.com/CyCle03/from-iron-to-fame/issues/new');
  });
});
