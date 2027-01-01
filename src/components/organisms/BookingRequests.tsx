import { useContext, useEffect, useState, type ReactElement } from 'react'
import { RuntimePlaybackPaused } from './RuntimePlayback'
import {
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Database,
  Globe,
  Inbox,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Server,
  SquareFunction,
} from 'lucide-react'
import './BookingRequests.css'

type Message = 'ask-seat' | 'ask-chart' | 'query' | 'result' | 'chart' | 'seat'
type Action = 'dispatch' | 'return' | Message
type Moment = {
  readonly route: string
  readonly title: string
  readonly explanation: string
  readonly action: Action
  readonly event: string
  readonly javascript: string
  readonly browserA: string
  readonly browserB: string
  readonly database: string
}

const waiting = 'Waiting for A7'
const looking = 'Checking seat A7'
const chart = 'Chart visible'

const moments = [
  {
    route: 'Browser A → Server · Is A7 free?',
    title: 'A click becomes a request',
    explanation:
      'A visitor clicks A7. Browser A sends an HTTP request, a message asking the ticket server for the seat status. When it arrives, Node has work to do.',
    action: 'ask-seat',
    event: 'A asks',
    javascript: 'Idle',
    browserA: waiting,
    browserB: 'Browsing',
    database: 'Ready',
  },
  {
    route: 'Event loop → JavaScript · Check A7',
    title: 'Node calls the seat function',
    explanation:
      'The event loop picks up the incoming request. Node calls the JavaScript function that handles seat requests. It knows which browser to answer, but it needs the seat record.',
    action: 'dispatch',
    event: 'A asks',
    javascript: 'Find A7',
    browserA: waiting,
    browserB: 'Browsing',
    database: 'Ready',
  },
  {
    route: 'Server → Database · Look up A7',
    title: 'The database starts work',
    explanation:
      'The function sends a query asking the database to look up A7. It registers a function to handle the result when it arrives. The database starts checking its records.',
    action: 'query',
    event: 'A asks',
    javascript: 'Ask DB',
    browserA: waiting,
    browserB: 'Browsing',
    database: looking,
  },
  {
    route: 'JavaScript → Event loop · Return',
    title: 'The loop checks again',
    explanation:
      'The seat function returns control to Node. The database keeps working on another machine. Browser A still waits, but the main thread is free. The loop can wait for the next event.',
    action: 'return',
    event: 'None',
    javascript: 'Idle',
    browserA: waiting,
    browserB: 'Browsing',
    database: looking,
  },
  {
    route: 'Browser B → Server · Show the chart',
    title: 'A second request arrives',
    explanation:
      'Browser B asks for the seating chart. The operating system signals that data is ready on the network connection. Node can now read the request while the database keeps checking A7.',
    action: 'ask-chart',
    event: 'B asks',
    javascript: 'Idle',
    browserA: waiting,
    browserB: 'Waiting for chart',
    database: looking,
  },
  {
    route: 'Event loop → JavaScript · Get chart',
    title: 'Node calls the chart function',
    explanation:
      'Two requests are open, but only B is running JavaScript. A is waiting for the database. The same thread that started A now gets the chart from memory for B.',
    action: 'dispatch',
    event: 'B asks',
    javascript: 'Get chart',
    browserA: waiting,
    browserB: 'Waiting for chart',
    database: looking,
  },
  {
    route: 'Server → Browser B · Seating chart',
    title: 'Browser B gets the first response',
    explanation:
      'The server sends the chart to B and the chart function returns. B can display it while A waits. The loop checks again and waits for more work.',
    action: 'chart',
    event: 'None',
    javascript: 'Idle',
    browserA: waiting,
    browserB: chart,
    database: looking,
  },
  {
    route: 'Database → Server · A7 is free',
    title: 'The database sends its answer',
    explanation:
      'After 100 ms, the database reports that A7 is free. The operating system signals that the reply is ready to read. The server must still turn that result into a response for A.',
    action: 'result',
    event: 'DB reply',
    javascript: 'Idle',
    browserA: waiting,
    browserB: chart,
    database: 'A7 is free',
  },
  {
    route: 'Event loop → JavaScript · Handle result',
    title: 'Node runs the result function',
    explanation:
      'Node runs the database driver, the code that talks to the database. It reads the reply and calls the function saved for this query. That function prepares a reply for the original request from A.',
    action: 'dispatch',
    event: 'DB reply',
    javascript: 'Reply to A',
    browserA: waiting,
    browserB: chart,
    database: 'A7 is free',
  },
  {
    route: 'Server → Browser A · A7 is free',
    title: 'Browser A displays the seat status',
    explanation:
      'The server sends the response to A. The function returns and the loop waits for another event. The same main thread handled both requests and the database reply, one function at a time.',
    action: 'seat',
    event: 'None',
    javascript: 'Idle',
    browserA: 'A7 available',
    browserB: chart,
    database: 'A7 is free',
  },
] as const satisfies readonly Moment[]

