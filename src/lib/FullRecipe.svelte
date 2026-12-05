<script>
  // The whole recipe as written: ingredients, instructions, notes. No short-hand.
  let { recipe } = $props()

  let groups = $derived.by(() => {
    const byName = new Map()
    for (const ing of recipe.ingredients) {
      const name = ing.group ?? ''
      if (!byName.has(name)) byName.set(name, [])
      byName.get(name).push(ing)
    }
    return [...byName].map(([name, items]) => ({ name, items }))
  })

  // Consecutive instructions with the same section share one heading and keep counting.
  let runs = $derived.by(() => {
    const out = []
    recipe.instructions.forEach((step, index) => {
      const last = out[out.length - 1]
      if (last && last.section === (step.section ?? '')) {
        last.items.push(step)
      } else {
        out.push({ section: step.section ?? '', start: index + 1, items: [step] })
      }
    })
    return out
  })
</script>

<article class="paper page">
  <section>
    <h2 class="cap">Ingredients</h2>
    {#each groups as group (group.name)}
      {#if group.name}<h3>{group.name}</h3>{/if}
      <ul class="ingredients">
        {#each group.items as ing (ing.id)}
          <li>
            {#if ing.amount}<span class="amt">{ing.amount}</span>{/if}
            {ing.name}
          </li>
        {/each}
      </ul>
    {:else}
      <p class="empty">No ingredients yet.</p>
    {/each}
  </section>

  <section>
    <h2 class="cap">Instructions</h2>
    {#each runs as run (run.start)}
      {#if run.section}<h3>{run.section}</h3>{/if}
      <ol class="steps" start={run.start}>
        {#each run.items as step (step.id)}
          <li>{step.text}</li>
        {/each}
      </ol>
    {:else}
      <p class="empty">No instructions yet.</p>
    {/each}
  </section>

  {#if recipe.notes.length}
    <section>
      <h2 class="cap">Notes</h2>
      <ul class="notes">
        {#each recipe.notes as note}
          <li>{note}</li>
        {/each}
      </ul>
    </section>
  {/if}
</article>

<style>
  .page {
    display: grid;
    gap: 26px;
    padding: 22px 20px 26px;
  }

  h2 {
    margin: 0 0 10px;
    padding-bottom: 6px;
    border-bottom: 2px solid var(--margin);
  }

  h3 {
    margin: 14px 0 6px;
    font-size: 1rem;
    font-style: italic;
    font-weight: 500;
    color: var(--ink-soft);
  }

  ul,
  ol {
    margin: 0;
    padding: 0;
  }

  .ingredients {
    list-style: none;
    display: grid;
  }

  .ingredients li {
    padding: 6px 0;
    border-bottom: 1px solid var(--rule);
    line-height: 1.4;
  }

  .amt {
    font-weight: 600;
    font-variant-numeric: lining-nums tabular-nums;
    margin-right: 0.15em;
  }

  .steps {
    padding-left: 1.7em;
    display: grid;
    gap: 12px;
  }

  .steps li {
    padding-left: 0.2em;
    line-height: 1.55;
    text-wrap: pretty;
  }

  .steps li::marker {
    color: var(--margin);
    font-weight: 600;
    font-variant-numeric: lining-nums;
  }

  .notes {
    padding-left: 1.2em;
    display: grid;
    gap: 8px;
    color: var(--ink-soft);
    font-style: italic;
  }

  .empty {
    margin: 0;
    color: var(--ink-soft);
    font-style: italic;
  }
</style>
