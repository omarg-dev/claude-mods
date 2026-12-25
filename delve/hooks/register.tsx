import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement } from 'claude-code'

import type { GiftId, Save, Show, UpgradeId } from '../types'

import {
  TIPS,
  UPGRADES,
  affordable,
  arena, frameFor,
  ascend,
  buy,
  camp,
  cost,
  effect,
  fmt,
  hurt,
  lastFloor,
  maxHp,
  migrate,
  moveFor,
  newSave,
  offline,
  openChest,
  shardsFor,
  strike,
  SHARD_WORTH,
  tipIcon,
  unleash,
  upgradeIcon,
} from './game'
import { anew, steady, stilled } from './ink'
import { LOOKS, biome, nextLook, tierOf } from './pixels'
import { HIT_GAP_MS, fileOf, gainOf, sfxFor } from './sfx'
import type { Sfx } from './sfx'
import { GIFTS, giftCost, giftEffect, giftIcon, giftsReady, giveGift, memoryShare, soulOf, toSpend, vowOf, vowsFor } from './soul'
import { stage, stageFrame } from './stage'
import { actName, boonText, cue as comeUp, finish, isPaused, progress, rumors, sceneAt, sofarOf, waiting } from './story'
import { PEOPLE } from './tale'
import type { Kind, Who } from './tale'

// Delve: an idle dungeon crawl. Every tool call Claude makes is a hit, a
// failed call is a hit taken, and a finished turn is a rest at camp. Your part
// is spending the gold.

// The width of one of a panel's columns in the desktop app, in points.
const CELL = 7.6
const PANE = 'delve'
const SAVE_KEY = 'save-1'
const game = atom({ plugin: 'delve', key: 'game' } as const, newSave(0), { shape: 'save-1' })
const isBusy = atom({ plugin: 'delve', key: 'isBusy' } as const, false)

// Counts the panel's redraws. The panel reads this and not the game itself: one
// that reads the game is drawn again on every blow, and a press that is on its way
// while the panel is swapped reaches a button that is gone.
const beat = atom({ plugin: 'delve', key: 'beat' } as const, 0)
// The fight redraws the panel at most this often, and leaves it alone for a while
// after a press, since another is likely to follow.
const FIGHT_MS = 5000
const PRESS_MS = 4000
// With Claude idle and nothing pressed for this long, the panel holds still.
const REST_MS = 60_000
// What the panel shows, as last written, and when what last happened to it.
const latest: { game: Save | null; isBusy: boolean | null } = { game: null, isBusy: null }
let drawnAt = -FIGHT_MS
let pressedAt = -PRESS_MS
let livelyAt = 0
let isWaiting = false
let isStill = false
let isPanelDrawn = false

async function redraw($: EngineInterface): Promise<void> {
  drawnAt = await $.clock.now()
  // Nobody has drawn it since the last time: it is closed.
  if (!isPanelDrawn) return
  isPanelDrawn = false
  await update($, beat, n => n + 1)
}
async function redrawSoon($: EngineInterface): Promise<void> {
  if (isWaiting || !isPanelDrawn) return
  const now = await $.clock.now()
  const wait = Math.max(drawnAt + FIGHT_MS, pressedAt + PRESS_MS) - now
  if (isWaiting) return
  if (wait <= 0) return redraw($)
  isWaiting = true
  $.clock.after(wait, () => {
    isWaiting = false
    void redrawSoon($)
  })
}

// The tip card, open until the person folds it away, and the tip it is on.
const tipAt = atom({ plugin: 'delve', key: 'tip' } as const, 0)
const TIP_MS = 20_000
const isHelpOpen = atom({ plugin: 'delve', key: 'isHelpOpen' } as const, true)
const HELP_KEY = 'help-open-1'
const hasSfx = atom({ plugin: 'delve', key: 'hasSfx' } as const, true)
const SFX_KEY = 'sfx-on-1'
// Whether the panel is asking if all of it should really go.
const isResetting = atom({ plugin: 'delve', key: 'isResetting' } as const, false)

