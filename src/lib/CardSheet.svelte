<script>
  import { formatMinutes } from './recipes.js'
  import TimerButton from './TimerButton.svelte'

  // One whole card for a phase (Prep or Cook). Each step is a ruled row on the same card.
  // Ingredients sit at the upper left of a row and the action at the lower right.
  let { title, rows, lookup, recipeId, timers = false } = $props()

  let totalMinutes = $derived(rows.reduce((sum, row) => sum + (row.minutes ?? 0), 0))
</script>

<section class="sheet" aria-label="{title} card">
  <header class="head">
    <h2>{title}</h2>
    <p class="meta">
      {rows.length} {rows.length === 1 ? 'step' : 'steps'}{#if totalMinutes}&nbsp;·&nbsp;about {formatMinutes(totalMinutes)}{/if}
    </p>
  </header>

  <ol class="rows">
    {#each rows as row (row.id)}
      <li class="row">
        <div class="left">
          {#if row.ingredientIds.length}
            <ul class="ings">
              {#each row.ingredientIds as id (id)}
                {#if lookup[id]}
                  <li>
                    {#if lookup[id].amount}<span class="amt">{lookup[id].amount}</span>{/if}
                    {lookup[id].name}
                  </li>
                {/if}
              {/each}
            </ul>
          {:else if row.label}
            <p class="label">{row.label}</p>
          {/if}
        </div>
        <div class="right">
          <p class="action">{row.action}</p>
          {#if timers && row.minutes}
            <TimerButton timerKey="{recipeId}:{row.id}" minutes={row.minutes} />
          {/if}
        </div>
      </li>
    {/each}
  </ol>
</section>

<style>
  .sheet {
    background: var(--paper);
    color: var(--ink);
    border: 1px solid var(--edge);
    border-radius: 6px;
    box-shadow: var(--lift);
    overflow: hidden;
  }

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 14px 18px 10px;
    border-bottom: 2px solid var(--margin);
  }

  h2 {
    margin: 0;
    font-size: 1.05rem;
    font-weight: 600;
    letter-spacing: 0.1em;
    font-variant-caps: all-small-caps;
  }

  .meta {
    margin: 0;
    font-size: 0.9rem;
    color: var(--ink-soft);
    font-variant-numeric: oldstyle-nums proportional-nums;
  }

  .rows {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  /* Rows touch each other: no gap, only a ruled line between steps. */
  .row {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
    column-gap: 14px;
    padding: 12px 18px;
    border-top: 1px solid var(--rule);
    min-height: 68px;
  }

  .row:first-child {
    border-top: none;
  }

  .left {
    align-self: start;
    min-width: 0;
  }

  .right {
    align-self: end;
    justify-self: end;
    text-align: right;
    display: grid;
    gap: 8px;
    justify-items: end;
    min-width: 0;
  }

  .ings {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 2px;
    line-height: 1.35;
  }

  .amt {
    font-weight: 600;
    font-variant-numeric: lining-nums tabular-nums;
    margin-right: 0.15em;
  }

  .label {
    margin: 0;
    font-style: italic;
    color: var(--ink-soft);
  }

  .action {
    margin: 0;
    font-style: italic;
    color: var(--pen);
    line-height: 1.3;
    text-wrap: balance;
  }
</style>
