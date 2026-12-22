// The app's own colors, tinted to match the HUD: a muted slate-violet accent,
// and every surface (page, cards, panels, menus: the sidebars, the band, the
// message box, the side pane) in the backdrop's own color, so all of it sits
// flat on the grid; borders still mark the edges.
import { makeColors } from './make-colors.js'

export const PALETTE = makeColors({
  label: 'Session twin',
  // The Files and Changes panes take their background from the code theme, not
  // from the surfaces below. The app redraws only its own Claude pair on a
  // mod's `surface-1`; any other code theme keeps its own gray.
  codeTheme: { light: 'claude-light', dark: 'claude-dark' },
  roles: { accent: '#837da9', danger: '#d0545b', success: '#5fae7a', warning: '#c9953e', pro: '#8f6fd1' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#e9e8ee',
        'surface-1': '#e9e8ee',
        'surface-2': '#e9e8ee',
        'text-primary': '#1f1c28',
        'text-secondary': '#4a4558',
        'text-muted': '#5f5a6f',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#07060a',
        'surface-1': '#07060a',
        'surface-2': '#07060a',
        'surface-3': '#07060a',
        'text-primary': '#ece9f4',
        'text-secondary': '#bdb8cc',
        'text-muted': '#9893ab',
      },
    },
  },
})
