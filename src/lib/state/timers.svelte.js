// Countdown timers for cook steps. Each timer is keyed by recipe and row.
// Timers store an end time, so they stay correct if the phone sleeps the tab for a while.
// A finished timer plays a chime. "Start cooking" runs the Cook timers one after the other.
import { playChime, unlockAudio } from '../logic/audio.js'

export function formatClock(ms) {
  const totalSeconds = Math.ceil(ms / 1000)
  const h = Math.floor(totalSeconds / 3600)
  const m = Math.floor((totalSeconds % 3600) / 60)
  const s = totalSeconds % 60
  const pad = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`
}

function alertDone() {
  playChime()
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
  // The timers of one card being run in order: { owner, steps: [{ key, minutes }], index, finished }, or null.
  // `owner` names the card, so only that card shows it as running.
  sequence = $state(null)
  wakeLock = null

  ensureLoop() {
    if (this.loop) return
    this.loop = setInterval(() => this.tick(), 250)
  }

  tick() {
    this.now = Date.now()
    let running = false
    for (const [key, timer] of Object.entries(this.items)) {
      if (timer.endsAt === null) continue
      if (this.now >= timer.endsAt) {
        timer.endsAt = null
        timer.left = 0
        timer.done = true
        alertDone()
        if (this.sequence && !this.sequence.finished && this.sequence.steps[this.sequence.index].key === key) {
          this.advance()
          running = true
        }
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

  // Starts the first timer; each next one starts when the one before it finishes.
  startSequence(steps, owner = '') {
    unlockAudio()
    const list = steps.filter((step) => step.minutes > 0)
    if (!list.length) return
    for (const step of list) delete this.items[step.key]
    this.sequence = { owner, steps: list, index: 0, finished: false }
    this.begin(list[0])
    this.holdScreen()
  }

  begin(step) {
    const total = step.minutes * 60000
    const now = Date.now()
    this.items[step.key] = { endsAt: now + total, left: total, done: false }
    this.now = now
    this.ensureLoop()
  }

  advance() {
    const next = this.sequence.index + 1
    if (next < this.sequence.steps.length) {
      this.sequence.index = next
      this.begin(this.sequence.steps[next])
    } else {
      this.sequence.finished = true
      this.releaseScreen()
    }
  }

  stopSequence() {
    this.sequence = null
    this.releaseScreen()
  }

  // The key of the step the sequence is waiting on, or null.
  get activeKey() {
    const seq = this.sequence
    return seq && !seq.finished ? seq.steps[seq.index].key : null
  }

  // Keeps the screen on while the sequence runs, so the chime is not missed. Not every browser can.
  async holdScreen() {
    try {
      this.wakeLock = await navigator.wakeLock?.request('screen')
    } catch {
      // Refused or unsupported: the timers still run.
    }
  }

  releaseScreen() {
    try {
      this.wakeLock?.release()
    } catch {
      // Already released.
    }
    this.wakeLock = null
  }

  toggle(key, minutes) {
    unlockAudio()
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
