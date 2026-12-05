<script>
  let { step, number, ingredients } = $props()
</script>

<article class="card">
  <header class="card-head">
    <span class="number">{number}</span>
    {#if step.minutes}
      <span class="time">about {step.minutes} min</span>
    {/if}
  </header>

  <p class="text">{step.text}</p>

  {#if step.ingredientIds.length}
    <ul class="chips" aria-label="Ingredients for this step">
      {#each step.ingredientIds as id (id)}
        {#if ingredients[id]}
          <li class="chip">{ingredients[id].amount} {ingredients[id].name}</li>
        {/if}
      {/each}
    </ul>
  {/if}
</article>

<style>
  .card {
    background: var(--surface-container);
    border-radius: 16px;
    padding: 16px;
    display: grid;
    gap: 10px;
    min-width: 0;
  }

  .card-head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
  }

  .number {
    display: inline-grid;
    place-items: center;
    width: 28px;
    height: 28px;
    border-radius: 50%;
    background: var(--primary-container);
    color: var(--on-primary-container);
    font-size: 0.85rem;
    font-weight: 600;
  }

  .time {
    font-size: 0.85rem;
    color: var(--on-surface-variant);
    font-variant-numeric: tabular-nums;
  }

  .text {
    margin: 0;
    font-size: 1rem;
    line-height: 1.5;
    color: var(--on-surface);
    text-wrap: pretty;
  }

  .chips {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .chip {
    font-size: 0.8rem;
    padding: 4px 10px;
    border-radius: 8px;
    background: var(--surface);
    color: var(--on-surface-variant);
    border: 1px solid var(--outline-variant);
  }
</style>
