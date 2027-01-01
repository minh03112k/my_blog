/** Each strategy waits on different promises for the same ticket. */
export type Strategy = 'Sequential' | 'Promise.all' | 'Two functions'
export type Query = 'Seat' | 'Price'
type QueryState = 'Waiting' | 'Running' | 'Reply' | 'Fulfilled'
type Saved = { fn: string; promise: Query | 'Both'; line: number }
type Frame = {
  saved: readonly Saved[]
  motion: 'save' | 'resume' | 'send' | 'reply' | 'resolve' | 'queue' | undefined
  active: 'postgres' | 'loop' | 'driver' | 'jobs' | 'v8'
  title: string
  detail: string
  stack: readonly string[]
  line: number | undefined
  job: string | undefined
  status: string
  states: Record<Query, QueryState>
  time: number
  current: Query
}

export const listings = {
  Sequential: [
    'async function load() {',
    '  const a = await seat()',
    '  const b = await price()',
    '  show(a, b)',
    '}',
    'load()',
  ],
  'Promise.all': [
    'async function load() {',
    '  const [a, b] = await Promise.all([',
    '    seat(),',
    '    price()',
    '  ])',
    '  show(a, b)',
    '}',
    'load()',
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

/** Snapshot the example's JS frames and the two database connections at each pause. */
export function queryTrace(strategy: Strategy, fastSeat: boolean) {
  const separate = strategy === 'Two functions'
  const together = strategy === 'Promise.all'
  const sequential = strategy === 'Sequential'
  const first = sequential || fastSeat ? 'Seat' : 'Price'
  const second = first === 'Seat' ? 'Price' : 'Seat'
  const durations = { Seat: fastSeat ? 30 : 80, Price: fastSeat ? 80 : 30 }
  const total = sequential
    ? durations.Seat + durations.Price
    : Math.max(durations.Seat, durations.Price)
  const states: Frame['states'] = { Seat: 'Waiting', Price: 'Waiting' }
  const frames: Frame[] = []
  const saved = new Map<string, Saved>()
  const caller = ['Caller']
  const name = (q: Query) => (separate ? 'load' + q + '()' : 'load()')
  const body = (q: Query) => (q === 'Seat' ? 1 : 4)
  let current: Query = 'Seat'
  let time = 0
  let status = 'No calls yet'
  function add(
    title: string,
    detail: string,
    stack: string[],
    line?: number,
    active: Frame['active'] = 'v8',
    job?: string,
    motion?: Frame['motion'],
  ) {
    frames.push({
      saved: [...saved.values()],
      motion,
      title,
      detail,
      stack,
      line,
      active,
      job,
      time,
      current,
      status,
      states: { ...states },
    })
  }
  function enter(q: Query) {
    current = q
    const fn = name(q)
    add(
      'Call ' + fn,
      q === 'Seat'
        ? 'The script at the bottom is the caller. This line starts the function. Its definition alone does nothing.'
        : 'The caller never awaited loadSeat(), so it can call loadPrice() while Seat runs.',
      caller,
      separate ? (q === 'Seat' ? 6 : 7) : listings[strategy].length - 1,
    )
    status = q === 'Price' ? 'loadSeat() paused' : 'Inside ' + fn
    add(
      'Enter ' + fn,
      'V8 puts ' +
        fn +
        ' on top of the caller. Even an async function starts running immediately.',
      [...caller, fn],
      separate ? body(q) - 1 : 0,
    )
  }
  function start(q: Query, stack: string[], line: number) {
    current = q
    states[q] = 'Running'
    const call = q === 'Seat' ? 'seat()' : 'price()'
    add(
      'Start ' + q,
      call +
        ' starts a query and returns a pending promise.' +
        (together
          ? ' V8 evaluates the array from left to right.'
          : ' The call happens before await pauses the function.'),
      [...stack, call],
      line,
      'v8',
      undefined,
      'send',
    )
  }
  function suspend(q: Query, line: number, initial: boolean) {
    const fn = name(q)
    status =
      separate && q === 'Price' ? 'Both functions paused' : fn + ' paused'
    saved.set(fn, { fn, promise: together ? 'Both' : q, line: line + 1 })
    add(
      'Pause at await',
      'V8 saves ' +
        fn +
        '’s resume point and needed values on the heap. The awaited promise gets a handler that refers to this state.',
      initial ? caller : [],
      line,
      'v8',
      undefined,
      'save',
    )
    if (initial)
      add(
        'Back to the caller',
        fn +
          ' returns its own pending promise. ' +
          (separate && q === 'Seat'
            ? 'The caller can now run the next line.'
            : 'The script reaches the end.'),
        caller,
        separate ? (q === 'Seat' ? 6 : 7) : listings[strategy].length - 1,
      )
  }
  enter('Seat')
  start('Seat', [...caller, name('Seat')], together ? 2 : 1)
  if (together) {
    start('Price', [...caller, 'load()'], 3)
    add(
      'Combine the promises',
      'Both queries are running. Promise.all attaches a handler to each promise and returns one promise for the pair.',
      [...caller, 'load()', 'Promise.all()'],
      1,
    )
  }
  suspend('Seat', 1, true)
  if (separate) {
    enter('Price')
    start('Price', [...caller, name('Price')], 4)
    suspend('Price', 4, true)
  }
  const waiting = frames.length
  add(
    'The caller finishes',
    sequential
      ? 'Only Seat is running. Its promise keeps the resume handler reachable. The queue is empty.'
      : 'Both queries run on separate connections. V8 keeps the paused state on the heap. No resume job is queued yet.',
    [],
    undefined,
    'postgres',
  )
  function reply(q: Query, last: boolean) {
    current = q
    time = last ? total : durations[q]
    states[q] = 'Reply'
    add(
      q + ' replies',
      'The OS signals a readable socket. The libuv event loop lets Node deliver the bytes to the driver.',
      [],
      undefined,
      'loop',
      undefined,
      'reply',
    )
    states[q] = 'Fulfilled'
    const job = together ? 'Store ' + q : 'Resume ' + name(q)
    add(
      'Resolve ' + q,
      'The driver decodes the reply and fulfills the ' +
        q +
        ' promise. V8 queues its saved handler.',
      ['pg driver'],
      undefined,
      'driver',
      job,
      'resolve',
    )
    add(
      'Run microtasks next',
      'The driver has returned. The queued job can now run. ' +
        (together
          ? 'It will fill one result slot.'
          : 'It holds a reference to the saved state for ' + name(q) + '.'),
      [],
      undefined,
      'jobs',
      job,
      'queue',
    )
    if (together) {
      status = last
        ? '[ Seat, Price ]'
        : q === 'Seat'
          ? '[ Seat, … ]'
          : '[ …, Price ]'
      add(
        'Store ' + q + ' in slot ' + (q === 'Seat' ? '1' : '2'),
        last
          ? 'Both slots are full in input order. The combined promise fulfills and queues the continuation of load().'
          : 'This handler fills only one slot. The combined promise is still pending, so load() stays paused.',
        ['Promise.all handler'],
        undefined,
        'jobs',
        last ? 'Resume load()' : undefined,
        'resume',
      )
      if (!last) return
    }
    const fn = name(q)
    status = separate && !last ? name(second) + ' paused' : 'Running ' + fn
    saved.delete(fn)
    add(
      'Resume ' + fn,
      'The microtask restores ' +
        fn +
        ' at its await with ' +
        (together ? 'both results' : q) +
        '. The original caller has finished.',
      [fn],
      separate ? body(q) : together || !last ? 1 : 2,
      'v8',
      undefined,
      'resume',
    )
    if (sequential && !last) {
      start('Price', ['load()'], 2)
      suspend('Price', 2, false)
      return
    }
    const show = separate ? 'show' + q + '()' : 'show()'
    status = separate && !last ? q + ' displayed' : 'Both displayed'
    add(
      'Call ' + show,
      separate
        ? show +
            ' receives ' +
            q +
            '. ' +
            (last
              ? 'The page now has both results.'
              : name(second) + ' is still paused.')
        : 'The page displays Seat and Price together.',
      [fn, show],
      separate ? body(q) : together ? 5 : 3,
    )
    add(
      fn + ' finishes',
      'After ' +
        show +
        ' returns, ' +
        fn +
        ' leaves the stack. Its own promise fulfills with undefined.',
      [],
      separate ? body(q) + 1 : listings[strategy].length - 2,
    )
  }
  reply(first, false)
  const secondReply = frames.length
  reply(second, true)
  return { frames, durations, total, first, second, waiting, secondReply }
}
