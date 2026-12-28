import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GameBoard } from '../GameBoard';
import { GeneratedRound } from '../../engine/types';

function makeRound(overrides: Partial<GeneratedRound> = {}): GeneratedRound {
  return {
    roundIndex: 0,
    templateId: 'test-round',
    prompt: 'Which of these are noble gases?',
    category: 'science',
    region: 'global',
    questionDifficulty: 'easy',
    polarity: 'hit',
    timerSeconds: 10,
    introFreezeMs: 1750,
    waveDwellMs: 2100,
    moleCount: 4,
    targetCount: 2,
    explanation: 'Helium and Neon are noble gases.',
    options: [
      {
        id: 'opt-0',
        text: 'Helium',
        isTrueMember: true,
        isTarget: true,
        isClosestDecoy: false,
      },
      {
        id: 'opt-1',
        text: 'Neon',
        isTrueMember: true,
        isTarget: true,
        isClosestDecoy: false,
      },
      {
        id: 'opt-2',
        text: 'Nitrogen',
        isTrueMember: false,
        isTarget: false,
        isClosestDecoy: true,
      },
      {
        id: 'opt-3',
        text: 'Oxygen',
        isTrueMember: false,
        isTarget: false,
        isClosestDecoy: false,
      },
    ],
    ...overrides,
  };
}

describe('GameBoard', () => {
  it('supports manual launch, clearing all targets, and completing a match', () => {
    const onComplete = vi.fn();
    render(
      <GameBoard
        rounds={[makeRound()]}
        manualLaunch={true}
        onCompleteMatch={onComplete}
        onExitMatch={vi.fn()}
      />,
    );

    const launchBtn = screen.getByRole('button', {
      name: /launch question/i,
    });
    fireEvent.click(launchBtn);

    expect(document.querySelector('[data-polarity="hit"]')).toBeInTheDocument();
    // Standard 5 holes are always rendered on the lawn
    expect(document.querySelectorAll('.burrow-slot')).toHaveLength(5);

    fireEvent.click(screen.getByRole('button', { name: /Hole \d+: Helium/i }));
    expect(screen.getByTestId('hud-score')).toHaveTextContent('6');
    expect(screen.getAllByText('+6').length).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole('button', { name: /Hole \d+: Neon/i }));
    expect(screen.getByText(/All targets cleared!/i)).toBeInTheDocument();
    expect(screen.getByText(/Helium and Neon are noble gases/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /View Final Score/i }));
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0][0].pointsEarned).toBe(12);
    expect(onComplete.mock.calls[0][0][0].endedBy).toBe('cleared');
  });

  it('deducts -12 and locks a wrongly whacked mole without ending the round', () => {
    render(
      <GameBoard
        rounds={[makeRound()]}
        manualLaunch={false}
        onCompleteMatch={vi.fn()}
        onExitMatch={vi.fn()}
      />,
    );

    const wrongMole = screen.getByRole('button', {
      name: /Hole \d+: Nitrogen/i,
    });
    fireEvent.click(wrongMole);

    expect(wrongMole).toBeDisabled();
    expect(screen.getByTestId('hud-score')).toHaveTextContent('-12');
    expect(screen.getAllByText('-12').length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/All targets cleared!/i)).not.toBeInTheDocument();

    // Player can still whack the two targets to finish with 0 net points (+12 - 12).
    fireEvent.click(screen.getByRole('button', { name: /Hole \d+: Helium/i }));
    fireEvent.click(screen.getByRole('button', { name: /Hole \d+: Neon/i }));
    expect(screen.getByText(/All targets cleared!/i)).toBeInTheDocument();
    expect(screen.getByTestId('hud-score')).toHaveTextContent('0');
  });

  it('freezes question timer for 1.75s at start while all moles are out, then counts down', () => {
    vi.useFakeTimers();

    render(
      <GameBoard
        rounds={[makeRound({ introFreezeMs: 1750, timerSeconds: 10 })]}
        manualLaunch={false}
        onCompleteMatch={vi.fn()}
        onExitMatch={vi.fn()}
      />,
    );

    expect(screen.getByTestId('hud-timer')).toHaveTextContent('❄️ 10.0s');

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.getByTestId('hud-timer')).toHaveTextContent('❄️ 10.0s');

    act(() => {
      vi.advanceTimersByTime(1250);
    });
    expect(screen.getByTestId('hud-timer')).not.toHaveTextContent('❄️');

    vi.useRealTimers();
  });

  it('runs a continuous overall match timer in manual launch mode', () => {
    vi.useFakeTimers();

    render(
      <GameBoard
        rounds={[makeRound({ timerSeconds: 10 })]}
        manualLaunch={true}
        onCompleteMatch={vi.fn()}
        onExitMatch={vi.fn()}
      />,
    );

    const matchTimer = screen.getByTestId('hud-match-timer');
    expect(matchTimer).toHaveTextContent('10.0s');

    // Even while sitting in 'ready' before launching, overall timer ticks down
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(matchTimer).not.toHaveTextContent('10.0s');

    vi.useRealTimers();
  });

  it('reveals missed targets on timeout and displays AVOID polarity clearly', () => {
    vi.useFakeTimers();

    const avoidRound = makeRound({
      polarity: 'avoid',
      timerSeconds: 2,
      introFreezeMs: 1500,
      targetCount: 2,
      options: [
        {
          id: 'opt-0',
          text: 'Helium',
          isTrueMember: true,
          isTarget: false,
          isClosestDecoy: false,
        },
        {
          id: 'opt-1',
          text: 'Neon',
          isTrueMember: true,
          isTarget: false,
          isClosestDecoy: false,
        },
        {
          id: 'opt-2',
          text: 'Nitrogen',
          isTrueMember: false,
          isTarget: true,
          isClosestDecoy: true,
        },
        {
          id: 'opt-3',
          text: 'Oxygen',
          isTrueMember: false,
          isTarget: true,
          isClosestDecoy: false,
        },
      ],
    });

    render(
      <GameBoard
        rounds={[avoidRound]}
        manualLaunch={false}
        onCompleteMatch={vi.fn()}
        onExitMatch={vi.fn()}
      />,
    );

    expect(document.querySelector('[data-polarity="avoid"]')).toBeInTheDocument();

    // Whack only 1 of 2 targets before time expires
    fireEvent.click(screen.getByRole('button', { name: /Hole \d+: Nitrogen/i }));
    expect(screen.getByTestId('hud-score')).toHaveTextContent('6');

    // Advance past 1.5s freeze + 2.0s active timer
    act(() => {
      vi.advanceTimersByTime(3800);
    });

    expect(screen.getByText(/Time's up!/i)).toBeInTheDocument();
    expect(screen.getByText(/MISSED TARGET/i)).toBeInTheDocument();

    vi.useRealTimers();
  });
});

afterEach(() => {
  vi.useRealTimers();
});
