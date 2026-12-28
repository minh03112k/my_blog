import { useState, type ReactElement } from 'react'
import { ArrowRight } from 'lucide-react'

/** Compare the same answer when joined to the saved version or the newest form. */
export function FormVersionDiagram(): ReactElement {
  const [latest, setLatest] = useState(false)
  return (
    <figure className="backend-demo">
      <figcaption>What does the answer 4 mean?</figcaption>
      <fieldset className="demo-options" aria-label="Which form to load">
        <button
          type="button"
          onClick={() => setLatest(false)}
          aria-pressed={!latest}
        >
          Saved version
        </button>
        <button
          type="button"
          onClick={() => setLatest(true)}
          aria-pressed={latest}
        >
          Latest version
        </button>
      </fieldset>
      <div className="decision-map">
        <strong>
          Response 81
          <br />
          Version 3
        </strong>
        <div>
          <span data-active={!latest}>
            <ArrowRight size={18} aria-hidden="true" />
            v3 · Visits
          </span>
          <span data-active={latest}>
            <ArrowRight size={18} aria-hidden="true" />
            v4 · Guests
          </span>
        </div>
      </div>
      <p aria-live="polite">
        {latest
          ? 'Wrong question. Reading the old value as a guest count adds four guests who never registered.'
          : 'The attendee has been to four workshops. Version 3 preserves the original question.'}
      </p>
    </figure>
  )
}

/** The graph fixes the axes across rate changes to keep slopes comparable. */
export function BacklogDiagram({
  scenario,
}: {
  readonly scenario: 'csv' | 'migration'
}): ReactElement {
  const migration = scenario === 'migration'
  const [rate, setRate] = useState(migration ? 4000 : 2000)
  const [time, setTime] = useState(migration ? 5 : 0)
  const unit = migration ? 'min' : 's'
  const maxTime = migration ? 15 : 60
  const arrival = migration ? 3000 : 8000
  const initial = migration ? 900000 : 0
  const ceiling = migration ? 1800000 : 420000
  const delta = (arrival - rate) * (migration ? 60 : 1)
  const waiting = (t: number) => Math.max(0, initial + delta * t)
  const x = (t: number) => (t / maxTime) * 300
  const y = (t: number) => 100 * (1 - waiting(t) / ceiling)
  const finish = delta < 0 ? Math.min(maxTime, -initial / delta) : maxTime
  const backlog = waiting(time)
  return (
    <figure className="backend-demo">
      <figcaption>
        {migration
          ? 'Can replay catch up before cutover?'
          : 'How fast does the write queue grow?'}
      </figcaption>
      <label className="demo-slider">
        {migration ? 'Replay' : 'Database writes'} per second{' '}
        <strong>{rate.toLocaleString('en-US')}</strong>
        <input
          type="range"
          min={migration ? 2000 : 1000}
          max={migration ? 6000 : 10000}
          step={500}
          value={rate}
          onChange={(e) => setRate(e.currentTarget.valueAsNumber)}
        />
      </label>
      <div className="queue-chart" aria-hidden="true">
        <div className="demo-scale">
          <span>
            {ceiling.toLocaleString('en-US')} {migration ? 'changes' : 'rows'}
          </span>
          <strong>{backlog.toLocaleString('en-US')} waiting</strong>
        </div>
        <svg viewBox="0 0 300 100" preserveAspectRatio="none">
          <path
            d={`M0 100 V${y(0)} L${x(finish)} ${y(finish)} H300 V100Z`}
            fill="currentColor"
            opacity=".14"
          />
          <path
            d={`M0 ${y(0)} L${x(finish)} ${y(finish)} H300`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${x(time)} 0 V100`}
            stroke="var(--text)"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        <i style={{ left: x(time) / 3 + '%', top: y(time) + '%' }} />
      </div>
      <div className="demo-scale" aria-hidden="true">
        <span>0 {unit}</span>
        <span>
          {maxTime} {unit}
        </span>
      </div>
      <label className="demo-slider">
        Elapsed time{' '}
        <strong>
          {time} {unit}
        </strong>
        <input
          type="range"
          min="0"
          max={maxTime}
          value={time}
          aria-valuetext={time + ' ' + unit}
          onChange={(e) => setTime(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p aria-live="polite">
        {migration
          ? 'Start with 900,000 changes. Another 3,000 arrive each second.'
          : 'The parser produces 8,000 rows per second without backpressure.'}{' '}
        After {time} {unit}, {backlog.toLocaleString('en-US')}{' '}
        {migration ? 'changes' : 'rows'} remain in the queue.{' '}
        {migration &&
          `Pausing writes now would require ${Math.ceil(backlog / rate)} s for replay, rounded up.`}
      </p>
    </figure>
  )
}
