import { PI, abs, buffer, cos, floor, length, max, min, mod, picture, pointers, scene, shader, size, smoothstep, step, time, vec2, vec3, vec4 } from 'claude-code/shader'
import type { Buffer } from 'claude-code/shader'

// All that moves over the still grid (GROUND in hud.ts, whose 48-point squares
// these are): it breathes, dark patches drift across it and hide parts of it,
// and a press on the bare background sends one ring out from where it landed,
// which lights the lines it crosses, and the squares under it for a moment.

const CELL = 48
const LIFE = 0.9
const REACH = 340

// The patches and the breathing move in slow gusts and hold still in between:
// `GUST` seconds of every `EVERY`, each worth `WORTH` seconds of drift. The app
// works on every frame of a moving background, whatever it draws, and sleeps
// once nothing in it has changed for three seconds; a press wakes it.
const EVERY = 24
const GUST = 5
const WORTH = 10

// Where a patch is, as a share of the window; how wide; how far it drifts, in
// points; and the seconds it takes one way.
const FOG = [
  [0.12, 0.18, 0.26, 260, 140, 37],
  [0.62, 0.1, 0.22, -220, 180, 29],
  [0.88, 0.55, 0.28, -300, -120, 43],
  [0.4, 0.62, 0.24, 240, -200, 33],
  [0.08, 0.88, 0.22, 200, -160, 41],
  [0.7, 0.92, 0.26, -180, -220, 31],
] as const

// Where and when the last few presses landed: x, y, the second, and 1 once
// there was one. A press is written down on its first frame and never again,
// since the app moves a held one along with the mouse. One over any part of the
// app is left out.
const KEPT = 6
const pressed: Buffer = buffer({ size: [KEPT, 1], float: 32, filter: 'nearest' }, p => {
  let isNew = 0
  let at = vec2(0, 0)
  for (const t of pointers) {
    const isLanding = t.down > 0.5 && t.age <= 0 && t.over < 0.5
    at = isLanding ? t.at : at
    isNew = isLanding ? 1 : isNew
  }
  const i = p.cell.x
  const older = pressed.at(vec2(max(0, i - 1), 0))
  return isNew > 0.5 ? (i < 0.5 ? vec4(at, time, 1) : older) : pressed.at(vec2(i, 0))
})

// Each press's ring as it is on this frame: where, how wide, and how strong,
// which is 0 once it is over. Worked out here, once, and not for every pixel.
const rings: Buffer = buffer({ size: [KEPT, 1], float: 32, filter: 'nearest' }, p => {
  const press = pressed.at(vec2(p.cell.x, 0))
  const age = time - press.z
  const k = min(1, max(0, age) / LIFE)
  const isOn = press.w > 0.5 && age >= 0 && age < LIFE
  return vec4(press.xy, 6 + REACH * (1 - (1 - k) * (1 - k)), isOn ? 1 - k : 0)
})

// The color of the bare background, and how much of the grid shows: it
// breathes, and the patches hide parts of it. All of it is soft, so it is worked
// out for one point in sixteen each way and stretched, which costs next to
// nothing.
const shown: Buffer = buffer({ scale: 0.0625, float: 16, filter: 'linear' }, p => {
  const x = p.point.x
  const y = size.y - p.point.y
  const since = mod(time, EVERY)
  const drift = (floor(time / EVERY) + smoothstep(0, GUST, min(since, GUST))) * WORTH
  let seen = 1 - 0.2 * (1 - cos((drift * PI) / 9))
  const across = length(size) / 1.4142
  for (const [cx, cy, r, dx, dy, s] of FOG) {
    const way = 0.5 - 0.5 * cos((drift * PI) / s)
    const from = length(vec2(vec2(x, y) - vec2(cx * size.x + dx * way, cy * size.y + dy * way))) / (r * across)
    seen *= 1 - 0.95 * smoothstep(1, 0.15, from)
  }
  // The middle of a square: its color is what hides the lines, in light and
  // dark alike.
  const bare = scene.sample(vec2(0.5 * CELL / size.x, 1 - 0.5 * CELL / size.y))
  return vec4(bare.rgb, seen)
})

const ripple = picture(p => {
  const under = shown.sample(p.uv)
  const hide = 1 - under.w
  let glow = 0
  // The newest press is the last to fade: once it is over they all are, and that is
  // nearly always, so a pixel is then two look-ups.
  if (rings.at(vec2(0, 0)).w > 0) {
    const x = p.point.x
    const y = size.y - p.point.y
    const mid = vec2((floor(x / CELL) + 0.5) * CELL, size.y - (floor(y / CELL) + 0.5) * CELL)
    const inX = mod(x, CELL)
    const inY = mod(y, CELL)
    const line = max(step(inX, 1), step(inY, 1))
    const gap = step(3, inX) * step(3, inY) * step(inX, 46) * step(inY, 46) * 0.2
    for (let i = 0; i < KEPT; i++) {
      const ring = rings.at(vec2(i, 0))
      const off = abs(length(vec2(p.point - ring.xy)) - ring.z)
      const square = smoothstep(40, 0, abs(length(vec2(mid - ring.xy)) - ring.z))
      glow = max(glow, ring.w * max(line * smoothstep(54, 0, off), max(gap * square, smoothstep(1.6, 0.4, off) * 0.5)))
    }
  }
  const a = min(1, glow)
  return vec4(vec3(0.62, 0.56, 0.92) * a + under.rgb * hide * (1 - a), a + hide * (1 - a))
})

export default shader({ fps: 30, passes: [pressed, rings, shown, ripple] })
