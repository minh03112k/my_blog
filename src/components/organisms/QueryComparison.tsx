import { useState, type ReactElement } from 'react'
import {
  ArrowLeftRight,
  Braces,
  Cpu,
  Database,
  ListOrdered,
  RefreshCw,
} from 'lucide-react'
import './QueryComparison.css'

const strategies = ['Sequential', 'Promise.all', 'Two functions'] as const
/** Controls which promise each function awaits. */
export type Strategy = (typeof strategies)[number]
type Query = 'Seat' | 'Price'

const components = [
  ['postgres', 'PostgreSQL', Database],
  ['loop', 'libuv', RefreshCw],
  ['driver', 'pg driver', Braces],
  ['jobs', 'Microtasks', ListOrdered],
  ['v8', 'V8', Cpu],
] as const
type Component = (typeof components)[number][0]

const listings = {
  Sequential: [
    'async function load() {',
    '  const a = await seat()',
    '  const b = await price()',
    '  show(a, b)',
    '}',
  ],
  'Promise.all': [
    'async function load() {',
    '  const [a, b] = await Promise.all([',
    '    seat(), price()',
    '  ])',
    '  show(a, b)',
    '}',
  ],
  'Two functions': [
    'async function loadSeat() {',
    '  showSeat(await seat())',
    '}',
    'async function loadPrice() {',
    '  showPrice(await price())',
    '}',
    'loadSeat()',
    'loadPrice()',
  ],
}

type Moment = readonly [component: Component, title: string, detail: string]

function trace(
  strategy: Strategy,
  first: Query,
  second: Query,
): readonly [Moment, ...Moment[]] {
  const sequential = strategy === 'Sequential'
  const together = strategy === 'Promise.all'
  const resume = (query: Query) =>
    query === 'Seat' ? 'loadSeat()' : 'loadPrice()'
  const slot = first === 'Seat' ? 'first' : 'second'
  return [
    [
      'postgres',
      sequential ? 'Only Seat starts' : 'Both queries start',
      sequential
        ? 'load() pauses at its first await. The call to price() has to wait.'
        : together
          ? 'Both calls start work on separate connections. load() waits on one combined promise.'
          : 'Each function pauses on its own promise. V8 saves two places to resume.',
    ],
    [
      'loop',
      first + ' replies first',
      'The OS reports a readable socket. The event loop delivers the bytes to Node.',
    ],
    [
      'driver',
      first + ' is ready',
      'The driver reads the reply and fulfills the matching promise. This step includes its internal jobs.',
    ],
    [
      'jobs',
      together
        ? 'Queue a result handler'
        : 'Queue ' + (sequential ? 'load()' : resume(first)),
      together
        ? 'The combined promise is still pending. This job saves just one result.'
        : 'V8 queues the handler it saved on this promise at await.',
    ],
    together
      ? [
          'jobs',
          first + ' takes the ' + slot + ' slot',
          'Promise.all saves ' +
            first +
            '. The combined promise is pending, so load() cannot display the ticket yet.',
        ]
      : sequential
        ? [
            'v8',
            'load() starts Price',
            'V8 resumes after the first await. The next line starts Price and pauses load() again.',
          ]
        : [
            'v8',
            resume(first) + ' resumes first',
            'V8 resumes the function waiting for ' +
              first +
              '. The page updates while ' +
              resume(second) +
              ' still waits.',
          ],
    [
      'loop',
      second + ' replies',
      'The event loop delivers the next reply. Node can now run the driver’s callback.',
    ],
    [
      'driver',
      second + ' is ready',
      'The driver decodes the second reply. Its promise can now deliver the value.',
    ],
    [
      'jobs',
      together
        ? 'Queue load() once'
        : 'Queue ' + (sequential ? 'load()' : resume(second)),
      together
        ? 'V8 stores the last value. The combined promise fulfills with [Seat, Price] in input order.'
        : 'The next saved continuation joins the queue. V8 runs these jobs in the order they were queued.',
    ],
    [
      'v8',
      together
        ? 'load() resumes once'
        : sequential
          ? 'load() resumes again'
          : resume(second) + ' resumes next',
      together
        ? 'show(a, b) gets Seat and Price in input order, whichever query finished first.'
        : sequential
          ? 'Two waits in a row add up. show(a, b) runs only after the second await.'
          : 'Each function resumed when its own job ran. V8 never ranks queries by their position in the code.',
    ],
  ]
}

