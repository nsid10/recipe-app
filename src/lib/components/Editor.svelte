<script>
  import { untrack } from 'svelte'
  import { library } from '../state/library.svelte.js'
  import { newId, allIngredients } from '../logic/recipes.js'
  import { syncRows, runsOf, mergeWithNext, splitLast, cookStepsWithoutTime, hasTime, PHASES } from '../logic/cards.js'
  import { go } from '../state/route.svelte.js'
  import { normalizeAmount } from '../logic/units.js'
  import { downloadJson } from '../logic/download.js'

  let { recipe } = $props()

  // Edit a private copy. Every change is saved to this device as it is made.
  let draft = $state(untrack(() => structuredClone($state.snapshot(recipe))))
  let equipmentText = $state(untrack(() => recipe.equipment.join(', ')))
  let confirming = $state(false)
  let confirmingPage = $state(null)

  let ready = false
  $effect(() => {
    const snapshot = $state.snapshot(draft)
    if (!ready) {
      ready = true // the first run only reads the recipe; nothing has changed yet
      return
    }
    untrack(() => library.save(snapshot))
  })

  let isSample = $derived(library.isSample(recipe.id))
  let everyIngredient = $derived(allIngredients(draft))
  let multiPage = $derived(draft.pages.length > 1)
  let missingTimes = $derived(cookStepsWithoutTime(draft).length)
  const PHASE_NAMES = { prep: 'Prep', cook: 'Cook' }

  function move(list, index, step) {
    const target = index + step
    if (target < 0 || target >= list.length) return
    ;[list[index], list[target]] = [list[target], list[index]]
  }

  // Card steps that come from the ingredient tables are rebuilt after every ingredient change.
  // A change to the table itself (adding, removing, moving, merging) also drops a custom step order.
  function resync(reset = false) {
    for (const p of draft.pages) p.rows = syncRows(p, reset)
  }

  // For each phase, the merged cells of a page: Map of ingredient index -> number of rows it spans.
  function spans(page) {
    return Object.fromEntries(
      PHASES.map((phase) => [phase, new Map(runsOf(page.ingredients, phase).map((r) => [r.start, r.length]))]),
    )
  }

  function merge(page, index, phase) {
    mergeWithNext(page.ingredients, index, phase)
    resync(true)
  }

  function split(page, index, phase) {
    splitLast(page.ingredients, index, phase)
    resync(true)
  }

  function setEquipment(event) {
    equipmentText = event.currentTarget.value
    draft.equipment = equipmentText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  }

  function addIngredient(page) {
    page.ingredients.push({ id: newId('ing'), amount: '', name: '', prep: '', cook: '' })
    resync(true)
  }

  function setAction(ing, phase, event) {
    ing[phase] = event.currentTarget.value
    resync()
  }

  function dropIngredientIds(ids) {
    for (const p of draft.pages) {
      for (const row of p.rows) row.ingredientIds = row.ingredientIds.filter((x) => !ids.includes(x))
    }
  }

  function removeIngredient(page, id) {
    const i = page.ingredients.findIndex((ing) => ing.id === id)
    // If the removed ingredient held a merged cell, the next row takes over its action.
    const below = page.ingredients[i + 1]
    if (i >= 0 && below) {
      for (const phase of PHASES) {
        const join = phase + 'Join'
        if (!page.ingredients[i][join] && below[join]) {
          below[phase] = page.ingredients[i][phase]
          below[join] = false
        }
      }
    }
    page.ingredients = page.ingredients.filter((ing) => ing.id !== id)
    dropIngredientIds([id])
    resync(true)
  }

  function moveIngredient(page, index, step) {
    move(page.ingredients, index, step)
    resync(true)
  }

  function addPage() {
    draft.pages.push({ id: newId('page'), title: 'New page', ingredients: [], rows: [] })
  }

  function removePage(page) {
    if (draft.pages.length < 2) return
    if (confirmingPage !== page.id) {
      confirmingPage = page.id
      return
    }
    confirmingPage = null
    const ids = page.ingredients.map((ing) => ing.id)
    draft.pages = draft.pages.filter((p) => p.id !== page.id)
    dropIngredientIds(ids)
    resync(true)
  }

  // Steps added by hand. They are never rebuilt, so they can use ingredients from any page.
  function addStep(page, phase) {
    page.rows.push({ id: newId('row'), phase, ingredientIds: [], label: '', action: '', minutes: null })
  }

  function moveStep(page, row, step) {
    const same = page.rows.filter((r) => r.phase === row.phase)
    const next = same[same.findIndex((r) => r.id === row.id) + step]
    if (!next) return
    const i = page.rows.findIndex((r) => r.id === row.id)
    const j = page.rows.findIndex((r) => r.id === next.id)
    ;[page.rows[i], page.rows[j]] = [page.rows[j], page.rows[i]]
    page.customOrder = true
  }

  function removeStep(page, row) {
    page.rows = page.rows.filter((r) => r.id !== row.id)
  }

  function toggleIngredient(row, id) {
    row.ingredientIds = row.ingredientIds.includes(id)
      ? row.ingredientIds.filter((x) => x !== id)
      : [...row.ingredientIds, id]
  }

  function pickerSummary(row) {
    const names = row.ingredientIds
      .map((id) => everyIngredient.find((ing) => ing.id === id)?.name)
      .filter(Boolean)
    return names.length ? names.join(', ') : 'Choose ingredients'
  }

  function ingredientText(id) {
    const ing = everyIngredient.find((x) => x.id === id)
    return ing ? [ing.amount, ing.name].filter(Boolean).join(' ') : ''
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

  function download() {
    downloadJson(`${draft.id}.json`, $state.snapshot(draft))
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
    <p class="hint">
      One stack per page, such as a marinade and a sauce. Prep and Cook are short actions for the cards.
      Use ⤓ to merge a cell with the row below, like merging cells in a spreadsheet: merged ingredients share one
      action and become one step. ⤒ splits the last row off again.
    </p>

    {#each draft.pages as page (page.id)}
      <div class="stack">
        <div class="stack-head">
          <label class="field">
            <span>Page name</span>
            <input bind:value={page.title} />
          </label>
          <button
            class="quiet"
            class:danger={confirmingPage === page.id}
            onclick={() => removePage(page)}
            disabled={!multiPage}
          >
            {confirmingPage === page.id ? 'Tap again to remove' : 'Remove page'}
          </button>
        </div>

        <div class="scroll">
          <table class="ings">
            <thead>
              <tr>
                <th>Amount</th><th>Ingredient</th>
                <th class="prep-h">Prep</th><th class="cook-h">Cook</th>
                <th class="ctl-h"><span class="sr">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {#each page.ingredients as ing, i (ing.id)}
                {@const span = spans(page)}
                <tr>
                  <td class="narrow"><input bind:value={ing.amount} onchange={() => (ing.amount = normalizeAmount(ing.amount))} aria-label="Amount" /></td>
                  <td class="wide"><input bind:value={ing.name} aria-label="Ingredient" /></td>
                  {#each PHASES as phase (phase)}
                    {#if span[phase].has(i)}
                      <td class="act {phase}-c" rowspan={span[phase].get(i)}>
                        <div class="cell">
                          <input
                            value={ing[phase] ?? ''}
                            oninput={(e) => setAction(ing, phase, e)}
                            aria-label="{PHASE_NAMES[phase]} action"
                          />
                          <button
                            class="join"
                            onclick={() => merge(page, i, phase)}
                            disabled={i + span[phase].get(i) >= page.ingredients.length}
                            title="Merge with the row below"
                            aria-label="Merge {PHASE_NAMES[phase]} with the row below"
                          >⤓</button>
                          {#if span[phase].get(i) > 1}
                            <button
                              class="join"
                              onclick={() => split(page, i, phase)}
                              title="Split off the last row"
                              aria-label="Split the last row off this {PHASE_NAMES[phase]} cell"
                            >⤒</button>
                          {/if}
                        </div>
                      </td>
                    {/if}
                  {/each}
                  <td class="ctl">
                    <button onclick={() => moveIngredient(page, i, -1)} aria-label="Move up">↑</button>
                    <button onclick={() => moveIngredient(page, i, 1)} aria-label="Move down">↓</button>
                    <button onclick={() => removeIngredient(page, ing.id)} aria-label="Delete ingredient">×</button>
                  </td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <button class="add" onclick={() => addIngredient(page)}>+ Add ingredient</button>
      </div>
    {/each}

    <button class="add" onclick={addPage}>+ Add page</button>
  </section>

  <section class="paper block">
    <h2 class="cap">Card steps</h2>
    <p class="hint">
      Built from the Prep and Cook actions above, page after page. Every Cook step needs a time, which becomes its
      timer (enter 0 if a step needs none); a Prep time is optional. Put ** around words to make them bold, and use
      the B button to highlight a whole step. Reorder with the arrows. Changing the ingredient table puts steps back in its
      order. Steps you add yourself can use any ingredient, or none.
    </p>
    {#if missingTimes}
      <p class="warn" role="alert">
        {missingTimes} Cook {missingTimes === 1 ? 'step needs' : 'steps need'} a time before the Cook card is complete.
      </p>
    {/if}

    <div class="scroll">
      <table class="steps">
        <colgroup><col class="c-ing" /><col /><col class="c-min" /><col class="c-ctl" /></colgroup>
        <thead>
          <tr>
            <th>Ingredients</th><th>Step</th><th>Minutes</th>
            <th class="ctl-h"><span class="sr">Actions</span></th>
          </tr>
        </thead>
        {#each draft.pages as page (page.id)}
          <tbody>
            {#if multiPage}
              <tr class="page-band"><th colspan="4">{page.title || 'Untitled'}</th></tr>
            {/if}
            {#each PHASES as phase (phase)}
              <tr class="phase-band {phase}">
                <th colspan="4">
                  {PHASE_NAMES[phase]}
                  <span class="band-note">{phase === 'cook' ? 'time required, 0 for no timer' : 'time optional'}</span>
                </th>
              </tr>
              {#each page.rows.filter((r) => r.phase === phase) as row (row.id)}
                <tr>
                  {#if row.auto}
                    <td class="picker-cell">
                      <ul class="made">
                        {#each row.ingredientIds as id (id)}<li>{ingredientText(id)}</li>{/each}
                      </ul>
                    </td>
                    <td class="wide"><p class="made-action">{row.action}</p></td>
                  {:else}
                    <td class="picker-cell">
                      <details>
                        <summary>{pickerSummary(row)}</summary>
                        <div class="menu">
                          {#each draft.pages as from (from.id)}
                            {#if multiPage && from.ingredients.length}<strong>{from.title}</strong>{/if}
                            {#each from.ingredients as ing (ing.id)}
                              <label>
                                <input
                                  type="checkbox"
                                  checked={row.ingredientIds.includes(ing.id)}
                                  onchange={() => toggleIngredient(row, ing.id)}
                                />
                                <span>{ing.amount} {ing.name}</span>
                              </label>
                            {/each}
                          {:else}
                            <p class="hint">Add ingredients first.</p>
                          {/each}
                        </div>
                      </details>
                      {#if !row.ingredientIds.length}
                        <input class="small" bind:value={row.label} placeholder="Label, such as The sauce" aria-label="Label" />
                      {/if}
                    </td>
                    <td class="wide"><input bind:value={row.action} aria-label="Step" /></td>
                  {/if}
                  <td class="tiny">
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      inputmode="decimal"
                      bind:value={row.minutes}
                      required={phase === 'cook'}
                      class:need={phase === 'cook' && !hasTime(row)}
                      aria-label={phase === 'cook' ? 'Minutes (required)' : 'Minutes (optional)'}
                    />
                  </td>
                  <td class="ctl">
                    <button onclick={() => moveStep(page, row, -1)} aria-label="Move up">↑</button>
                    <button onclick={() => moveStep(page, row, 1)} aria-label="Move down">↓</button>
                    <button
                      class="hl"
                      class:on={row.highlight}
                      onclick={() => (row.highlight = !row.highlight)}
                      aria-pressed={!!row.highlight}
                      aria-label="Highlight this step"
                      title="Highlight this step"
                    >B</button>
                    {#if !row.auto}
                      <button onclick={() => removeStep(page, row)} aria-label="Delete step">×</button>
                    {/if}
                  </td>
                </tr>
              {/each}
              <tr class="add-row">
                <td colspan="4">
                  <button class="add" onclick={() => addStep(page, phase)}>+ {PHASE_NAMES[phase]} step</button>
                </td>
              </tr>
            {/each}
          </tbody>
        {/each}
      </table>
    </div>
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
    <button class="quiet" onclick={download}>Download recipe (.json)</button>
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
  /* The page is a 600px column. On a wide screen the editor breaks out of it, centred. */
  .editor {
    display: grid;
    gap: 18px;
    width: max(100%, min(1180px, calc(100vw - 48px)));
    position: relative;
    left: 50%;
    transform: translateX(-50%);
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

  /* One ingredient stack per page, one after the other. */
  .stack {
    display: grid;
    gap: 10px;
    padding: 12px 0 14px;
    border-top: 1px dashed var(--rule);
  }

  .stack-head {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 12px;
    align-items: end;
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

  table.ings {
    min-width: 830px;
  }

  table.steps {
    min-width: 640px;
    table-layout: fixed;
  }

  .c-ing {
    width: 40%;
  }

  .c-min {
    width: 72px;
  }

  .c-ctl {
    width: 152px;
  }

  .steps .ctl {
    width: 152px;
    min-width: 152px;
  }

  .ctl button.hl {
    font-weight: 800;
  }

  .ctl button.hl.on {
    background: var(--pen);
    border-color: var(--pen);
    color: var(--paper);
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

  /* Prep and Cook are told apart by colour, in the headings and the cells below them. */
  .prep-h,
  .phase-band.prep th {
    color: var(--pen);
    border-bottom-color: var(--pen);
  }

  .cook-h,
  .phase-band.cook th {
    color: var(--margin);
    border-bottom-color: var(--margin);
  }

  .prep-c {
    background: color-mix(in srgb, var(--pen) 7%, transparent);
  }

  .cook-c {
    background: color-mix(in srgb, var(--margin) 7%, transparent);
  }

  .phase-band th {
    font-size: 0.95rem;
    padding-top: 10px;
  }

  .phase-band.prep th {
    background: color-mix(in srgb, var(--pen) 7%, transparent);
  }

  .phase-band.cook th {
    background: color-mix(in srgb, var(--margin) 7%, transparent);
  }

  .page-band th {
    font-size: 1.05rem;
    font-variant-caps: normal;
    letter-spacing: 0;
    font-weight: 600;
    color: var(--ink);
    padding-top: 18px;
    border-bottom: 2px solid var(--ink-soft);
  }

  .band-note {
    margin-left: 8px;
    font-size: 0.8rem;
    font-style: italic;
    letter-spacing: 0;
    font-variant-caps: normal;
    font-weight: 400;
  }

  .warn {
    margin: 0;
    padding: 8px 12px;
    border: 1px solid var(--margin);
    border-radius: 6px;
    color: var(--margin);
    font-size: 0.95rem;
  }

  input.need {
    border-bottom: 2px solid var(--margin);
    background: color-mix(in srgb, var(--margin) 10%, transparent);
  }

  /* A cell merged down several rows: the text box sits at the top, the merge buttons beside it. */
  .cell {
    display: flex;
    align-items: flex-start;
    gap: 2px;
  }

  .cell input {
    flex: 1;
  }

  .join {
    flex: none;
    font: inherit;
    width: 28px;
    height: 32px;
    margin-top: 4px;
    border: 1px solid var(--rule);
    background: transparent;
    color: var(--ink-soft);
    border-radius: 6px;
    cursor: pointer;
    padding: 0;
  }

  .join:hover:not(:disabled) {
    color: var(--pen);
    border-color: var(--pen);
  }

  .join:disabled {
    opacity: 0.35;
    cursor: default;
  }

  .add-row td {
    border-bottom: none;
    padding: 6px 6px 2px;
  }

  .narrow {
    width: 14%;
    min-width: 100px;
  }

  .tiny {
    width: 72px;
    min-width: 72px;
  }

  .wide {
    width: 34%;
    min-width: 200px;
  }

  .act {
    width: 22%;
    min-width: 190px;
  }

  .ctl-h {
    width: 1%;
  }

  /* Move and delete buttons stay in view while the table scrolls sideways on a phone. */
  .ctl {
    position: sticky;
    right: 0;
    width: 116px;
    min-width: 116px;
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
    width: 34%;
  }

  /* Steps built from the ingredient tables are shown as plain text; change them above. */
  .made {
    list-style: none;
    margin: 0;
    padding: 6px 4px;
    font-size: 0.95rem;
    line-height: 1.35;
  }

  .made-action {
    margin: 0;
    padding: 8px 4px;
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

  .menu strong {
    font-size: 0.85rem;
    color: var(--ink-soft);
    font-weight: 600;
    padding-top: 4px;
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

  .add {
    color: var(--pen);
    border-color: var(--pen);
    border-style: dashed;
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
