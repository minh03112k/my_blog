import { EventLoopWalkthrough } from './EventLoopWalkthrough'
import {
  LinkExpiryWalkthrough,
  ReplicaLagWalkthrough,
} from './BackendWalkthroughs'
import { BacklogDiagram, FormVersionDiagram } from './DataInterviewDiagrams'
import {
  ConcurrencyDiagram,
  DeadlineDiagram,
  ListenerDiagram,
} from './NodeInterviewDiagrams'
import {
  FieldTypeDiagram,
  JobStateDiagram,
  ValidationDiagram,
} from './TypeScriptInterviewDiagrams'

/** The guide and Markdown renderer share one catalog of chapter links and interactive figures. */
export const interviewDiagrams = [
  {
    marker: '#event-loop-timeline',
    slug: 'nodejs-event-loop',
    name: 'Node.js · Event loop',
    View: EventLoopWalkthrough,
  },
  {
    marker: '#request-pool',
    slug: 'nodejs-concurrency',
    name: 'Node.js · Request concurrency',
    View: ConcurrencyDiagram,
  },
  {
    marker: '#request-deadline',
    slug: 'nodejs-deadlines',
    name: 'Node.js · Request deadlines',
    View: DeadlineDiagram,
  },
  {
    marker: '#listener-retention',
    slug: 'nodejs-memory-leaks',
    name: 'Node.js · Listener retention',
    View: ListenerDiagram,
  },
  {
    marker: '#payload-validation',
    slug: 'typescript-runtime-validation',
    name: 'TypeScript · Runtime validation',
    View: ValidationDiagram,
  },
  {
    marker: '#job-states',
    slug: 'typescript-job-states',
    name: 'TypeScript · Job states',
    View: JobStateDiagram,
  },
  {
    marker: '#field-types',
    slug: 'typescript-generic-keys',
    name: 'TypeScript · Generic keys',
    View: FieldTypeDiagram,
  },
  {
    marker: '#link-expiry',
    slug: 'designing-short-links',
    name: 'System design · Link expiry',
    View: LinkExpiryWalkthrough,
  },
  {
    marker: '#replica-lag',
    slug: 'read-replica-lag',
    name: 'Databases · Replica lag',
    View: ReplicaLagWalkthrough,
  },
  {
    marker: '#form-version',
    slug: 'mongodb-or-postgresql',
    name: 'Databases · Form versions',
    View: FormVersionDiagram,
  },
  {
    marker: '#csv-backlog',
    slug: 'streaming-csv-imports',
    name: 'Node.js · CSV backlog',
    View: () => <BacklogDiagram scenario="csv" />,
  },
  {
    marker: '#migration-backlog',
    slug: 'online-data-migration',
    name: 'Data migration · Replay time',
    View: () => <BacklogDiagram scenario="migration" />,
  },
] as const
