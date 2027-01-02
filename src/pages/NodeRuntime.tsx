import {
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
  type ComponentProps,
  type ReactElement,
} from 'react'
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  Clock3,
  Cpu,
  Globe,
  LayoutList,
  Maximize,
  Minimize,
  GitFork,
  Layers,
  Network,
  Search,
  Server,
  Workflow,
  Timer,
  X,
  type LucideIcon,
} from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { RuntimePlaybackPaused } from '../components/organisms/RuntimePlayback'
import { RuntimeDiagram } from '../components/organisms/RuntimeDiagram'
import { BookingRequests } from '../components/organisms/BookingRequests'
import { AsyncRuntime } from '../components/organisms/AsyncRuntime'
import { ThreadTimeline } from '../components/organisms/ThreadTimeline'
import {
  AwaitTimeline,
  CallbackChoice,
  LoopDelay,
  LoopPhases,
  MicrotaskQueue,
  PromiseOutcomes,
  StackFrames,
  TickOrder,
  TimerThreshold,
} from '../components/organisms/EventLoopFigures'
import {
  CallbackTiming,
  EventLoopLab,
} from '../components/organisms/EventLoopLab'
import { EventLoopWalkthrough } from '../components/organisms/EventLoopWalkthrough'
import {
  ConcurrencyDiagram,
  DeadlineDiagram,
  ListenerDiagram,
} from '../components/organisms/NodeInterviewDiagrams'
import {
  runtimeGlossary,
  runtimeExampleLabels,
  type RuntimeTerm,
} from '../content/backend-foundations/runtime-glossary'
import { AsyncCallMap } from '../components/organisms/AsyncCallMap'
import {
  LookupTimeline,
  PromiseChain,
  StreamBuffer,
  WorkerTimeline,
} from '../components/organisms/RuntimeExperiments'
import './NodeRuntime.css'

type Example = {
  readonly id: string
  readonly label: string
  readonly guide: string
  readonly terms: readonly RuntimeTerm[]
} & (
  | { readonly View: () => ReactElement }
  | { readonly path: NonNullable<ComponentProps<typeof AsyncRuntime>['path']> }
)

type Topic = {
  readonly title: string
  readonly icon: LucideIcon
  readonly examples: readonly [Example, ...Example[]]
}

