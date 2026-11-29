// Frames an AI drawing properly: the AI sometimes draws past the edges or off
// to one side. We lay the SVG out off-screen, measure where its shapes really
// are, and set the viewBox to that area plus a margin, keeping the 640×300
// shape of the card, so the drawing is always whole and centred.

const RATIO = 640 / 300
const cache = new Map<string, string>()

export function fitSvg(svg: string): string {
  if (typeof document === 'undefined' || !svg) return svg
  const hit = cache.get(svg)
  if (hit) return hit
  let out = svg
  try {
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml')
    const root = doc.documentElement
    if (root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) return svg
    // Safety again before it touches the page: nothing that can run or load things.
    root.querySelectorAll('script, foreignObject, iframe, object, embed, image, a').forEach((n) => n.remove())
    root.querySelectorAll('*').forEach((n) => [...n.attributes].forEach((a) => { if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name) }))

    const host = document.createElement('div')
    host.style.cssText = 'position:fixed;left:-10000px;top:0;width:640px;height:300px;visibility:hidden;pointer-events:none'
    const live = document.importNode(root, true) as unknown as SVGSVGElement
    live.setAttribute('width', '640')
    live.setAttribute('height', '300')
    host.appendChild(live)
    document.body.appendChild(host)

    // Text clean-up — the most common AI-drawing bug is text on top of text.
    // Long captions go (the lesson already says it), and when two labels
    // overlap the later one goes. Same order in the copy we measure and the
    // original we keep, so we remove by position.
    const liveTexts = [...live.querySelectorAll('text')]
    const keptTexts = [...root.querySelectorAll('text')]
    const boxes: DOMRect[] = []
    liveTexts.forEach((t, i) => {
      const words = (t.textContent || '').trim()
      const r = t.getBoundingClientRect()
      const overlaps = boxes.some((o) => {
        const w = Math.min(r.right, o.right) - Math.max(r.left, o.left)
        const h = Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top)
        return w > 0 && h > 0 && w * h > 0.12 * Math.min(r.width * r.height, o.width * o.height)
      })
      if (!words || words.length > 26 || overlaps) { t.remove(); keptTexts[i]?.remove() }
      else boxes.push(r)
    })

    const b = live.getBBox()
    host.remove()
    if (b.width > 4 && b.height > 4) {
      const pad = Math.max(b.width, b.height) * 0.07 + 6 // strokes aren't in the box
      let x = b.x - pad, y = b.y - pad, w = b.width + pad * 2, h = b.height + pad * 2
      // Never blow a small drawing up too much.
      if (w < 420) { x -= (420 - w) / 2; w = 420 }
      if (w / h > RATIO) { const nh = w / RATIO; y -= (nh - h) / 2; h = nh } else { const nw = h * RATIO; x -= (nw - w) / 2; w = nw }
      root.setAttribute('viewBox', `${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`)
      root.removeAttribute('width')
      root.removeAttribute('height')
      out = new XMLSerializer().serializeToString(root)
    }
  } catch {
    out = svg
  }
  cache.set(svg, out)
  return out
}
