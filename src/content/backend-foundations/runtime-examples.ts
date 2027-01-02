/** Complete Node.js 22 examples. The file extension in each caption selects the module system. */
export const examples = {
  'read-demo.mjs': `import { readFile } from 'node:fs'
import { threadId } from 'node:worker_threads'

console.log('Start read on', threadId)
readFile(new URL(import.meta.url), (error, data) => {
  if (error) throw error
  console.log('File callback on', threadId, 'bytes:', data.length)
})
console.log('Continue on', threadId)`,
  'promise.mjs': `const seats = Number(process.argv[2] ?? '2')
const lookup = new Promise(resolve => {
  console.log('executor')
  resolve(seats)
})

const booking = lookup
  .then(count => {
    if (count === 0) throw new Error('sold out')
    return 'reserved'
  })
  .catch(error => {
    if (process.argv[3] === 'rethrow') throw error
    return 'waitlist'
  })
  .finally(() => console.log('finished'))

console.log('subscribed')
try {
  console.log(await booking)
} catch (error) {
  console.log('rejected', error.message)
}`,
  'pause.mjs': `async function reserve() {
  console.log('inside')
  const id = await Promise.resolve(42)
  console.log('resumed', id)
}

console.log('before')
const done = reserve()
console.log('after call')
await done`,
  'checkout.mjs': `import { setTimeout as delay } from 'node:timers/promises'

const seats = () => delay(120, 2)
const price = () => delay(80, 35)

async function checkout(overlap) {
  if (overlap) {
    return Promise.all([seats(), price()])
  }
  const count = await seats()
  const amount = await price()
  return [count, amount]
}

for (const overlap of [false, true]) {
  const start = performance.now()
  const result = await checkout(overlap)
  const elapsed = Math.round(performance.now() - start)
  console.log(overlap, result, elapsed, 'ms')
}`,
  'compress.mjs': `import { createReadStream, createWriteStream } from 'node:fs'
import { createGzip } from 'node:zlib'
import { pipeline } from 'node:stream/promises'

const source = createReadStream('report.csv')
const target = createWriteStream('report.csv.gz', { flags: 'wx' })

try {
  await pipeline(source, createGzip(), target)
  console.log('Export complete')
} catch (error) {
  console.error('Export failed', error.code)
  process.exitCode = 1
}`,
  'report.mjs': `import { Worker, isMainThread, parentPort, workerData }
  from 'node:worker_threads'
import { once } from 'node:events'

if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url), {
    workerData: { limit: 1_000_000 },
  })
  let result
  worker.on('message', value => { result = value })
  try {
    const [code] = await once(worker, 'exit')
    if (code !== 0 || result === undefined) {
      throw new Error('Worker returned no result')
    }
    console.log('Total', result)
  } catch (error) {
    console.error('Report failed', error.message)
    process.exitCode = 1
  }
} else {
  let total = 0
  for (let i = 1; i <= workerData.limit; i++) total += i
  parentPort.postMessage(total)
}`,
  'block.mjs': `const start = performance.now()
const elapsed = () => Math.round(performance.now() - start) + ' ms'

setTimeout(() => console.log('timer ran at', elapsed()), 50)

while (performance.now() - start < 200) {
  // A long calculation keeps the main thread busy.
}
console.log('calculation done at', elapsed())`,
  'offload.mjs': `import { Worker, isMainThread, parentPort }
  from 'node:worker_threads'

const start = performance.now()
const elapsed = () => Math.round(performance.now() - start) + ' ms'

if (isMainThread) {
  const worker = new Worker(new URL(import.meta.url))
  worker.on('message', () => console.log('worker finished at', elapsed()))
  setTimeout(() => console.log('timer ran at', elapsed()), 50)
} else {
  while (performance.now() - start < 200) {
    // The same calculation keeps only this thread busy.
  }
  parentPort.postMessage('done')
}`,
  'slow-writer.mjs': `import { once } from 'node:events'
import { Writable } from 'node:stream'

const wait = process.argv[2] === 'wait'
const destination = new Writable({
  objectMode: true,
  highWaterMark: 4,
  write(row, encoding, done) {
    setTimeout(done, 5)
  },
})

let most = 0
for (let row = 1; row <= 20; row++) {
  const ready = destination.write({ row })
  most = Math.max(most, destination.writableLength)
  if (wait && !ready) await once(destination, 'drain')
}
destination.end()
await once(destination, 'finish')
console.log(
  wait ? 'waited for drain' : 'ignored the signal',
  '· most rows in memory:',
  most,
)`,
  'config.mjs': `import { z } from 'zod'

const schema = z.object({
  APP_ENV: z.enum(['development', 'test', 'staging', 'production']),
  PORT: z.string().regex(/^\\d+$/)
    .transform(Number).pipe(z.number().int().min(1).max(65535)),
  API_TOKEN: z.string().trim().min(1).transform(token => () => token),
})

const parsed = schema.safeParse(process.env)
if (!parsed.success) {
  const fields = parsed.error.issues.map(issue => issue.path[0])
  throw new Error('Invalid configuration fields: ' + fields.join(', '))
}

export const config = Object.freeze(parsed.data)
console.log('Configuration valid', config.APP_ENV, config.PORT)`,
  'demo.mjs': `import { randomUUID } from 'node:crypto'

// Disposable value for this validation exercise only.
process.env.API_TOKEN = randomUUID()
await import('./config.mjs')`,
} as const
