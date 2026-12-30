import { useId, useState, type ReactElement, type ReactNode } from 'react'
import {
  CircleCheck,
  CircleX,
  Database,
  Mail,
  MessageSquare,
  Pause,
  Play,
  Repeat2,
} from 'lucide-react'
import './EventLoopFigures.css'

type Step = readonly [label: string, explanation: string]

function Drawing({ children }: { readonly children: ReactNode }): ReactElement {
  const arrow = useId()
  const routeStyle: React.CSSProperties & { '--tip': string } = {
    '--tip': 'url(#' + arrow + ')',
  }
  return (
    <svg className="loop-drawing" viewBox="0 0 400 184" aria-hidden="true">
      <defs>
        <marker
          id={arrow}
          markerWidth="7"
          markerHeight="7"
          refX="6"
          refY="3.5"
          orient="auto"
        >
          <path d="M0 0L7 3.5L0 7Z" fill="#aa9ec3" />
        </marker>
      </defs>
      <g style={routeStyle}>{children}</g>
    </svg>
  )
}

function Illustration({
  title,
  steps,
  children,
}: {
  readonly title: string
  readonly steps: readonly [Step, ...Step[]]
  readonly children: (step: number) => ReactNode
}): ReactElement {
  const [step, setStep] = useState(0)
  return (
    <figure className="loop-figure">
      <figcaption>{title}</figcaption>
      <Drawing>{children(step)}</Drawing>
      <fieldset aria-label={title}>
        {steps.map(([label], i) => (
          <button
            key={label}
            type="button"
            aria-pressed={i === step}
            onClick={() => setStep(i)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <div className="loop-explanation" aria-live="polite" aria-atomic="true">
        {steps[step]?.[1]}
      </div>
    </figure>
  )
}

function Route({
  d,
  active,
}: {
  readonly d: string
  readonly active: boolean
}): ReactElement {
  return (
    <path
      className={active ? 'lf-arrow lf-flow' : 'lf-arrow'}
      d={d}
      pathLength={1}
    />
  )
}

function Box({
  x,
  y,
  width,
  label,
  active,
  sub,
}: {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly label: string
  readonly active: boolean
  readonly sub?: string
}): ReactElement {
  return (
    <g
      transform={'translate(' + x + ' ' + y + ')'}
      className={active ? 'lf-active' : 'lf-box'}
    >
      <rect
        x={-width / 2}
        y={sub ? -28 : -19}
        width={width}
        height={sub ? 56 : 38}
        rx="9"
      />
      <text y={sub ? -3 : 6}>{label}</text>
      {sub && (
        <text className="lf-small" y="17">
          {sub}
        </text>
      )}
    </g>
  )
}

/** Trace a single server's repeated check, call and return. */
export function LoopCycle(): ReactElement {
  return (
    <Illustration
      title="A server between requests"
      steps={[
        [
          'Check',
          'The server checks for work. If no request is ready, it can wait until one arrives.',
        ],
        [
          'Run',
          'A visitor asks for seat A7. Node runs the function that starts the database lookup.',
        ],
        [
          'Return',
          'The function returns while the database keeps working. Node can check for another request.',
        ],
        [
          'Repeat',
          'Another visitor asks for the seating chart. Node can handle that request while the first visitor waits.',
        ],
      ]}
    >
      {(step) => (
        <>
          <Route d="M266 37 Q347 38 341 112" active={step === 1} />
          <Route d="M251 144 H149" active={step === 2} />
          <Route d="M59 112 Q53 38 134 37" active={step === 3} />
          <Box
            x={200}
            y={37}
            width={126}
            label="Check"
            sub="Any work?"
            active={step === 0 || step === 3}
          />
          <Box
            x={322}
            y={144}
            width={136}
            label="Run"
            sub="Handle request"
            active={step === 1}
          />
          <Box
            x={78}
            y={144}
            width={136}
            label="Return"
            sub="Free the thread"
            active={step === 2}
          />
          <g className="lf-accent">
            <Repeat2 x={186} y={71} width={28} height={28} />
            <text x={200} y={119}>
              {['Waiting', 'Seat A7', 'Seat A7', 'Seating chart'][step]}
            </text>
          </g>
        </>
      )}
    </Illustration>
  )
}

/** Relate each call and return to the active frame and its output. */
export function StackFrames(): ReactElement {
  return (
    <Illustration
      title="One stack at three moments"
      steps={[
        [
          'Before',
          'The script is running. Its next instruction calls the booking function, book().',
        ],
        [
          'Inside',
          'The new book() frame is on top. It prints booked while the script underneath waits.',
        ],
        [
          'After',
          'Returning removes book(). The script continues where it left off and prints end.',
        ],
      ]}
    >
      {(step) => (
        <>
          {['Before', 'Inside', 'After'].map((label, i) => {
            const x = 69 + i * 131
            return (
              <g key={label}>
                <text
                  x={x}
                  y="23"
                  className={i === step ? 'lf-accent' : 'lf-small'}
                >
                  {label}
                </text>
                <path
                  className="lf-line"
                  d={'M' + (x - 59) + ' 39v98h118V39'}
                />
                {i === 1 && (
                  <Box
                    x={x}
                    y={65}
                    width={106}
                    label="book()"
                    active={step === 1}
                  />
                )}
                <Box
                  x={x}
                  y={110}
                  width={106}
                  label="script"
                  active={step === i && i !== 1}
                />
                <text className="lf-small" x={x} y="164">
                  {['Call book', 'Print booked', 'Print end'][i]}
                </text>
              </g>
            )
          })}
          <rect
            className="lf-move lf-mint"
            x="18"
            y="176"
            width="102"
            height="4"
            rx="2"
            style={{ transform: 'translateX(' + step * 131 + 'px)' }}
          />
        </>
      )}
    </Illustration>
  )
}

/** The same caller can pass different functions to book. */
export function CallbackChoice(): ReactElement {
  return (
    <Illustration
      title="Choose the function to pass into book"
      steps={[
        [
          'Email',
          'book(email) passes the email function. Inside book, the name notify refers to email. Calling notify() sends an email.',
        ],
        [
          'Text message',
          'book(text) passes the text function instead. The same notify() call now sends a text message.',
        ],
      ]}
    >
      {(step) => (
        <>
          <Box x={66} y={44} width={112} label="email" active={step === 0} />
          <Box x={66} y={140} width={112} label="text" active={step === 1} />
          <Route d="M123 44 C152 44 136 92 163 92" active={step === 0} />
          <Route d="M123 140 C152 140 136 92 163 92" active={step === 1} />
          <rect
            x="166"
            y="28"
            width="132"
            height="128"
            rx="14"
            className="lf-tray"
          />
          <text x="232" y="57">
            book
          </text>
          <Box x={232} y={92} width={110} label="notify()" active />
          <text x="232" y="136" className="lf-small">
            Call it here
          </text>
          <path className="lf-arrow" d="M299 92 H334" />
          <g className="lf-accent">
            {step === 0 ? (
              <Mail x={344} y={73} width={38} height={38} />
            ) : (
              <MessageSquare x={344} y={73} width={38} height={38} />
            )}
            <text x="361" y="137">
              {step === 0 ? 'Email' : 'Text'}
            </text>
          </g>
        </>
      )}
    </Illustration>
  )
}

/** Compare the timer threshold with the next chance to run it. */
export function TimerThreshold(): ReactElement {
  return (
    <Illustration
      title="A 10 ms timer on a busy thread"
      steps={[
        [
          '0 ms',
          'Node registers the timer. The script starts a calculation that takes 30 ms.',
        ],
        [
          '10 ms',
          'The timer is due. Its callback must wait because the calculation still occupies the thread.',
        ],
        [
          '30 ms',
          'The calculation finishes. With no other work ahead of it, the timer callback can start now.',
        ],
      ]}
    >
      {(step) => (
        <>
          <text x="21" y="28" textAnchor="start" className="lf-small">
            Main thread
          </text>
          <rect
            x="22"
            y="42"
            width="264"
            height="34"
            rx="6"
            className="lf-purple"
          />
          <rect
            x="290"
            y="42"
            width="88"
            height="34"
            rx="6"
            className="lf-mint"
          />
          <text x="176" y="65" className="lf-ink">
            Calculation
          </text>
          <text x="334" y="65" className="lf-ink">
            Email
          </text>
          <rect
            x="22"
            y="88"
            width="84"
            height="32"
            rx="6"
            className="lf-tray"
          />
          <text x="64" y="110">
            Timer
          </text>
          <rect
            x="110"
            y="88"
            width="176"
            height="32"
            rx="6"
            className="lf-amber"
          />
          <text x="198" y="110" className="lf-ink">
            Ready, waiting
          </text>
          <path className="lf-line" d="M22 140H378" />
          <text x="22" y="166" textAnchor="start">
            0 ms
          </text>
          <text x="110" y="166">
            10 ms
          </text>
          <text x="290" y="166">
            30 ms
          </text>
          <g
            className="lf-move"
            style={{ transform: 'translateX(' + [22, 110, 290][step] + 'px)' }}
          >
            <path
              d="M0 34V140"
              stroke="white"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <circle cy="140" r="5" fill="white" />
          </g>
        </>
      )}
    </Illustration>
  )
}

/** Each selection represents a separate lookup with one possible outcome. */
export function PromiseOutcomes(): ReactElement {
  return (
    <Illustration
      title="One lookup, two possible outcomes"
      steps={[
        [
          'Waiting',
          'The promise is pending. The database has not answered yet.',
        ],
        [
          'Success',
          'The lookup succeeds. The promise is fulfilled with A7. This outcome is now fixed.',
        ],
        [
          'Failure',
          'In a different run the connection fails. The promise is rejected with an error. A settled promise cannot change branches.',
        ],
      ]}
    >
      {(step) => (
        <>
          <Route
            d="M143 92H171Q190 92 190 72V60Q190 39 212 39H237"
            active={step === 1}
          />
          <Route
            d="M143 92H171Q190 92 190 112V124Q190 145 212 145H237"
            active={step === 2}
          />
          <Database
            x={57}
            y={14}
            width={30}
            height={30}
            className="lf-accent"
          />
          <Box
            x={73}
            y={92}
            width={138}
            label="Pending"
            sub="Checking A7"
            active={step === 0}
          />
          <Box
            x={317}
            y={39}
            width={154}
            label="Fulfilled"
            sub="Seat A7"
            active={step === 1}
          />
          <Box
            x={317}
            y={145}
            width={154}
            label="Rejected"
            sub="Network error"
            active={step === 2}
          />
          <CircleCheck
            x={188}
            y={9}
            width={24}
            height={24}
            className="lf-success"
          />
          <CircleX
            x={188}
            y={151}
            width={24}
            height={24}
            className="lf-error"
          />
        </>
      )}
    </Illustration>
  )
}

/** Move the audit job from the microtask queue to the main thread. */
export function MicrotaskQueue(): ReactElement {
  return (
    <Illustration
      title="Which job runs next?"
      steps={[
        [
          'Script',
          'The script prints booked. A promise handler called audit is queued, and the email timer is already due.',
        ],
        [
          'Microtask',
          'The script returns. V8 runs the queued audit handler before Node processes the timer.',
        ],
        [
          'Timer',
          'The microtask queue is empty. Node can run the email callback. The messages appear in the order booked, audit, email.',
        ],
      ]}
    >
      {(step) => (
        <>
          <text x="100" y="24">
            Microtask queue
          </text>
          <text x="100" y="115">
            Due timer
          </text>
          <text x="319" y="24">
            Main thread
          </text>
          <rect
            className="lf-tray"
            x="10"
            y="35"
            width="180"
            height="51"
            rx="10"
          />
          <rect
            className="lf-tray"
            x="10"
            y="124"
            width="180"
            height="51"
            rx="10"
          />
          <rect
            className="lf-tray"
            x="247"
            y="35"
            width="144"
            height="140"
            rx="10"
          />
          <path className="lf-arrow" d="M191 61 Q219 61 241 90" />
          <path className="lf-arrow" d="M191 149 Q219 149 241 120" />
          <text x="319" y="70" className="lf-small">
            Running
          </text>
          <text x="319" y="155" className="lf-small">
            Prints {['booked', 'audit', 'email'][step]}
          </text>
          {step === 0 && (
            <Box x={319} y={105} width={126} label="script" active />
          )}
          {step > 0 && (
            <text x="100" y="66" className="lf-small">
              Empty
            </text>
          )}
          {step <= 1 && (
            <g
              className="lf-move"
              style={{
                transform: step === 1 ? 'translate(219px,44px)' : 'none',
              }}
            >
              <Box
                x={100}
                y={61}
                width={126}
                label="audit"
                active={step === 1}
              />
            </g>
          )}
          {step === 2 && (
            <text x="100" y="155" className="lf-small">
              Done
            </text>
          )}
          <g
            className="lf-move"
            style={{
              transform: step === 2 ? 'translate(219px,-44px)' : 'none',
            }}
          >
            <Box
              x={100}
              y={149}
              width={126}
              label="email"
              active={step === 2}
            />
          </g>
        </>
      )}
    </Illustration>
  )
}

/** Show where the caller can run while the async function is suspended. */
export function AwaitTimeline(): ReactElement {
  return (
    <Illustration
      title="Who has the thread while show waits?"
      steps={[
        [
          'Call',
          'The script calls show. The function runs immediately until it reaches await.',
        ],
        [
          'Pause',
          'The seat lookup is still pending. V8 saves where to resume show. The script gets the thread back and prints end.',
        ],
        [
          'Resume',
          'The seat promise fulfills. Once its microtask runs, show continues on the same thread and prints A7.',
        ],
      ]}
    >
      {(step) => (
        <>
          <path className="lf-arrow" d="M19 25H380" />
          <text x="200" y="18" className="lf-small">
            Time
          </text>
          <Box
            x={64}
            y={71}
            width={112}
            label="show()"
            sub="Start"
            active={step === 0}
          />
          <Box
            x={200}
            y={71}
            width={126}
            label="Script"
            sub="Print end"
            active={step === 1}
          />
          <Box
            x={336}
            y={71}
            width={112}
            label="show()"
            sub="Print A7"
            active={step === 2}
          />
          <path
            className="lf-arrow"
            d="M64 102V134Q64 151 83 151H317Q336 151 336 133V104"
          />
          <Pause x={86} y={110} width={20} height={20} className="lf-wait" />
          <text x="200" y="126">
            show is paused
          </text>
          <Play x={291} y={110} width={20} height={20} className="lf-accent" />
          <text x="200" y="176" className="lf-small">
            Waiting for the seat
          </text>
          <circle
            className="lf-move lf-mint"
            r="6"
            cx="64"
            cy="25"
            style={{ transform: 'translateX(' + step * 136 + 'px)' }}
          />
        </>
      )}
    </Illustration>
  )
}

/** A single pass after scheduling an immediate and a timer inside a file callback. */
export function LoopPhases(): ReactElement {
  return (
    <Illustration
      title="One turn starting with a file read"
      steps={[
        [
          'Poll',
          'The file callback runs in poll. It schedules an immediate and a timer. Assume the timer will be due by the timers phase.',
        ],
        [
          'Check',
          'After poll, Node runs the immediate in check. The timer must still wait.',
        ],
        [
          'Close',
          'Node can handle close notifications here. There are none in this example.',
        ],
        [
          'Timers',
          'Node runs the eligible timer. The loop can pass through pending callbacks and internal preparation on the way back to poll.',
        ],
      ]}
    >
      {(step) => (
        <>
          <Route d="M150 40H249" active={step === 1} />
          <Route d="M320 70V112" active={step === 2} />
          <Route d="M250 144H151" active={step === 3} />
          <path className="lf-arrow" d="M80 114V72" strokeDasharray="5 4" />
          <Box
            x={80}
            y={40}
            width={136}
            label="Poll"
            sub="File ready"
            active={step === 0}
          />
          <Box
            x={320}
            y={40}
            width={136}
            label="Check"
            sub="Immediate"
            active={step === 1}
          />
          <Box
            x={320}
            y={144}
            width={136}
            label="Close"
            sub="No work"
            active={step === 2}
          />
          <Box
            x={80}
            y={144}
            width={136}
            label="Timers"
            sub="Timeout"
            active={step === 3}
          />
          <text x="200" y="98" className="lf-small">
            Node.js 22
          </text>
        </>
      )}
    </Illustration>
  )
}

/** Compare two queues after a timer returns to Node. */
export function TickOrder(): ReactElement {
  return (
    <Illustration
      title="Two queues after a timer callback"
      steps={[
        [
          'Timer',
          'The timer prints sent. It queued audit first and tick second, but they went into separate queues.',
        ],
        [
          'nextTick',
          'The timer returns to Node. Node takes tick from its own queue before V8 runs the waiting microtask.',
        ],
        [
          'Microtask',
          'The tick callback has finished. V8 can now run audit. The final output is sent, tick, audit.',
        ],
      ]}
    >
      {(step) => (
        <>
          <text x="94" y="25">
            Node queue
          </text>
          <text x="306" y="25">
            V8 microtasks
          </text>
          <Box
            x={94}
            y={58}
            width={165}
            label={step === 0 ? 'tick' : 'Empty'}
            active={false}
          />
          <Box
            x={306}
            y={58}
            width={165}
            label={step < 2 ? 'audit' : 'Empty'}
            active={false}
          />
          <Route d="M94 79V90Q94 106 129 114L153 121" active={step === 1} />
          <Route d="M306 79V90Q306 106 271 114L247 121" active={step === 2} />
          <Box
            x={200}
            y={149}
            width={186}
            label={['Timer', 'tick', 'audit'][step] ?? ''}
            sub={'Prints ' + ['sent', 'tick', 'audit'][step]}
            active
          />
        </>
      )}
    </Illustration>
  )
}

/** An idealized 10 ms timer delayed only by a single synchronous calculation. */
export function LoopDelay(): ReactElement {
  const [busy, setBusy] = useState(35)
  const due = 10
  const start = Math.max(due, busy)
  const delay = start - due
  const scale = 7
  const x = 25 + start * scale
  return (
    <figure className="loop-figure">
      <figcaption>How late will a 10 ms timer run?</figcaption>
      <Drawing>
        <text x="25" y="23" textAnchor="start">
          Main thread
        </text>
        <text x="375" y="23" textAnchor="end" className="lf-accent">
          Starts at {start} ms
        </text>
        <rect
          x="25"
          y="38"
          width="350"
          height="30"
          className="lf-tray"
          rx="6"
        />
        <rect
          x="25"
          y="38"
          width={busy * scale}
          height="30"
          className="lf-purple"
          rx="6"
        />
        <path className="lf-line" d="M25 87H375" />
        {[0, 10, 20, 30, 40, 50].map((t) => (
          <g key={t}>
            <path d={'M' + (25 + t * scale) + ' 83v9'} stroke="#aa9ec3" />
            <text x={25 + t * scale} y="112" className="lf-small">
              {t}
            </text>
          </g>
        ))}
        <rect
          x="95"
          y="127"
          width={delay * scale}
          height="12"
          className="lf-amber"
          rx="3"
        />
        <path
          d="M95 35V94M95 118V147"
          stroke="#ffbc86"
          strokeDasharray="4 4"
          strokeWidth="2"
        />
        <circle cx={x} cy="87" r="7" className="lf-mint" />
        <text x="95" y="169" className="lf-wait">
          Due at 10 ms
        </text>
        <text x="375" y="169" textAnchor="end" className="lf-accent">
          {delay} ms late
        </text>
      </Drawing>
      <label>
        <span>JavaScript work</span>
        <strong>{busy} ms</strong>
        <input
          type="range"
          min="0"
          max="50"
          step="1"
          value={busy}
          aria-valuetext={busy + ' milliseconds'}
          onChange={(e) => setBusy(e.currentTarget.valueAsNumber)}
        />
      </label>
      <div className="loop-explanation" aria-live="polite">
        {delay === 0
          ? 'The thread is free by the time the timer is due. With no other delays, the callback starts at 10 ms.'
          : 'The thread is busy until ' +
            busy +
            ' ms. The timer waits an extra ' +
            delay +
            ' ms (' +
            busy +
            ' minus 10). This model ignores other delays.'}
      </div>
    </figure>
  )
}
