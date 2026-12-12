import RenderQueue from '../../src/js/views/RenderQueue'

function makeReporter() {
  return {
    shown: 0,
    hidden: 0,
    progress: [],
    show() { this.shown++ },
    hide() { this.hidden++ },
    update(p) { this.progress.push(p) }
  }
}

describe('RenderQueue', () => {
  test('runs actions one per frame in FIFO order', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)
    const log = []

    queue.start()
    queue.addAction(() => log.push('a'))
    queue.addAction(() => log.push('b'))
    queue.addAction(() => log.push('c'))

    queue.update() // frame that counts the actions
    expect(log).toEqual([])
    queue.update()
    expect(log).toEqual(['a'])
    queue.update()
    expect(log).toEqual(['a', 'b'])
    queue.update()
    expect(log).toEqual(['a', 'b', 'c'])
  })

  test('shows the reporter on start and hides it when drained', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)

    expect(reporter.shown).toBe(0)
    queue.start()
    expect(reporter.shown).toBe(1)

    queue.addAction(() => {})
    queue.addCallback(() => {}) // real usage: renderScene always queues a callback
    queue.update()
    queue.update()
    expect(reporter.hidden).toBe(0)
    queue.update() // queue empty -> callbacks -> hide
    expect(reporter.hidden).toBe(1)
  })

  test('reports monotonic progress ending at 1', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)

    queue.start()
    for (let i = 0; i < 4; i++) queue.addAction(() => {})

    queue.update() // count
    queue.update()
    queue.update()
    queue.update()
    queue.update()

    expect(reporter.progress).toEqual([0.25, 0.5, 0.75, 1])
    for (let i = 1; i < reporter.progress.length; i++) {
      expect(reporter.progress[i]).toBeGreaterThanOrEqual(reporter.progress[i - 1])
    }
  })

  test('fires callbacks only after the queue has drained', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)
    const cb = jest.fn()

    queue.start()
    queue.addAction(() => {})
    queue.addCallback(cb)

    queue.update() // count
    queue.update() // action
    expect(cb).not.toHaveBeenCalled()
    queue.update() // empty -> callback
    expect(cb).toHaveBeenCalledTimes(1)

    queue.update()
    expect(cb).toHaveBeenCalledTimes(1)
  })

  test('runs multiple callbacks and clears them afterwards', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)
    const first = jest.fn()
    const second = jest.fn()

    queue.start()
    queue.addCallback(first)
    queue.addCallback(second)

    queue.update() // count (no actions)
    queue.update() // drain -> callbacks
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)

    queue.update()
    expect(first).toHaveBeenCalledTimes(1)
    expect(second).toHaveBeenCalledTimes(1)
  })

  test('is idle before start() when nothing was queued', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)
    queue.update()
    queue.update()
    expect(reporter.shown).toBe(0)
    expect(reporter.hidden).toBe(0)
    expect(reporter.progress).toEqual([])
  })

  test('guards against a zero totalActions when computing progress', () => {
    const reporter = makeReporter()
    const queue = new RenderQueue(reporter)
    // action queued before any start(): progress must not become NaN/Infinity
    queue.addAction(() => {})
    queue.update()
    expect(reporter.progress).toEqual([0])
    expect(Number.isFinite(reporter.progress[0])).toBe(true)
  })
})
