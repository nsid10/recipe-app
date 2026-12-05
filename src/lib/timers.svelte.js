// Countdown timers for cook steps. Each timer is keyed by recipe and row.
// Timers store an end time, so they stay correct if the phone sleeps the tab for a while.

export function formatClock(ms) {
  const totalSeconds = Math.ceil(ms / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

function alertDone() {
  try {
    navigator.vibrate?.([200, 100, 200])
  } catch {
    // Not every device can vibrate.
  }
}

class Timers {
  items = $state({}) // key -> { endsAt: number | null, left: number, done: boolean }
  now = $state(Date.now())
  loop = null

  ensureLoop() {
    if (this.loop) return
    this.loop = setInterval(() => this.tick(), 250)
  }

  tick() {
    this.now = Date.now()
    let running = false
    for (const timer of Object.values(this.items)) {
      if (timer.endsAt === null) continue
      if (this.now >= timer.endsAt) {
        timer.endsAt = null
        timer.left = 0
        timer.done = true
        alertDone()
      } else {
        running = true
      }
    }
    if (!running) {
      clearInterval(this.loop)
      this.loop = null
    }
  }

  // status is 'idle', 'running', 'paused' or 'done'.
  info(key, minutes) {
    const timer = this.items[key]
    if (!timer) return { status: 'idle', msLeft: minutes * 60000 }
    if (timer.done) return { status: 'done', msLeft: 0 }
    if (timer.endsAt !== null) return { status: 'running', msLeft: Math.max(0, timer.endsAt - this.now) }
    return { status: 'paused', msLeft: timer.left }
  }

  toggle(key, minutes) {
    const timer = this.items[key]
    const now = Date.now()
    if (!timer) {
      const total = minutes * 60000
      this.items[key] = { endsAt: now + total, left: total, done: false }
      this.now = now
      this.ensureLoop()
    } else if (timer.done) {
      delete this.items[key]
    } else if (timer.endsAt !== null) {
      timer.left = Math.max(0, timer.endsAt - now)
      timer.endsAt = null
    } else {
      timer.endsAt = now + timer.left
      this.now = now
      this.ensureLoop()
    }
  }

  reset(key) {
    delete this.items[key]
  }
}

export const timers = new Timers()
