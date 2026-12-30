import { useState, type ReactElement } from 'react'
import './ThreadTimeline.css'

type Activity = 'A' | 'B' | 'database' | 'blocked' | 'queued'
type Interval = readonly [start: number, end: number, activity: Activity]

const endTime = 140
const arrivalB = 30
const replyA = 120
const chartTime = 20
const requestA: Interval[] = [
  [0, 10, 'A'],
  [110, replyA, 'A'],
]
const calculation: Interval[] = [[0, replyA, 'A']]
const chart: Interval = [arrivalB, arrivalB + chartTime, 'B']
const lateChart: Interval = [replyA, replyA + chartTime, 'B']
const labels = {
  A: 'A',
  B: 'B',
  database: 'Looking up A7',
  blocked: 'Waiting for A7',
  queued: 'B waits 90 ms',
}
const status = {
  A: 'Running A',
  B: 'Running B',
  database: 'Checking A7',
  blocked: 'Waiting for DB',
  queued: 'Waiting for JS',
}

function position(time: number): string {
  return (time / endTime) * 100 + '%'
}

function Track({
  name,
  intervals,
  time,
  inactive = 'Idle',
}: {
  readonly name: string
  readonly intervals: readonly Interval[]
  readonly time: number
  readonly inactive?: string
}): ReactElement {
  const current = intervals.find(([start, end]) => start <= time && time < end)
  return (
    <div className="thread-row">
      <div>
        {name}
        <span data-work={current?.[2]}>
          {current ? status[current[2]] : inactive}
        </span>
      </div>
      <div className="thread-track" aria-hidden="true">
        {intervals.map(([start, end, activity]) => (
          <span
            key={activity === 'B' ? 'chart' : start}
            data-work={activity}
            style={{ left: position(start), width: position(end - start) }}
          >
            <b>{labels[activity]}</b>
          </span>
        ))}
        <i style={{ left: position(time) }} />
      </div>
    </div>
  )
}

function explain(time: number, cpu: boolean): string {
  if (time < 10)
    return 'Only A has arrived. Both servers use the first 10 ms to read the request.'
  if (time < arrivalB)
    return cpu
      ? 'A is calculating a price on the Node.js main thread. Tomcat runs the same calculation on thread 1. B has not arrived yet.'
      : 'A is still open. The database does the lookup. Node can take a new request on its main thread. Tomcat keeps thread 1 reserved for A.'
  if (time < arrivalB + chartTime)
    return cpu
      ? 'A is using the only JavaScript thread, so B waits. With two processor cores, Tomcat can run A and B in parallel.'
      : 'Two requests are open on each server. Only B is running in JavaScript. The database is working on A. Tomcat uses thread 2 for B because thread 1 is waiting.'
  if (time < 110)
    return cpu
      ? 'Tomcat has answered B. On Node, both requests are open, but only A is executing. B still needs a turn.'
      : 'B has its chart. A is still open, but no request code is running on either server. The database is doing the work.'
  if (time < replyA)
    return cpu
      ? 'A has finished calculating and is preparing its reply. The Node.js main thread is still busy, so B keeps waiting.'
      : 'The database has replied. Node uses the same thread that served B to finish A. Tomcat resumes A on thread 1.'
  if (time < endTime && cpu)
    return 'A has finished. Node finally starts B after a 90 ms wait. B takes 20 ms to produce the chart. Tomcat has already answered both requests.'
  return cpu
    ? 'Both servers have finished. B received the chart at 140 ms on Node and at 50 ms on Tomcat.'
    : 'Both servers have finished. B got the chart at 50 ms and A got its seat status at 120 ms. Node reused one JavaScript thread.'
}

/** Compare the same two requests under an event loop and a blocking thread pool. */
export function ThreadTimeline(): ReactElement {
  const [cpu, setCpu] = useState(false)
  const [time, setTime] = useState(40)
  const nodeB = cpu ? lateChart : chart
  const nodeWork: Interval[] = cpu
    ? [...calculation, nodeB]
    : [...requestA, nodeB]
  const tomcatA: Interval[] = cpu
    ? calculation
    : [...requestA, [10, 110, 'blocked']]
  const open =
    Number(time < replyA) + Number(time >= arrivalB && time < nodeB[1])
  const running = nodeWork.some(([start, end]) => start <= time && time < end)
  return (
    <figure className="loop-figure thread-lab">
      <figcaption>Who can serve B while A is unfinished?</figcaption>
      <fieldset aria-label="Work for request A">
        <legend>What takes A 100 ms?</legend>
        <button type="button" aria-pressed={!cpu} onClick={() => setCpu(false)}>
          Database lookup
        </button>
        <button type="button" aria-pressed={cpu} onClick={() => setCpu(true)}>
          CPU calculation
        </button>
      </fieldset>
      <div className="thread-key">
        <span>A · Seat A7</span>
        <span>B · Seating chart</span>
      </div>
      <label>
        Elapsed time<strong>{time} ms</strong>
        <input
          type="range"
          min={0}
          max={endTime}
          value={time}
          step={1}
          aria-label="Elapsed milliseconds"
          aria-valuetext={time + ' milliseconds'}
          onChange={(e) => setTime(e.currentTarget.valueAsNumber)}
        />
      </label>
      <div className="thread-scale" aria-hidden="true">
        {[0, 30, 70, 110, 140].map((mark) => (
          <span key={mark} style={{ left: position(mark) }}>
            {mark}
          </span>
        ))}
      </div>
      <div className="thread-group">
        <div>
          Node.js<span>B finishes at {nodeB[1]} ms</span>
        </div>
        <Track name="Main JavaScript thread" intervals={nodeWork} time={time} />
        <Track
          name={cpu ? 'Wait for B to start' : 'External database'}
          inactive={
            cpu ? (time < arrivalB ? 'Not yet arrived' : 'Wait over') : 'Idle'
          }
          intervals={
            cpu ? [[arrivalB, replyA, 'queued']] : [[10, 110, 'database']]
          }
          time={time}
        />
        <div className="thread-count">
          {open} open {open === 1 ? 'request' : 'requests'} · {running ? 1 : 0}{' '}
          running in JS
        </div>
      </div>
      <div className="thread-group">
        <div>
          Java · Tomcat<span>B finishes at {chart[1]} ms</span>
        </div>
        <Track name="Thread 1" intervals={tomcatA} time={time} />
        <Track name="Thread 2" intervals={[chart]} time={time} />
      </div>
      <fieldset aria-label="Jump to a time">
        {[5, 40, 80, 115, 130].map((mark) => (
          <button
            type="button"
            key={mark}
            aria-pressed={time === mark}
            onClick={() => setTime(mark)}
          >
            {mark} ms
          </button>
        ))}
      </fieldset>
      <div className="loop-explanation" aria-live="polite" aria-atomic="true">
        <strong>{time} ms · </strong>
        {explain(time, cpu)}
      </div>
      <small>
        Illustrative times. Each server has two CPU cores available. Only Tomcat
        uses two request threads here. The model ignores scheduling and network
        overhead.
      </small>
    </figure>
  )
}