function activeLine(strategy: Strategy, step: number, first: Query): number {
  switch (strategy) {
    case 'Sequential':
      return step < 4 ? 1 : step < 8 ? 2 : 3
    case 'Promise.all':
      return step === 8 ? 4 : step === 0 ? 2 : 1
    case 'Two functions': {
      if (step === 0) return -1
      const seatActive = step <= 4 ? first === 'Seat' : first === 'Price'
      return seatActive ? 1 : 4
    }
  }
}

/** Nine shared checkpoints let the reader compare the same reply in each strategy. */
export function QueryComparison({
  step,
  strategy,
  fastSeat,
  onStrategy,
  onSwap,
  explain,
}: {
  readonly step: number
  readonly strategy: Strategy
  readonly fastSeat: boolean
  readonly onStrategy: (strategy: Strategy) => void
  readonly onSwap: () => void
  readonly explain: (key: Component, role: string) => void
}): ReactElement {
  const [preview, setPreview] = useState<Component | null>(null)
  const sequential = strategy === 'Sequential'
  const first = sequential || fastSeat ? 'Seat' : 'Price'
  const second = first === 'Seat' ? 'Price' : 'Seat'
  const durations = { Seat: fastSeat ? 30 : 80, Price: fastSeat ? 80 : 30 }
  const serialTime = durations.Seat + durations.Price
  const parallelTime = Math.max(durations.Seat, durations.Price)
  const faster = fastSeat ? 'Seat' : 'Price'
  const total = sequential ? serialTime : parallelTime
  const firstDisplay = {
    Sequential: 'Both at ' + serialTime + ' ms',
    'Promise.all': 'Both at ' + parallelTime + ' ms',
    'Two functions': faster + ' at ' + durations[faster] + ' ms',
  }
  const difference = {
    Sequential:
      'Wait for Seat before starting Price. Use this when Price needs Seat.',
    'Promise.all':
      'Start both queries. One function waits for both results to show the ticket.',
    'Two functions':
      'Start both queries. Each function shows its own result as soon as it can.',
  }
  const time = step === 0 ? 0 : step < 5 ? durations[first] : total
  const moments = trace(strategy, first, second)
  const [active, title, detail] = moments[step] ?? moments[0]
  const current = step < 5 ? first : second
  const roles = {
    postgres: sequential
      ? 'Runs Seat, then Price after load() starts it.'
      : 'Runs Seat and Price on two separate connections.',
    loop:
      'The loop delivers ' +
      first +
      ' first, then ' +
      second +
      '. The driver resolves each promise. V8 schedules the matching job.',
    driver: 'Decodes each reply and resolves the matching query promise.',
    jobs:
      strategy === 'Promise.all'
        ? 'Processes each input, then queues one continuation for load().'
        : sequential
          ? 'Queues load() twice, once for each await.'
          : 'Queues the continuation attached to each fulfilled promise.',
    v8:
      strategy === 'Promise.all'
        ? 'Resumes load() only after both results arrive.'
        : sequential
          ? 'Resumes load() to start Price, then resumes it again to display both results.'
          : 'Runs the saved continuations one at a time in microtask order.',
  }
  const line = activeLine(strategy, step, first)
  const seatDone = step >= (first === 'Seat' ? 4 : 7)
  const priceDone = step >= (first === 'Price' ? 4 : 7)
  const status =
    strategy === 'Promise.all'
      ? 'Results   [ ' +
        (seatDone ? 'Seat' : '…') +
        ', ' +
        (priceDone ? 'Price' : '…') +
        ' ]'
      : sequential
        ? step < 4
          ? 'Waiting for Seat'
          : step < 8
            ? 'Waiting for Price'
            : 'Both queries complete'
        : step < 4
          ? 'Both functions paused'
          : step < 8
            ? first + ' displayed'
            : first + ' → ' + second
  const queued = (step >= 2 && step <= 3) || (step >= 6 && step <= 7)
  const job =
    strategy === 'Promise.all' && step < 7
      ? 'Store ' + current
      : strategy !== 'Two functions'
        ? 'Resume load()'
        : 'Resume load' + current + '()'
  return (
    <div className="query-comparison">
      <fieldset aria-label="Query strategy">
        {strategies.map((item) => (
          <button
            type="button"
            key={item}
            aria-pressed={strategy === item}
            onClick={() => onStrategy(item)}
          >
            {item}
            <small>{firstDisplay[item]}</small>
          </button>
        ))}
      </fieldset>
      <div className="query-difference" aria-live="polite">
        {difference[strategy]}
      </div>
      <div className="query-timing">
        <div className="query-clock">
          <span>
            <b>{time} ms</b> of {total} ms
          </span>
          <button type="button" onClick={onSwap}>
            <ArrowLeftRight size={15} />
            Swap times
          </button>
        </div>
        {(['Seat', 'Price'] as const).map((query) => {
          const start = query === 'Price' && sequential ? durations.Seat : 0
          const duration = durations[query]
          const received = step >= (query === first ? 1 : 5)
          const ready = step >= (query === first ? 2 : 6)
          const waiting = sequential && query === 'Price' && step < 4
          return (
            <div key={query} className="query-row" data-query={query}>
              <span>
                {query} <small>{duration} ms</small>
              </span>
              <div className="query-track" aria-hidden="true">
                <div
                  className="query-bar"
                  data-waiting={waiting}
                  style={{
                    left: (100 * start) / serialTime + '%',
                    width: (100 * duration) / serialTime + '%',
                  }}
                >
                  <div
                    style={{
                      transform:
                        'scaleX(' +
                        Math.min(1, Math.max(0, (time - start) / duration)) +
                        ')',
                    }}
                  />
                </div>
                <i style={{ left: (100 * time) / serialTime + '%' }} />
              </div>
              <span>
                {ready
                  ? 'Fulfilled'
                  : received
                    ? 'Reply'
                    : waiting
                      ? 'Waiting'
                      : 'Running'}
              </span>
            </div>
          )
        })}
        <div className="query-scale" aria-hidden="true">
          {[0, durations[faster], parallelTime, serialTime].map((t) => (
            <span key={t} style={{ left: (100 * t) / serialTime + '%' }}>
              {t}
            </span>
          ))}
        </div>
      </div>
      <div className="query-path" data-query={current}>
        {components.map(([key, label, Icon]) => (
          <button
            type="button"
            key={key}
            aria-label={
              (key === 'loop' ? 'libuv event loop' : label) + ' definition'
            }
            aria-current={key === active ? 'step' : undefined}
            onPointerEnter={(e) => {
              if (e.pointerType === 'mouse') setPreview(key)
            }}
            onPointerLeave={() => setPreview(null)}
            onFocus={() => setPreview(key)}
            onBlur={() => setPreview(null)}
            onClick={() => {
              setPreview(null)
              explain(key, roles[key])
            }}
          >
            <Icon size={20} />
            <span>{key === 'loop' ? 'libuv loop' : label}</span>
          </button>
        ))}
      </div>
      <div className="query-tip">
        {preview ? (
          roles[preview]
        ) : (
          <>
            <span>{status}</span>
            <span>
              {queued
                ? 'Queued · ' + job
                : step === 0
                  ? 'Select any component for its role'
                  : 'Queue empty'}
            </span>
          </>
        )}
      </div>
      <div className="query-bottom">
        <code aria-label="Example code">
          {listings[strategy].map((text, i) => (
            <span key={i} data-line={i === line}>
              {text}
            </span>
          ))}
        </code>
        <div className="query-caption" aria-live="polite" aria-atomic="true">
          <strong>{title}</strong>
          {detail}
        </div>
      </div>
    </div>
  )
}
