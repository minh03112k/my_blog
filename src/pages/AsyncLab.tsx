import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowLeft,
  ArrowLeftRight,
  Braces,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  ListOrdered,
  MemoryStick,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
} from 'lucide-react'
import {
  listings,
  queryTrace,
  type Strategy,
} from '../components/organisms/queryTrace'
import './AsyncLab.css'

const parts = {
  v8: [
    Layers,
    'Call stack',
    'V8 runs one JavaScript frame at a time. The top entry runs now. At await the async frame leaves, so the caller can continue.',
  ],
  heap: [
    MemoryStick,
    'V8 heap',
    'The heap holds objects that can outlive a call. A suspended call keeps its resume point and needed values here. A promise handler links back to that state.',
  ],
  jobs: [
    ListOrdered,
    'Microtasks',
    'A microtask is a short queued job. Once a promise settles, its reaction job can use the saved state. V8 runs queued jobs in order at a microtask checkpoint.',
  ],
  postgres: [
    Database,
    'PostgreSQL',
    'The database runs SQL outside Node.js. With two free connections these independent queries can overlap. These times are simulated.',
  ],
  loop: [
    RefreshCw,
    'OS + libuv',
    'The OS signals socket activity. The libuv event loop lets Node read the reply and call the driver. The database does the SQL work.',
  ],
  driver: [
    Braces,
    'pg driver',
    'The driver matches a reply to a query, decodes the rows and resolves the query promise. V8 queues the matching reaction.',
  ],
} as const
type Part = keyof typeof parts
const nodes = Object.keys(parts) as Part[]
const modes: Strategy[] = ['Two functions', 'Promise.all', 'Sequential']
const paths = {
  save: 'M30 34H36',
  resume: 'M84 14V8Q84 4 80 4H20Q16 4 16 8V14',
  send: 'M16 53V62',
  reply: 'M30 81H36',
  resolve: 'M64 81H70',
  queue: 'M84 62V53',
}
const initial = queryTrace('Two functions', false).waiting