// The scene on stage in this chat, if one is. While it plays, the panel reads
// nothing else, so the fight going on behind it never redraws it.
const show = atom({ plugin: 'delve', key: 'show' } as const, null as Show | null)
const INK: Record<Kind, 'suggestion' | 'warning' | 'success' | 'error'> = { guide: 'warning', rival: 'error', lost: 'success', keeper: 'suggestion' }
const inkOf = (who: Who) => (who in PEOPLE ? INK[PEOPLE[who as keyof typeof PEOPLE].kind] : 'suggestion')
// A scene left on stage by the version before this one is of no use to it.
const isShow = (v: Show | null): v is Show => v !== null && typeof v.key === 'string'

function isSave(v: unknown): v is Save {
  if (typeof v !== 'object' || v === null) return false
  const s = v as Partial<Save>
  return typeof s.floor === 'number' && typeof s.gold === 'number' && typeof s.up === 'object' && typeof s.monster === 'object'
}

// One dungeon for every chat on this machine. The stored save is the real one
// and this session's copy only what it draws: each change starts from the
// stored save and lands only if no other chat wrote in between, else it is
// worked out again on what that chat left. `fn` may so run more than once.
const settled = (made: Save, now: number): Save => ({ ...made, lastSeen: now, canBuy: affordable(made), scenes: waiting(made), gifts: giftsReady(made), hpMax: maxHp(made) })
async function commit($: EngineInterface, fn: (s: Save, now: number) => Save): Promise<Save> {
  const now = await $.clock.now()
  for (let attempt = 0; attempt < 8; attempt++) {
    const held = await $.store.get(SAVE_KEY, { isVersioned: true })
    const made = comeUp(fn(isSave(held.value) ? migrate(held.value) : newSave(now), now), now)
    const out = settled(made, now)
    const { isSet } = await $.store.set(SAVE_KEY, out, { ifVersion: held.version })
    if (!isSet) continue
    await update($, game, () => (latest.game = out))
    livelyAt = now
    return out
  }
  // Every try lost to another chat: this blow is dropped, no progress is.
  return read($, game)
}

// When a hit was last heard, and how many were, to go round the three of them.
let hitAt = 0
let hits = 0

// What just happened, heard. Never waited for: a clip lasts as long as it sounds.
async function hear($: EngineInterface, was: Save, is: Save, now: number): Promise<void> {
  // A scene has come up, and the game stands still: heard once.
  if (!isPaused(was) && isPaused(is) && is.story?.step !== 0) return sound($, 'story-page')
  const sfx = sfxFor(was, is)
  if (sfx === null || !(await read($, hasSfx))) return
  if (sfx === 'hit') {
    if (now - hitAt < HIT_GAP_MS) return
    hitAt = now
    hits += 1
  }
  await sound($, sfx)
}
async function sound($: EngineInterface, sfx: Sfx): Promise<void> {
  if (!(await read($, hasSfx))) return
  const twin = await $.state.get({ plugin: 'session-twin', key: 'sound' } as never).then(r => r.value as unknown, () => undefined)
  const gain = gainOf(sfx, twin)
  if (gain > 0) await $.audio.play({ asset: fileOf(sfx, hits) }, { gain })
}

// ---------- the story ----------

// Raises the curtain on the next scene that waits, or on the last one again.
async function perform($: EngineInterface, isReplay = false): Promise<void> {
  const s = await commit($, cur => cur)
  const story = s.story
  const of = isReplay ? story?.last : story?.due
  if (story === undefined || of === null || of === undefined) return
  const at = await $.clock.now()
  const picks = isReplay ? (story.last?.picks ?? 0) : story.picks.length
  await update($, show, () => ({ story, ascensions: s.ascensions, up: s.up, ...(s.soul === undefined ? {} : { soul: s.soul }), key: of.key, floor: of.floor, picks, shot: 0, at, isReplay }))
  void cue($).catch(() => undefined)
}
const sceneOn = (act: Show) => sceneAt(act, act.key, act.floor, act.picks)
async function cue($: EngineInterface): Promise<void> {
  const act = await read($, show)
  if (!isShow(act)) return
  await sound($, `story-${sceneOn(act)?.shots[act.shot]?.cue ?? 'page'}`)
}
// On to the next shot, or, after the last, back to the dungeon.
async function turnPage($: EngineInterface): Promise<void> {
  const act = await read($, show)
  if (!isShow(act)) return
  const scene = sceneOn(act)
  if (scene !== null && act.shot < scene.shots.length - 1) {
    const at = await $.clock.now()
    await update($, show, v => (v === null ? v : { ...v, shot: act.shot + 1, at }))
    void cue($).catch(() => undefined)
    return
  }
  await leave($, null)
}
// The scene is over, with what was picked in it; `null` picks nothing.
async function leave($: EngineInterface, option: number | null): Promise<void> {
  const act = await read($, show)
  if (!isShow(act)) return
  const scene = sceneOn(act)
  if (scene !== null && !act.isReplay) {
    await mutate($, (s, t) => (s.story?.seed === act.story.seed ? finish(s, act.key, option, t) : s), true)
    const got = option === null ? undefined : scene.options?.[option]
    if (got !== undefined) {
      void sound($, 'story-choice').catch(() => undefined)
      const text = boonText(got.boon)
      if (text !== '') $.ui.toast(`For the rest of this run: ${text}`)
    }
  }
  await update($, show, () => null)
}

