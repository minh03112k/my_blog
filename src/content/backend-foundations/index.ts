/** Ordered by prerequisites. Each practice slug also identifies its diagram. */
export const foundations = [
  {
    practice: 'nodejs-concurrency',
    section: 'Node.js services',
    title: 'How a queue limits concurrent work',
    description: 'Keep three printers busy without starting every job at once.',
  },
  {
    practice: 'nodejs-deadlines',
    section: 'Node.js services',
    title: 'What a timeout actually stops',
    description: 'Follow a seat lookup after the caller gives up.',
  },
  {
    practice: 'nodejs-memory-leaks',
    section: 'Node.js services',
    title: 'Why a closed tab can still use server memory',
    description: 'Trace the references that keep an old session alive.',
  },
  {
    practice: 'typescript-runtime-validation',
    section: 'TypeScript',
    title: 'Where TypeScript stops checking your data',
    description:
      'Follow a booking from a JSON message to a value your code can trust.',
  },
  {
    practice: 'typescript-job-states',
    section: 'TypeScript',
    title: 'How a union describes one state at a time',
    description:
      'Make it impossible for a ticket email to be both sent and failed in your model.',
  },
  {
    practice: 'typescript-generic-keys',
    section: 'TypeScript',
    title: 'How a key determines a return type',
    description:
      'Read a report column without losing the connection between its name and value.',
  },
  {
    practice: 'designing-short-links',
    section: 'System design and databases',
    title: 'How a short link finds its destination',
    description:
      'Give two links different lifetimes even when they open the same page.',
  },
  {
    practice: 'read-replica-lag',
    section: 'System design and databases',
    title: 'Why a new record can be missing on a replica',
    description:
      'Trace one database write from commit to visibility on a second server.',
  },
  {
    practice: 'mongodb-or-postgresql',
    section: 'System design and databases',
    title: 'How to store a form that changes',
    description:
      'Keep an old answer meaningful when an organizer edits a question.',
  },
  {
    practice: 'streaming-csv-imports',
    section: 'Data pipelines',
    title: 'How backpressure limits memory use',
    description: 'Slow a fast CSV reader down to the pace of a database.',
  },
  {
    practice: 'online-data-migration',
    section: 'Data pipelines',
    title: 'How to copy data while it changes',
    description:
      'Combine a snapshot with a stream of changes so a live signup survives the move.',
  },
] as const

/** The two outlines and every pair have distinct, bookmarkable routes. */
export function lessonSlug(practice: string): string {
  return 'learn-' + practice
}

/** Shared table of contents and anchor targets in each lesson. */
export const lessonSections = [
  { id: 'concept', title: 'How it works', depth: 2 },
  { id: 'experiment', title: 'Try it', depth: 2 },
  { id: 'recall', title: 'Check your understanding', depth: 2 },
] as const

/** An interview chapter paired with a foundations lesson. */
export type PracticeSlug =
  | (typeof foundations)[number]['practice']
  | 'nodejs-event-loop'

/** The event loop has a dedicated lesson and keeps its original interview link. */
export function pairedPractice(slug: string): PracticeSlug | undefined {
  if (slug === 'nodejs-event-loop' || slug === 'learn-nodejs-event-loop')
    return 'nodejs-event-loop'
  return foundations.find(
    (item) => slug === item.practice || slug === lessonSlug(item.practice),
  )?.practice
}
