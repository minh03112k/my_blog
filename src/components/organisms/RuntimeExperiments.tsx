import { useEffect, useState, type ReactElement } from 'react'
import { ArrowRight, Pause, Play } from 'lucide-react'

const loopSteps = [
  [
    'Module',
    'File read in progress',
    'start',
    'The script starts reading its own file. The main thread can handle other events while the file system works.',
  ],
  [
    'I/O callback',
    'Tick, two microtasks, immediate, timer',
    'read',
    'The callback registers work. All of its synchronous statements finish before any of those callbacks can run.',
  ],
  [
    'Next tick',
    'Two microtasks, immediate, timer',
    'tick',
    'Node drains the nextTick queue at this callback boundary.',
  ],
  [
    'Promise reaction',
    'One microtask, immediate, timer',
    'then',
    'The promise was already fulfilled. Its reaction entered the microtask queue first.',
  ],
  [
    'Microtask',
    'Immediate, timer',
    'micro',
    'queueMicrotask added work to the same queue after the promise reaction.',
  ],
  [
    'Check phase',
    'Timer',
    'immediate',
    'The immediate registered inside this I/O callback runs in the check phase before this timer.',
  ],
  [
    'Timer',
    'No example callbacks left',
    'timer',
    'The delay is a minimum threshold. Node may have waited longer than one millisecond.',
  ],
] as const

/** Replays only the callbacks registered in the file-read example. */
export function CallbackTrace(): ReactElement {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [active, pending, , explanation] = loopSteps[index] ?? loopSteps[0]
  const last = index === loopSteps.length - 1
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      if (index === loopSteps.length - 2) setPlaying(false)
      setIndex(index + 1)
    }, 3200)
    return () => window.clearTimeout(timer)
  }, [index, playing])
  function seek(next: number) {
    setPlaying(false)
    setIndex(next)
  }
  return (
    <figure className="backend-demo">
      <figcaption>One file read, seven log lines</figcaption>
      <div className="mt-4 flex gap-1" aria-hidden="true">
        {loopSteps.map(([label], i) => (
          <span
            key={label}
            className={
              'h-1.5 flex-1 rounded-full motion-safe:transition-colors ' +
              (i <= index ? 'bg-(--mint)' : 'bg-(--line)')
            }
          />
        ))}
      </div>
      <div className="my-4 grid gap-2 text-sm sm:grid-cols-2">
        <div className="rounded-md bg-(--bg) p-3">
          <span className="text-(--muted)">Running</span>
          <strong className="block text-(--mint)">{active}</strong>
        </div>
        <div className="rounded-md bg-(--bg) p-3">
          <span className="text-(--muted)">Outstanding work</span>
          <strong className="block">{pending}</strong>
        </div>
      </div>
      <div
        aria-label="Console output"
        className="flex flex-wrap items-center gap-2 font-mono text-sm"
      >
        {loopSteps.slice(0, index + 1).map(([, , line], i) => (
          <span
            className="inline-flex items-center gap-1 text-(--violet)"
            key={line}
          >
            {i > 0 && <ArrowRight size={14} />}
            {line}
          </span>
        ))}
      </div>
      <div className="demo-options">
        <button
          type="button"
          disabled={index === 0}
          onClick={() => seek(index - 1)}
        >
          Back
        </button>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-1"
          aria-pressed={playing}
          onClick={() => {
            if (last) setIndex(0)
            setPlaying(!playing)
          }}
        >
          {playing ? <Pause size={15} /> : <Play size={15} />}
          {playing ? 'Pause trace' : last ? 'Replay trace' : 'Play trace'}
        </button>
        <button type="button" disabled={last} onClick={() => seek(index + 1)}>
          Step
        </button>
      </div>
      <p aria-live="polite">
        <strong>
          {index + 1} / {loopSteps.length} · {active}.{' '}
        </strong>
        {explanation}
      </p>
    </figure>
  )
}

