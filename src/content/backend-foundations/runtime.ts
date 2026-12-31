/** Chapter metadata stays separate from the article code so discovery stays small. */
export const runtimeChapters = [
  {
    slug: 'learn-nodejs-event-loop',
    section: 'Node.js runtime',
    title: 'The Node.js event loop',
    description:
      'The event loop is the part of Node.js that checks for ready work and runs the functions that handle it. This lets a server respond to one visitor while another waits for a database reply.',
    sections: [
      ['queues', 'What is the Node.js event loop?'],
      ['concurrency', 'How can one JavaScript thread handle many requests?'],
      ['async-work', 'Who actually handles async work in Node.js?'],
      ['concept', 'What is the call stack?'],
      ['callbacks', 'What is a callback?'],
      ['timers', 'What is a timer?'],
      ['promises', 'What is a promise?'],
      ['microtasks', 'What is a microtask?'],
      ['await', 'What do async and await mean?'],
      ['phases', 'What is an event loop phase?'],
      ['ticks', 'What is process.nextTick?'],
      ['practice', 'Trace the code yourself'],
      ['experiment', 'Apply it to two requests'],
      ['diagnosis', 'Find the bottleneck'],
      ['recall', 'Check your understanding'],
    ],
  },
  {
    slug: 'learn-nodejs-promises',
    section: 'Node.js runtime',
    title: 'How promises carry results and errors',
    description:
      'Follow a seat lookup from pending to settled. See which handler runs when a step throws.',
    sections: [
      ['concept', 'What starts a promise?'],
      ['chain', 'Follow the chain'],
      ['experiment', 'Trace a rejection'],
      ['groups', 'Choose how to combine results'],
      ['recall', 'Check your understanding'],
    ],
  },
  {
    slug: 'learn-nodejs-async-await',
    section: 'Node.js runtime',
    title: 'Where async functions pause and resume',
    description:
      'Predict the order of four log lines. Then shorten a checkout by overlapping independent requests.',
    sections: [
      ['concept', 'Before and after await'],
      ['experiment', 'Schedule two lookups'],
      ['errors', 'Handle a failed lookup'],
      ['recall', 'Check your understanding'],
    ],
  },
  {
    slug: 'learn-nodejs-streams',
    section: 'Node.js runtime',
    title: 'How streams move data in bounded steps',
    description:
      'Build a compressed export, watch a slow destination fill its buffer and learn when to stop writing.',
    sections: [
      ['concept', 'From bytes to a pipeline'],
      ['pipeline', 'Compress a file'],
      ['experiment', 'Watch backpressure'],
      ['errors', 'Handle a broken pipeline'],
      ['recall', 'Check your understanding'],
    ],
  },
  {
    slug: 'learn-nodejs-worker-threads',
    section: 'Node.js runtime',
    title: 'When to move work to a worker thread',
    description:
      'Run a CPU calculation on a second JavaScript thread. Compare the cost of moving the work with the time it frees.',
    sections: [
      ['concept', 'Pick the right kind of work'],
      ['worker', 'Run a worker'],
      ['experiment', 'Compare the timelines'],
      ['pool', 'Bound the worker pool'],
      ['recall', 'Check your understanding'],
    ],
  },
  {
    slug: 'learn-nodejs-configuration',
    section: 'Node.js configuration',
    title: 'Configure Node.js by environment and protect secrets',
    description:
      'Load local settings with dotenv, validate them at startup and keep production credentials out of source code.',
    sections: [
      ['concept', 'Separate settings from secrets'],
      ['dotenv', 'Load local settings'],
      ['validation', 'Validate before listening'],
      ['experiment', 'Test the startup rules'],
      ['secrets', 'Deploy and rotate secrets'],
      ['recall', 'Check your understanding'],
    ],
  },
] as const
