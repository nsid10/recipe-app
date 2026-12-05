<script>
  import { fly } from 'svelte/transition'
  import { route } from './lib/route.svelte.js'
  import { library } from './lib/library.svelte.js'
  import { duration } from './lib/motion.js'
  import Contents from './lib/Contents.svelte'
  import RecipeScreen from './lib/RecipeScreen.svelte'

  let recipe = $derived(route.id ? library.get(route.id) : null)

  $effect(() => {
    document.title = recipe?.title ? `${recipe.title} · Recipe Book` : 'Recipe Book'
  })
</script>

<!-- A new recipe opens like a turned page. Edits keep the same id, so they do not replay it. -->
{#key recipe?.id ?? 'contents'}
  <div in:fly={{ x: 24, duration }}>
    {#if recipe}
      <RecipeScreen {recipe} />
    {:else}
      <Contents />
    {/if}
  </div>
{/key}
