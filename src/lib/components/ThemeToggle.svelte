<script>
  import { theme } from '../state/theme.svelte.js'

  let dark = $derived(theme.current === 'dark')
</script>

<button
  class="theme"
  onclick={() => theme.toggle()}
  aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
  title={dark ? 'Light theme' : 'Dark theme'}
>
  {#if dark}
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4L7 17M17 7l1.4-1.4" />
    </svg>
  {:else}
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" /></svg>
  {/if}
</button>

<style>
  .theme {
    position: fixed;
    top: max(8px, env(safe-area-inset-top, 0px));
    right: max(10px, env(safe-area-inset-right, 0px));
    z-index: 20;
    width: 40px;
    height: 40px;
    display: grid;
    place-items: center;
    padding: 0;
    cursor: pointer;
    color: var(--ink-soft);
    background: var(--paper);
    border: 1px solid var(--edge);
    border-radius: 999px;
    transition:
      color 160ms ease,
      border-color 160ms ease;
  }

  .theme:hover {
    color: var(--pen);
    border-color: var(--pen);
  }

  .theme:focus-visible {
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
