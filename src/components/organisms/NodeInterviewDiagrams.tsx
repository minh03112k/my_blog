import { useState, type ReactElement } from 'react'
import { ArrowRight } from 'lucide-react'
import './BackendWalkthroughs.css'
import './InterviewDiagrams.css'

/** A fixed batch with equal service times makes concurrency visible independently of request rate. */
export function ConcurrencyDiagram(): ReactElement {
  const [limit, setLimit] = useState(3)
  const [elapsed, setElapsed] = useState(100)
  const waves = Math.ceil(12 / limit)
  const done = Math.min(12, Math.floor(elapsed / 100) * limit)
  const active = Math.min(12 - done, limit)
  return (
    <figure className="backend-demo">
      <figcaption>Schedule 12 badge requests</figcaption>
      <fieldset className="demo-options" aria-label="Concurrent requests">
        {[1, 3, 6, 12].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={limit === n}
            onClick={() => setLimit(n)}
          >
            {n} at once
          </button>
        ))}
      </fieldset>
      <div className="job-board" aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <div
            key={i}
            className={
              i < done ? 'job-done' : i < done + active ? 'job-active' : ''
            }
          >
            <strong>{i + 1}</strong>
            <span>
              {i < done ? 'Done' : i < done + active ? 'Running' : 'Queued'}
            </span>
          </div>
        ))}
      </div>
      <label className="demo-slider">
        Elapsed time <strong>{elapsed} ms</strong>
        <input
          type="range"
          min={0}
          max={1200}
          step={50}
          value={elapsed}
          aria-valuetext={elapsed + ' milliseconds'}
          onChange={(e) => setElapsed(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p aria-live="polite">
        {done} done, {active} running, {12 - done - active} queued. At 100 ms
        per request, the last badge finishes at {waves * 100} ms.
      </p>
    </figure>
  )
}

/** The 800 ms response is fixed. Aborting only models the local fetch. */
export function DeadlineDiagram(): ReactElement {
  const [deadline, setDeadline] = useState(300)
  const [abort, setAbort] = useState(false)
  const timedOut = deadline < 800
  const end = Math.min(800, deadline)
  return (
    <figure className="backend-demo">
      <figcaption>Follow a slow seat lookup</figcaption>
      <fieldset className="demo-options" aria-label="Timeout strategy">
        <button
          type="button"
          aria-pressed={!abort}
          onClick={() => setAbort(false)}
        >
          Race a timer
        </button>
        <button
          type="button"
          aria-pressed={abort}
          onClick={() => setAbort(true)}
        >
          Abort fetch
        </button>
      </fieldset>
      <div className="deadline-tracks">
        <span>Handler waits · {end} ms</span>
        <div>
          <i style={{ width: end / 10 + '%' }} />
        </div>
        <span>Local fetch · {abort ? end : 800} ms</span>
        <div>
          <i style={{ width: end / 10 + '%' }} />
          {!abort && timedOut && (
            <i
              className="late-work"
              style={{ width: (800 - end) / 10 + '%' }}
            />
          )}
        </div>
        <span>Remote service · 800 ms</span>
        <div>
          <i style={{ width: '80%' }} />
        </div>
        <div className="demo-scale">
          <span>0</span>
          <span>500</span>
          <span>1,000 ms</span>
        </div>
      </div>
      <label className="demo-slider">
        Deadline <strong>{deadline} ms</strong>
        <input
          type="range"
          min="100"
          max="1000"
          step="100"
          value={deadline}
          aria-valuetext={deadline + ' milliseconds'}
          onChange={(e) => setDeadline(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p aria-live="polite">
        {deadline === 800
          ? 'Both events are due at 800 ms. Scheduling determines which wins.'
          : !timedOut
            ? 'The reply arrives before the deadline.'
            : abort
              ? 'The local fetch stops at the deadline. This service still finishes its work at 800 ms.'
              : `The timer wins. The local fetch continues for another ${800 - end} ms, shown in orange.`}
      </p>
    </figure>
  )
}

/** Each simulated connection owns exactly one listener and one captured session. */
export function ListenerDiagram(): ReactElement {
  const [connections, setConnections] = useState(4)
  const [cleanup, setCleanup] = useState(false)
  const retained = cleanup ? 0 : connections
  return (
    <figure className="backend-demo">
      <figcaption>What survives a disconnect?</figcaption>
      <fieldset className="demo-options" aria-label="Disconnect behavior">
        <button
          type="button"
          aria-pressed={!cleanup}
          onClick={() => setCleanup(false)}
        >
          Keep listener
        </button>
        <button
          type="button"
          aria-pressed={cleanup}
          onClick={() => setCleanup(true)}
        >
          Remove listener
        </button>
      </fieldset>
      <div className="reference-graph" aria-hidden="true">
        <strong>Event bus</strong>
        <ArrowRight />
        <div>
          {Array.from({ length: connections }, (_, i) => (
            <div className={cleanup ? 'released' : ''} key={i}>
              <span>{cleanup ? 'Removed' : 'Listener ' + (i + 1)}</span>
              <ArrowRight size={16} />
              <span>{cleanup ? 'Eligible for GC' : 'Session ' + (i + 1)}</span>
            </div>
          ))}
        </div>
      </div>
      <label className="demo-slider">
        Closed connections <strong>{connections}</strong>
        <input
          type="range"
          min="1"
          max="6"
          value={connections}
          onChange={(e) => setConnections(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p aria-live="polite">
        Active clients: 0. Listeners on the bus: {retained}.{' '}
        {cleanup
          ? 'With no other references, the sessions can be collected.'
          : 'Each callback keeps its session reachable.'}
      </p>
    </figure>
  )
}
