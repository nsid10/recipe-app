<script>
  import { fly } from 'svelte/transition'
  import { route } from './lib/state/route.svelte.js'
  import { library } from './lib/state/library.svelte.js'
  import { duration } from './lib/logic/motion.js'
  import Contents from './lib/components/Contents.svelte'
  import RecipeScreen from './lib/components/RecipeScreen.svelte'
  import ThemeToggle from './lib/components/ThemeToggle.svelte'
  import LookToggle from './lib/components/LookToggle.svelte'
  import { look } from './lib/state/look.svelte.js'
  import { theme } from './lib/state/theme.svelte.js'

  let recipe = $derived(route.id ? library.get(route.id) : null)

  $effect(() => {
    document.documentElement.dataset.theme = theme.current
  })

  $effect(() => {
    document.documentElement.dataset.look = look.current.id
  })

  $effect(() => {
    document.title = recipe?.title ? `${recipe.title} · Recipe Book` : 'Recipe Book'
  })
</script>

<LookToggle />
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
