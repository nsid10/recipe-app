// The reading style: how every screen is dressed, Edit included. Kept on this device.
// index.html applies the saved choice before the page paints; App.svelte keeps it in step afterwards.
const KEY = 'recipeApp.look'

export const LOOKS = [
  { id: 'card', name: 'Card' }, // index cards on a desk (the original)
  { id: 'print', name: 'Print' }, // letterpress cookbook: lowercase titles, dotted leaders
  { id: 'menu', name: 'Menu' }, // fine-dining menu: centred, gold and serif
  { id: 'spec', name: 'Spec' }, // engineering instructions: monospace, ruled, numbered
]

function saved() {
  try {
    const value = localStorage.getItem(KEY)
    return LOOKS.some((l) => l.id === value) ? value : 'card'
  } catch {
    return 'card'
  }
}

class Look {
  id = $state(saved())

  get current() {
    return LOOKS.find((l) => l.id === this.id) ?? LOOKS[0]
  }

  get next() {
    return LOOKS[(LOOKS.indexOf(this.current) + 1) % LOOKS.length]
  }

  cycle() {
    this.id = this.next.id
    try {
      localStorage.setItem(KEY, this.id)
    } catch {
      // Storage can be blocked; the choice lasts until the page is closed.
    }
  }
}

export const look = new Look()