/** Explore one successful pair of database calls, including the saved state between turns. */
export function AsyncLab() {
  const [mode, setMode] = useState<Strategy>('Two functions')
  const [fast, setFast] = useState(false)
  const [step, setStep] = useState(initial)
  const [playing, setPlaying] = useState(false)
  const [selected, setSelected] = useState<Part | null>(null)
  const { frames, waiting, durations } = queryTrace(mode, fast)
  const f = frames[step]
  const last = step === frames.length - 1
  useEffect(() => {
    if (!playing) return
    const id = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 2 === frames.length) setPlaying(false)
    }, 3200)
    return () => window.clearTimeout(id)
  }, [playing, step, frames.length])
  if (!f) throw new RangeError('Invalid runtime step')
  function seek(index: number) {
    setPlaying(false)
    setSelected(null)
    setStep(index)
  }
  const focus: Part =
    f.motion === 'save' || step === waiting
      ? 'heap'
      : f.motion === 'resume'
        ? 'v8'
        : f.active
  const job = f.job
  const linked = f.saved.find((s) => job === 'Resume ' + s.fn)
  const data: Record<Part, readonly string[]> = {
    v8: f.stack.length ? [...f.stack].reverse() : ['Empty'],
    heap: f.saved.length
      ? f.saved.map((s) => s.fn + ' · L' + s.line)
      : ['No paused calls'],
    jobs: job ? [job] : ['Empty'],
    postgres: (['Seat', 'Price'] as const).map(
      (q) =>
        q +
        ' · ' +
        (f.states[q] === 'Running'
          ? durations[q] + ' ms'
          : f.states[q] === 'Waiting'
            ? 'Idle'
            : 'Sent'),
    ),
    loop: [
      f.active === 'loop'
        ? f.current + ' socket ready'
        : Object.values(f.states).includes('Running')
          ? 'Watching sockets'
          : 'Idle',
    ],
    driver: (['Seat', 'Price'] as const).map(
      (q) =>
        q +
        ' · ' +
        (f.states[q] === 'Waiting'
          ? '—'
          : f.states[q] === 'Fulfilled'
            ? 'Fulfilled'
            : 'Pending'),
    ),
  }
  return (
    <section className="async-lab">
      <Link to="/article/learn-nodejs-event-loop?section=async-map">
        <ArrowLeft size={15} /> Event loop lesson
      </Link>
      <h1>
        Where does <code>await</code> go?
      </h1>
      <p>
        V8 saves the paused call on the heap. A microtask resumes it when the
        awaited promise settles.
      </p>
      <div className="lab-options">
        {modes.map((m) => (
          <button
            key={m}
            aria-pressed={mode === m}
            onClick={() => {
              setMode(m)
              seek(0)
            }}
          >
            {m}
          </button>
        ))}
        <button
          onClick={() => {
            setFast(!fast)
            seek(step)
          }}
        >
          <ArrowLeftRight size={15} /> Swap times
        </button>
      </div>
      <div className="lab-board">
        <div className="lab-map">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <defs>
              <marker
                id="lab-tip"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="5"
                markerHeight="5"
                orient="auto-start-reverse"
              >
                <path d="M0 0L10 5L0 10Z" fill="#a8a5bc" />
              </marker>
            </defs>
            {linked && (
              <path
                d="M70 34H64"
                markerEnd="url(#lab-tip)"
                className="lab-wire lab-reference"
              />
            )}
            {Object.entries(paths).map(([key, d]) => (
              <path
                key={key}
                d={d}
                markerEnd="url(#lab-tip)"
                className="lab-wire"
              />
            ))}
            {Object.entries(paths)
              .filter(
                ([key]) =>
                  key === f.motion ||
                  (key === 'queue' && f.motion === 'resolve'),
              )
              .map(([key, d]) => (
                <path
                  key={step + key}
                  d={d}
                  pathLength="100"
                  className="lab-pulse"
                />
              ))}
          </svg>
          <small>Resume via microtask</small>
          {nodes.map((key) => {
            const [Icon, label] = parts[key]
            return (
              <button
                key={key}
                className="lab-node"
                aria-pressed={selected === key}
                aria-current={focus === key ? 'step' : undefined}
                onClick={() => {
                  setPlaying(false)
                  setSelected(selected === key ? null : key)
                }}
              >
                <strong>
                  <Icon size={17} />
                  {label}
                </strong>
                <div>
                  {data[key].map((t, index) => (
                    <span
                      key={t}
                      data-linked={
                        key === 'heap' &&
                        linked !== undefined &&
                        linked === f.saved[index]
                      }
                      data-tone={
                        t.toLowerCase().includes('seat')
                          ? 'seat'
                          : t.toLowerCase().includes('price')
                            ? 'price'
                            : ''
                      }
                    >
                      {t}
                    </span>
                  ))}
                </div>
              </button>
            )
          })}
        </div>
        <div className="lab-binding">
          {linked
            ? 'The queued job points to ' +
              linked.fn +
              ' at line ' +
              linked.line +
              '.'
            : f.saved.length
              ? f.saved.map((s) => (
                  <span key={s.fn}>
                    {s.promise === 'Both' ? 'Promise.all' : s.promise} promise →{' '}
                    {s.fn} at line {s.line}
                  </span>
                ))
              : f.motion === 'resume'
                ? 'V8 runs the queued job on the stack.'
                : f.status}
        </div>
        <div className="lab-transport">
          <button aria-label="Restart from caller" onClick={() => seek(0)}>
            <RotateCcw size={16} />
          </button>
          <button
            aria-label="Previous step"
            disabled={!step}
            onClick={() => seek(step - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          <button
            className="lab-play"
            aria-label={playing ? 'Pause' : 'Play'}
            onClick={() => {
              setSelected(null)
              if (last) setStep(0)
              setPlaying(!playing)
            }}
          >
            {playing ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button disabled={last} onClick={() => seek(step + 1)}>
            Next <ChevronRight size={16} />
          </button>
          <input
            aria-label="Runtime step"
            type="range"
            min={1}
            max={frames.length}
            value={step + 1}
            onChange={(e) => seek(e.target.valueAsNumber - 1)}
          />
          <span>
            {step + 1} / {frames.length}
          </span>
          <b>{f.time} ms</b>
        </div>
        <div className="lab-info">
          <div aria-live="polite">
            <strong>
              {selected
                ? parts[selected][1]
                : step === waiting
                  ? 'Where are the paused calls?'
                  : f.title}
            </strong>
            <p>{selected ? parts[selected][2] : f.detail}</p>
            {selected ? (
              <button onClick={() => setSelected(null)}>
                Back to step {step + 1}
              </button>
            ) : (
              <small>Choose a component for its definition.</small>
            )}
          </div>
          <code>
            {listings[mode].map((line, i) => (
              <span
                key={i}
                data-active={i === f.line}
                data-saved={f.saved.some((s) => s.line === i + 1)}
              >
                <i>{i + 1}</i>
                {line}
              </span>
            ))}
          </code>
        </div>
      </div>
      <footer>
        Illustration with two database connections. Only the relevant frames and
        jobs are shown.{' '}
        <a href="https://v8.dev/blog/fast-async">Read V8’s explanation ↗</a>
      </footer>
    </section>
  )
}
