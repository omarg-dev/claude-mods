// ==UserScript==
// @name         Ven chat theme
// @namespace    ven-studios
// @version      0.1.0
// @description  The session-twin look for normal Claude chats: near-black violet, faded grid, drifting dark patches.
// @match        https://claude.ai/*
// @run-at       document-start
// @inject-into  content
// @grant        GM_addStyle
// @noframes
// ==/UserScript==

// Made from theme.css and theme.js in this folder. It reads no text and sends nothing.
GM_addStyle(String.raw`/* Made from session-twin's palette (hooks/palette.ts). Colors only: the names
   on the left are claude.ai's own. */
/* dark */
html[data-ven]:not([data-mode="light"]){
  --ven-page:#07060a;--ven-line:#6e6890;--ven-none:#000;--ven-clear:#0000;--ven-blend:screen;
  background:#07060a!important;
  --bg-000:250.0 18.8% 6.3%!important;
  --bg-100:255.0 25.0% 3.1%!important;
  --bg-200:255.0 25.0% 3.1%!important;
  --bg-300:257.1 14.9% 9.2%!important;
  --bg-400:252.0 15.2% 12.9%!important;
  --bg-500:250.0 13.0% 18.0%!important;
  --text-000:256.4 33.3% 93.5%!important;
  --text-100:256.4 33.3% 93.5%!important;
  --text-200:255.0 16.4% 76.1%!important;
  --text-300:255.0 16.4% 76.1%!important;
  --text-400:252.5 12.5% 62.4%!important;
  --text-500:252.5 12.5% 62.4%!important;
  --border-100:249.0 16.1% 48.6%!important;
  --border-200:249.0 16.1% 48.6%!important;
  --border-300:249.0 16.1% 48.6%!important;
  --border-400:249.0 16.1% 48.6%!important;
  --border-500:249.0 16.1% 48.6%!important;
  --border-000:255.0 25.0% 3.1%!important;
  --accent-brand:248.2 35.2% 71.6%!important;
  --brand-000:248.2 19.3% 55.3%!important;
  --brand-100:248.2 19.3% 55.3%!important;
  --brand-200:248.2 35.2% 71.6%!important;
  --brand-900:257.1 14.9% 9.2%!important;
  --accent-000:248.2 35.2% 71.6%!important;
  --accent-100:248.2 35.2% 71.6%!important;
  --accent-200:248.2 35.2% 71.6%!important;
  --accent-900:257.1 14.9% 9.2%!important;
  --accent-main-000:248.2 35.2% 71.6%!important;
  --accent-main-100:248.2 35.2% 71.6%!important;
  --accent-main-200:248.2 35.2% 71.6%!important;
  --accent-main-900:257.1 14.9% 9.2%!important;
  --accent-secondary-000:248.2 35.2% 71.6%!important;
  --accent-secondary-100:248.2 35.2% 71.6%!important;
  --accent-secondary-200:248.2 35.2% 71.6%!important;
  --accent-secondary-900:257.1 14.9% 9.2%!important;
  --accent-pro-000:259.4 54.2% 74.3%!important;
  --accent-pro-100:259.4 54.2% 74.3%!important;
  --accent-pro-200:259.4 54.2% 74.3%!important;
  --accent-pro-900:257.1 14.9% 9.2%!important
}
html[data-ven]:not([data-mode="light"]).cds-root,html[data-ven]:not([data-mode="light"]) .cds-root{
  --cds-surface-0:#07060a!important;
  --cds-surface-1:#07060a!important;
  --cds-surface-2:#0e0d13!important;
  --cds-surface-3:#16141b!important;
  --cds-surface-panel:#07060a!important;
  --cds-surface-popover:#0e0d13!important;
  --cds-page-bg:#07060a!important;
  --cds-text-primary:#ece9f4!important;
  --cds-text-secondary:#bdb8cc!important;
  --cds-text-muted:#9893ab!important;
  --cds-fizzy-lake-color-secondary:#bdb8cc!important;
  --cds-text-disabled:#ece9f459!important;
  --cds-text-accent:#a49dd0!important;
  --cds-text-danger:#e0646b!important;
  --cds-text-success:#6fbf8b!important;
  --cds-text-warning:#d6a45a!important;
  --cds-text-pro:#b19ae1!important;
  --cds-clay:#a49dd0!important;
  --cds-clay-emphasized:#7d77a3!important;
  --cds-bg-accent:#a49dd026!important;
  --cds-bg-danger:#e0646b26!important;
  --cds-bg-success:#6fbf8b26!important;
  --cds-bg-warning:#d6a45a26!important;
  --cds-bg-pro:#b19ae126!important;
  --cds-bg-neutral:#ece9f40d!important;
  --cds-bg-neutral-hover:#ece9f417!important;
  --cds-bg-neutral-chip:#ece9f40f!important;
  --cds-bg-neutral-chip-hover:#ece9f41a!important;
  --cds-border:#6e68904d!important;
  --cds-border-strong:#6e689080!important;
  --cds-border-stronger:#6e6890cc!important;
  --cds-border-accent:#a49dd066!important;
  --cds-fill-accent:#7d77a3!important;
  --cds-fill-accent-hover:#726b94!important;
  --cds-on-accent:#000000!important;
  --cds-on-brand:#07060a!important;
  --cds-fill-primary:#ece9f4!important;
  --cds-fill-primary-hover:#bdb8cc!important;
  --cds-on-primary:#07060a!important;
  --cds-fill-secondary:#ece9f414!important;
  --cds-fill-secondary-hover:#ece9f421!important;
  --cds-fill-ghost-hover:#ece9f40f!important;
  --cds-fill-disabled:#ece9f40d!important;
  --cds-fill-control:#ece9f41a!important;
  --cds-fill-control-hover:#ece9f42e!important;
  --cds-fill-field:#ece9f40f!important;
  --cds-tooltip-bg:#16141b!important;
  --cds-tooltip-fg:#ece9f4!important;
  --cds-segmented-control-track:#ece9f40d!important;
  --cds-segmented-control-thumb:#16141b!important;
  --cds-gray-0:#fcfbff!important;
  --cds-gray-10:#f9f7ff!important;
  --cds-gray-20:#f6f4fd!important;
  --cds-gray-30:#f3f0fa!important;
  --cds-gray-40:#f0edf7!important;
  --cds-gray-50:#ece9f4!important;
  --cds-gray-60:#e9e6f1!important;
  --cds-gray-70:#e6e2ef!important;
  --cds-gray-80:#e3dfec!important;
  --cds-gray-90:#dfdce9!important;
  --cds-gray-100:#dcd9e7!important;
  --cds-gray-150:#ccc8d9!important;
  --cds-gray-200:#bdb8cc!important;
  --cds-gray-250:#b4afc4!important;
  --cds-gray-300:#aaa5bb!important;
  --cds-gray-350:#a19cb3!important;
  --cds-gray-400:#9893ab!important;
  --cds-gray-450:#837f94!important;
  --cds-gray-500:#6f6b7e!important;
  --cds-gray-550:#5c5868!important;
  --cds-gray-600:#494654!important;
  --cds-gray-650:#373440!important;
  --cds-gray-700:#26242d!important;
  --cds-gray-750:#16141b!important;
  --cds-gray-800:#07060a!important;
  --cds-gray-810:#07060a!important;
  --cds-gray-820:#07060a!important;
  --cds-gray-830:#07060a!important;
  --cds-gray-840:#07060a!important;
  --cds-gray-850:#07060a!important;
  --cds-gray-860:#07060a!important;
  --cds-gray-870:#07060a!important;
  --cds-gray-880:#07060a!important;
  --cds-gray-890:#07060a!important;
  --cds-gray-900:#07060a!important
}
html[data-ven]:not([data-mode="light"]) :is(.dframe-root,.dframe-sidebar,.dframe-card){
  --df-bg-page-hsl:255.0 25.0% 3.1%!important;--df-sidebar-bg:#07060a!important;--df-web-sidebar-bg:#07060a!important;--df-web-sidebar-bg-image:none!important;--df-surface-primary:#07060a!important;--df-hover:#ece9f40d!important;--df-selected:#ece9f417!important;--panel-hairline:#6e689059!important
}
html[data-ven]:not([data-mode="light"]) .text-\[\#D97757\]{color:#a49dd0!important}
html[data-ven]:not([data-mode="light"]) .code-block__code{background:#0e0d13!important}

/* light */
html[data-ven][data-mode="light"]{
  --ven-page:#e9e8ee;--ven-line:#8d88a4;--ven-none:#fff;--ven-clear:#fff0;--ven-blend:multiply;
  background:#e9e8ee!important;
  --bg-000:252.0 23.8% 95.9%!important;
  --bg-100:250.0 15.0% 92.2%!important;
  --bg-200:250.0 15.0% 92.2%!important;
  --bg-300:246.7 15.3% 88.4%!important;
  --bg-400:250.0 14.6% 83.9%!important;
  --bg-500:252.0 13.8% 78.6%!important;
  --text-000:255.0 17.6% 13.3%!important;
  --text-100:255.0 17.6% 13.3%!important;
  --text-200:255.8 12.1% 30.8%!important;
  --text-300:255.8 12.1% 30.8%!important;
  --text-400:254.3 10.4% 39.4%!important;
  --text-500:254.3 10.4% 39.4%!important;
  --border-100:250.0 12.5% 52.9%!important;
  --border-200:250.0 12.5% 52.9%!important;
  --border-300:250.0 12.5% 52.9%!important;
  --border-400:250.0 12.5% 52.9%!important;
  --border-500:250.0 12.5% 52.9%!important;
  --border-000:250.0 15.0% 92.2%!important;
  --accent-brand:251.7 17.6% 40.0%!important;
  --brand-000:248.2 19.3% 55.3%!important;
  --brand-100:248.2 19.3% 55.3%!important;
  --brand-200:251.7 17.6% 40.0%!important;
  --brand-900:246.7 15.3% 88.4%!important;
  --accent-000:251.7 17.6% 40.0%!important;
  --accent-100:251.7 17.6% 40.0%!important;
  --accent-200:251.7 17.6% 40.0%!important;
  --accent-900:246.7 15.3% 88.4%!important;
  --accent-main-000:251.7 17.6% 40.0%!important;
  --accent-main-100:251.7 17.6% 40.0%!important;
  --accent-main-200:251.7 17.6% 40.0%!important;
  --accent-main-900:246.7 15.3% 88.4%!important;
  --accent-secondary-000:251.7 17.6% 40.0%!important;
  --accent-secondary-100:251.7 17.6% 40.0%!important;
  --accent-secondary-200:251.7 17.6% 40.0%!important;
  --accent-secondary-900:246.7 15.3% 88.4%!important;
  --accent-pro-000:260.4 47.3% 43.9%!important;
  --accent-pro-100:260.4 47.3% 43.9%!important;
  --accent-pro-200:260.4 47.3% 43.9%!important;
  --accent-pro-900:246.7 15.3% 88.4%!important
}
html[data-ven][data-mode="light"].cds-root,html[data-ven][data-mode="light"] .cds-root{
  --cds-surface-0:#e9e8ee!important;
  --cds-surface-1:#e9e8ee!important;
  --cds-surface-2:#f3f2f7!important;
  --cds-surface-3:#dedde6!important;
  --cds-surface-panel:#e9e8ee!important;
  --cds-surface-popover:#f3f2f7!important;
  --cds-page-bg:#e9e8ee!important;
  --cds-text-primary:#1f1c28!important;
  --cds-text-secondary:#4a4558!important;
  --cds-text-muted:#5f5a6f!important;
  --cds-fizzy-lake-color-secondary:#4a4558!important;
  --cds-text-disabled:#1f1c2859!important;
  --cds-text-accent:#5b5478!important;
  --cds-text-danger:#b94a50!important;
  --cds-text-success:#2e6642!important;
  --cds-text-warning:#724f1d!important;
  --cds-text-pro:#5f3ba5!important;
  --cds-clay:#5b5478!important;
  --cds-clay-emphasized:#7d77a3!important;
  --cds-bg-accent:#5b547826!important;
  --cds-bg-danger:#b94a5026!important;
  --cds-bg-success:#2e664226!important;
  --cds-bg-warning:#724f1d26!important;
  --cds-bg-pro:#5f3ba526!important;
  --cds-bg-neutral:#1f1c280d!important;
  --cds-bg-neutral-hover:#1f1c2817!important;
  --cds-bg-neutral-chip:#1f1c280f!important;
  --cds-bg-neutral-chip-hover:#1f1c281a!important;
  --cds-border:#7d78964d!important;
  --cds-border-strong:#7d789680!important;
  --cds-border-stronger:#7d7896cc!important;
  --cds-border-accent:#5b547866!important;
  --cds-fill-accent:#7d77a3!important;
  --cds-fill-accent-hover:#726b94!important;
  --cds-on-accent:#000000!important;
  --cds-on-brand:#e9e8ee!important;
  --cds-fill-primary:#1f1c28!important;
  --cds-fill-primary-hover:#4a4558!important;
  --cds-on-primary:#e9e8ee!important;
  --cds-fill-secondary:#1f1c2814!important;
  --cds-fill-secondary-hover:#1f1c2821!important;
  --cds-fill-ghost-hover:#1f1c280f!important;
  --cds-fill-disabled:#1f1c280d!important;
  --cds-fill-control:#1f1c281a!important;
  --cds-fill-control-hover:#1f1c282e!important;
  --cds-fill-field:#1f1c280f!important;
  --cds-tooltip-bg:#1f1c28!important;
  --cds-tooltip-fg:#fcfbff!important;
  --cds-segmented-control-track:#1f1c280d!important;
  --cds-segmented-control-thumb:#dedde6!important;
  --cds-gray-0:#e9e8ee!important;
  --cds-gray-10:#e9e8ee!important;
  --cds-gray-20:#e9e8ee!important;
  --cds-gray-30:#e5e4eb!important;
  --cds-gray-40:#e1e0e7!important;
  --cds-gray-50:#dddbe3!important;
  --cds-gray-60:#d9d8e0!important;
  --cds-gray-70:#d5d4dc!important;
  --cds-gray-80:#d2d0d9!important;
  --cds-gray-90:#ceccd5!important;
  --cds-gray-100:#cac8d2!important;
  --cds-gray-150:#b7b5c1!important;
  --cds-gray-200:#a5a2b0!important;
  --cds-gray-250:#938f9f!important;
  --cds-gray-300:#817d8f!important;
  --cds-gray-350:#6f6b7e!important;
  --cds-gray-400:#5f5a6f!important;
  --cds-gray-450:#5a5569!important;
  --cds-gray-500:#544f63!important;
  --cds-gray-550:#4f4a5e!important;
  --cds-gray-600:#4a4558!important;
  --cds-gray-650:#423e50!important;
  --cds-gray-700:#3b3747!important;
  --cds-gray-750:#34303f!important;
  --cds-gray-800:#2c2937!important;
  --cds-gray-810:#2b2836!important;
  --cds-gray-820:#2a2634!important;
  --cds-gray-830:#292533!important;
  --cds-gray-840:#272431!important;
  --cds-gray-850:#26222f!important;
  --cds-gray-860:#24212e!important;
  --cds-gray-870:#23202c!important;
  --cds-gray-880:#221f2b!important;
  --cds-gray-890:#201d29!important;
  --cds-gray-900:#1f1c28!important
}
html[data-ven][data-mode="light"] :is(.dframe-root,.dframe-sidebar,.dframe-card){
  --df-bg-page-hsl:250.0 15.0% 92.2%!important;--df-sidebar-bg:#e9e8ee!important;--df-web-sidebar-bg:#e9e8ee!important;--df-web-sidebar-bg-image:none!important;--df-surface-primary:#e9e8ee!important;--df-hover:#1f1c280d!important;--df-selected:#1f1c2817!important;--panel-hairline:#7d789659!important
}
html[data-ven][data-mode="light"] .text-\[\#D97757\]{color:#5b5478!important}
html[data-ven][data-mode="light"] .code-block__code{background:#f3f2f7!important}

/* The grid, behind everything. */
html[data-ven] body,html[data-ven] [data-ven-clear]{background-color:transparent!important;background-image:none!important}
#ven-bg{display:none}
html[data-ven] #ven-bg{display:block;position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;contain:strict;isolation:isolate;background:var(--ven-page)}
/* Drawn on plain black (or white) and laid over the page's color by blending:
   there a patch hides the lines and leaves no rings in the bare background. */
#ven-bg .sky{position:absolute;inset:0;background:var(--ven-none);mix-blend-mode:var(--ven-blend)}
#ven-bg .grid{position:absolute;inset:0;opacity:.5;-webkit-mask-image:radial-gradient(85% 85% at 50% 30%,#000,rgba(0,0,0,.45) 60%,transparent);mask-image:radial-gradient(85% 85% at 50% 30%,#000,rgba(0,0,0,.45) 60%,transparent)}
#ven-bg i{position:absolute;inset:0}
#ven-bg .h{background:repeating-linear-gradient(180deg,var(--ven-line) 0 1px,transparent 1px 48px);-webkit-mask:linear-gradient(90deg,transparent 3px,#000 24px,transparent 45px) 0 0/48px 100%;mask:linear-gradient(90deg,transparent 3px,#000 24px,transparent 45px) 0 0/48px 100%}
#ven-bg .v{background:repeating-linear-gradient(90deg,var(--ven-line) 0 1px,transparent 1px 48px);-webkit-mask:linear-gradient(180deg,transparent 3px,#000 24px,transparent 45px) 0 0/100% 48px;mask:linear-gradient(180deg,transparent 3px,#000 24px,transparent 45px) 0 0/100% 48px}
#ven-bg b{position:absolute;left:0;top:0;width:44vw;height:44vw;background:radial-gradient(closest-side,var(--ven-none) 15%,var(--ven-clear));will-change:transform}
`);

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
