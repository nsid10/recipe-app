<script>
  import { consolidate } from '../logic/shopping.js'
  import { allIngredients } from '../logic/cards.js'

  let { recipe } = $props()

  const KEY = 'recipeApp.checked.v1'

  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) ?? '{}')
      return value && typeof value === 'object' ? value : {}
    } catch {
      return {}
    }
  }

  // Ticked items per recipe, kept on this device so the list survives a trip to the shop.
  let checkedByRecipe = $state(read())

  let items = $derived(consolidate(allIngredients(recipe)))
  let checked = $derived(new Set(checkedByRecipe[recipe.id] ?? []))
  let doneCount = $derived(items.filter((item) => checked.has(item.key)).length)

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify($state.snapshot(checkedByRecipe)))
    } catch {
      // Storage can be blocked; ticks still work until the page closes.
    }
  }

  function toggle(key) {
    const next = new Set(checked)
    if (next.has(key)) next.delete(key)
    else next.add(key)
    checkedByRecipe[recipe.id] = [...next]
    save()
  }

  function clearAll() {
    checkedByRecipe[recipe.id] = []
    save()
  }
</script>

<article class="paper list">
  <header class="head">
    <h2 class="cap">Shopping list</h2>
    <p class="count">{doneCount} of {items.length}</p>
  </header>

  {#if items.length}
    <ul class="items">
      {#each items as item (item.key)}
        <li>
          <label class:done={checked.has(item.key)}>
            <input type="checkbox" checked={checked.has(item.key)} onchange={() => toggle(item.key)} />
            <span class="box" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
            </span>
            <span class="text">
              {#if item.label}<span class="amt">{item.label}</span>{/if}
              {item.name}
              {#if item.breakdown.length}
                <span class="from">{item.breakdown.join(' + ')}</span>
              {/if}
            </span>
          </label>
        </li>
      {/each}
    </ul>
    {#if doneCount}
      <button class="clear" onclick={clearAll}>Clear ticks</button>
    {/if}
  {:else}
    <p class="empty">Add ingredients in Edit to build a list.</p>
  {/if}
</article>

<style>
  .list {
    padding: 18px 20px 22px;
    display: grid;
    gap: 6px;
  }

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    padding-bottom: 6px;
    border-bottom: 2px solid var(--margin);
  }

  h2 {
    margin: 0;
  }

  .count {
    margin: 0;
    color: var(--ink-soft);
    font-variant-numeric: oldstyle-nums proportional-nums;
  }

  .items {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .items li {
    border-bottom: 1px solid var(--rule);
  }

  label {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 0;
    cursor: pointer;
    line-height: 1.4;
  }

  input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .box {
    flex: none;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    border: 1.5px solid var(--ink-soft);
    border-radius: 4px;
    display: grid;
    place-items: center;
    transition:
      background-color 160ms ease,
      border-color 160ms ease;
  }

  .box svg {
    width: 16px;
    height: 16px;
    fill: none;
    stroke: var(--paper);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0;
    transition: opacity 160ms ease;
  }

  input:checked + .box {
    background: var(--pen);
    border-color: var(--pen);
  }

  input:checked + .box svg {
    opacity: 1;
  }

  input:focus-visible + .box {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }

  .text {
    min-width: 0;
    transition:
      color 160ms ease,
      opacity 160ms ease;
  }

  .done .text {
    color: var(--ink-soft);
    opacity: 0.7;
    text-decoration: line-through;
    text-decoration-color: var(--ink-soft);
  }

  .amt {
    font-weight: 600;
    font-variant-numeric: lining-nums tabular-nums;
    margin-right: 0.15em;
  }

  .from {
    display: block;
    font-size: 0.85rem;
    font-style: italic;
    color: var(--ink-soft);
  }

  .clear {
    justify-self: start;
    margin-top: 10px;
    font: inherit;
    color: var(--pen);
    background: transparent;
    border: 1px solid var(--pen);
    border-radius: 999px;
    min-height: 40px;
    padding: 0 16px;
    cursor: pointer;
  }

  .clear:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }

  .empty {
    margin: 0;
    color: var(--ink-soft);
    font-style: italic;
  }
</style>
