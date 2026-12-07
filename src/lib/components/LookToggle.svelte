<script>
  import { look } from '../state/look.svelte.js'
</script>

<button
  class="look"
  onclick={() => look.cycle()}
  aria-label="Style: {look.current.name}. Switch to {look.next.name}"
  title="Style: {look.current.name} (tap for {look.next.name})"
>
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 19l5-14 5 14M6 14h6M16 19l2.5-7 2.5 7M17 17h3" />
  </svg>
  <span>{look.current.name}</span>
</button>

<style>
  .look {
    position: fixed;
    top: max(8px, env(safe-area-inset-top, 0px));
    right: calc(max(10px, env(safe-area-inset-right, 0px)) + 48px);
    z-index: 20;
    height: 40px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 0 14px 0 10px;
    cursor: pointer;
    font: inherit;
    font-size: 0.9rem;
    letter-spacing: 0.06em;
    color: var(--ink-soft);
    background: var(--paper);
    border: 1px solid var(--edge);
    border-radius: 999px;
    transition:
      color 160ms ease,
      border-color 160ms ease;
  }

  .look:hover {
    color: var(--pen);
    border-color: var(--pen);
  }

  .look:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }

  svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
