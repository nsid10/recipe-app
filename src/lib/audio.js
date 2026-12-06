// A short chime for finished timers, made with the Web Audio API so no sound file is needed.
// Browsers only allow sound after a tap, so unlockAudio() is called from the buttons that start timers.
let context = null

export function unlockAudio() {
  try {
    context ??= new (window.AudioContext || window.webkitAudioContext)()
    if (context.state === 'suspended') context.resume()
  } catch {
    // No audio on this device; timers still vibrate and show Done.
  }
}

// Three rising notes, about a second long.
export function playChime() {
  if (!context) return
  try {
    if (context.state === 'suspended') context.resume()
    const start = context.currentTime + 0.02
    ;[880, 1175, 1568].forEach((hz, i) => {
      const at = start + i * 0.24
      const osc = context.createOscillator()
      const gain = context.createGain()
      osc.type = 'sine'
      osc.frequency.value = hz
      gain.gain.setValueAtTime(0.0001, at)
      gain.gain.exponentialRampToValueAtTime(0.35, at + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45)
      osc.connect(gain).connect(context.destination)
      osc.start(at)
      osc.stop(at + 0.5)
    })
  } catch {
    // Ignore: a failed chime must not break the timer.
  }
}
