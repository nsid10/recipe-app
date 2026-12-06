<script>
  import { fly } from 'svelte/transition'
  import { route } from './lib/route.svelte.js'
  import { library } from './lib/library.svelte.js'
  import { duration } from './lib/motion.js'
  import Contents from './lib/Contents.svelte'
  import RecipeScreen from './lib/RecipeScreen.svelte'
  import ThemeToggle from './lib/ThemeToggle.svelte'
  import { theme } from './lib/theme.svelte.js'

  let recipe = $derived(route.id ? library.get(route.id) : null)

  $effect(() => {
    document.documentElement.dataset.theme = theme.current
  })

  $effect(() => {
    document.title = recipe?.title ? `${recipe.title} · Recipe Book` : 'Recipe Book'
  })
</script>

<ThemeToggle />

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