// What the panel's buttons and prices hang on.
const offersOf = (s: Save): string => JSON.stringify([s.up, s.soul?.gifts, s.shards, s.canBuy, s.gifts, s.scenes, s.chest?.expiresAt, s.isCleared, s.ascensions])
// While something that just happened still plays, a picture says when it was drawn:
// an earlier one handed over again would play it again from its start.
const PLAYS_MS = 4000
const momentOf = (s: Save, now: number): string => (now - Math.max(s.lastHit?.at ?? 0, s.lastKill ?? 0, s.lastBuy?.at ?? 0, soulOf(s).firedAt ?? 0) < PLAYS_MS ? String(now) : '')

async function mutate($: EngineInterface, fn: (s: Save, now: number) => Save, isPress = false): Promise<void> {
  try {
    let was: Save | null = null
    // A press shows at once, worked out on what this chat last saw: the save on
    // disk is shared with every other chat, and may keep it waiting.
    let guess: Save | null = null
    if (isPress && latest.game !== null) {
      const t = await $.clock.now()
      pressedAt = t
      const made = fn(latest.game, t)
      if (made !== latest.game) {
        latest.game = guess = settled(comeUp(made, t), t)
        await redraw($)
      }
    }
    const out = await commit($, (s, t) => fn((was = s), t))
    const now = await $.clock.now()
    if (isPress) pressedAt = now
    // Drawn already, unless another chat had changed what the panel offers.
    const isKnown = guess !== null && offersOf(guess) === offersOf(out)
    void (isPress && !isKnown ? redraw($) : redrawSoon($)).catch(() => undefined)
    if (was !== null) void hear($, was, out, now).catch(() => undefined)
  } catch (error) {
    // A game never gets in the way of the work.
    $.ui.log(`delve: not saved: ${String(error)}`)
  }
}

// The dungeon's panel, then what the other chats earned, for the shop to show.
async function openShop($: EngineInterface): Promise<void> {
  void $.ui.open({ id: PANE, title: 'Delve' })
  await mutate($, s => s, true)
  // A run that has not begun its story begins it here.
  if ((await read($, show)) === null && (await read($, game)).story?.step === 0) await perform($)
}

// Whether this is a Cowork chat, on Claude's servers or on this computer. Plugins
// of a claude.ai account load there too, and these mods are for Claude Code, so
// every hook that acts by itself steps aside there. Asked once: it never changes.
let cowork: Promise<boolean> | undefined
async function askCowork($: EngineInterface): Promise<boolean> {
  try {
    const from = (await $.env.get('CLAUDE_CODE_ENTRYPOINT')) ?? ''
    return from.startsWith('remote_cowork') || from === 'local-agent' || Boolean(await $.env.get('CLAUDE_CODE_IS_COWORK'))
  } catch {
    return false
  }
}
function isCowork($: EngineInterface): Promise<boolean> {
  return (cowork ??= askCowork($))
}

