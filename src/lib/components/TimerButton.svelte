<script>
  import { timers, formatClock } from '../state/timers.svelte.js'

  let { timerKey, minutes } = $props()

  let info = $derived(timers.info(timerKey, minutes))
  let label = $derived(
    info.status === 'done'
      ? 'Done'
      : formatClock(info.msLeft),
  )
  let verb = $derived(
    { idle: 'Start', running: 'Pause', paused: 'Resume', done: 'Dismiss' }[info.status],
  )
</script>

<span class="timer" data-status={info.status}>
  <button
    class="main"
    onclick={() => timers.toggle(timerKey, minutes)}
    aria-label="{verb} timer, {label}"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {#if info.status === 'running'}
        <path d="M8 5v14M16 5v14" />
      {:else if info.status === 'done'}
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      {:else}
        <path d="M8 5.5v13l11-6.5z" />
      {/if}
    </svg>
    <span class="clock">{label}</span>
  </button>
  {#if info.status === 'paused' || info.status === 'running'}
    <button class="reset" onclick={() => timers.reset(timerKey)} aria-label="Reset timer">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4" />
      </svg>
    </button>
  {/if}
</span>

<style>
  .timer {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  button {
    font: inherit;
    cursor: pointer;
    color: var(--pen);
    background: transparent;
    border: 1px solid var(--pen);
    border-radius: 999px;
    min-height: 36px;
    padding: 0 12px 0 8px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    transition:
      background-color 160ms ease,
      color 160ms ease;
  }

  button.reset {
    padding: 0;
    width: 36px;
    justify-content: center;
    border-color: var(--rule);
    color: var(--ink-soft);
  }

  svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  [data-status='idle'] svg path:first-child,
  [data-status='paused'] svg path:first-child {
    fill: currentColor;
  }

  .clock {
    font-variant-numeric: tabular-nums lining-nums;
    font-size: 0.95rem;
    min-width: 2.6em;
    text-align: right;
  }

  [data-status='running'] .main {
    background: var(--pen);
    color: var(--paper);
  }

  [data-status='done'] .main {
    background: var(--margin);
    border-color: var(--margin);
    color: var(--paper);
  }

  button:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }
</style>
