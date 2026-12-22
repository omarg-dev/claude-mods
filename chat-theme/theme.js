// Puts the grid behind the page and lets it show through. It only looks at the
// sizes and backgrounds of the page's boxes: it reads no text and sends nothing.
(() => {
  const root = document.documentElement
  const CLEAR = 'data-ven-clear'
  // Claude Code on the web has the session-twin mod for this.
  const isOurs = () => !/^\/code(\/|$)/.test(location.pathname)
  const mark = () => (isOurs() ? root.setAttribute('data-ven', '') : root.removeAttribute('data-ven'))
  mark()

  const bg = document.createElement('div')
  bg.id = 'ven-bg'
  bg.setAttribute('aria-hidden', 'true')
  bg.innerHTML = '<div class="sky"><div class="grid"><i class="h"></i><i class="v"></i></div><b></b><b></b><b></b></div>'

  // The large plain boxes that make up the page (its frame, the sidebar, the
  // scrolling chat) are painted in one flat color, which would hide the grid.
  // Whatever floats over something else keeps its own, and so does a long
  // message or code block: inside what scrolls, only the page's color goes.
  const FLOATS = '[role="dialog"],[role="menu"],[role="listbox"],[role="tooltip"],[popover],iframe,dialog'
  const PAGE = ['rgb(7, 6, 10)', 'rgb(233, 232, 238)']
  function clear() {
    if (!document.body || !isOurs()) return
    const tall = innerHeight * 0.7
    const walk = (el, depth, isInside) => {
      for (const child of el.children) {
        if (depth > 24 || child === bg || child.matches(FLOATS)) continue
        // A box with no box of its own (display: contents) has no size.
        const style = getComputedStyle(child)
        let isScroller = false
        if (style.display !== 'contents') {
          if (child.offsetHeight < tall || child.offsetWidth < 40) continue
          const how = style.position
          isScroller = /auto|scroll/.test(style.overflowY)
          if (how === 'fixed' || how === 'absolute' && child.offsetWidth < innerWidth * 0.5) continue
          if (!child.hasAttribute(CLEAR) && (!isInside || PAGE.includes(style.backgroundColor))) child.setAttribute(CLEAR, '')
        }
        walk(child, depth + 1, isInside || isScroller)
      }
    }
    walk(document.body, 0, false)
  }

  // Three dark patches drift over the grid. They move by a pixel or so a few
  // times a second, and not at all in a hidden tab: a smooth animation would
  // have the browser redraw the window on every frame of the screen.
  const FOG = [[8, 12, 260, 140, 37], [62, 6, -220, 180, 29], [52, 58, -240, -160, 43]]
  const still = matchMedia('(prefers-reduced-motion: reduce)')
  function drift() {
    if (document.hidden || !root.hasAttribute('data-ven')) return
    const t = still.matches ? 0 : performance.now() / 1000
    bg.querySelectorAll('b').forEach((patch, i) => {
      const [x, y, dx, dy, s] = FOG[i]
      const way = 0.5 - 0.5 * Math.cos((t * Math.PI) / s)
      patch.style.transform = `translate3d(calc(${x}vw + ${(dx * way).toFixed(1)}px), calc(${y}vh + ${(dy * way).toFixed(1)}px), 0)`
    })
  }

  let timer = 0
  const soon = () => { if (!timer) timer = setTimeout(() => { timer = 0; clear() }, 250) }
  function start() {
    root.append(bg)
    clear()
    drift()
    setInterval(drift, 150)
    addEventListener('resize', soon)
    // The page swaps its large boxes when another chat opens. Replies being
    // written change it many times a second: those are looked at together.
    new MutationObserver(soon).observe(document.body, { childList: true, subtree: true })
    let at = location.pathname
    setInterval(() => { if (location.pathname !== at) { at = location.pathname; mark(); soon() } }, 500)
  }
  if (document.body) start()
  else addEventListener('DOMContentLoaded', start, { once: true })
})()
