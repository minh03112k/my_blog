import { useState, type ReactElement } from 'react'
import { ArrowRight, Database, Link2 } from 'lucide-react'
import './BackendWalkthroughs.css'

const clickTimes = ['11:59', '12:00', '12:01'] as const

/** The email expires at noon, including a click at exactly 12:00. */
export function LinkExpiryWalkthrough(): ReactElement {
  const [time, setTime] = useState<(typeof clickTimes)[number]>('11:59')
  const expired = time !== '11:59'
  return (
    <figure className="backend-demo">
      <figcaption>Open both links at the same time</figcaption>
      <fieldset className="demo-options" aria-label="Click time">
        {clickTimes.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={time === option}
            onClick={() => setTime(option)}
          >
            {option}
          </button>
        ))}
      </fieldset>
      <div aria-live="polite" aria-atomic="true">
        {['/poster', '/mail'].map((code) => {
          const stopped = code === '/mail' && expired
          return (
            <div className="demo-route" key={code}>
              <span>
                <Link2 size={16} aria-hidden="true" />
                {code}
              </span>
              <ArrowRight size={18} aria-hidden="true" />
              <span className={stopped ? 'demo-warning' : 'demo-success'}>
                {stopped ? '404 · Expired' : '302 · Open form'}
              </span>
            </div>
          )
        })}
        <p>
          {expired
            ? 'The email link expires at noon. The poster still opens the form.'
            : 'Both codes redirect to the workshop form. Only /mail expires at noon.'}
        </p>
      </div>
    </figure>
  )
}

/** Models fresh reads on one asynchronous standby with fixed arrival and replay times. */
export function ReplicaLagWalkthrough(): ReactElement {
  const [elapsed, setElapsed] = useState(60)
  const visible = elapsed >= 120
  const phase = elapsed < 40 ? 'In transit' : visible ? 'Applied' : 'Received'
  return (
    <figure className="backend-demo">
      <figcaption>When does /poster appear?</figcaption>
      <label className="demo-slider">
        Time since commit <strong>{elapsed} ms</strong>
        <input
          type="range"
          min="0"
          max="160"
          step="10"
          value={elapsed}
          aria-valuetext={`${elapsed} milliseconds`}
          onChange={(event) => setElapsed(event.currentTarget.valueAsNumber)}
        />
      </label>
      <div className="demo-milestones">
        <span>0 ms · Commit</span>
        <span>40 ms · Receive</span>
        <span>120 ms · Apply</span>
      </div>
      <div className="demo-replication">
        <span>
          <Database size={22} aria-hidden="true" />
          Via primary<strong className="demo-success">302</strong>
        </span>
        <span>
          {phase}
          <ArrowRight size={22} aria-hidden="true" />
        </span>
        <span>
          <Database size={22} aria-hidden="true" />
          Via replica
          <strong className={visible ? 'demo-success' : 'demo-warning'}>
            {visible ? '302' : '404'}
          </strong>
        </span>
      </div>
      <p aria-live="polite">
        {elapsed < 40
          ? 'The app redirects when it reads the primary. The change is still in transit, so a lookup on the replica leads to a 404.'
          : visible
            ? 'The replica has applied the insert. Both databases can now find the link.'
            : 'The replica has the log record but has not applied it. Only the primary can find the link.'}
      </p>
    </figure>
  )
}

/** Both scenarios use the same time scale and a ten millisecond health check. */
export function EventLoopWalkthrough(): ReactElement {
  const [busy, setBusy] = useState(false)
  const start = busy ? 100 : 20
  return (
    <figure className="backend-demo">
      <figcaption>When can the health check run?</figcaption>
      <fieldset className="demo-options" aria-label="First request">
        <button
          type="button"
          aria-pressed={!busy}
          onClick={() => setBusy(false)}
        >
          Wait for I/O
        </button>
        <button type="button" aria-pressed={busy} onClick={() => setBusy(true)}>
          Run JavaScript
        </button>
      </fieldset>
      <div className="demo-timeline" aria-hidden="true">
        <strong>
          {busy ? 'JavaScript on the main thread' : 'Database query'} · 0–100 ms
        </strong>
        <div className="demo-track">
          <span className={busy ? 'demo-compute' : 'demo-io'} />
        </div>
        <strong>
          Health check · {start}–{start + 10} ms
        </strong>
        <div className="demo-track">
          {busy && <span className="demo-wait" />}
          <span
            className="demo-check"
            style={{ gridColumnStart: start / 10 + 1 }}
          />
        </div>
        <div className="demo-scale">
          <span>0</span>
          <span>60</span>
          <span>120 ms</span>
        </div>
      </div>
      <p aria-live="polite">
        {busy
          ? 'The check arrives at 20 ms and waits 80 ms for JavaScript to finish. It runs from 100 to 110 ms.'
          : 'The check arrives at 20 ms and runs until 30 ms while the database works. It spends no time waiting.'}
      </p>
    </figure>
  )
}
