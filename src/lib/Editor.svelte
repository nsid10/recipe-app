<script>
  import { untrack } from 'svelte'
  import { library } from './library.svelte.js'
  import { newId } from './recipes.js'
  import { go } from './route.svelte.js'

  let { recipe } = $props()

  // Edit a private copy. Every change is saved to this device as it is made.
  let draft = $state(untrack(() => structuredClone($state.snapshot(recipe))))
  let equipmentText = $state(untrack(() => recipe.equipment.join(', ')))
  let pageId = $state(untrack(() => recipe.pages[0]?.id ?? null))
  let confirming = $state(false)

  let ready = false
  $effect(() => {
    const snapshot = $state.snapshot(draft)
    if (!ready) {
      ready = true // the first run only reads the recipe; nothing has changed yet
      return
    }
    untrack(() => library.save(snapshot))
  })

  let page = $derived(draft.pages.find((p) => p.id === pageId) ?? draft.pages[0])
  let groups = $derived([...new Set(draft.ingredients.map((ing) => ing.group).filter(Boolean))])
  let isSample = $derived(library.isSample(recipe.id))

  function move(list, index, step) {
    const target = index + step
    if (target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
  }

  function setEquipment(event) {
    equipmentText = event.currentTarget.value
    draft.equipment = equipmentText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  function addIngredient() {
    draft.ingredients.push({ id: newId('ing'), amount: '', name: '', group: groups.at(-1) ?? '' })
  }

  function removeIngredient(id) {
    draft.ingredients = draft.ingredients.filter((ing) => ing.id !== id)
    for (const p of draft.pages) {
      for (const row of p.rows) row.ingredientIds = row.ingredientIds.filter((x) => x !== id)
    }
  }

  function addRow() {
    page.rows.push({
      id: newId('row'),
      phase: 'prep',
      ingredientIds: [],
      label: '',
      action: '',
      minutes: null,
    })
  }

  function toggleIngredient(row, id) {
    row.ingredientIds = row.ingredientIds.includes(id)
      ? row.ingredientIds.filter((x) => x !== id)
      : [...row.ingredientIds, id]
  }

  function pickerSummary(row) {
    const names = row.ingredientIds
      .map((id) => draft.ingredients.find((ing) => ing.id === id)?.name)
      .filter(Boolean)
    return names.length ? names.join(', ') : 'Choose ingredients'
  }

  function addPage() {
    const created = { id: newId('page'), title: 'New page', rows: [] }
    draft.pages.push(created)
    pageId = created.id
  }

  function removePage() {
    if (draft.pages.length < 2) return
    draft.pages = draft.pages.filter((p) => p.id !== page.id)
    pageId = draft.pages[0].id
  }

  function addInstruction() {
    const section = draft.instructions.at(-1)?.section ?? ''
    draft.instructions.push({ id: newId('step'), section, text: '' })
  }

  function addNote() {
    draft.notes.push('')
  }

  function removeNote(index) {
    draft.notes.splice(index, 1)
  }

  function finishReset() {
    if (!confirming) {
      confirming = true
      return
    }
    if (isSample) {
      library.reset(recipe.id)
      go(recipe.id, 'view')
    } else {
      library.remove(recipe.id)
      go(null)
    }
  }
</script>

<div class="editor">
  <section class="paper block">
    <h2 class="cap">Recipe</h2>
    <label class="field">
      <span>Title</span>
      <input bind:value={draft.title} />
    </label>
    <div class="two">
      <label class="field">
        <span>Servings</span>
        <input type="number" min="1" inputmode="numeric" bind:value={draft.servings} />
      </label>
      <label class="field">
        <span>Equipment</span>
        <input value={equipmentText} oninput={setEquipment} placeholder="Dutch Oven, Blender" />
      </label>
    </div>
  </section>

  <section class="paper block">
    <h2 class="cap">Ingredients</h2>
    <div class="scroll">
      <table>
        <thead>
          <tr><th>Amount</th><th>Name</th><th>Group</th><th class="ctl-h"><span class="sr">Actions</span></th></tr>
        </thead>
        <tbody>
          {#each draft.ingredients as ing, i (ing.id)}
            <tr>
              <td class="narrow"><input bind:value={ing.amount} aria-label="Amount" /></td>
              <td class="wide"><input bind:value={ing.name} aria-label="Name" /></td>
              <td class="mid"><input bind:value={ing.group} list="groups-{recipe.id}" aria-label="Group" /></td>
              <td class="ctl">
                <button onclick={() => move(draft.ingredients, i, -1)} aria-label="Move up">↑</button>
                <button onclick={() => move(draft.ingredients, i, 1)} aria-label="Move down">↓</button>
                <button onclick={() => removeIngredient(ing.id)} aria-label="Delete ingredient">×</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <datalist id="groups-{recipe.id}">
      {#each groups as group (group)}<option value={group}></option>{/each}
    </datalist>
    <button class="add" onclick={addIngredient}>+ Add ingredient</button>
  </section>

  <section class="paper block">
    <h2 class="cap">Card steps</h2>
    <p class="hint">Each row is one step on the Prep or Cook card. Ingredients go top left, the action bottom right.</p>

    <div class="pages" role="group" aria-label="Pages">
      {#each draft.pages as p (p.id)}
        <button class="tab" aria-pressed={p.id === page.id} onclick={() => (pageId = p.id)}>
          {p.title || 'Untitled'}
        </button>
      {/each}
      <button class="tab ghost" onclick={addPage}>+ Page</button>
    </div>

    <div class="two">
      <label class="field">
        <span>Page name</span>
        <input bind:value={page.title} />
      </label>
      <div class="field">
        <span class="sr">Remove page</span>
        <button class="quiet" onclick={removePage} disabled={draft.pages.length < 2}>Remove this page</button>
      </div>
    </div>

    <div class="scroll">
      <table class="steps">
        <thead>
          <tr>
            <th>Ingredients</th><th>Action</th><th>Card</th><th>Min</th>
            <th class="ctl-h"><span class="sr">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {#each page.rows as row, i (row.id)}
            <tr>
              <td class="picker-cell">
                <details>
                  <summary>{pickerSummary(row)}</summary>
                  <div class="menu">
                    {#each draft.ingredients as ing (ing.id)}
                      <label>
                        <input
                          type="checkbox"
                          checked={row.ingredientIds.includes(ing.id)}
                          onchange={() => toggleIngredient(row, ing.id)}
                        />
                        <span>{ing.amount} {ing.name}</span>
                      </label>
                    {:else}
                      <p class="hint">Add ingredients first.</p>
                    {/each}
                  </div>
                </details>
                {#if !row.ingredientIds.length}
                  <input class="small" bind:value={row.label} placeholder="Label, such as The sauce" aria-label="Label" />
                {/if}
              </td>
              <td class="wide"><input bind:value={row.action} aria-label="Action" /></td>
              <td class="narrow">
                <select bind:value={row.phase} aria-label="Card">
                  <option value="prep">Prep</option>
                  <option value="cook">Cook</option>
                </select>
              </td>
              <td class="tiny">
                <input type="number" min="0" step="0.5" inputmode="decimal" bind:value={row.minutes} aria-label="Minutes" />
              </td>
              <td class="ctl">
                <button onclick={() => move(page.rows, i, -1)} aria-label="Move up">↑</button>
                <button onclick={() => move(page.rows, i, 1)} aria-label="Move down">↓</button>
                <button onclick={() => page.rows.splice(i, 1)} aria-label="Delete step">×</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <button class="add" onclick={addRow}>+ Add step</button>
  </section>

  <section class="paper block">
    <h2 class="cap">Instructions</h2>
    <p class="hint">The full text, as written. Use Section to group steps under a heading such as Prep or Cook.</p>
    <div class="scroll">
      <table class="text-table">
        <thead>
          <tr><th>Section</th><th>Text</th><th class="ctl-h"><span class="sr">Actions</span></th></tr>
        </thead>
        <tbody>
          {#each draft.instructions as step, i (step.id)}
            <tr>
              <td class="narrow">
                <input bind:value={step.section} list="sections-{recipe.id}" aria-label="Section" />
              </td>
              <td class="wide"><textarea rows="3" bind:value={step.text} aria-label="Instruction"></textarea></td>
              <td class="ctl">
                <button onclick={() => move(draft.instructions, i, -1)} aria-label="Move up">↑</button>
                <button onclick={() => move(draft.instructions, i, 1)} aria-label="Move down">↓</button>
                <button onclick={() => draft.instructions.splice(i, 1)} aria-label="Delete instruction">×</button>
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <datalist id="sections-{recipe.id}">
      <option value="Prep"></option>
      <option value="Cook"></option>
    </datalist>
    <button class="add" onclick={addInstruction}>+ Add instruction</button>
  </section>

  <section class="paper block">
    <h2 class="cap">Notes</h2>
    <div class="notes">
      {#each draft.notes as _, i (i)}
        <div class="note">
          <input bind:value={draft.notes[i]} aria-label="Note" />
          <button onclick={() => removeNote(i)} aria-label="Delete note">×</button>
        </div>
      {/each}
    </div>
    <button class="add" onclick={addNote}>+ Add note</button>
  </section>

  <footer class="foot">
    <p class="hint">Changes are saved on this device.</p>
    {#if isSample}
      <button class="quiet" onclick={finishReset} disabled={!library.isEdited(recipe.id)}>
        {confirming ? 'Tap again to reset to the original' : 'Reset to original'}
      </button>
    {:else}
      <button class="quiet danger" onclick={finishReset}>
        {confirming ? 'Tap again to delete this recipe' : 'Delete recipe'}
      </button>
    {/if}
  </footer>
</div>

<style>
  .editor {
    display: grid;
    gap: 18px;
  }

  .block {
    padding: 18px 16px 20px;
    display: grid;
    gap: 12px;
    min-width: 0;
  }

  h2 {
    margin: 0;
    padding-bottom: 6px;
    border-bottom: 2px solid var(--margin);
  }

  .hint {
    margin: 0;
    font-size: 0.9rem;
    font-style: italic;
    color: var(--ink-soft);
  }

  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .two {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
    gap: 12px;
    align-items: end;
  }

  .field {
    display: grid;
    gap: 4px;
    min-width: 0;
  }

  .field > span {
    font-size: 0.85rem;
    color: var(--ink-soft);
  }

  input,
  select,
  textarea {
    font: inherit;
    color: var(--ink);
    background: transparent;
    border: none;
    border-bottom: 1px solid var(--rule);
    border-radius: 0;
    min-height: 40px;
    padding: 6px 4px;
    width: 100%;
    box-sizing: border-box;
    min-width: 0;
  }

  textarea {
    resize: vertical;
    line-height: 1.45;
    border: 1px solid var(--rule);
    border-radius: 4px;
    padding: 8px;
  }

  select {
    background: var(--paper);
  }

  input:focus-visible,
  select:focus-visible,
  textarea:focus-visible {
    outline: none;
    border-color: var(--pen);
    box-shadow: 0 1px 0 var(--pen);
  }

  input.small {
    min-height: 32px;
    font-size: 0.9rem;
    font-style: italic;
  }

  .scroll {
    overflow-x: auto;
    margin: 0 -4px;
    padding: 0 4px;
  }

  table {
    border-collapse: collapse;
    width: 100%;
    min-width: 520px;
  }

  table.steps {
    min-width: 640px;
  }

  table.text-table {
    min-width: 480px;
  }

  th {
    text-align: left;
    font-weight: 500;
    font-size: 0.85rem;
    letter-spacing: 0.08em;
    font-variant-caps: all-small-caps;
    color: var(--ink-soft);
    padding: 4px 6px 6px;
    border-bottom: 1px solid var(--ink-soft);
  }

  td {
    padding: 4px 6px;
    border-bottom: 1px solid var(--rule);
    vertical-align: top;
  }

  .narrow {
    width: 20%;
    min-width: 92px;
  }

  .mid {
    width: 22%;
    min-width: 130px;
  }

  .tiny {
    width: 72px;
    min-width: 72px;
  }

  .wide {
    width: 40%;
    min-width: 200px;
  }

  .ctl-h {
    width: 1%;
  }

  /* Move and delete buttons stay in view while the table scrolls sideways on a phone. */
  .ctl {
    position: sticky;
    right: 0;
    width: 108px;
    min-width: 108px;
    padding: 4px;
    white-space: nowrap;
    background: var(--paper);
    box-shadow: -8px 0 8px -8px rgba(0, 0, 0, 0.25);
  }

  .ctl button,
  .note button {
    font: inherit;
    width: 32px;
    height: 32px;
    margin: 4px 2px 0 0;
    border: 1px solid var(--rule);
    background: transparent;
    color: var(--ink-soft);
    border-radius: 6px;
    cursor: pointer;
  }

  .ctl button:hover,
  .note button:hover {
    color: var(--pen);
    border-color: var(--pen);
  }

  .picker-cell {
    min-width: 200px;
  }

  details summary {
    cursor: pointer;
    min-height: 40px;
    display: flex;
    align-items: center;
    color: var(--ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    border-bottom: 1px solid var(--rule);
    padding: 0 4px;
  }

  details[open] summary {
    border-color: var(--pen);
  }

  .menu {
    display: grid;
    gap: 2px;
    padding: 6px 4px 8px;
    max-height: 220px;
    overflow-y: auto;
  }

  .menu label {
    display: flex;
    gap: 8px;
    align-items: flex-start;
    padding: 4px 0;
    cursor: pointer;
    font-size: 0.95rem;
  }

  .menu input {
    width: 18px;
    min-height: 18px;
    margin-top: 3px;
    flex: none;
  }

  .pages {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .tab,
  .add,
  .quiet {
    font: inherit;
    cursor: pointer;
    color: var(--ink-soft);
    background: transparent;
    border: 1px solid var(--rule);
    border-radius: 999px;
    min-height: 40px;
    padding: 0 16px;
    transition:
      background-color 160ms ease,
      color 160ms ease;
  }

  .tab[aria-pressed='true'] {
    background: var(--pen);
    border-color: var(--pen);
    color: var(--paper);
  }

  .tab.ghost,
  .add {
    color: var(--pen);
    border-color: var(--pen);
    border-style: dashed;
  }

  .add {
    justify-self: start;
  }

  .quiet:disabled {
    opacity: 0.45;
    cursor: default;
  }

  .danger {
    color: var(--margin);
    border-color: var(--margin);
  }

  .notes {
    display: grid;
    gap: 6px;
  }

  .note {
    display: flex;
    gap: 8px;
    align-items: center;
  }

  .foot {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
    justify-content: space-between;
    padding: 0 4px;
  }

  button:focus-visible,
  summary:focus-visible {
    outline: 2px solid var(--pen);
    outline-offset: 2px;
  }
</style>
