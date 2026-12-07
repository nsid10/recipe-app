<script>
  import { fly } from 'svelte/transition'
  import { route, href } from '../state/route.svelte.js'
  import { rowsFor, ingredientLookup } from '../logic/recipes.js'
  import { duration } from '../logic/motion.js'
  import { scaleServings } from '../logic/amounts.js'
  import CardSheet from './CardSheet.svelte'
  import FullRecipe from './FullRecipe.svelte'
  import Shopping from './Shopping.svelte'
  import Editor from './Editor.svelte'
  import ModeBar from './ModeBar.svelte'

  let { recipe } = $props()

  // Cook mode scales every ingredient amount on every Prep and Cook card. Timers are not scaled.
  const SCALES = [0.5, 1, 2, 3]
  let scale = $state(1)
  let lookup = $derived(ingredientLookup(recipe))

  // Cook mode shows every page one after the other, Prep card then Cook card. No tabs.
  let cardPages = $derived(
    recipe.pages
      .map((p) => ({ page: p, prep: rowsFor(p, 'prep'), cook: rowsFor(p, 'cook') }))
      .filter((p) => p.prep.length || p.cook.length),
  )

  let details = $derived([`Serves ${recipe.servings}`, ...recipe.equipment].join(' · '))
</script>

<header class="top">
  <a class="back" href={href(null)}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5L8 12l6.5 6.5" /></svg>
    Contents
  </a>
</header>

<div class="title">
  <h1>{recipe.title || 'Untitled'}</h1>
  <p class="meta">{details}</p>
</div>

{#key route.mode}
  <div class="content" in:fly={{ y: 10, duration }}>
    {#if route.mode === 'view'}
      <FullRecipe {recipe} />
    {:else if route.mode === 'cook'}
      {#if cardPages.length}
        <div class="scale" role="group" aria-label="Servings">
          <span class="scale-label">Makes {scaleServings(recipe.servings, scale)}</span>
          {#each SCALES as option (option)}
            <button aria-pressed={scale === option} onclick={() => (scale = option)}>
              {option === 0.5 ? '½' : option}×
            </button>
          {/each}
        </div>
      {/if}
      <div class="stack">
        {#each cardPages as group (group.page.id)}
          {#if recipe.pages.length > 1}<h2 class="page-title cap">{group.page.title || 'Untitled'}</h2>{/if}
          {#if group.prep.length}
            <CardSheet title="Prep" cardId="{group.page.id}:prep" rows={group.prep} {lookup} recipeId={recipe.id} {scale} />
          {/if}
          {#if group.cook.length}
            <CardSheet title="Cook" cardId="{group.page.id}:cook" rows={group.cook} {lookup} recipeId={recipe.id} {scale} />
          {/if}
        {:else}
          <p class="empty">No card steps yet. Add them in Edit.</p>
        {/each}
      </div>
    {:else if route.mode === 'shop'}
      <Shopping {recipe} />
    {:else if route.mode === 'edit'}
      <Editor {recipe} />
    {/if}
  </div>
{/key}

<ModeBar recipeId={recipe.id} />

<style>
  .top {
    display: flex;
    padding-top: 4px;
  }

  .back {
    display: inline-flex;
    align-items: center;
    gap: 2px;
    min-height: 44px;
    margin-left: -8px;
    padding: 0 8px;
    color: var(--ink-soft);
    text-decoration: none;
    letter-spacing: 0.08em;
    font-variant-caps: all-small-caps;
    font-size: 1.05rem;
  }

  .back:hover {
    color: var(--pen);
  }

  .back svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .title {
    padding: 4px 2px 14px;
  }

  h1 {
    margin: 0;
    font-size: 2.2rem;
    font-weight: 500;
    line-height: 1.12;
    letter-spacing: -0.01em;
    text-wrap: balance;
  }

  .meta {
    margin: 6px 0 0;
    color: var(--ink-soft);
    font-style: italic;
    font-variant-numeric: oldstyle-nums proportional-nums;
  }

  .stack {
    display: grid;
    gap: 20px;
  }

  .scale {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin-bottom: 14px;
  }

  .scale-label {
    margin-right: auto;
    color: var(--ink-soft);
    font-style: italic;
    font-variant-numeric: oldstyle-nums proportional-nums;
  }

  .scale button {
    font: inherit;
    cursor: pointer;
    color: var(--ink-soft);
    background: transparent;
    border: 1px solid var(--ink-soft);
    border-radius: 999px;
    min-height: 40px;
    min-width: 52px;
    padding: 0 14px;
    transition:
      background-color 160ms ease,
      color 160ms ease;
  }

  .scale button[aria-pressed='true'] {
    background: var(--pen);
    border-color: var(--pen);
    color: var(--paper);
  }

  .scale button:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }

  .page-title {
    margin: 10px 2px 0;
    font-size: 1rem;
    color: var(--ink-soft);
  }

  .empty {
    margin: 8px 2px;
    color: var(--ink-soft);
    font-style: italic;
  }
</style>
