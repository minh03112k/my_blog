import {
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
} from 'react'
import { RuntimePlaybackPaused } from './RuntimePlayback'
import {
  ArrowDownUp,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Layers,
  ListOrdered,
  Pause,
  Play,
  RotateCcw,
  Terminal,
} from 'lucide-react'
import {
  loopTraces,
  swappedTrace,
  type LoopFrame,
} from '../../content/backend-foundations/loop-traces'
import './EventLoopLab.css'

function Source({
  source,
  line,
}: {
  readonly source: string
  readonly line: number
}): ReactElement {
  const listing = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const box = listing.current
    const active = box?.querySelector<HTMLElement>('[aria-current]')
    if (!box || !active) return
    if (
      active.offsetTop < box.scrollTop ||
      active.offsetTop + active.offsetHeight > box.scrollTop + box.clientHeight
    )
      box.scrollTop = active.offsetTop - box.clientHeight / 2
  }, [line])
  return (
    <section
      ref={listing}
      className="lab-source"
      aria-label="Example source code"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keyboard users need to scroll the listing before stepping.
      tabIndex={0}
    >
      {source.split('\n').map((text, i) => (
        <div
          key={i}
          aria-current={line === i + 1 ? 'step' : undefined}
          data-line={i + 1}
        >
          <span>
            {text
              .split(
                /('[^']*'|\b(?:const|function|async|await|new|throw|if|return)\b|\b\w+(?=\())/g,
              )
              .map((token, j) =>
                j % 2 === 0 ? (
                  token
                ) : (
                  <span
                    key={j}
                    className={
                      token.startsWith("'")
                        ? 'text-(--mint)'
                        : /^(const|function|async|await|new|throw|if|return)$/.test(
                              token,
                            )
                          ? 'text-(--violet)'
                          : 'text-(--amber)'
                    }
                  >
                    {token}
                  </span>
                ),
              )}
          </span>
        </div>
      ))}
    </section>
  )
}

type Lane = 'stack' | 'host' | 'reactions' | 'ticks' | 'microtasks' | 'check'
const lanes = [
  ['stack', 'Call stack', Layers],
  ['host', 'Node APIs', Clock3],
  ['reactions', 'Seat promise', Clock3],
  ['ticks', 'nextTick', ListOrdered],
  ['microtasks', 'Microtasks', ListOrdered],
  ['check', 'Check', ListOrdered],
] as const

function Runtime({
  frame,
  file,
}: {
  readonly frame: LoopFrame
  readonly file: string
}): ReactElement {
  const board = useRef<HTMLDivElement>(null)
  const positions = useRef(new Map<string, { x: number; y: number }>())
  // Relative positions keep page scrolling out of the callback's path.
  useLayoutEffect(() => {
    const next = new Map<string, { x: number; y: number }>()
    const animate = !window.matchMedia('(prefers-reduced-motion: reduce)')
      .matches
    board.current
      ?.querySelectorAll<HTMLElement>('[data-job]')
      .forEach((chip) => {
        const name = chip.dataset.job ?? ''
        const x = chip.offsetLeft
        const y = chip.offsetTop
        const from = positions.current.get(name)
        next.set(name, { x, y })
        if (!animate || (from?.x === x && from.y === y)) return
        const enter = from
          ? {
              transform:
                'translate(' + (from.x - x) + 'px,' + (from.y - y) + 'px)',
            }
          : { opacity: 0, transform: 'scale(.75)' }
        chip.animate([enter, { opacity: 1, transform: 'none' }], {
          duration: 420,
          easing: 'ease-out',
        })
      })
    positions.current = next
  }, [frame])

  function visible(lane: Lane) {
    if (lane === 'reactions') return file === 'seat.cjs'
    if (lane === 'ticks' || lane === 'check') return file === 'order.cjs'
    return true
  }
  return (
    <div className="lab-board" ref={board}>
      {lanes
        .filter(([lane]) => visible(lane))
        .map(([lane, label, Icon]) => (
          <div key={lane} data-lane={lane}>
            <span className="lab-label">
              <Icon size={14} aria-hidden="true" />
              {lane === 'reactions' && frame.seat
                ? 'Seat · ' + frame.seat
                : label}
            </span>
            <div className="lab-jobs">
              {frame[lane].map((name) => (
                <span data-job={name} key={name}>
                  {name}
                </span>
              ))}
              {!frame[lane].length && (
                <span className="text-(--muted)">
                  {lane === 'host'
                    ? 'Idle'
                    : lane === 'reactions'
                      ? '—'
                      : 'Empty'}
                </span>
              )}
            </div>
          </div>
        ))}
    </div>
  )
}

