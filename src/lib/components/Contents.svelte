<script>
  import { library } from '../state/library.svelte.js'
  import { href, go } from '../state/route.svelte.js'
  import { downloadJson } from '../logic/download.js'

  function downloadAll() {
    downloadJson('recipes.json', $state.snapshot(library.list))
  }

  function newRecipe() {
    go(library.create(), 'edit')
  }
</script>

<header class="cover">
  <p class="eyebrow">Recipe book</p>
  <h1>Contents</h1>
</header>

<nav class="paper toc" aria-label="Recipes">
  <ol>
    {#each library.list as recipe, i (recipe.id)}
      <li>
        <a href={href(recipe.id)}>
          <span class="title">{recipe.title || 'Untitled'}</span>
          <span class="leader" aria-hidden="true"></span>
          <span class="page">{i + 1}</span>
        </a>
        <span class="serves">Serves {recipe.servings}</span>
      </li>
    {/each}
  </ol>
  <button class="new" onclick={newRecipe}>+ New recipe</button>
  <button class="export" onclick={downloadAll}>Download all recipes (.json)</button>
</nav>

<style>
  .cover {
    padding: 28px 4px 18px;
  }

  .eyebrow {
    margin: 0;
    font-size: 0.95rem;
    letter-spacing: 0.14em;
    font-variant-caps: all-small-caps;
    color: var(--margin);
    font-weight: 600;
  }

  h1 {
    margin: 4px 0 0;
    font-size: 2.6rem;
    font-weight: 500;
    line-height: 1.1;
    letter-spacing: -0.01em;
  }

  .toc {
    padding: 8px 20px 20px;
  }

  ol {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  li {
    padding: 14px 0 12px;
    border-bottom: 1px solid var(--rule);
  }

  a {
    display: flex;
    align-items: baseline;
    gap: 8px;
    color: var(--ink);
    text-decoration: none;
    font-size: 1.2rem;
    min-height: 32px;
  }

  a:hover .title {
    color: var(--pen);
  }

  a:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 4px;
    border-radius: 2px;
  }

  .title {
    min-width: 0;
    transition: color 160ms ease;
  }

  .leader {
    flex: 1;
    min-width: 16px;
    border-bottom: 2px dotted var(--ink-soft);
    transform: translateY(-4px);
    opacity: 0.55;
  }

  .page {
    font-variant-numeric: oldstyle-nums tabular-nums;
    color: var(--ink-soft);
  }

  .serves {
    display: block;
    margin-top: 2px;
    font-size: 0.9rem;
    font-style: italic;
    color: var(--ink-soft);
  }

  .export {
    margin: 18px 0 0 8px;
    font: inherit;
    cursor: pointer;
    color: var(--ink-soft);
    background: transparent;
    border: 1px solid var(--rule);
    border-radius: 999px;
    min-height: 44px;
    padding: 0 20px;
  }

  .export:hover {
    color: var(--pen);
    border-color: var(--pen);
  }

  .new {
    margin-top: 18px;
    font: inherit;
    cursor: pointer;
    color: var(--pen);
    background: transparent;
    border: 1px dashed var(--pen);
    border-radius: 999px;
    min-height: 44px;
    padding: 0 20px;
  }

  .export:focus-visible,
  .new:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }
</style>
