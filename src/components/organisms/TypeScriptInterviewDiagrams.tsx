import { useState, type ReactElement } from 'react'
import { ArrowRight, Check, X } from 'lucide-react'
import { z } from 'zod'

const booking = z.strictObject({
  id: z.string().min(1),
  seats: z.number().int().positive(),
})

const deliveries = [
  { label: 'Valid', value: { id: 'B7', seats: 2 } },
  { label: 'String', value: { id: 'B7', seats: '2' } },
  { label: 'Zero', value: { id: 'B7', seats: 0 } },
  { label: 'Missing ID', value: { seats: 2 } },
] as const

/** Run the same schema as the example against a selected JSON payload. */
export function ValidationDiagram(): ReactElement {
  const [delivery, setDelivery] = useState<(typeof deliveries)[number]>(
    deliveries[1],
  )
  const result = booking.safeParse(delivery.value)
  return (
    <figure className="backend-demo">
      <figcaption>Which payload reaches the booking handler?</figcaption>
      <fieldset className="demo-options" aria-label="Incoming payload">
        {deliveries.map((item) => (
          <button
            type="button"
            key={item.label}
            aria-pressed={item === delivery}
            onClick={() => setDelivery(item)}
          >
            {item.label}
          </button>
        ))}
      </fieldset>
      <div className="payload-sample">{JSON.stringify(delivery.value)}</div>
      <div className="decision-map">
        <strong>
          unknown
          <br />
          safeParse
        </strong>
        <div>
          <span data-active={result.success}>
            <Check size={16} aria-hidden="true" />
            Handler
          </span>
          <span data-active={!result.success} className="invalid-route">
            <X size={16} aria-hidden="true" />
            Reject
          </span>
        </div>
      </div>
      <p aria-live="polite">
        {result.success
          ? `Booking ${result.data.id} passes with ${result.data.seats} seats. The handler receives validated data.`
          : result.error.issues
              .map((issue) => issue.path.join('.') + ' · ' + issue.message)
              .join(' ')}
      </p>
    </figure>
  )
}

type Job =
  | { status: 'queued' }
  | { status: 'running' }
  | { status: 'sent'; receipt: string }
  | { status: 'failed'; reason: string }
const queued: Job = { status: 'queued' }

function describeJob(job: Job): string {
  switch (job.status) {
    case 'queued':
      return 'Queued. Start the job to enable success and failure.'
    case 'running':
      return 'Running. Choose a provider response.'
    case 'sent':
      return `Sent. Receipt ${job.receipt} is available. Reset to start a new example.`
    case 'failed':
      return `Failed. ${job.reason}. Retry puts the email back in the queue.`
  }
  const unexpected: never = job
  return unexpected
}

/** Only a running job can finish. A retry requeues a failed job. */
export function JobStateDiagram(): ReactElement {
  const [job, setJob] = useState<Job>(queued)
  return (
    <figure className="backend-demo">
      <figcaption>Take a ticket email through a retry</figcaption>
      <div className="job-path">
        <span data-active={job.status === 'queued'}>Queued</span>
        <ArrowRight size={16} aria-hidden="true" />
        <span data-active={job.status === 'running'}>Running</span>
        <div>
          <span data-active={job.status === 'sent'}>Sent</span>
          <span data-active={job.status === 'failed'} className="invalid-route">
            Failed
          </span>
        </div>
      </div>
      <fieldset className="demo-options" aria-label="Email action">
        <button
          type="button"
          disabled={job.status !== 'queued'}
          onClick={() => setJob({ status: 'running' })}
        >
          Start
        </button>
        <button
          type="button"
          disabled={job.status !== 'running'}
          onClick={() => setJob({ status: 'sent', receipt: 'R42' })}
        >
          Succeed
        </button>
        <button
          type="button"
          disabled={job.status !== 'running'}
          onClick={() =>
            setJob({ status: 'failed', reason: 'Provider unavailable' })
          }
        >
          Fail
        </button>
        <button
          type="button"
          disabled={job.status !== 'failed'}
          onClick={() => setJob(queued)}
        >
          Retry
        </button>
        <button type="button" onClick={() => setJob(queued)}>
          Reset
        </button>
      </fieldset>
      <p aria-live="polite">{describeJob(job)}</p>
    </figure>
  )
}

const attendee = { name: 'Ada', visits: 4, checkedIn: false }
const fields = ['name', 'visits', 'checkedIn'] as const

/** Show the selected literal key beside the result of an indexed read. */
export function FieldTypeDiagram(): ReactElement {
  const [key, setKey] = useState<keyof typeof attendee>('visits')
  const [wide, setWide] = useState(false)
  return (
    <figure className="backend-demo">
      <figcaption>Which type reaches the caller?</figcaption>
      <fieldset className="demo-options" aria-label="Attendee key">
        {fields.map((field) => (
          <button
            key={field}
            type="button"
            aria-pressed={key === field}
            onClick={() => setKey(field)}
          >
            {field}
          </button>
        ))}
      </fieldset>
      <div className="field-read">
        <span>
          Key<strong>{key}</strong>
        </span>
        <ArrowRight size={16} aria-hidden="true" />
        <span>
          Value<strong>{String(attendee[key])}</strong>
        </span>
      </div>
      <fieldset className="demo-options" aria-label="Function signature">
        <button
          type="button"
          aria-pressed={!wide}
          onClick={() => setWide(false)}
        >
          Generic key K
        </button>
        <button type="button" aria-pressed={wide} onClick={() => setWide(true)}>
          All keys
        </button>
      </fieldset>
      <div aria-live="polite">
        <div className="payload-sample">
          {wide ? 'Attendee[keyof Attendee]' : `Attendee["${key}"]`}
          <br />
          {wide ? 'string | number | boolean' : typeof attendee[key]}
        </div>
        <p>
          {wide
            ? 'The caller must narrow the union before using a type-specific method.'
            : `The literal key narrows the return type to ${typeof attendee[key]}.`}
        </p>
      </div>
    </figure>
  )
}