/** Show how a handler's return or throw changes the next promise. */
export function PromiseChain(): ReactElement {
  const [seats, setSeats] = useState(2)
  const [recover, setRecover] = useState(true)
  const failed = seats === 0
  const result =
    failed && !recover
      ? 'Rejected · sold out'
      : 'Fulfilled · ' + (failed ? 'waitlist' : 'reserved')
  return (
    <figure className="backend-demo">
      <figcaption>What does the caller receive?</figcaption>
      <fieldset className="demo-options" aria-label="Seats returned">
        {[2, 0].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={n === seats}
            onClick={() => setSeats(n)}
          >
            {n} seats
          </button>
        ))}
      </fieldset>
      <fieldset className="demo-options" aria-label="Catch handler">
        {['Return fallback', 'Rethrow'].map((label, i) => (
          <button
            type="button"
            key={label}
            aria-pressed={recover === (i === 0)}
            onClick={() => setRecover(i === 0)}
          >
            {label}
          </button>
        ))}
      </fieldset>
      <div aria-live="polite" className="grid gap-2">
        {[
          ['Lookup', 'Fulfilled · ' + seats],
          [
            'After then',
            failed ? 'Rejected · sold out' : 'Fulfilled · reserved',
          ],
          ['After catch', result],
        ].map(([label, value]) => (
          <div
            key={label}
            className="flex flex-wrap justify-between gap-2 rounded-md bg-(--bg) px-3 py-2 text-sm"
          >
            <span>{label}</span>
            <strong
              className={
                value?.startsWith('Rejected')
                  ? 'text-(--amber)'
                  : 'text-(--mint)'
              }
            >
              {value}
            </strong>
          </div>
        ))}
        <p>
          {failed
            ? 'The thrown error reaches catch.'
            : 'The success value passes through catch unchanged.'}{' '}
          Finally records completion.
        </p>
      </div>
    </figure>
  )
}

function TimeBar({
  label,
  start,
  duration,
  max,
}: {
  readonly label: string
  readonly start: number
  readonly duration: number
  readonly max: number
}): ReactElement {
  return (
    <div className="mt-4 text-sm tabular-nums">
      <strong>{label}</strong> · {start}–{start + duration} ms
      <div
        className="mt-1 h-5 overflow-hidden rounded bg-(--bg)"
        aria-hidden="true"
      >
        <div
          className="h-full rounded bg-(--violet) motion-safe:transition-all motion-safe:duration-300"
          style={{
            marginLeft: (start * 100) / max + '%',
            width: (duration * 100) / max + '%',
          }}
        />
      </div>
    </div>
  )
}

/** Compare start times for independent operations with fixed durations. */
export function LookupTimeline(): ReactElement {
  const [overlap, setOverlap] = useState(false)
  const [price, setPrice] = useState(80)
  const start = overlap ? 0 : 120
  const end = Math.max(120, start + price)
  return (
    <figure className="backend-demo">
      <figcaption>When can checkout show both results?</figcaption>
      <fieldset className="demo-options" aria-label="Start requests">
        <button
          type="button"
          aria-pressed={!overlap}
          onClick={() => setOverlap(false)}
        >
          Sequential
        </button>
        <button
          type="button"
          aria-pressed={overlap}
          onClick={() => setOverlap(true)}
        >
          Concurrent
        </button>
      </fieldset>
      <label className="demo-slider">
        Price lookup <strong>{price} ms</strong>
        <input
          type="range"
          min={20}
          max={200}
          step={20}
          value={price}
          onChange={(e) => setPrice(e.currentTarget.valueAsNumber)}
        />
      </label>
      <TimeBar label="Seats" start={0} duration={120} max={320} />
      <TimeBar label="Price" start={start} duration={price} max={320} />
      <p aria-live="polite">
        Ready at {end} ms.{' '}
        {overlap
          ? 'Starting together saves ' + (120 + price - end) + ' ms.'
          : 'The price lookup waits for the seat count.'}
      </p>
    </figure>
  )
}