function Client({
  name,
  status,
  active,
}: {
  readonly name: string
  readonly status: string
  readonly active: boolean
}): ReactElement {
  return (
    <div className="booking-client" data-active={active}>
      <div>
        <Globe size={15} />
        Browser {name}
        <i />
      </div>
      <span>{status}</span>
    </div>
  )
}

function Connection({
  down,
  up,
  action,
  send,
  receive,
}: {
  readonly down: string
  readonly up: string
  readonly action: Action
  readonly send: Message
  readonly receive: Message
}): ReactElement {
  const incoming = action === receive
  const active = action === send || incoming
  return (
    <div className="booking-link" data-active={active}>
      <span data-active={action === send}>
        <ArrowDown size={17} />
        {down}
      </span>
      <span data-active={incoming}>
        <ArrowUp size={17} />
        {up}
      </span>
      {active && (
        <i key={action} className={incoming ? 'booking-up' : 'booking-down'} />
      )}
    </div>
  )
}

function TicketServer({ moment }: { readonly moment: Moment }): ReactElement {
  const { action, event, javascript } = moment
  const running = action === 'dispatch' || action === 'query'
  const idle = action === 'return' || action === 'chart' || action === 'seat'
  return (
    <div className="booking-server">
      <div className="booking-host">
        <Server size={17} /> Ticket server <span>Node.js runtime</span>
      </div>
      <div className="booking-thread">
        <div className="booking-stages" data-running={running}>
          <div data-active={!idle}>
            <Inbox />
            Event<span>{event}</span>
          </div>
          <div data-active={!running}>
            <RefreshCw />
            Event loop
            <span>{idle ? 'Waiting' : running ? 'Calls JS' : 'Checks'}</span>
          </div>
          <div data-active={running}>
            <SquareFunction />
            JavaScript<span>{javascript}</span>
          </div>
        </div>
        <div className="booking-return" data-active={idle}>
          Return control
        </div>
        <div className="booking-main">One main thread</div>
      </div>
    </div>
  )
}

function Network({ moment }: { readonly moment: Moment }): ReactElement {
  const { action } = moment
  return (
    <div className="booking-network" aria-hidden="true">
      <div className="booking-pair">
        <Client
          name="A"
          status={moment.browserA}
          active={action === 'ask-seat' || action === 'seat'}
        />
        <Client
          name="B"
          status={moment.browserB}
          active={action === 'ask-chart' || action === 'chart'}
        />
        <Connection
          action={action}
          down="A7?"
          up="Status"
          send="ask-seat"
          receive="seat"
        />
        <Connection
          action={action}
          down="Chart?"
          up="Chart"
          send="ask-chart"
          receive="chart"
        />
      </div>
      <TicketServer moment={moment} />
      <Connection
        action={action}
        down="Query A7"
        up="Result"
        send="query"
        receive="result"
      />
      <div
        className="booking-db"
        data-active={action === 'query' || action === 'result'}
      >
        <Database size={24} />
        <div>
          Database<span>Seat records</span>
        </div>
        <span data-working={moment.database === looking}>
          {moment.database}
        </span>
      </div>
    </div>
  )
}

/** Follow two HTTP requests and a database reply through one Node.js server. */
export function BookingRequests(): ReactElement {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const moment = moments[step] ?? moments[0]
  const last = step === moments.length - 1
  const paused = useContext(RuntimePlaybackPaused)
  useEffect(() => {
    if (!playing || paused) return
    const timer = window.setTimeout(() => {
      if (step === moments.length - 2) setPlaying(false)
      setStep(step + 1)
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [paused, step, playing])

  function seek(next: number) {
    setPlaying(false)
    setStep(next)
  }

  return (
    <figure className="loop-figure booking">
      <figcaption>Two clients, one ticket server</figcaption>
      <div className="booking-route">{moment.route}</div>
      <Network moment={moment} />
      <div className="booking-controls">
        <button
          type="button"
          onClick={() => {
            if (last) setStep(0)
            setPlaying(!playing)
          }}
        >
          {last ? <RotateCcw /> : playing ? <Pause /> : <Play />}
          {last ? 'Replay' : playing ? 'Pause' : 'Play'}
        </button>
        <button
          type="button"
          disabled={step === 0}
          onClick={() => seek(step - 1)}
          aria-label="Previous event step"
        >
          <ChevronLeft />
        </button>
        <span>
          {step + 1} / {moments.length}
        </span>
        <button type="button" disabled={last} onClick={() => seek(step + 1)}>
          Next
          <ChevronRight />
        </button>
      </div>
      <input
        type="range"
        min={0}
        max={moments.length - 1}
        value={step}
        onChange={(e) => seek(e.currentTarget.valueAsNumber)}
        aria-label="Request timeline"
        aria-valuetext={
          'Step ' + (step + 1) + ' of ' + moments.length + ', ' + moment.title
        }
      />
      <div className="booking-story" aria-live="polite" aria-atomic="true">
        <strong>{moment.title}</strong>
        {moment.explanation}
      </div>
    </figure>
  )
}