function Player({
  trace,
}: {
  readonly trace: (typeof loopTraces)[number]
}): ReactElement {
  const [playing, setPlaying] = useState(false)
  const [index, setIndex] = useState(0)
  const [speed, setSpeed] = useState(1)
  const last = trace.frames.length - 1
  const frame = trace.frames[index]
  const paused = useContext(RuntimePlaybackPaused)
  useEffect(() => {
    if (!playing || paused) return
    const timer = window.setTimeout(() => {
      if (index + 1 === last) setPlaying(false)
      setIndex(index + 1)
    }, 4500 / speed)
    return () => window.clearTimeout(timer)
  }, [paused, index, last, playing, speed])
  function seek(step: number) {
    setPlaying(false)
    setIndex(step)
  }
  if (!frame) throw new Error('Missing event loop step')
  return (
    <>
      <nav className="lab-path" aria-label="Jump to an execution stage">
        {trace.frames.map(({ stage }, i) =>
          i > 0 && trace.frames[i - 1]?.stage === stage ? null : (
            <button
              type="button"
              key={stage}
              aria-current={stage === frame.stage ? 'step' : undefined}
              onClick={() => seek(i)}
            >
              {stage}
            </button>
          ),
        )}
      </nav>
      <div className="lab-grid">
        <div className="min-w-0">
          <div className="lab-file">
            <span>{trace.file}</span>
            <span>{frame.line ? 'Line ' + frame.line : 'Between calls'}</span>
          </div>
          <Source source={trace.source} line={frame.line} />
        </div>
        <Runtime frame={frame} file={trace.file} />
      </div>
      <section
        className="lab-output"
        data-file={trace.file}
        aria-label="Console output"
      >
        <span className="lab-label">
          <Terminal size={16} aria-hidden="true" />
          Console
        </span>
        {frame.output.length === 0 && (
          <span className="text-(--muted)">No output yet</span>
        )}
        {frame.output.map((value) => (
          <span key={value} className="lab-log">
            {value}
          </span>
        ))}
      </section>
      <div className="lab-note" aria-live="polite" aria-atomic="true">
        <strong>{frame.title}</strong> {frame.why}
      </div>
      <div className="lab-progress">
        <input
          type="range"
          aria-label="Execution step"
          min={1}
          max={last + 1}
          value={index + 1}
          onChange={(e) => seek(e.currentTarget.valueAsNumber - 1)}
        />
        <span>
          {index + 1} / {last + 1}
        </span>
      </div>
      <div className="lab-controls">
        <button
          type="button"
          aria-label="Restart trace"
          title="Restart"
          onClick={() => seek(0)}
        >
          <RotateCcw size={16} />
        </button>
        <button
          type="button"
          aria-label="Previous step"
          title="Previous step"
          disabled={index === 0}
          onClick={() => seek(index - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          className="lab-play"
          onClick={() => {
            if (index === last) setIndex(0)
            setPlaying(!playing)
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? 'Pause' : index === last ? 'Replay' : 'Play'}
        </button>
        <button
          type="button"
          disabled={index === last}
          onClick={() => seek(index + 1)}
        >
          Step <ChevronRight size={16} />
        </button>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => setSpeed(Number(e.currentTarget.value))}
        >
          {[0.5, 1, 2].map((n) => (
            <option key={n} value={n}>
              {n}×
            </option>
          ))}
        </select>
      </div>
    </>
  )
}

/** Keep the booking code fixed except for the line that decides when to call notify. */
export function CallbackTiming(): ReactElement {
  const [later, setLater] = useState(false)
  const call = later ? 'setTimeout(notify, 0)' : 'notify()'
  const output = later ? ['booked', 'end', 'email'] : ['booked', 'email', 'end']
  return (
    <figure className="backend-demo">
      <figcaption>Change one line in book()</figcaption>
      <fieldset className="demo-options" aria-label="Who calls notify?">
        <button
          type="button"
          aria-pressed={!later}
          onClick={() => setLater(false)}
        >
          Call it inside book
        </button>
        <button
          type="button"
          aria-pressed={later}
          onClick={() => setLater(true)}
        >
          Let Node call it later
        </button>
      </fieldset>
      <pre>
        <code>
          {`function email() {
  console.log('email')
}
function book(notify) {
  console.log('booked')
  `}
          <mark className="rounded bg-(--mint) px-1 text-(--bg)">{call}</mark>
          {`
}
book(email)
console.log('end')`}
        </code>
      </pre>
      <div aria-live="polite" aria-atomic="true">
        <div className="text-sm text-(--muted)">Console output</div>
        <div className="mt-2 flex flex-wrap items-center gap-2 font-mono text-sm">
          {output.map((message, index) => (
            <span key={message} className="flex items-center gap-2">
              {index > 0 && <span aria-hidden="true">→</span>}
              <span
                className={
                  message === 'email'
                    ? 'rounded bg-(--mint) px-1 text-(--bg)'
                    : ''
                }
              >
                {message}
              </span>
            </span>
          ))}
        </div>
        <p>
          {later
            ? 'Node keeps a reference to email. The timer setup returns, book finishes and the script prints end. Once the timer is due and the script has returned, Node can call email.'
            : 'Here notify refers to email. The parentheses call it immediately. It prints email and returns to book. Only after book returns can the script print end.'}
        </p>
      </div>
    </figure>
  )
}

/** A guided Node.js 22 simulation. Only fixed examples are displayed. */
export function EventLoopLab(): ReactElement {
  const [selected, setSelected] = useState<(typeof loopTraces)[number]>(
    loopTraces[0],
  )
  const swapped = selected === swappedTrace
  return (
    <figure className="loop-lab">
      <figcaption className="flex items-center justify-between font-medium">
        <span>Node.js 22</span>
        <span className="text-(--muted)">Guided simulation</span>
      </figcaption>
      <div className="lab-choices">
        {loopTraces.map((trace, i) => (
          <button
            type="button"
            key={trace.file}
            aria-pressed={selected.file === trace.file}
            onClick={() => {
              if (selected.file !== trace.file) setSelected(trace)
            }}
          >
            {i + 1}. {trace.label}
          </button>
        ))}
      </div>
      {selected.file === 'order.cjs' && (
        <button
          type="button"
          className="lab-swap"
          aria-pressed={swapped}
          onClick={() => setSelected(swapped ? loopTraces[2] : swappedTrace)}
        >
          <ArrowDownUp size={15} />
          {swapped ? 'Restore lines 9 and 10' : 'Swap lines 9 and 10'}
        </button>
      )}
      <Player key={selected.source} trace={selected} />
    </figure>
  )
}
