import { useContext, useEffect, useState, type ReactElement } from 'react'
import { RuntimePlaybackPaused } from './RuntimePlayback'
import {
  ArrowRight,
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Database,
  Inbox,
  Pause,
  Play,
  Send,
} from 'lucide-react'
import './EventLoopWalkthrough.css'

const times = [0, 10, 20, 30, 100, 110] as const
type Instant = (typeof times)[number]

function explain(time: Instant, busy: boolean): string {
  switch (time) {
    case 0:
      return busy
        ? 'The report begins a synchronous calculation. It needs the JavaScript thread for 100 ms.'
        : 'The report sends a query. At await, its function pauses and gives up the JavaScript thread.'
    case 10:
      return busy
        ? 'The calculation still owns the thread. No other JavaScript can run here yet.'
        : 'PostgreSQL runs the query. The thread is free to pick up another request.'
    case 20:
      return busy
        ? 'The health check arrives. The operating system can receive it, but JavaScript is still busy.'
        : 'The health check arrives and starts immediately. The database continues working in parallel.'
    case 30:
      return busy
        ? 'The health check has waited 10 ms. It still needs its full 10 ms on the thread.'
        : 'The health check sends its reply. The report is still waiting for the database.'
    case 100:
      return busy
        ? 'The report finishes. After waiting 80 ms, the health check can finally start.'
        : 'The driver receives the result and resolves the promise. The report resumes on the JavaScript thread and sends its reply.'
    case 110:
      return busy
        ? 'Both replies are out. The health check took 90 ms from arrival to reply, including 80 ms of waiting.'
        : 'Both replies are out. The health check needed just 10 ms because it could run during the query.'
  }
}

/** Follow two requests through one event loop. Each frame is a milestone, not a fixed time interval. */
export function EventLoopWalkthrough(): ReactElement {
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const time = times[step] ?? times[0]
  const last = step === times.length - 1
  const start = busy ? 100 : 20
  const reportSent = time >= 100
  const querying = !busy && time > 0 && time < 100

  const paused = useContext(RuntimePlaybackPaused)
  useEffect(() => {
    if (!playing || paused) return
    const timer = window.setTimeout(() => {
      if (step === times.length - 2) setPlaying(false)
      setStep(step + 1)
    }, 2800)
    return () => window.clearTimeout(timer)
  }, [paused, playing, step])

  function seek(index: number) {
    setPlaying(false)
    setStep(index)
  }

  function choose(mode: boolean) {
    setBusy(mode)
    seek(0)
  }

  return (
    <figure className="backend-demo loop-demo">
      <figcaption>When can the health check run?</figcaption>
      <fieldset className="demo-options" aria-label="First request">
        <button
          type="button"
          aria-pressed={!busy}
          onClick={() => choose(false)}
        >
          Wait for I/O
        </button>
        <button type="button" aria-pressed={busy} onClick={() => choose(true)}>
          Run JavaScript
        </button>
      </fieldset>
      <div className="loop-map" aria-hidden="true">
        <div>
          <Inbox />
          Arrived
        </div>
        <div>
          <Cpu />
          JS thread
        </div>
        <div>
          <Send />
          Replied
        </div>
        <div>
          <Database />
          Database
        </div>
        <ArrowRight className="loop-in" />
        <ArrowRight className="loop-out" />
        <ArrowDownUp className="loop-query" />
        <span
          className="loop-report"
          data-station={reportSent ? 'sent' : 'thread'}
          data-query={querying}
          data-returning={!busy && reportSent}
        >
          Report
        </span>
        <span
          className="loop-health"
          hidden={time < 20}
          data-station={
            time < start ? 'waiting' : time < start + 10 ? 'thread' : 'sent'
          }
        >
          Health
        </span>
        <strong>{time} ms</strong>
      </div>
      <div className="loop-controls">
        <button
          type="button"
          onClick={() => {
            if (last) setStep(0)
            setPlaying(!playing)
          }}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
          {playing ? 'Pause' : last ? 'Replay' : 'Play'}
        </button>
        <button
          type="button"
          disabled={step === 0}
          aria-label="Previous step"
          onClick={() => seek(step - 1)}
        >
          <ChevronLeft />
        </button>
        <span>
          {step + 1} / {times.length}
        </span>
        <button
          type="button"
          disabled={last}
          aria-label="Next step"
          onClick={() => seek(step + 1)}
        >
          <ChevronRight />
        </button>
      </div>
      <p aria-live="polite" aria-atomic="true">
        <strong>{time} ms · </strong>
        {explain(time, busy)}
      </p>
      <div className="demo-timeline">
        <strong>
          {busy ? 'JavaScript on the main thread' : 'Database query'} · 0–100 ms
        </strong>
        <div className="demo-track">
          <i aria-hidden="true" style={{ left: (time / 120) * 100 + '%' }} />
          <span className={busy ? 'demo-compute' : 'demo-io'} />
        </div>
        <strong>
          Health check · {start}–{start + 10} ms
        </strong>
        <div className="demo-track">
          <i aria-hidden="true" style={{ left: (time / 120) * 100 + '%' }} />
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
      <small className="block text-(--muted)">
        Each step shows an event. The bars show elapsed time. Setup and reply
        time are treated as zero.
      </small>
    </figure>
  )
}
