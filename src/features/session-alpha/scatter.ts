type Box = { x: number; y: number; w: number; h: number }

const deskQuery = '(min-width:1001px) and (min-height:460px) and (pointer:fine)'
const collisionGap = 7

export function frameScatter(dialog: HTMLDialogElement) {
  if (dialog.querySelectorAll('.spa-switch-deck .spa-window').length < 2 || !window.matchMedia(deskQuery).matches) {
    delete dialog.dataset.freeScatter
    return false
  }
  const left=10, right=window.innerWidth-10
  const top=10, bottom=window.innerHeight-10
  if(right<=left || bottom<=top) return false
  dialog.style.setProperty('--spa-zone-width', right - left + 'px')
  dialog.style.setProperty('--spa-zone-height', bottom - top + 'px')
  dialog.dataset.freeScatter = 'true'
  return true
}

function collides(a: Box, b: Box) {
  return a.x < b.x + b.w + collisionGap && a.x + a.w + collisionGap > b.x
    && a.y < b.y + b.h + collisionGap && a.y + a.h + collisionGap > b.y
}

export function scatterCards(dialog: HTMLDialogElement) {
  const deck = dialog.querySelector<HTMLElement>('.spa-switch-deck')
  if (!deck || dialog.dataset.freeScatter !== 'true') return
  const cards = Array.from(deck.querySelectorAll<HTMLElement>('.spa-window'))
  // Offset coordinates are the neutral flex/grid slots, unaffected by transforms.
  const baseline = cards.map(card => ({ x: card.offsetLeft, y: card.offsetTop, w: card.offsetWidth, h: card.offsetHeight }))
  const placed = [...baseline]
  const order = cards.map((_, i) => i)
  const pad = 7
  const width = deck.clientWidth
  const height = deck.clientHeight
  const dx = Math.min(105, width * .085)
  const dy = Math.min(82, height * .22)
  const intBetween = (a: number, b: number) => Math.round(a + (b - a) * Math.random())
  for (let pass = 0; pass < 3; pass++) {
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      const item = order[i]
      order[i] = order[j]
      order[j] = item
    }
    for (const i of order) {
      const slot = baseline[i]
      const xMin = Math.max(pad, slot.x - dx)
      const xMax = Math.min(width - pad - slot.w, slot.x + dx)
      const yMin = Math.max(pad, slot.y - dy)
      const yMax = Math.min(height - pad - slot.h, slot.y + dy)
      if (xMax < xMin || yMax < yMin) continue
      for (let attempt = 0; attempt < 36; attempt++) {
        const next = { ...slot, x: intBetween(xMin, xMax), y: intBetween(yMin, yMax) }
        if (placed.some((other, j) => i !== j && collides(next, other))) continue
        placed[i] = next
        break
      }
    }
  }
  cards.forEach((card, i) => {
    card.style.setProperty('--spa-x', placed[i].x - baseline[i].x + 'px')
    card.style.setProperty('--spa-y', placed[i].y - baseline[i].y + 'px')
  })
}
