import { MatchSummary } from '../engine/types';

interface SummaryScreenProps {
  summary: MatchSummary;
  onPlayAgain: () => void;
  onBackToSetup: () => void;
}

export function SummaryScreen({
  summary,
  onPlayAgain,
  onBackToSetup,
}: SummaryScreenProps) {
  return (
    <section className="panel" aria-labelledby="summary-heading">
      <div className="polarity-row">
        <div>
          <h2 id="summary-heading" className="prompt-question">
            Match Complete!
          </h2>
          <p className="brand-subtitle">
            Difficulty: {summary.config.difficulty.toUpperCase()} ·{' '}
            {summary.config.escalateOverTime ? 'Escalating' : 'Flat'} ·{' '}
            {summary.results.length} Questions
          </p>
        </div>
        {summary.isNewHighScore && (
          <span className="badge badge-active">New High Score!</span>
        )}
      </div>

      <div className="summary-hero">
        <div className="summary-metric">
          <span className="hud-label">Final Score</span>
          <span
            className={`summary-metric-val ${
              summary.totalScore < 0 ? 'negative' : 'positive'
            }`}
          >
            {summary.totalScore} / {summary.maxPossibleScore}
          </span>
        </div>

        <div className="summary-metric">
          <span className="hud-label">Target Accuracy</span>
          <span className="summary-metric-val">{summary.accuracyPercent}%</span>
        </div>

        <div className="summary-metric">
          <span className="hud-label">Avg Round Time</span>
          <span className="summary-metric-val">
            {(summary.averageReactionMs / 1000).toFixed(1)}s
          </span>
        </div>

        <div className="summary-metric">
          <span className="hud-label">Best Clean Streak</span>
          <span className="summary-metric-val">{summary.bestStreak}</span>
        </div>
      </div>

      <div className="setup-footer">
        <button
          type="button"
          className="secondary-btn"
          onClick={onBackToSetup}
        >
          Change Settings
        </button>
        <button
          type="button"
          className="primary-btn"
          onClick={onPlayAgain}
        >
          Play Again (Fresh Questions)
        </button>
      </div>

      <h3 className="section-heading" style={{ marginTop: '1.5rem' }}>
        Question Review &amp; Facts
      </h3>
      <ol className="review-list">
        {summary.results.map((res, idx) => (
          <li className="review-item" key={`${res.round.templateId}-${idx}`}>
            <div className="review-head">
              <span>
                Q{idx + 1}. [{res.round.polarity === 'hit' ? 'HIT ✅' : 'AVOID ❌'}]{' '}
                {res.round.prompt}
              </span>
              <span
                className={res.pointsEarned >= 0 ? 'positive' : 'negative'}
              >
                {res.pointsEarned >= 0 ? `+${res.pointsEarned}` : res.pointsEarned}{' '}
                pts
              </span>
            </div>

            <div className="review-chips">
              {res.round.options.map((opt) => (
                <span
                  key={opt.id}
                  className={`review-chip ${opt.isTarget ? 'target' : 'wrong'}`}
                >
                  {opt.isTarget ? 'Target: ' : 'Wrong: '}
                  {opt.text}
                </span>
              ))}
            </div>

            <p className="reveal-explanation">{res.round.explanation}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}