const topics: readonly [Topic, ...Topic[]] = [
  {
    title: 'HTTP requests',
    icon: Globe,
    examples: [
      {
        id: 'requests',
        label: 'Two browsers',
        View: BookingRequests,
        guide:
          'Browser A asks about seat A7. Step through the requests to see why browser B gets its seating chart first.',
        terms: [
          'runtime',
          'http',
          'handler',
          'event',
          'thread',
          'loop',
          'postgres',
        ],
      },
      {
        id: 'stack',
        label: 'Call stack',
        View: StackFrames,
        guide:
          'Follow book() on the main thread. The caller can print end only after the booking function returns.',
        terms: ['v8', 'stack', 'thread', 'sync'],
      },
      {
        id: 'callbacks',
        label: 'Callbacks',
        View: CallbackChoice,
        guide:
          'Choose how to notify the customer. The same booking function can call whichever callback you pass in.',
        terms: ['callback', 'handler', 'stack'],
      },
      {
        id: 'timing',
        label: 'Callback timing',
        View: CallbackTiming,
        guide:
          'Move the email into a timer. Compare the console output to see when book() returns to the script.',
        terms: ['callback', 'sync', 'async', 'timer'],
      },
    ],
  },
  {
    title: 'Network & files',
    icon: Network,
    examples: [
      {
        id: 'socket',
        label: runtimeExampleLabels.seat,
        path: 'seat',
        guide:
          'Follow A7 over an open TCP connection. PostgreSQL runs the query while libuv watches the socket. Select a component to inspect its role.',
        terms: [
          'io',
          'driver',
          'api',
          'native',
          'loop',
          'socket',
          'os',
          'postgres',
        ],
      },
      {
        id: 'file',
        label: runtimeExampleLabels.file,
        path: 'file',
        guide:
          'Now the seating chart lives in a file. Follow the read to a libuv worker and find which thread calls sendMap.',
        terms: ['api', 'io', 'pool', 'files', 'os', 'thread', 'callback'],
      },
      {
        id: 'price',
        label: 'Price calculation',
        path: 'price',
        guide:
          'The cart is already in memory. Step into priceCart to see why a 100 ms calculation in a promise handler still delays browser B.',
        terms: ['v8', 'jobs', 'blocking', 'pool', 'worker'],
      },
    ],
  },
  {
    title: 'Promises & await',
    icon: Layers,
    examples: [
      {
        id: 'await',
        label: 'Await a query',
        path: 'awaited',
        guide:
          'Watch the promise when the reply arrives. The driver still has to decode the rows before V8 can resume lookup().',
        terms: [
          'await',
          'driver',
          'promise',
          'reaction',
          'continuation',
          'jobs',
        ],
      },
      {
        id: 'outcome',
        label: 'Success or failure',
        View: PromiseOutcomes,
        guide:
          'Compare two runs of the seat lookup. A rejected promise throws at await, where a surrounding try/catch can handle the error.',
        terms: ['promise', 'reaction', 'await'],
      },
      {
        id: 'chain',
        label: 'Error recovery',
        View: PromiseChain,
        guide:
          'Choose 0 seats. The lookup succeeds, but the reservation handler throws. Compare returning a waitlist offer with throwing the error again.',
        terms: ['promise', 'reaction', 'chain', 'jobs'],
      },
      {
        id: 'resume',
        label: 'Pause and resume',
        View: AwaitTimeline,
        guide:
          'Select Pause to see the caller continue while show() waits. Resume shows which line runs when the seat is ready.',
        terms: ['async', 'await', 'stack', 'continuation', 'jobs'],
      },
    ],
  },
  {
    title: 'Concurrent queries',
    icon: Workflow,
    examples: [
      {
        id: 'memory',
        label: 'Saved calls',
        View: AsyncCallMap,
        guide:
          'Both functions are waiting on separate connections. Advance through the first reply and follow its job back to the saved call on the heap.',
        terms: ['stack', 'heap', 'continuation', 'promise', 'jobs', 'driver'],
      },
      {
        id: 'overlap',
        label: 'Start times',
        View: LookupTimeline,
        guide:
          'Checkout needs both values. With the price lookup at 80 ms and the seat lookup at 120 ms, starting both together saves 80 ms. Change the price time to see which result sets the finish time.',
        terms: ['concurrency', 'parallel', 'all', 'await'],
      },
      {
        id: 'queries',
        label: 'Compare strategies',
        path: 'queries',
        guide:
          'Swap the seat and price times. Compare when the page can show its first value with two functions, Promise.all and sequential calls.',
        terms: ['concurrency', 'parallel', 'all', 'await', 'socket', 'jobs'],
      },
    ],
  },
  {
    title: 'Event loop',
    icon: Clock3,
    examples: [
      {
        id: 'phases',
        label: 'Phases',
        View: LoopPhases,
        guide:
          'Start inside a file callback on Node.js 22. Follow setImmediate through check, then see when the timer gets a turn.',
        terms: ['loop', 'phase', 'poll', 'immediate', 'timer'],
      },
      {
        id: 'microtasks',
        label: 'Microtasks',
        View: MicrotaskQueue,
        guide:
          'The email timer is already due. Follow the audit job to see why it runs before Node calls the timer callback.',
        terms: ['jobs', 'reaction', 'timer', 'callback'],
      },
      {
        id: 'ticks',
        label: 'nextTick',
        View: TickOrder,
        guide:
          'A timer callback schedules audit first and tick second. After the callback returns, Node checks its nextTick queue first.',
        terms: ['tick', 'jobs', 'timer'],
      },
      {
        id: 'trace',
        label: 'Code traces',
        View: EventLoopLab,
        guide:
          'Step through each CommonJS script. In Node I/O, swap the scheduling lines and compare what changes in the queues and the output.',
        terms: ['stack', 'loop', 'tick', 'jobs', 'poll', 'timer', 'immediate'],
      },
    ],
  },
  {
    title: 'Blocking & delays',
    icon: Cpu,
    examples: [
      {
        id: 'threads',
        label: 'I/O vs CPU',
        View: ThreadTimeline,
        guide:
          'At 40 ms, change the lookup to a calculation. Compare when B can run on one Node.js main thread and on a second Tomcat request thread.',
        terms: ['process', 'thread', 'io', 'blocking', 'parallel', 'worker'],
      },
      {
        id: 'health',
        label: 'Health check',
        View: EventLoopWalkthrough,
        guide:
          'A health check arrives at 20 ms. Compare its response time while the report waits for the database and while it runs JavaScript.',
        terms: ['blocking', 'thread', 'concurrency', 'delay'],
      },
      {
        id: 'workers',
        label: 'Worker threads',
        View: WorkerTimeline,
        guide:
          'Move the calculation to a worker on a free CPU core. Increase the startup delay and compare the report finish time with the wait for a health check.',
        terms: ['worker', 'thread', 'parallel', 'pool', 'blocking'],
      },
    ],
  },
  {
    title: 'Timers & deadlines',
    icon: Timer,
    examples: [
      {
        id: 'timer',
        label: 'Timer threshold',
        View: TimerThreshold,
        guide:
          'A timer becomes eligible at 10 ms. Step through the 30 ms calculation to find the first time its callback can run.',
        terms: ['timer', 'loop', 'blocking'],
      },
      {
        id: 'delay',
        label: 'Loop delay',
        View: LoopDelay,
        guide:
          'Change the calculation time. With no other work ahead of the timer, every millisecond past 10 ms adds a millisecond of delay.',
        terms: ['timer', 'delay', 'blocking', 'worker'],
      },
      {
        id: 'deadline',
        label: 'Timeouts',
        View: DeadlineDiagram,
        guide:
          'Set the deadline below 800 ms. Compare racing a timer with aborting fetch, then check how long the remote service keeps working.',
        terms: ['deadline', 'abort', 'promise', 'timer'],
      },
    ],
  },
  {
    title: 'Resource limits',
    icon: Server,
    examples: [
      {
        id: 'limits',
        label: 'Request limit',
        View: ConcurrencyDiagram,
        guide:
          'Send 12 badge requests in batches. Compare how many requests run at once and when the final badge finishes if each takes 100 ms.',
        terms: ['concurrency', 'parallel', 'all', 'io'],
      },
      {
        id: 'streams',
        label: 'Backpressure',
        View: StreamBuffer,
        guide:
          'A file export writes up to two chunks per turn while the destination finishes one. Move to turn 9 and compare the buffered chunks when the producer waits for drain or keeps writing.',
        terms: ['stream', 'buffer', 'pressure', 'event', 'io'],
      },
      {
        id: 'listeners',
        label: 'Memory leaks',
        View: ListenerDiagram,
        guide:
          'The clients have disconnected. Follow each reference to a session, then choose Remove listener to see which objects V8 can collect.',
        terms: ['listener', 'event', 'closure', 'heap', 'gc'],
      },
    ],
  },
]

