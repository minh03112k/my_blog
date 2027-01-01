import { useState, type ReactElement } from 'react'
import {
  ArrowLeftRight,
  Braces,
  Cpu,
  Database,
  ListOrdered,
  RefreshCw,
} from 'lucide-react'
import { listings, type queryTrace, type Strategy } from './queryTrace'
import './QueryComparison.css'

const strategies = ['Sequential', 'Promise.all', 'Two functions'] as const
const components = [
  ['postgres', 'PostgreSQL', Database],
  ['loop', 'libuv', RefreshCw],
  ['driver', 'pg driver', Braces],
  ['jobs', 'Microtasks', ListOrdered],
  ['v8', 'V8', Cpu],
] as const
type Component = (typeof components)[number][0]

/** Compare the caller, suspended functions and database replies. */
export function QueryComparison({
  step,
  strategy,
  trace,
  onStrategy,
  onSwap,
  explain,
}: {
  readonly step: number
  readonly strategy: Strategy
  readonly trace: ReturnType<typeof queryTrace>
  readonly onStrategy: (strategy: Strategy) => void
  readonly onSwap: () => void
  readonly explain: (key: Component, role: string) => void
}): ReactElement {
  const [preview, setPreview] = useState<Component | null>(null)
  const sequential = strategy === 'Sequential'
  const { frames, durations, total, first, second } = trace
  const frame = frames[step]
  if (!frame) throw new RangeError('Invalid query step')
  const {
    active,
    title,
    detail,
    time,
    current,
    line,
    status,
    job,
    states,
    stack,
  } = frame
  const serialTime = durations.Seat + durations.Price
  const parallelTime = Math.max(durations.Seat, durations.Price)
  const faster = durations.Seat < durations.Price ? 'Seat' : 'Price'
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
          : 'Enters each function in call order, then resumes each one in microtask order.',
  }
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
          const waiting = states[query] === 'Waiting'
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
              <span>{states[query]}</span>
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
            <span>{job ? 'Queued · ' + job : 'Queue empty'}</span>
          </>
        )}
      </div>
      <div className="query-stack" data-query={current}>
        <strong>Call stack</strong>
        <div key={step}>
          {stack.length === 0 ? (
            <em>Empty</em>
          ) : (
            stack.map((fn) => <span key={fn}>{fn}</span>)
          )}
        </div>
      </div>
      <div className="query-stack query-heap">
        <strong>V8 heap</strong>
        <div>
          {frame.saved.length === 0 ? (
            <em>No paused calls</em>
          ) : (
            frame.saved.map(({ fn, promise }) => (
              <span key={fn}>
                {fn} · {promise}
              </span>
            ))
          )}
        </div>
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
