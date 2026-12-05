<script>
  import { fly } from 'svelte/transition'
  import { flip } from 'svelte/animate'
  import RecipeCard from './lib/RecipeCard.svelte'
  import { recipes, stepsFor, ingredientLookup } from './lib/recipes.js'
  import { duration } from './lib/motion.js'

  let recipeId = $state(recipes[0].id)
  let phase = $state('prep')
  let pageId = $state(null)

  let recipe = $derived(recipes.find((r) => r.id === recipeId))
  let page = $derived(recipe.pages.find((p) => p.id === pageId) ?? recipe.pages[0])
  let steps = $derived(stepsFor(page, phase))
  let lookup = $derived(ingredientLookup(recipe))

  function chooseRecipe(id) {
    recipeId = id
    pageId = null
  }

  const phases = [
    { id: 'prep', label: 'Prep' },
    { id: 'cook', label: 'Cook' },
  ]
</script>

<main>
  <header class="top">
    <h1>Recipes</h1>
  </header>

  <nav class="recipes" aria-label="Recipes">
    {#each recipes as r (r.id)}
      <button
        class="pill"
        aria-pressed={r.id === recipe.id}
        onclick={() => chooseRecipe(r.id)}
      >
        {r.title}
      </button>
    {/each}
  </nav>

  <section class="recipe" aria-live="polite">
    <div class="intro">
      <h2>{recipe.title}</h2>
      <p class="meta">
        Serves {recipe.servings}{#if recipe.equipment.length} · {recipe.equipment.join(', ')}{/if}
      </p>
    </div>

    <div class="controls">
      <div class="segmented" role="group" aria-label="Phase">
        {#each phases as p (p.id)}
          <button
            class="segment"
            aria-pressed={phase === p.id}
            onclick={() => (phase = p.id)}
          >
            {p.label}
          </button>
        {/each}
      </div>

      {#if recipe.pages.length > 1}
        <div class="pages" role="group" aria-label="Pages">
          {#each recipe.pages as p (p.id)}
            <button
              class="pill small"
              aria-pressed={page.id === p.id}
              onclick={() => (pageId = p.id)}
            >
              {p.title}
            </button>
          {/each}
        </div>
      {/if}
    </div>

    {#if steps.length}
      <ol class="cards">
        {#each steps as step, i (step.id)}
          <li
            animate:flip={{ duration }}
            in:fly={{ y: 8, duration }}
            out:fly={{ y: -8, duration }}
          >
            <RecipeCard {step} number={i + 1} ingredients={lookup} />
          </li>
        {/each}
      </ol>
    {:else}
      <p class="empty">No {phase} steps in this recipe.</p>
    {/if}

    {#if recipe.notes.length}
      <aside class="notes">
        <h3>Notes</h3>
        <ul>
          {#each recipe.notes as note}
            <li>{note}</li>
          {/each}
        </ul>
      </aside>
    {/if}
  </section>
</main>

<style>
  main {
    max-width: 640px;
    margin: 0 auto;
    display: grid;
    gap: 20px;
  }

  .top h1 {
    margin: 8px 0 0;
    font-size: 1.75rem;
    font-weight: 500;
    color: var(--on-surface);
  }

  .recipes {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    padding-bottom: 4px;
    scrollbar-width: none;
  }

  .pill,
  .segment {
    font: inherit;
    border: 1px solid var(--outline);
    background: transparent;
    color: var(--on-surface-variant);
    border-radius: 999px;
    padding: 8px 16px;
    cursor: pointer;
    white-space: nowrap;
    transition:
      background-color 180ms ease,
      color 180ms ease;
  }

  .pill.small {
    padding: 6px 12px;
    font-size: 0.85rem;
  }

  .pill[aria-pressed='true'],
  .segment[aria-pressed='true'] {
    background: var(--primary-container);
    color: var(--on-primary-container);
    border-color: transparent;
  }

  .pill:focus-visible,
  .segment:focus-visible {
    outline: 2px solid var(--primary);
    outline-offset: 2px;
  }

  .recipe {
    display: grid;
    gap: 16px;
    min-width: 0;
  }

  .intro h2 {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 500;
    color: var(--on-surface);
  }

  .meta {
    margin: 4px 0 0;
    color: var(--on-surface-variant);
    font-size: 0.9rem;
  }

  .controls {
    display: grid;
    gap: 10px;
  }

  .segmented {
    display: inline-flex;
    width: fit-content;
    border: 1px solid var(--outline);
    border-radius: 999px;
    overflow: hidden;
  }

  .segment {
    border: none;
    border-radius: 0;
    padding: 8px 20px;
  }

  .segment + .segment {
    border-left: 1px solid var(--outline);
  }

  .pages {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }

  .cards {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    gap: 12px;
  }

  .empty {
    color: var(--on-surface-variant);
    padding: 24px 0;
  }

  .notes {
    background: var(--surface-container);
    border-radius: 16px;
    padding: 16px;
    color: var(--on-surface-variant);
  }

  .notes h3 {
    margin: 0 0 8px;
    font-size: 0.95rem;
    font-weight: 600;
    color: var(--on-surface);
  }

  .notes ul {
    margin: 0;
    padding-left: 18px;
    display: grid;
    gap: 6px;
  }
</style>