function examplePath(id: string): string {
  return '/nodejs-runtime/' + id
}

const examples = topics.flatMap((topic) => topic.examples)
const glossary = Object.entries(runtimeGlossary).sort(([, a], [, b]) =>
  a[0].localeCompare(b[0]),
)
type Lookup =
  | { readonly term?: never; readonly role?: never; readonly action?: never }
  | {
      readonly term: RuntimeTerm
      readonly role?: string
      readonly action?: ReactElement
    }

function Glossary({
  lookup,
  close,
}: {
  readonly lookup: Lookup
  readonly close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [search, setSearch] = useState('')
  useLayoutEffect(() => {
    const element = dialog.current
    element?.showModal()
    return () => element?.close()
  }, [])
  const query = search.trim().toLowerCase()
  const matches = glossary.filter(([key, entry]) =>
    query ? entry.join(' ').toLowerCase().includes(query) : key !== lookup.term,
  )
  const selected =
    lookup.term && !query ? runtimeGlossary[lookup.term] : undefined
  return (
    <dialog
      className="runtime-glossary"
      ref={dialog}
      aria-label="Runtime glossary"
      onCancel={close}
    >
      <div className="runtime-dialog-bar">
        <h2>Runtime glossary</h2>
        <button aria-label="Close glossary" onClick={close}>
          <X size={20} />
        </button>
      </div>
      <label>
        <Search size={18} />
        <input
          type="search"
          placeholder="Search terms and definitions"
          aria-label="Search glossary"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className="runtime-results" key={query}>
        {selected && (
          <section>
            <h3>{selected[0]}</h3>
            <p>{selected[1]}</p>
            {lookup.role && (
              <p>
                <strong>In this example</strong> {lookup.role}
              </p>
            )}
            {lookup.action}
          </section>
        )}
        <output>
          {matches.length
            ? matches.length +
              (selected
                ? ' other terms'
                : matches.length === 1
                  ? ' term'
                  : ' terms')
            : 'No matches. Try “socket” or “timer”.'}
        </output>
        <dl>
          {matches.map(([key, [name, definition]]) => (
            <div key={key}>
              <dt>{name}</dt>
              <dd>{definition}</dd>
            </div>
          ))}
        </dl>
      </div>
    </dialog>
  )
}

const mapId = 'map'

function RuntimeTabs({ map }: { readonly map: boolean }) {
  return (
    <nav className="runtime-tabs" aria-label="Runtime views">
      <Link to="/nodejs-runtime" aria-current={!map ? 'page' : undefined}>
        <LayoutList size={16} />
        Examples
      </Link>
      <Link to={examplePath(mapId)} aria-current={map ? 'page' : undefined}>
        <GitFork size={16} />
        Runtime map
      </Link>
    </nav>
  )
}

function subscribeFullscreen(update: () => void) {
  document.addEventListener('fullscreenchange', update)
  return () => document.removeEventListener('fullscreenchange', update)
}

function MapFullscreen({
  workspace,
}: {
  readonly workspace: RefObject<HTMLElement | null>
}) {
  const expanded = useSyncExternalStore(
    subscribeFullscreen,
    () =>
      !!workspace.current && document.fullscreenElement === workspace.current,
  )
  const [failed, setFailed] = useState(false)
  async function toggle() {
    const element = workspace.current
    if (!element) return
    try {
      if (document.fullscreenElement === element)
        await document.exitFullscreen()
      else await element.requestFullscreen()
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }
  if (!document.fullscreenEnabled)
    return <span className="map-fullscreen-note">Window view</span>
  return (
    <button
      className="map-fullscreen"
      onClick={toggle}
      aria-label={expanded ? 'Exit fullscreen' : 'Fullscreen'}
      title={failed ? 'Fullscreen was blocked. Click to try again.' : undefined}
    >
      {expanded ? <Minimize size={17} /> : <Maximize size={17} />}
      <span>
        {expanded
          ? 'Exit fullscreen'
          : failed
            ? 'Retry fullscreen'
            : 'Fullscreen'}
      </span>
    </button>
  )
}

/** Every example has a shareable URL. Switching examples unmounts the previous player. */
export function NodeRuntime(): ReactElement {
  const { example = topics[0].examples[0].id } = useParams()
  const navigate = useNavigate()
  const workspace = useRef<HTMLElement>(null)
  const [lookup, setLookup] = useState<(Lookup & { example: string }) | null>(
    null,
  )
  if (lookup && lookup.example !== example) setLookup(null)
  if (example === mapId)
    return (
      <section className="runtime-guide map-workspace" ref={workspace}>
        <div className="map-title">
          <h1>Node.js runtime</h1>
          <RuntimeTabs map />
          <MapFullscreen workspace={workspace} />
        </div>
        <RuntimeDiagram
          inspect={(term, role, label, jump) =>
            setLookup({
              example,
              term,
              role,
              action: (
                <button
                  className="runtime-jump"
                  onClick={() => {
                    setLookup(null)
                    jump()
                  }}
                >
                  {label}
                  <ArrowRight size={16} />
                </button>
              ),
            })
          }
        />
        {lookup && <Glossary lookup={lookup} close={() => setLookup(null)} />}
      </section>
    )
  const topic = topics.find((group) =>
    group.examples.some((item) => item.id === example),
  )
  const current = topic?.examples.find((item) => item.id === example)
  if (!topic || !current)
    return (
      <section className="empty">
        <h1>Runtime example not found</h1>
        <Link to="/nodejs-runtime">Explore the Node.js runtime</Link>
      </section>
    )
  const next = examples[examples.indexOf(current) + 1]
  return (
    <section className="runtime-guide">
      <div className="runtime-title">
        <div>
          <h1>Node.js runtime</h1>
          <p>
            Follow a request through V8, the event loop and the operating
            system.
          </p>
        </div>
        <button onClick={() => setLookup({ example })}>
          <BookOpen size={17} /> Glossary
        </button>
        <RuntimeTabs map={false} />
      </div>
      <div className="runtime-layout">
        <aside>
          <nav aria-label="Runtime topics">
            <h2>Use cases</h2>
            {topics.map(({ title, icon: Icon, examples: [first] }) => (
              <Link
                key={title}
                to={examplePath(first.id)}
                aria-current={topic.title === title ? 'true' : undefined}
              >
                <Icon size={18} />
                {title}
                <ChevronRight size={15} />
              </Link>
            ))}
          </nav>
          <select
            aria-label="Runtime topic"
            value={topic.examples[0].id}
            onChange={(e) => void navigate(examplePath(e.target.value))}
          >
            {topics.map((group) => (
              <option key={group.title} value={group.examples[0].id}>
                {group.title}
              </option>
            ))}
          </select>
        </aside>
        <div className="runtime-stage">
          <nav aria-label={topic.title + ' examples'}>
            {topic.examples.map((item) => (
              <Link
                key={item.id}
                to={examplePath(item.id)}
                aria-current={item === current ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="runtime-guide-text" aria-live="polite">
            {current.guide}
          </p>
          <RuntimePlaybackPaused key={current.id} value={lookup !== null}>
            {'path' in current ? (
              <AsyncRuntime
                path={current.path}
                onExplain={(term, role) => setLookup({ example, term, role })}
              />
            ) : (
              <current.View />
            )}
          </RuntimePlaybackPaused>
          <div className="runtime-next">
            <span>Node.js 22 · Simulated examples</span>
            {next && (
              <Link to={examplePath(next.id)}>
                Next · {next.label} <ArrowRight size={16} />
              </Link>
            )}
          </div>
        </div>
        <div className="runtime-terms">
          <h2>Key terms</h2>
          {current.terms.map((term) => (
            <button key={term} onClick={() => setLookup({ example, term })}>
              {runtimeGlossary[term][0]}
            </button>
          ))}
        </div>
      </div>
      <div className="runtime-reading">
        <Link to="/article/learn-nodejs-event-loop">Event loop lesson</Link>
        <a href="https://nodejs.org/en/learn/asynchronous-work/event-loop-timers-and-nexttick">
          Node.js phases
        </a>
        <a href="https://docs.libuv.org/en/v1.x/design.html">libuv design</a>
        <a href="https://v8.dev/blog/fast-async">V8 and await</a>
        <a href="https://nodejs.org/docs/latest-v22.x/api/stream.html">
          Streams
        </a>
        <a href="https://nodejs.org/docs/latest-v22.x/api/worker_threads.html">
          Worker threads
        </a>
      </div>
      {lookup && <Glossary lookup={lookup} close={() => setLookup(null)} />}
    </section>
  )
}
