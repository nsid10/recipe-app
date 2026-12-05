<script>
  import { route, href } from './route.svelte.js'

  let { recipeId } = $props()

  const modes = [
    { id: 'view', label: 'View', path: 'M3 5.5C5.5 4.5 8.5 4.5 12 6.5c3.5-2 6.5-2 9-1v13c-2.5-1-5.5-1-9 1-3.5-2-6.5-2-9-1zM12 6.5v13' },
    { id: 'prep', label: 'Prep', path: 'M4 7h13a3 3 0 0 1 3 3v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM16.5 12.5h.01' },
    { id: 'cook', label: 'Cook', path: 'M5 10h14v6a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3zM3 10h2M19 10h2M9 6.5c0-1.2 1-1.2 1-2.5M14 6.5c0-1.2 1-1.2 1-2.5' },
    { id: 'shop', label: 'Shop', path: 'M4 9h16l-1.5 9a2 2 0 0 1-2 1.7h-9a2 2 0 0 1-2-1.7zM9 9l3-5 3 5' },
    { id: 'edit', label: 'Edit', path: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3' },
  ]
</script>

<nav class="bar" aria-label="Mode">
  {#each modes as mode (mode.id)}
    <a
      href={href(recipeId, mode.id)}
      aria-current={route.mode === mode.id ? 'page' : undefined}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={mode.path} /></svg>
      <span>{mode.label}</span>
    </a>
  {/each}
</nav>

<style>
  .bar {
    position: fixed;
    inset: auto 0 0 0;
    z-index: 5;
    display: flex;
    justify-content: center;
    background: var(--paper);
    border-top: 2px solid var(--margin);
    box-shadow: 0 -8px 20px -16px rgba(0, 0, 0, 0.5);
    padding-bottom: env(safe-area-inset-bottom, 0px);
    padding-left: env(safe-area-inset-left, 0px);
    padding-right: env(safe-area-inset-right, 0px);
  }

  a {
    flex: 1;
    max-width: 112px;
    min-height: 58px;
    display: grid;
    justify-items: center;
    align-content: center;
    gap: 2px;
    color: var(--ink-soft);
    text-decoration: none;
    font-size: 0.85rem;
    letter-spacing: 0.08em;
    font-variant-caps: all-small-caps;
    position: relative;
    transition: color 160ms ease;
  }

  a[aria-current='page'] {
    color: var(--pen);
    font-weight: 600;
  }

  a[aria-current='page']::before {
    content: '';
    position: absolute;
    top: -2px;
    left: 22%;
    right: 22%;
    height: 2px;
    background: var(--pen);
  }

  svg {
    width: 24px;
    height: 24px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  a:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: -4px;
  }
</style>
