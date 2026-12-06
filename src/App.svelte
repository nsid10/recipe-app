<script>
  import { fly } from 'svelte/transition'
  import { route } from './lib/route.svelte.js'
  import { library } from './lib/library.svelte.js'
  import { duration } from './lib/motion.js'
  import Contents from './lib/Contents.svelte'
  import RecipeScreen from './lib/RecipeScreen.svelte'
  import ThemeToggle from './lib/ThemeToggle.svelte'
  import LookToggle from './lib/LookToggle.svelte'
  import { look } from './lib/look.svelte.js'
  import { theme } from './lib/theme.svelte.js'

  let recipe = $derived(route.id ? library.get(route.id) : null)

  $effect(() => {
    document.documentElement.dataset.theme = theme.current
  })

  // Edit always keeps the plain card look; every other screen wears the chosen style.
  $effect(() => {
    document.documentElement.dataset.look = route.mode === 'edit' && route.id ? 'card' : look.current.id
  })

  $effect(() => {
    document.title = recipe?.title ? `${recipe.title} · Recipe Book` : 'Recipe Book'
  })
</script>

{#if !(route.mode === 'edit' && route.id)}<LookToggle />{/if}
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
