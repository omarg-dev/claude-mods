# claude-mods

Three mods for Claude Code in the desktop app, and a matching theme for normal chats on claude.ai.

![The three cards that sit above the prompt: Twin, ATC and Delve](docs/cards.png)

| | Mod | What it does |
|---|---|---|
| <img src="session-twin/.claude-plugin/icon.svg" width="40" alt=""> | **session-twin** | A near-black violet theme with a living grid, three small cards above the prompt that open by themselves when something happens, and meters for your usage limits. |
| <img src="delve/.claude-plugin/icon.svg" width="40" alt=""> | **delve** | A pixel-art idle roguelike. Every tool Claude uses is a hit, and you spend the gold. |
| <img src="atc/.claude-plugin/icon.svg" width="40" alt=""> | **atc** | Tracks your subagents: what each one is doing, how far it is, and when two of them touch the same file. |

Each one works alone. The cards for ATC and Delve are drawn by session-twin, so install it too if you want those.

## Install

**In the desktop app:** click **+** next to the prompt box, then **Plugins** > **Add marketplace**, and enter `omarg-dev/claude-mods`. Then add the ones you want.

**From a shell:**

```
claude plugin install session-twin --marketplace omarg-dev/claude-mods
claude plugin install delve --marketplace omarg-dev/claude-mods
claude plugin install atc --marketplace omarg-dev/claude-mods
```

**For cloud sessions:** go to [claude.ai/customize/plugins](https://claude.ai/customize/plugins), add the same marketplace there, and start a new session. What a mod draws doesn't show up in every cloud session. In Cowork chats the mods stay off on purpose.

Mods are code that runs on your computer with your permissions, so read one before you install it. These send nothing anywhere.

## session-twin

- Click a chip to pin its card, hide it, or let it open by itself again.
- `/twin` opens a panel with what Claude is doing, what it did, and which files it touched.
- `/hud` shows or hides the cards. `/hud reset` puts them back to opening by themselves.
- `/sound` sets the background sound: `0-100`, `mute`, `unmute`, or a style (`felt`, `rain`, `arcade`, `delve`). It starts at 30%, once you press the speaker in the title bar.

### Usage meters

![The usage meters with plenty left, getting low, and nearly out](docs/usage.png)

Right above the prompt, you can see how much of your session and weekly limits is **left**, and when each one resets. They're green above 50%, amber from 21 to 50%, and red at 20% or less.

- They need a Claude plan with usage limits. Without one, the row isn't there.
- All your chats show the newest reading.
- `/hud` hides them along with the cards.

## delve

![Four areas of the dungeon](docs/delve.png)

It plays itself while Claude works. `/delve` opens the shop.

There's a story too, told one act per run, and each run picks up where the last one left off. Scenes are spread out, longer runs have more of them, and the game pauses while one waits for you. Some only show up for the right hero in the right place, or because of something you bought or did.

- A run is 100 floors over 10 areas, and each fresh start adds 100 more.
- Upgrades change how your hero looks.
- Bosses drop soul shards. They make you stronger for good, and buy gifts that last through every fresh start.
- There's a story with choices, and it's different every run. Reading `story.ts` spoils it.
- All your chats share one save. You can reset it from the panel.

## atc

`/atc` opens the subagents panel: a radar, each agent's task and current step, and a warning when two agents work on the same file.

## Chat theme

![The theme on a mock-up of a chat](docs/chat-theme.png)

Mods can't change normal chats, so this one runs in your browser. It follows Claude's light or dark setting.

**Firefox, Zen and others:** install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/), then open [the script](https://github.com/omarg-dev/claude-mods/raw/main/chat-theme/ven-chat-theme.user.js) and confirm.

**Chrome and Edge:** the same script works there. Or download this repo, open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the `chat-theme` folder.

It uses the site's own color names, so a redesign of claude.ai can break parts of it.

## Working on the mods

```
claude plugin validate ./delve
claude plugin test ./delve
```

`areas.ts`, `cast.ts`, `ink.ts` and `pixels.ts` are the same files in `delve` and `session-twin`, since a mod can't import from another. Change both.

## License

[MIT](LICENSE), for the code, art, sounds and story. The exception is `session-twin/hooks/make-colors.js` and its `.d.ts`, a helper that Anthropic ships with Claude Code for mods to copy.
