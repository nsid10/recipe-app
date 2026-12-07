<script>
  import { formatMinutes } from '../logic/recipes.js'
  import { scaleAmount, boldSegments } from '../logic/amounts.js'
  import { timers } from '../state/timers.svelte.js'
  import TimerButton from './TimerButton.svelte'

  // One whole card for a phase (Prep or Cook). Each step is a ruled row on the same card.
  // Ingredients sit at the upper left of a row and the action at the lower right.
  // scale multiplies the ingredient amounts only; timer lengths never change.
  // cardId names this card, so "Start cooking" runs just its own timers.
  let { title, rows, lookup, recipeId, cardId = title, timers: showTimers = true, scale = 1 } = $props()

  let timedSteps = $derived(
    rows.filter((row) => row.minutes > 0).map((row) => ({ key: `${recipeId}:${row.id}`, minutes: row.minutes })),
  )
  let sequence = $derived(timers.sequence?.owner === cardId ? timers.sequence : null)
  let running = $derived(!!sequence && !sequence.finished)
  let totalMinutes = $derived(rows.reduce((sum, row) => sum + (row.minutes ?? 0), 0))
</script>

<section class="sheet" aria-label="{title} card">
  <header class="head">
    <h2>{title}</h2>
    <p class="meta">
      {rows.length} {rows.length === 1 ? 'step' : 'steps'}{#if totalMinutes}&nbsp;·&nbsp;about {formatMinutes(totalMinutes)}{/if}
    </p>
  </header>

  {#if showTimers && timedSteps.length}
    <div class="run">
      {#if running}
        <span class="run-text">Timer {sequence.index + 1} of {sequence.steps.length} running</span>
        <button onclick={() => timers.stopSequence()}>Stop</button>
      {:else if sequence?.finished}
        <span class="run-text">All timers finished</span>
        <button onclick={() => timers.startSequence(timedSteps, cardId)}>Start again</button>
      {:else}
        <span class="run-text">Run this card's timers one after the other</span>
        <button class="go" onclick={() => timers.startSequence(timedSteps, cardId)}>{title === 'Prep' ? 'Start prepping' : 'Start cooking'}</button>
      {/if}
    </div>
  {/if}

  <ol class="rows">
    {#each rows as row (row.id)}
      <li class="row" class:highlight={row.highlight} class:current={showTimers && sequence && timers.activeKey === `${recipeId}:${row.id}`}>
        <div class="left">
          {#if row.ingredientIds.length}
            <ul class="ings">
              {#each row.ingredientIds as id (id)}
                {#if lookup[id]}
                  <li>
                    {#if lookup[id].amount}<span class="amt">{scaleAmount(lookup[id].amount, scale)}</span>{/if}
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
          <p class="action">
            {#each boldSegments(row.action) as part}{#if part.bold}<strong>{part.text}</strong>{:else}{part.text}{/if}{/each}
          </p>
          {#if showTimers && row.minutes > 0}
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

  .run {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px 12px;
    padding: 10px 18px;
    border-bottom: 1px solid var(--rule);
    background: color-mix(in srgb, var(--pen) 7%, transparent);
  }

  .run-text {
    font-size: 0.95rem;
    color: var(--ink-soft);
  }

  .run button {
    font: inherit;
    cursor: pointer;
    min-height: 40px;
    padding: 0 18px;
    color: var(--pen);
    background: transparent;
    border: 1px solid var(--pen);
    border-radius: 999px;
  }

  .run button.go {
    background: var(--pen);
    color: var(--paper);
  }

  .run button:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }

  /* A step the sequence is waiting on. */
  .row.current {
    box-shadow: inset 4px 0 0 var(--pen);
  }

  /* A highlighted step stands out: tinted, with a bold action. */
  .row.highlight {
    background: color-mix(in srgb, var(--margin) 9%, transparent);
  }

  .row.highlight .action {
    font-weight: 700;
    font-style: normal;
    color: var(--ink);
  }

  .action strong {
    font-weight: 700;
    font-style: normal;
  }

  .action {
    margin: 0;
    font-style: italic;
    color: var(--pen);
    line-height: 1.3;
    text-wrap: balance;
  }
</style>