export const register: Register = on => {
  // When the panel last drew a tip, and when that tip came up. A tip moves on
  // only while the panel is being drawn, so a closed one costs nothing.
  let isTipDrawn = false
  let tipSince = 0

  on('session.start', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    // The line under the prompt is the session twin's: it shows the plan's usage.
    $.ui.status(undefined)
    let gold = 0
    await mutate($, (s, now) => {
      const away = offline(s, now)
      gold = away.gold
      return away.save
    })
    if (gold > 0) $.ui.toast(`Delve: your mine made ${fmt(gold)}g while you were away`)

    await $.command.register({ name: 'delve', description: 'Open the Delve dungeon: shop, chests and how to play', immediate: true })
    const kept = await $.store.get(HELP_KEY)
    if (typeof kept === 'boolean') await update($, isHelpOpen, () => kept)
    const heard = await $.store.get(SFX_KEY)
    if (typeof heard === 'boolean') await update($, hasSfx, () => heard)
    // The fight shows in the session twin's HUD strip above the prompt; /delve opens the shop.

    // The familiar fights on its own, but only while Claude is working.
    $.clock.every(4000, () => {
      void (async () => {
        const s = await read($, game)
        if (s.up.familiar > 0 && (await read($, isBusy))) {
          await mutate($, (cur, t) =>
            strike(cur, { name: 'Familiar', mult: 0.5 * cur.up.familiar, bonusGold: 0 }, Math.random(), t, 'Familiar'),
          )
        }
      })()
    })

    // The next tip. Drawing it sets the mark again; a closed panel never does.
    $.clock.every(1000, () => {
      void (async () => {
        const now = await $.clock.now()
        // All has been quiet for long: one last drawing, that does not move.
        if (isPanelDrawn && !isStill && latest.isBusy !== true && now - livelyAt > REST_MS) return redraw($)
        if (!isTipDrawn || isStill || now - tipSince < TIP_MS || now - pressedAt < PRESS_MS) return
        isTipDrawn = false
        await update($, tipAt, n => (n + 1) % TIPS.length)
      })()
    })

    return next(e)
  })

  on('command.run', { command: 'delve' }, async $ => {
    await openShop($)
    return { text: 'Delve opened. Claude fights, you shop.' }
  })

  // A press on Delve's card in the twin's HUD.
  on('state.set', { plugin: 'session-twin', key: 'ask' } as never, (async ($: EngineInterface, e: { value?: unknown }, next: (e: unknown) => Promise<unknown>) => {
    // Every panel closes first, or a hidden side area stays hidden (SETTLE_MS in
    // the twin's module says why). Before `next`, so that all have gone by then.
    await $.ui.close({ id: PANE }).catch(() => undefined)
    const ran = await next(e)
    if ((e.value as { kind?: unknown } | null)?.kind === 'delve') {
      await new Promise<void>(done => void $.clock.after(200, () => done()))
      await openShop($)
    }
    return ran
  }) as never)

  on('session.state', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const busy = e.status === 'busy'
    if (busy !== latest.isBusy) {
      latest.isBusy = busy
      livelyAt = await $.clock.now()
      await update($, isBusy, () => busy)
      void redrawSoon($)
    }
    return next(e)
  })

  on('tool.call', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const ran = await next(e)
    const isFault = ran.deny === undefined && ran.isError === true
    const tool = String(e.tool)
    await mutate($, (s, now) => (isFault ? hurt(s, now) : strike(s, moveFor(tool), Math.random(), now)))
    return ran
  })

  on('turn.complete', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    const result = await next(e)
    await mutate($, (s, now) => camp(s, Math.random(), now))
    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const held = e.props.placement === 'widget' ? null : await read($, show)
    const act = isShow(held) ? held : null
    await read($, beat)
    const works = latest.isBusy ?? (await read($, isBusy))
    const quiet = (await $.clock.now()) - Math.max(livelyAt, act?.at ?? 0)
    isStill = !works && livelyAt > 0 && quiet > REST_MS
    isPanelDrawn = true
    const still = isStill ? stilled : (source: string) => source
    const playing = act === null ? null : sceneOn(act)
    if (act !== null && playing !== null) {
      const { Box, Text, Button } = $.ui.resolve(e)
      const shot = playing.shots[Math.min(act.shot, playing.shots.length - 1)]!
      const isLast = act.shot >= playing.shots.length - 1
      const at = await $.clock.now()
      let set: RenderElement | null = null
      if (e.surface !== 'terminal') {
        const { Svg } = $.ui.resolve(e)
        const frame = stageFrame(e.props.bodyColumns * CELL)
        set = (
          <Box>
            <Svg source={anew(still(stage(shot, act.up, act.story.seed, at, at - act.at, frame)))} width={4096} height={frame.height} alt={shot.title ?? playing.title} />
          </Box>
        )
      }
      const asks = isLast && !act.isReplay ? (playing.options ?? []) : []
      return (
        <Box flexDirection="column" gap="md">
          {set}
          <Box flexDirection="row" justifyContent="space-between" alignItems="center">
            <Text dimColor>{playing.isFind ? `Discovery: ${playing.title}` : playing.title}</Text>
            <Text dimColor>{playing.shots.map((_, i) => (i === act.shot ? '●' : '·')).join(' ')}</Text>
          </Box>
          {act.shot === 0 && playing.sofar !== '' && <Text dimColor>So far: {playing.sofar}</Text>}
          <Box flexDirection="column" gap="sm">
            {shot.lines.map((line, i) => (
              <Box key={`line-${i}`} flexDirection="column">
                {line.name !== '' && <Text bold color={inkOf(line.who)}>{line.name}</Text>}
                <Text>{line.text}</Text>
              </Box>
            ))}
          </Box>
          {asks.length > 0 ? (
            <Box flexDirection="column" gap="sm">
              <Text bold>{playing.ask ?? ''}</Text>
              {asks.map((o, i) => (
                <Box key={`way-${i}`} flexDirection="row" alignItems="center" gap="md">
                  <Button key={`pick-${i}`} variant="secondary" label={o.label} onPress={() => leave($, i)} />
                  <Box flexShrink={1}>
                    <Text dimColor>{o.hint}</Text>
                  </Box>
                </Box>
              ))}
            </Box>
          ) : (
            <Box flexDirection="row" justifyContent="space-between" alignItems="center">
              <Button key="page" variant="primary" label={isLast ? 'Back to the dungeon' : 'Continue'} onPress={() => turnPage($)} />
              {!isLast && (playing.options === undefined || act.isReplay) && <Button key="skip" plain dimColor label="Skip scene" onPress={() => leave($, null)} />}
              {!isLast && playing.options !== undefined && !act.isReplay && (
                <Button key="skip" plain dimColor label="Skip to the choice" onPress={() => update($, show, v => (v === null ? v : { ...v, shot: playing.shots.length - 1 })).then(() => undefined)} />
              )}
            </Box>
          )}
        </Box>
      )
    }

    const s = latest.game ?? (await read($, game))
    const now = await $.clock.now()
    const { Box, Text, Button, Progress } = $.ui.resolve(e)
    const hp = maxHp(s)

    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" gap="xs">
          <Text bold>
            ⚔ Floor {s.floor} · {fmt(s.gold)}g{s.chest !== null ? ' · 🎁' : ''}
          </Text>
          <Progress label={s.monster.name} value={s.monster.hp} max={s.monster.max} valueText={`${fmt(s.monster.hp)}/${fmt(s.monster.max)}`} color="error" />
          <Progress label="You" value={s.hp} max={hp} valueText={`${s.hp}/${hp}`} color="success" />
        </Box>
      )
    }

    let picture = null
    let tile: (id: UpgradeId, level: number, isLit: boolean) => RenderElement | null = () => null
    let giftTile: (id: GiftId, isLit: boolean) => RenderElement | null = () => null
    let tipArt: RenderElement | null = null
    if (e.surface !== 'terminal') {
      const { Svg } = $.ui.resolve(e)
      // Wider than any panel, so the app cuts it to the panel's own width. The
      // height has to be said (a picture without one loses the scroll), from the
      // panel's columns at the width of one.
      const frame = frameFor(e.props.bodyColumns * CELL)
      picture = (
        <Box>
          <Svg source={anew(steady('arena', still(arena(s, now, !isPaused(s) && works, frame.cols, frame.unit)), momentOf(s, now)))} width={4096} height={frame.height} alt={`Floor ${s.floor}: you versus ${s.monster.name}`} />
        </Box>
      )
      tile = (id, level, isLit) => <Svg source={anew(upgradeIcon(id, level, isLit))} alt="" width={48} height={48} />
      giftTile = (id, isLit) => <Svg source={anew(giftIcon(id, isLit))} alt="" width={48} height={48} />
    }
    const showsHelp = await read($, isHelpOpen)
    const tipNo = (await read($, tipAt)) % TIPS.length
    const tip = TIPS[tipNo] ?? TIPS[0]!
    if (showsHelp) {
      if (!isTipDrawn) tipSince = now
      isTipDrawn = true
      if (e.surface !== 'terminal') {
        const { Svg } = $.ui.resolve(e)
        tipArt = <Svg source={anew(tipIcon(tip))} alt="" width={48} height={48} />
      }
    }
    const nextTip = async () => {
      isTipDrawn = false
      await update($, tipAt, n => (n + 1) % TIPS.length)
    }
    const toggleHelp = async () => {
      let out = true
      await update($, isHelpOpen, v => (out = !v))
      await $.store.set(HELP_KEY, out)
    }

    const isLoud = await read($, hasSfx)
    const toggleSfx = async () => {
      let out = true
      await update($, hasSfx, v => (out = !v))
      await $.store.set(SFX_KEY, out)
    }

    const press = (fn: (cur: Save, t: number) => Save | string) => async () => {
      let problem: string | null = null
      await mutate($, (cur, t) => {
        problem = null
        const r = fn(cur, t)
        if (typeof r === 'string') {
          problem = r
          return cur
        }
        return r
      }, true)
      if (problem !== null) $.ui.toast(problem)
    }

    const chestLive = s.chest !== null && now < s.chest.expiresAt
    const scenes = waiting(s)
    const canAscend = s.isCleared === true && scenes === 0
    const told = progress(s)
    const sofar = sofarOf(s)
    const heardOf = rumors(s)
    const last = lastFloor(s)
    const soul = soulOf(s)
    const vow = vowOf(s)
    const shards = toSpend(s)
    const asksReset = await read($, isResetting)
    // Every chat's dungeon, its story and its souls, as if never played.
    const reset = async () => {
      await update($, isResetting, () => false)
      await update($, show, () => null)
      await mutate($, (_, t) => newSave(t), true)
      $.ui.toast('Delve starts again from nothing')
      await perform($)
    }

    const minutesLeft = s.chest === null ? 0 : Math.max(1, Math.ceil((s.chest.expiresAt - now) / 60_000))

    return (
      <Box flexDirection="column" gap="md">
        {picture}
        {scenes > 0 && (
          <Box flexDirection="column" gap="xs">
            <Button key="scene" variant="primary" label="Watch the scene" onPress={() => perform($)} />
            <Text dimColor>The game is paused until you do. No rush.</Text>
          </Box>
        )}
        <Box flexDirection="column" gap="xs">
          <Progress label={`${s.monster.isBoss ? 'Boss: ' : ''}${s.monster.name}`} value={s.monster.hp} max={s.monster.max} valueText={`${fmt(s.monster.hp)} / ${fmt(s.monster.max)}`} color="error" />
          <Progress label="Your health" value={s.hp} max={hp} valueText={`${s.hp} / ${hp}${soul.lives > 0 ? ` · ${soul.lives} second ${soul.lives > 1 ? 'lives' : 'life'}` : ''}`} color="success" />
          {soul.gifts.fire > 0 && <Progress label="Soul fire" value={Math.min(1, soul.charge)} max={1} valueText={`${Math.floor(soul.charge * 100 + 0.001)}%`} color="suggestion" />}
        </Box>
        {soul.gifts.fire > 0 && soul.charge >= 1 && (
          <Button key="fire" variant="primary" label={soul.charge >= 2 ? 'Unleash your soul fire, twice as strong' : 'Unleash your soul fire'} onPress={press((cur, t) => unleash(cur, t))} />
        )}
        {chestLive && s.chest !== null && (
          <Button key="chest" variant="primary" onPress={press((cur, t) => openChest(cur, t))}>
            Open the chest: +{fmt(s.chest.gold)} gold ({minutesLeft} min left)
          </Button>
        )}

        {showsHelp ? (
          <Box key="tip" flexDirection="row" alignItems="center" gap="md" borderStyle="round" borderColor="promptBorder" paddingX={1} paddingY={1}>
            {tipArt}
            <Box flexDirection="column" flexGrow={1} flexShrink={1}>
              <Text bold>{tip.title}</Text>
              <Text dimColor>{tip.text}</Text>
              <Text color="suggestion">{TIPS.map((_, i) => (i === tipNo ? '●' : '·')).join(' ')}</Text>
            </Box>
            <Box flexDirection="column" gap="xs">
              <Button key="tip-next" plain label="Next tip" onPress={nextTip} />
              <Button key="help" plain dimColor label="Hide" onPress={toggleHelp} />
            </Box>
          </Box>
        ) : (
          <Button key="help" plain dimColor label="Show tips" onPress={toggleHelp} />
        )}
        <Button key="sfx" plain dimColor label={isLoud ? 'Game sounds: on' : 'Game sounds: off'} onPress={toggleSfx} />

        <Box flexDirection="column" gap="sm">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center">
            <Text bold>Shop</Text>
            <Text bold color="warning">{fmt(s.gold)} gold</Text>
          </Box>
          {UPGRADES.map(u => {
            const lvl = s.up[u.id]
            const price = cost(u, lvl)
            const canAfford = s.gold >= price
            const gain = effect(s, u.id)
            return (
              <Box key={`item-${u.id}`} flexDirection="row" alignItems="center" gap="md">
                {tile(u.id, lvl, lvl > 0 || canAfford)}
                <Box flexDirection="column" flexGrow={1} flexShrink={1}>
                  <Text bold>
                    {u.name} <Text dimColor>{lvl > 0 ? `${LOOKS[u.id][tierOf(lvl)]} · level ${lvl}` : 'not owned'}</Text>
                  </Text>
                  <Text dimColor>{u.what}</Text>
                  <Text>
                    {gain.now === gain.then ? `${gain.now} (the most there is)` : `${gain.now} → ${gain.then}`}
                    {nextLook(lvl) !== null && lvl > 0 && <Text dimColor>{` · new look at level ${nextLook(lvl)}`}</Text>}
                  </Text>
                  {!canAfford && (
                    <Box width="100%" height={0.3} backgroundColor="promptBorder">
                      <Box width={`${Math.floor((s.gold / price) * 100)}%`} height={0.3} backgroundColor="warning" />
                    </Box>
                  )}
                </Box>
                <Button
                  key={u.id}
                  variant={canAfford ? 'primary' : 'secondary'}
                  dimColor={!canAfford}
                  label={canAfford ? `Buy · ${fmt(price)}` : `${fmt(price)} gold`}
                  onPress={press((cur, t) => buy(cur, u.id, t))}
                />
              </Box>
            )
          })}
        </Box>

        <Box flexDirection="column" gap="sm">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center">
            <Text bold>Soul gifts</Text>
            <Text bold color="suggestion">{shards} shard{shards === 1 ? '' : 's'}</Text>
          </Box>
          <Text dimColor>
            {s.shards === 0
              ? 'Every 10th floor has a boss, and bosses drop soul shards. Gifts bought with them stay with you in every run.'
              : `Gifts stay with you in every run. The ${s.shards} shards you have found, spent or not, give +${Math.round(s.shards * SHARD_WORTH * 100)}% damage and gold.`}
          </Text>
          {GIFTS.map(g => {
            const lvl = soul.gifts[g.id]
            const isMost = lvl >= g.most
            const price = giftCost(g, lvl)
            const canAfford = !isMost && shards >= price
            return (
              <Box key={`gift-row-${g.id}`} flexDirection="row" alignItems="center" gap="md">
                {giftTile(g.id, lvl > 0 || canAfford)}
                <Box flexDirection="column" flexGrow={1} flexShrink={1}>
                  <Text bold>
                    {g.name} <Text dimColor>{lvl > 0 ? `level ${lvl}` : 'not owned'}</Text>
                  </Text>
                  <Text dimColor>{g.what}</Text>
                  <Text>{isMost ? `${giftEffect(g.id, lvl)} (the most there is)` : `${giftEffect(g.id, lvl)} → ${giftEffect(g.id, lvl + 1)}`}</Text>
                </Box>
                {!isMost && (
                  <Button
                    key={`gift-${g.id}`}
                    variant={canAfford ? 'primary' : 'secondary'}
                    dimColor={!canAfford}
                    label={canAfford ? `Take · ${price}` : `${price} shards`}
                    onPress={press((cur, t) => giveGift(cur, g.id, t))}
                  />
                )}
              </Box>
            )
          })}
        </Box>

        {(told.part > 0 || told.found > 0 || told.parts === 0) && (
          <Box flexDirection="column" gap="xs">
            <Box flexDirection="row" justifyContent="space-between" alignItems="center">
              <Text bold>{told.part > 0 ? actName(s) : 'The story'}</Text>
              {s.story?.last != null && <Button key="replay" plain dimColor label="Watch the last scene again" onPress={() => perform($, true)} />}
            </Box>
            {sofar !== '' && <Text>{sofar}</Text>}
            {told.parts === 0 && <Text>A new story starts with your next run.</Text>}
            <Text dimColor>
              {told.part > 0 ? `Part ${told.part} of ${told.parts} · ` : ''}
              {told.found} of {told.all} discoveries
            </Text>
            {heardOf.map((line, i) => (
              <Text key={`rumor-${i}`} dimColor>Rumor: {line}</Text>
            ))}
          </Box>
        )}

        <Box flexDirection="column" gap="xs">
          <Text bold>Start over, stronger</Text>
          <Text dimColor>
            {canAscend
              ? `You get ${shardsFor(s)} soul shards now, and ${last + 100} floors ahead of you. You keep your gifts and ${Math.round(memoryShare(soul.gifts.memory) * 100)}% of your gear levels. Choose how the next run goes:`
              : `Beat the boss of floor ${last} for ${shardsFor(s)} soul shards and a new run, ${last + 100} floors deep.`}
          </Text>
          {vow.id !== 'none' && (
            <Text color="suggestion">
              {vow.name}: {vow.text} {vow.shards}× shards.
            </Text>
          )}
          {s.isCleared === true && scenes > 0 && <Text>One thing first: there is a scene to watch.</Text>}
          {canAscend ? (
            vowsFor(s).map(v => (
              <Box key={`vow-row-${v.id}`} flexDirection="row" alignItems="center" gap="md">
                <Box flexDirection="column" flexGrow={1} flexShrink={1}>
                  <Text bold>
                    {v.name} {v.shards !== 1 && <Text color="suggestion">{v.shards}× shards</Text>}
                  </Text>
                  <Text dimColor>{v.text}</Text>
                </Box>
                <Button key={`vow-${v.id}`} variant={v.id === 'none' ? 'secondary' : 'primary'} label="Start over" onPress={() => press((cur, t) => ascend(cur, t, v.id))().then(() => perform($))} />
              </Box>
            ))
          ) : (
            <Progress label={`Floor · ${biome(s.floor).name}`} value={s.floor} max={last} valueText={`${s.floor} / ${last}`} />
          )}
        </Box>

        <Box flexDirection="column">
          <Text bold>Lately</Text>
          {[...s.log].reverse().map(line => (
            <Text dimColor>{line}</Text>
          ))}
          <Text dimColor>
            Best floor {s.best} · {s.kills} monsters beaten
          </Text>
        </Box>

        {asksReset ? (
          <Box flexDirection="column" gap="sm" borderStyle="round" borderColor="error" paddingX={1} paddingY={1}>
            <Text bold>Erase everything?</Text>
            <Text dimColor>Your floor, gold, gear, soul shards, gifts and the whole story go, in every chat. This cannot be undone.</Text>
            <Box flexDirection="row" gap="md">
              <Button key="reset-no" variant="secondary" label="Keep playing" onPress={() => update($, isResetting, () => false).then(() => undefined)} />
              <Button key="reset-yes" variant="secondary" label="Yes, erase it all" onPress={reset} />
            </Box>
          </Box>
        ) : (
          <Button key="reset" plain dimColor label="Reset the game" onPress={() => update($, isResetting, () => true).then(() => undefined)} />
        )}
      </Box>
    )
  })

  // Stamps the time, so the gold mine knows how long you were away.
  on('session.end', async ($, e, next) => {
    if (await isCowork($)) return next(e)
    await mutate($, s => s)
    return next(e)
  })
}