/** A simplified writable with one chunk draining each turn and a four-chunk threshold. */
export function StreamBuffer(): ReactElement {
  const [respect, setRespect] = useState(true)
  const [turn, setTurn] = useState(0)
  let pending = 0
  let paused = false
  let sent = 0
  for (let i = 0; i < turn; i++) {
    if (pending > 0) pending--
    if (pending === 0) paused = false
    if (!paused) {
      const writes = respect ? Math.min(2, 4 - pending) : 2
      pending += writes
      sent += writes
      paused = respect && pending >= 4
    }
  }
  return (
    <figure className="backend-demo">
      <figcaption>Follow the writable buffer</figcaption>
      <fieldset className="demo-options" aria-label="Producer behavior">
        <button
          type="button"
          aria-pressed={respect}
          onClick={() => setRespect(true)}
        >
          Wait for drain
        </button>
        <button
          type="button"
          aria-pressed={!respect}
          onClick={() => setRespect(false)}
        >
          Keep writing
        </button>
      </fieldset>
      <div className="grid grid-cols-5 gap-2" aria-hidden="true">
        {Array.from({ length: 10 }, (_, i) => (
          <span
            className={
              'rounded-md py-3 text-center font-mono motion-safe:transition-colors ' +
              (i >= pending
                ? 'bg-(--bg) text-(--muted)'
                : i >= 4
                  ? 'bg-(--amber) text-(--bg)'
                  : 'bg-(--mint) text-(--bg)')
            }
            key={i}
          >
            {i + 1}
          </span>
        ))}
      </div>
      <label className="demo-slider">
        Turn <strong>{turn} / 9</strong>
        <input
          type="range"
          min={0}
          max={9}
          value={turn}
          onChange={(e) => setTurn(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p aria-live="polite">
        {sent} accepted · {sent - pending} finished · {pending} buffered.{' '}
        {paused
          ? 'The producer is waiting for drain.'
          : pending >= 4
            ? 'The producer ignores the signal to pause.'
            : 'The producer can write.'}
      </p>
    </figure>
  )
}

/** Illustrative timings assume a free core and no other runnable jobs. */
export function WorkerTimeline(): ReactElement {
  const [offload, setOffload] = useState(false)
  const [overhead, setOverhead] = useState(15)
  const start = offload ? 20 : 100
  return (
    <figure className="backend-demo">
      <figcaption>What does a responsive server cost?</figcaption>
      <fieldset
        className="demo-options"
        aria-label="Where the calculation runs"
      >
        <button
          type="button"
          aria-pressed={!offload}
          onClick={() => setOffload(false)}
        >
          Main thread
        </button>
        <button
          type="button"
          aria-pressed={offload}
          onClick={() => setOffload(true)}
        >
          Worker thread
        </button>
      </fieldset>
      <label className="demo-slider">
        Worker startup delay <strong>{overhead} ms</strong>
        <input
          disabled={!offload}
          type="range"
          min={0}
          max={80}
          step={5}
          value={overhead}
          onChange={(e) => setOverhead(e.currentTarget.valueAsNumber)}
        />
      </label>
      <TimeBar
        label={offload ? 'Worker calculation' : 'Main calculation'}
        start={offload ? overhead : 0}
        duration={100}
        max={180}
      />
      <TimeBar
        label="Health check on main"
        start={start}
        duration={10}
        max={180}
      />
      <p aria-live="polite">
        Report ready at {offload ? 100 + overhead : 100} ms. The health check
        waits {start - 20} ms before starting.
      </p>
    </figure>
  )
}

const modes = [
  { name: 'Local', file: '3000', host: undefined, credential: true },
  { name: 'Staging', file: '3000', host: '8080', credential: true },
  { name: 'Missing token', file: undefined, host: '8080', credential: false },
  { name: 'Invalid port', file: undefined, host: '70000', credential: true },
] as const

/** Simulate startup with public port settings and only a presence flag for the credential. */
export function ConfigExperiment(): ReactElement {
  const [mode, setMode] = useState<(typeof modes)[number]>(modes[0])
  const port = Number(mode.host ?? mode.file)
  const valid = Number.isInteger(port) && port > 0 && port <= 65535
  return (
    <figure className="backend-demo">
      <figcaption>Will the service start?</figcaption>
      <fieldset className="demo-options" aria-label="Configuration scenario">
        {modes.map((item) => (
          <button
            key={item.name}
            type="button"
            aria-pressed={mode === item}
            onClick={() => setMode(item)}
          >
            {item.name}
          </button>
        ))}
      </fieldset>
      <div className="grid grid-cols-2 gap-2 text-center text-sm">
        <span className="rounded-md bg-(--bg) p-3">
          File port<strong className="block">{mode.file ?? 'Absent'}</strong>
        </span>
        <span className="rounded-md bg-(--bg) p-3">
          Host port<strong className="block">{mode.host ?? 'Absent'}</strong>
        </span>
      </div>
      <p aria-live="polite">
        Effective port {port}. Token {mode.credential ? 'present' : 'absent'}.{' '}
        <strong
          className={
            valid && mode.credential ? 'text-(--mint)' : 'text-(--amber)'
          }
        >
          {!valid
            ? 'Stop · invalid PORT'
            : mode.credential
              ? 'Ready to listen'
              : 'Stop · missing API_TOKEN'}
        </strong>
      </p>
    </figure>
  )
}
