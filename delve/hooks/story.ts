import type { Legacy, Save, Story } from '../types'

import { rand } from './ink'

// Delve's story: SPOILERS from here on.
//
// The dungeon is a thing that remembers. Every run it dreams a new reason for
// itself, so each run is one of six stories (PLOTS), told by a guide with their
// own temper, about a person with a name, a thing that was lost and a place it
// was lost in, all drawn from the run's seed. One of the people you meet is
// lying, and who, and about what, changes too. What you pick is kept, changes
// the fight, and decides which of the endings you reach.
//
// Under the six there is a seventh, told only across runs: the hero does come
// back, the dungeon does notice, and what it says about that adds up.
//
// Pure functions only. A scene is worked out from the seed and the picks when
// it is watched, so the save holds a few numbers and never the words.

// ---------- what a scene is made of ----------

export type Who = 'hero' | 'guide' | 'rival' | 'lost' | 'voice' | 'foe' | 'keeper' | 'none'
export type Motion = 'left' | 'right' | 'rise' | 'fall' | 'float' | 'shake' | 'fade' | 'gone' | 'breathe'
export type Actor = { who: Who; x: number; flip?: boolean; up?: number; motion?: Motion; dark?: boolean; foe?: string }
export type Place =
  | 'room' | 'dark' | 'door' | 'throne' | 'campfire' | 'mirror' | 'stairs' | 'sky' | 'heart' | 'graves' | 'library' | 'bridge' | 'eye' | 'title' | 'crowd' | 'well' | 'home'
export type Effect = 'shake' | 'flash' | 'red' | 'embers' | 'snow' | 'static' | 'stars' | 'rays' | 'tears' | 'rewind'
export type Cue = 'page' | 'open' | 'doom' | 'warm' | 'strange' | 'choice' | 'end'
export type Line = { who: Who; name: string; text: string }
export type Shot = {
  place: Place
  floor: number
  actors: readonly Actor[]
  fx: readonly Effect[]
  lines: readonly Line[]
  cue?: Cue
  title?: string
  // Drawn at twice the size, for a face or a thing held.
  isClose?: boolean
}
export type Option = { label: string; hint: string; boon: Partial<Boon>; tag: string }
export type SceneOf = { key: string; title: string; floor: number; shots: readonly Shot[]; ask?: string; options?: readonly Option[] }

// What the picks have done to the fight, as shares: 0.1 is 10% more.
export type Boon = { dmg: number; gold: number; crit: number; guard: number; rest: number }
const NOTHING: Boon = { dmg: 0, gold: 0, crit: 0, guard: 0, rest: 0 }

// ---------- chance ----------

type Rng = { n: () => number; of: <T>(list: readonly T[]) => T; some: <T>(list: readonly T[], k: number) => T[]; is: (p: number) => boolean }
function rngOf(seed: number, salt: number): Rng {
  let i = 0
  const n = () => rand(seed + salt * 7919, (i += 1) * 31 + salt)
  const of = <T>(list: readonly T[]): T => list[Math.min(list.length - 1, Math.floor(n() * list.length))]!
  return {
    n, of,
    is: p => n() < p,
    some: (list, k) => {
      const left = [...list]
      return Array.from({ length: Math.min(k, left.length) }, () => left.splice(Math.floor(n() * left.length), 1)[0]!)
    },
  }
}

// ---------- the parts a run is dealt ----------

const NAMES = ['Ilse', 'Marrow', 'Tamsin', 'Oren', 'Wick', 'Sable', 'Juno', 'Harrow', 'Nadir', 'Pell', 'Yara', 'Corvin', 'Salt', 'Imre', 'Dova', 'Quill', 'Rook', 'Samir', 'Lark', 'Vesper', 'Amal', 'Teodor', 'Bryn', 'Zahra', 'Ferro', 'Nim', 'Ode', 'Kestrel', 'Rue', 'Hollis'] as const
const TOWNS = ['Lowmere', 'Ashby Cross', 'Tell Zahr', 'Undermill', 'Saint Orrin', 'Glasswater', 'Karrow', 'Seven Wells', 'Dunmarrow', 'Pale Harbor', 'Third Bell', 'Old Vantage'] as const
const THINGS = [
  { it: 'a music box', part: 'the tune', small: 'It plays four notes, then stops as if embarrassed.' },
  { it: 'a brass key', part: 'the door', small: 'It is warm, the way a key is warm when someone has just used it.' },
  { it: 'a red scarf', part: 'the winter', small: 'One end has been mended by somebody who could not sew.' },
  { it: 'a wooden bird', part: 'the wing', small: 'One wing is newer than the other.' },
  { it: 'a paper boat', part: 'the river', small: 'It has been folded and unfolded so often that it is nearly cloth.' },
  { it: 'a cracked bell', part: 'the hour', small: 'It makes no sound. Everything nearby goes quiet anyway.' },
  { it: 'a tin star', part: 'the promise', small: 'Somebody scratched a height on the back, and then a taller one.' },
  { it: 'a glass eye', part: 'the look', small: 'It is looking at you. It was looking at you before you picked it up.' },
  { it: 'half a loaf', part: 'the table', small: 'It is still warm. It has no business being warm.' },
  { it: 'a letter', part: 'the last line', small: 'The last line has been cut out, very neatly, with a knife.' },
] as const
const OMENS = ['the torches lean toward you', 'the walls breathe in and forget to breathe out', 'your shadow arrives a step late', 'every door you passed is now open', 'the dripping stops all at once', 'you smell bread', 'someone has swept the floor', 'there are footprints on the ceiling', 'your own name is carved here, worn smooth', 'the stairs are warm'] as const
const SMALLTALK = ['Do you ever notice nobody down here sleeps?', 'I had a dog once. Or I was told I did.', 'Count the steps with me. I keep getting a different number.', 'You hum when you fight. Did you know?', 'If we get out I am going to eat a pear.', 'Someone ought to write this down. Then someone ought to burn it.', 'I used to be afraid of rats. What a small, lovely thing to be afraid of.', 'Tell me something true. It does not have to be big.'] as const

// The guide's temper: how the same thing sounds from each of them.
type Temper = { id: string; kind: string; hello: string; brave: string; doubt: string; bye: string; quirk: readonly string[] }
const TEMPERS: readonly Temper[] = [
  { id: 'dry', kind: 'a lamplighter with no lamp', hello: 'Oh good. A volunteer.', brave: 'That was either brave or loud. I will put down loud.', doubt: 'I have been wrong before. I kept a list. The list was wrong.', bye: 'Go on, then. I hate the part where people wave.', quirk: ['For the record, I advised against this.', 'Splendid. Horrible. Splendid.', 'I would clap, but I am holding everything together.'] },
  { id: 'kind', kind: 'a cook who feeds the lost', hello: 'You look cold. Sit. The monsters keep.', brave: 'I shut my eyes for most of it. You were wonderful.', doubt: 'I should have told you sooner. I was enjoying the company.', bye: 'Take the heel of the loaf. The heel is the best part, nobody ever believes me.', quirk: ['Have you eaten? You never say.', 'Slowly. Slowly is also a speed.', 'I kept you a seat.'] },
  { id: 'odd', kind: 'a map that learned to walk', hello: 'You are not on me. How exciting. Hold still while I add you.', brave: 'I have drawn you taller now. It seemed accurate.', doubt: 'There is a room I left blank. I did not forget it. I left it blank.', bye: 'I will fold myself up now. Do not watch, it is private.', quirk: ['North is mostly a rumor.', 'I have a corner that itches. That is where the danger is.', 'You are standing on my favorite river.'] },
  { id: 'grim', kind: 'a gravedigger out of work', hello: 'Head size? No reason.', brave: 'I had already started digging. Waste of a good hole.', doubt: 'I have buried people who asked fewer questions than you. It did not help them either.', bye: 'I never dug yours. I want you to know that. I had time, and I never did.', quirk: ['Mind the soft ground. That is Gerald.', 'Cheerful in here. For here.', 'I measured. You would not fit. Good.'] },
  { id: 'proud', kind: 'a queen of a kingdom one room wide', hello: 'You may kneel. No? You may stand, then. I permit it.', brave: 'I shall name a corridor after you. A small one.', doubt: 'A queen does not apologize. She arranges for things to be different.', bye: 'You are dismissed. You are... You are very dismissed.', quirk: ['My people would be impressed. I have no people. Be impressed for them.', 'I decreed this. I decree most things afterwards.', 'Do not tell the chairs I said that.'] },
  { id: 'young', kind: 'a kid with a wooden sword', hello: 'I am not lost. YOU are lost.', brave: 'Do it again! Do the thing again!', doubt: 'I said I was nine. I have been nine for a really long time.', bye: 'I could come with you. I would be so quiet. You would not even know.', quirk: ['Bet I could take that one. Bet I could.', 'What is the biggest number? Bigger.', 'I am not scared, I am just standing near you.'] },
]

type RivalKind = { id: string; what: string; line: string; mercy: string }
const RIVALS: readonly RivalKind[] = [
  { id: 'twin', what: 'someone wearing your face, a little better than you do', line: 'One of us is the first draft.', mercy: 'You kept the good parts. Look after them.' },
  { id: 'hunter', what: 'a hunter who has never once been late', line: 'Do not take it personally. I have your name on a card. It is just a card.', mercy: 'I have never handed a card back before. There is no slot for it.' },
  { id: 'saint', what: 'a saint with someone else\'s blood on their hands', line: 'I forgive you. I do it in advance, it saves time.', mercy: 'Nobody ever forgave me first. I do not know where to put it.' },
  { id: 'debtor', what: 'a gambler who bet a stranger\'s life, and it was yours', line: 'Nothing against you. You were just what I had in my pockets.', mercy: 'I would bet on you now. I am trying to quit. But I would.' },
]

// ---------- the six stories ----------

type Plot = {
  id: string
  name: string
  // What it seems to be about, what it is about, and what the thing below is.
  seems: string
  is: string
  below: string
  whisper: string
  // Lines the middle of the run is built from.
  clue: readonly string[]
  turn: readonly string[]
  final: string
  ends: Readonly<Record<EndKey, { title: string; lines: readonly string[] }>>
}
export type EndKey = 'break' | 'stay' | 'give' | 'true'

const PLOTS: readonly Plot[] = [
  {
    id: 'debt', name: 'The Long Debt',
    seems: '{lost} walked in here to pay what the town of {town} owed. You came to bring {lost} home.',
    is: 'The debt was yours. {lost} came to pay it so that you would never hear of it.',
    below: 'the Collector', whisper: 'PAID IN PART.',
    clue: ['A ledger lies open on the floor. The names in it are crossed out, one after another, in the same patient hand. {lost} is not crossed out. {lost} is underlined.', 'A receipt, pinned to a monster like a medal: ONE WINTER, RECEIVED WITH THANKS. {town} did have a winter that never came. People still talk about it as luck.', 'The coins you have been picking up have a face on them. You had taken it for a king. It is {lost}, getting older.'],
    turn: ['You turn to the first page. The debt is written there, and the day, and what was asked for.', 'Somebody asked this place to let a dying child live. The child is described. A scar here. A way of humming.', 'You are humming.'],
    final: 'YOU ARE THE GOODS. GOODS DO NOT WALK IN THROUGH THE FRONT.',
    ends: {
      break: { title: 'Default', lines: ['You put {thing} on the scales, and then your fist through the scales.', 'All over {town}, people wake up owing nothing. They will never know why they are crying.', '{lost} looks at the wreck of it and says: "You could have just asked for a discount."'] },
      stay: { title: 'The New Clerk', lines: ['You take the pen. It fits your hand. It would fit anybody\'s; that is how pens get you.', 'You cross {lost} out, and write yourself in, and the door upstairs opens for exactly one person.', 'You keep good books. You lose a debt now and then, down the back of the desk. More and more, as the years go by.'] },
      give: { title: 'Paid Forward', lines: ['You do not ask for {lost} back. You ask who is next on the list, and pay that.', 'And the next. And the next. The Collector stops writing, which it has never done.', '"This is not how it works," it says. {lost} is already laughing. "No," you say. "It is how it stops."'] },
      true: { title: 'The First Entry', lines: ['Under the first page there is another, stuck down. You have been here before. You know where to put the knife.', 'The first debt is the dungeon\'s own. It borrowed a voice, once, from someone who was only passing through, and never gave it back.', 'It has your voice. It has always had your voice. It holds it out to you in both hands, like a child caught with something breakable.'] },
    },
  },
  {
    id: 'sleeper', name: 'What the Sleeper Wants',
    seems: 'Nobody in {town} has dreamed for a year. {lost} went down to find out where the dreams go.',
    is: 'You are not in the dungeon. You are what {lost} is dreaming, and {lost} is close to waking.',
    below: 'the Sleeper', whisper: 'FIVE MORE MINUTES.',
    clue: ['There is a bed in the middle of the corridor, neatly made. A note on the pillow, in {lost}\'s writing: DO NOT WAKE. The ink is still wet.', 'You find the same room twice. The second time there is a window, and through it, very large and very close, an eyelid.', 'You try to remember the road here from {town}. You remember it perfectly. It takes you a while to notice there is no weather in it.'],
    turn: ['You pinch yourself. Somewhere a long way up, somebody says ow.', 'Every monster you have beaten was a thing {lost} was afraid of. You go back over the list. It is a very human list.', 'And you were the one {lost} sent to fight them. Because when {lost} was small, and afraid, there was a hero in a story. You.'],
    final: 'IF I WAKE, WHERE DO YOU GO?',
    ends: {
      break: { title: 'Morning', lines: ['You shout. You have never shouted like it. The ceiling cracks, and the crack is daylight.', '{lost} sits up in a small room in {town} with a fist in the air and no idea why.', 'On the bedside table there is {thing}. It was not there last night. {lost} looks at it for a long, long time.'] },
      stay: { title: 'The Night Watch', lines: ['You tuck the blanket back in. You sit down in the dark with your blade across your knees.', 'Things come. They always come. They find you there first.', '{town} sleeps well now. Children say that there is someone at the bottom of every nightmare, and that the someone is on their side.'] },
      give: { title: 'Passed Down', lines: ['You give {lost} the blade. "I know how it goes," you say. "You show me."', 'And {lost} fights: badly, then well, then beautifully.', 'You fade from the edges in. It does not hurt. It is like being read to until you are asleep.'] },
      true: { title: 'Who Dreams the Dreamer', lines: ['You have been a dream before. You recognize the ceiling.', '"You as well," you tell {lost}, very gently. "Look at your hands." {lost} looks.', 'The two of you sit side by side, on the edge of the bed, and look up. Something enormous, and kind, and very tired is looking back. It types: hello.'] },
    },
  },
  {
    id: 'war', name: 'The Last Order',
    seems: 'A war ended forty years ago. {lost} is still down here, holding a line no one drew. You have the order to stand down.',
    is: 'The envelope is empty. No one ever sent you. You carried it so that someone would have.',
    below: 'the General', whisper: 'HOLD.',
    clue: ['A trench, dug through solid rock with spoons. Nine hundred spoons, laid in a row by size. Someone polished them this morning.', 'A grave with your regiment on it. A second with your rank. The third has been dug and left open, with a folding chair beside it, for visitors.', 'The soldiers\' letters are all still here, in a sack, stamped UNDELIVERED. You read one. It is a recipe. You read another. It is the same recipe, the soldier was trying to get it right.'],
    turn: ['You open the envelope. You had been told not to. Trying to remember by whom, you find that you cannot.', 'It is a blank sheet. It has been folded and unfolded a great many times. It is your handwriting on the front.', 'Forty years ago a runner was given an order to stand down, and got lost in the dark, and nine hundred people held. You were never late for anything again. You were never anything again.'],
    final: 'RUNNER. YOU ARE LATE. REPORT.',
    ends: {
      break: { title: 'Mutiny', lines: ['"The order," you say, "is no." It is not much of an order. It goes down the line like fire down a rope.', 'Nine hundred people put down nine hundred spoons.', 'The General salutes, and goes on saluting, until {lost} walks up and gently takes hold of the arm and lowers it.'] },
      stay: { title: 'Relief', lines: ['"You are relieved," you tell {lost}. The word does more work than any blade you have carried.', 'You take the post. Someone has to be standing here when the last of them walks past, or it will not feel real.', 'They walk past for three days. You salute every one. The last one salutes back, and it is morning.'] },
      give: { title: 'Dictation', lines: ['You hold out the blank sheet, and a pencil. "You write it," you say. "It was always going to have to be one of you."', '{lost} writes for a long time, and crosses it out, and writes two words, and reads them to the dark.', 'GO HOME. It echoes for a while. Then it does not. Then there are boots.'] },
      true: { title: 'The Runner', lines: ['This time you know the way. You have run it before, and before that. You do not stop for the monsters. You do not stop.', 'You come round the last corner forty years early. They are so young. They are all so young.', '"Stand down," you say, out of breath, on time. And nothing after that ever happens, and nobody ever knows, and you sit down on an upturned bucket and cry until somebody hands you a recipe.'] },
    },
  },
  {
    id: 'garden', name: 'Something Growing',
    seems: '{town} is starving. {lost} came down because there are roots in the ceiling, and roots have to come from something.',
    is: 'The dungeon is a seed. It is not keeping monsters in. It is keeping them for spring.',
    below: 'the Root', whisper: 'IS IT WARM YET?',
    clue: ['The skeletons here have flowers in them. Somebody planted those. In rows. With little signs.', 'You cut a slime in half and a frog climbs out, very offended, and hops upstairs.', 'A watering can stands beside each monster you have beaten. You had been too busy to look. Every one of them is full.'],
    turn: ['{lost} is kneeling in black earth, up to the elbows. "Do not step there," {lost} says. "That is the sea."', 'It had all been packed so carefully. Forests, rolled up like carpets. A summer, folded in tissue. Everything that anybody ever lost, kept dark, kept cold, kept safe.', 'And you have come through it with a sword. You look back up all those stairs. You had thought that you were winning.'],
    final: 'YOU WALK LIKE FROST.',
    ends: {
      break: { title: 'Early Spring', lines: ['You bring the ceiling down. All of it. Light goes in like a shout.', 'Half of it is lost. You have to say that. Half of it was not ready.', 'The other half comes up through the streets of {town} so fast that people have to open their doors to let it past.'] },
      stay: { title: 'The Gardener', lines: ['You put down the blade. It takes a while to work out which end of the rake is up.', 'You apologize to the slimes one by one. They are gracious about it. They are slimes.', 'It will be nine hundred years. {lost} says you get used to the hours. You ask what is in the big pot at the back. "Oh," says {lost}. "Mornings."'] },
      give: { title: 'A Handful of Seeds', lines: ['You ask for nothing. So it gives you a handful, the way a neighbor would.', 'You walk home the long way, with a hole in your pocket. You made the hole.', 'Years later there is a road to {town} that nobody built, green on both sides, and it goes exactly the way you walked.'] },
      true: { title: 'The First Gardener', lines: ['There is an old spade by the door. Your hands know every notch in it.', 'You planted this. You planted it so long ago that you forgot, and came back in every year with a sword, and it let you, because it knew your walk.', '"Is it warm yet?" it asks. You put your palm flat against the wall. You think about every fire that you have sat at, on every floor, on the way here. "Yes," you say. "I think it is, now."'] },
    },
  },
  {
    id: 'mirror', name: 'The One Who Went Before',
    seems: 'A hero went down before you, and failed. {lost} was with them. Someone should at least bring back {thing}.',
    is: 'There was no hero before you. There was only you, and {lost} has watched you die here more times than {lost} can say.',
    below: 'the Loop', whisper: 'AGAIN.',
    clue: ['A body, sitting against the wall. Your build. Your boots. In its hand, a note: LEFT AT THE STATUE. You go left at the statue. It saves your life.', 'Scratches on the wall, in groups of five. You give up counting at two thousand. The most recent is still dusty. So are your fingertips.', '{guide} finishes your sentence. Then {guide} finishes your next one. Then {guide} goes very quiet, and does not look at you.'],
    turn: ['"Four thousand and eleven," says {lost}, before you have opened your mouth. "You are going to say: that is not possible."', '"That is not poss..." you say.', '{lost} smiles. It is the most tired thing you have ever seen. "Sometimes you say it is a trick. Once you laughed. I liked that one. I tried to get you to do that again, for about a hundred years."'],
    final: 'FOUR THOUSAND AND TWELVE.',
    ends: {
      break: { title: 'Four Thousand and Eleven', lines: ['You do not do what you did last time. You can tell because {lost} stops breathing.', 'It is a stupid thing to do. It is so stupid that in four thousand tries you never did it once.', 'It works. {lost} looks at a corridor, just a corridor, that {lost} has never seen before, and says: "What happens now?" And nobody knows. Nobody knows!'] },
      stay: { title: 'Company', lines: ['"I could stay here," you say. "In this bit. With you. We could just not go to the last room."', 'And {lost} laughs, for the first time in two thousand years, because you never said that one either.', 'The Loop waits. It is good at waiting. In the last room but one, two people are arguing about soup.'] },
      give: { title: 'Your Turn', lines: ['You put {lost} behind you, and stand where {lost} always stands: outside of it, watching.', '"No," says {lost}, who has understood. "No, you will have to see it. Every time." "I know," you say.', 'Up in the light, someone walks out with four thousand mornings owed to them. The first one has a bird in it.'] },
      true: { title: 'Again', lines: ['"AGAIN," says the Loop, and you say it too, at the same time, in the same voice. It stops.', '"I am the one who starts it," you say. "Every time. I get all the way here, and I win, and I look back, and I think: I could do that better."', 'The Loop turns, slowly, like something that has been waiting for you to work it out. "So," it says, almost shy. "Do you want to?"'] },
    },
  },
  {
    id: 'play', name: 'The Understudy',
    seems: '{lost}, the greatest actor in {town}, went down to rehearse where no one could hear. The first night is tomorrow.',
    is: 'It is the first night. It has been since you walked in. Something has been watching the entire time.',
    below: 'the Audience', whisper: '(coughs)',
    clue: ['The wall is painted. It is very good. You put your hand on the horizon and it is canvas, and behind it somebody hisses: "Not yet!"', 'You beat a monster, and as it falls, it winks at you.', 'There is an X on the floor in chalk. When you stand on it the light is perfect. You have been standing on them all along.'],
    turn: ['{lost} has a script. The last page is missing. "They never give it to us," says {lost}. "They say it helps."', 'You read your own part. It is all there. The door. The fire. The thing that you said to {guide} when you thought nobody could hear.', 'At the bottom of the page it says: THE HERO LOOKS UP. You do not want to. You look up.'],
    final: '(the lights go down) (something enormous leans forward)',
    ends: {
      break: { title: 'The Fourth Wall', lines: ['You walk to the very front, past the last of the light, and you keep walking.', 'It is dark, and there are seats, and they are all empty but one.', 'You sit down next to whoever it is. "How was it?" you ask. "I am not sure," they say. "I think it might be about me."'] },
      stay: { title: 'The Run', lines: ['You take your mark. You say the line. It is a good line; it was good the first time.', 'Every night you save {lost}. Every night it is close.', 'And some nights, not often, there is a silence, just after, before the clapping. You would not swap that silence for the sun.'] },
      give: { title: 'Curtain Call', lines: ['You take a step back, and push everybody else into the light.', '{guide}. {rival}. {lost}. The monsters, in a line, holding hands, the small slime in front.', 'They bow. The noise is like the sea. You are in the wings, with the ropes in your hands, and there has never been a better seat.'] },
      true: { title: 'The Prompter', lines: ['There is a little box at the front of the stage, and a whisper in it that has fed you every line you ever said.', 'You have been handed this part before. This time you get down on your knees, and look in the box.', 'There is a lamp, and a stool, and a script in your own handwriting. The page is blank from here. The pencil is still rolling.'] },
    },
  },
]

// ---------- a run's cast ----------

export type Cast = {
  plot: Plot
  temper: Temper
  rival: RivalKind
  guide: string
  rivalName: string
  lost: string
  town: string
  thing: (typeof THINGS)[number]
  // Who is lying, and whether the dungeon is on your side this time.
  liar: 'guide' | 'rival' | 'lost' | 'voice'
  hues: { guide: number; rival: number; lost: number }
  looks: { guide: number; rival: number; lost: number }
}

export const freshStory = (seed: number, legacy: Legacy = { ends: [], plots: [], runs: 0, spared: 0, struck: 0, lastGuide: '' }): Story => ({ seed, picks: [], seen: 0, peak: 1, legacy })

export function castOf(story: Story): Cast {
  const r = rngOf(story.seed, 1)
  // A story already told waits until the others have been.
  const told = story.legacy.plots.slice(-(PLOTS.length - 1))
  const plot = r.of(PLOTS.filter(p => !told.includes(p.id)))
  const [guide = 'Wick', rivalName = 'Harrow', lost = 'Ilse'] = r.some(NAMES.filter(n => n !== story.legacy.lastGuide), 3)
  return {
    plot, guide, rivalName, lost,
    temper: r.of(TEMPERS), rival: r.of(RIVALS), town: r.of(TOWNS), thing: r.of(THINGS),
    liar: r.of(['guide', 'rival', 'lost', 'voice'] as const),
    hues: { guide: Math.floor(r.n() * 360), rival: Math.floor(r.n() * 360), lost: Math.floor(r.n() * 360) },
    looks: { guide: Math.floor(r.n() * 6), rival: Math.floor(r.n() * 6), lost: Math.floor(r.n() * 6) },
  }
}

// ---------- when a run's scenes come ----------

// The spine, by how far into the run it is, and what fills the gaps between.
const SPINE = [
  ['wake', 0], ['guide', 0.025], ['thing', 0.07], ['clue0', 0.13], ['rival', 0.2], ['fire', 0.27], ['clue1', 0.35], ['voice', 0.42],
  ['deal', 0.5], ['clue2', 0.58], ['turn', 0.66], ['liar', 0.74], ['duel', 0.82], ['night', 0.9], ['door', 0.97], ['end', 1.01],
] as const
type SpineKey = (typeof SPINE)[number][0]
const ASIDES = ['shop', 'grave', 'game', 'letter', 'choir', 'stairs', 'pet', 'boast', 'well', 'dream'] as const
type AsideKey = (typeof ASIDES)[number]
type Beat = { key: SpineKey | `aside-${AsideKey}`; floor: number }

const depthsOf = (run: number) => 100 * (run + 1)
export function beatsOf(story: Story, run: number): Beat[] {
  const last = depthsOf(run)
  const r = rngOf(story.seed, 2)
  const spine: Beat[] = SPINE.map(([key, at]) => ({ key, floor: key === 'wake' ? 1 : key === 'end' ? last + 1 : Math.max(2, Math.round(at * last)) }))
  // Two or three asides in a short run, more in a long one, each where the
  // spine leaves the most room.
  const extra = r.some(ASIDES, Math.min(ASIDES.length, 2 + run * 2 + (r.is(0.5) ? 1 : 0)))
  const beats = [...spine]
  for (const key of extra) {
    let at = 1
    for (let i = 1; i < beats.length - 1; i++) if (beats[i]!.floor - beats[i - 1]!.floor > beats[at]!.floor - beats[at - 1]!.floor) at = i
    const [a, b] = [beats[at - 1]!.floor, beats[at]!.floor]
    if (b - a < 4) break
    beats.splice(at, 0, { key: `aside-${key}`, floor: Math.round(a + (b - a) * (0.4 + r.n() * 0.2)) })
  }
  return beats
}

const storyOf = (s: Pick<Save, 'story'>): Story => s.story ?? freshStory(1)
const reached = (s: Save) => (s.isCleared === true ? depthsOf(s.ascensions) + 1 : Math.max(s.floor, storyOf(s).peak))
export const waiting = (s: Save): number => {
  const st = storyOf(s)
  return Math.max(0, beatsOf(st, s.ascensions).filter(b => b.floor <= reached(s)).length - st.seen)
}
export const progress = (s: Save): { seen: number; all: number } => ({ seen: storyOf(s).seen, all: beatsOf(storyOf(s), s.ascensions).length })

// ---------- what you picked ----------

type Tags = ReadonlySet<string>
const tagsOf = (story: Story): Tags => new Set(story.picks.map(p => p.tag))

export function boonOf(story: Story | undefined): Boon {
  const sum = { ...NOTHING }
  for (const p of story?.picks ?? []) for (const k of Object.keys(sum) as (keyof Boon)[]) sum[k] += p.boon[k] ?? 0
  // Never so far down that a run could not be finished, nor so far up that
  // nothing in it could hurt.
  const held = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
  return { dmg: held(sum.dmg, -0.3, 1.2), gold: held(sum.gold, -0.4, 1), crit: held(sum.crit, -0.05, 0.3), guard: held(sum.guard, -0.4, 0.5), rest: held(sum.rest, -0.5, 1) }
}
const WORDS: Record<keyof Boon, string> = { dmg: 'damage', gold: 'gold', crit: 'critical chance', guard: 'protection', rest: 'healing' }
export const boonText = (b: Partial<Boon>): string =>
  (Object.keys(WORDS) as (keyof Boon)[]).filter(k => Math.abs(b[k] ?? 0) > 0.001).map(k => `${(b[k] ?? 0) > 0 ? '+' : '-'}${Math.round(Math.abs(b[k] ?? 0) * 100)}% ${WORDS[k]}`).join(', ')

// Which way the last door opens. The seventh story opens it differently, once
// enough endings lie behind you and you have been gentle with what you met.
export function endOf(story: Story): EndKey {
  const last = story.picks.findLast(p => p.tag.startsWith('end-'))?.tag.slice(4)
  return last === 'break' || last === 'stay' || last === 'give' || last === 'true' ? last : 'break'
}
const canBeTrue = (story: Story) => story.legacy.ends.length >= 2

// ---------- writing it ----------

type Ctx = { c: Cast; story: Story; tags: Tags; r: Rng; floor: number; run: number; t: (text: string) => string }

const upper = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)
const fill = (c: Cast) => (text: string) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => ({ lost: c.lost, guide: c.guide, rival: c.rivalName, town: c.town, thing: c.thing.it, part: c.thing.part, below: c.plot.below }[k] ?? k))

// Lines, by who says them. A narrator has no name.
const tell = (x: Ctx, ...texts: string[]): Line[] => texts.map(text => ({ who: 'none', name: '', text: upper(x.t(text)) }))
const guide = (x: Ctx, text: string): Line => ({ who: 'guide', name: x.c.guide, text: x.t(text) })
const rival = (x: Ctx, text: string): Line => ({ who: 'rival', name: x.c.rivalName, text: x.t(text) })
const lost = (x: Ctx, text: string): Line => ({ who: 'lost', name: x.c.lost, text: x.t(text) })
const voice = (x: Ctx, text: string): Line => ({ who: 'voice', name: '???', text: x.t(text) })
const shot = (x: Ctx, place: Place, lines: readonly Line[], more: Partial<Shot> = {}): Shot => ({ place, floor: x.floor, actors: [], fx: [], lines, ...more })
const HERO: Actor = { who: 'hero', x: 0.3 }
const GUIDE: Actor = { who: 'guide', x: 0.64, flip: true }

type Maker = (x: Ctx) => Omit<SceneOf, 'key' | 'floor'>

const SCENES: Record<SpineKey | AsideKey, Maker> = {
  wake: x => {
    const { r, c, run, story } = x
    const again = run > 0
    const openers = again
      ? ['You wake at the bottom of the first stair. Again. The dust has kept your shape.', 'The door opens before you touch it. It has stopped pretending not to know you.', 'You have done this before. Your hands remember. Your heart is still being told.']
      : ['The door has no handle on this side.', 'It is a small door, for something so large. You have to bow your head to come in.', 'Everyone said that the stairs go down. Nobody mentioned that they go down smiling.']
    const back = story.legacy.lastGuide
    return {
      title: c.plot.name,
      shots: [
        shot(x, 'dark', tell(x, r.of(openers)), { cue: 'open', actors: [{ who: 'hero', x: 0.5, motion: 'fade', dark: true }] }),
        shot(x, 'stairs', tell(x, c.plot.seems, `On the first step, somebody has left ${c.thing.it}.`), { actors: [{ ...HERO, motion: 'left' }], fx: ['embers'] }),
        ...(again ? [shot(x, 'eye', [voice(x, back !== '' && r.is(0.7) ? `${back} asked after you. I did not know what to say.` : r.of(['YOU CAME BACK. THEY DO NOT, USUALLY. COME BACK.', 'I MOVED SOME THINGS. I HOPE YOU LIKE IT.', 'LAST TIME YOU DID NOT SAY GOODBYE. THAT IS ALL RIGHT. THAT IS ALL RIGHT.']))], { cue: 'strange', fx: ['static'] })] : []),
        shot(x, 'title', [], { title: c.plot.name, cue: 'doom', fx: ['stars'] }),
      ],
    }
  },

  guide: x => {
    const { r, c } = x
    return {
      title: r.of(['Someone Is Already Here', 'Company', 'A Light on the Second Stair']),
      shots: [
        shot(x, 'room', tell(x, `There should be nobody here. There is ${c.temper.kind}.`), { cue: 'page', actors: [HERO, { ...GUIDE, motion: 'right' }] }),
        shot(x, 'room', [guide(x, c.temper.hello), guide(x, `${c.guide}. That is me. You are here about {lost}. Everybody who is here is here about {lost}.`)], { actors: [HERO, GUIDE] }),
        shot(x, 'room', [guide(x, r.of(c.temper.quirk)), guide(x, r.of(['I know the way as far as I know the way. After that we will both be surprised.', 'I go down as well. Not far. Far enough.', 'One rule. If I say run, you do not say why.']))], { isClose: true, actors: [{ who: 'guide', x: 0.5, flip: true, motion: 'breathe' }] }),
      ],
      ask: `${c.guide} holds out a hand.`,
      options: [
        { label: 'Take the hand', hint: 'Somebody to rest beside', tag: 'trust', boon: { rest: 0.25 } },
        { label: 'Walk ahead, alone', hint: 'Sharper, and colder', tag: 'alone', boon: { dmg: 0.1, rest: -0.1 } },
        { label: 'Ask what it costs', hint: 'You have met kindness before', tag: 'wary', boon: { gold: 0.12 } },
      ],
    }
  },

  thing: x => {
    const { r, c, tags } = x
    return {
      title: upper(c.thing.it),
      shots: [
        shot(x, 'room', tell(x, `By the light of a dead thing's lantern you take out ${c.thing.it}. ${c.thing.small}`), { cue: 'warm', actors: [{ ...HERO, x: 0.45 }], fx: ['embers'] }),
        shot(x, 'home', tell(x, r.of([`For a moment, you are standing in a kitchen in {town}. It is raining. {lost} has their back to you, and is about to turn round.`, 'For a moment there is a table, and four chairs, and one of them is yours. You did not know that you had a chair.', '{lost} is young here. {lost} is laughing at something you said. You cannot hear what you said.'])), { fx: ['snow'], actors: [{ who: 'lost', x: 0.6, motion: 'fade' }] }),
        shot(x, 'room', [...tell(x, 'Then the corridor again. The drip. The dark.'), tags.has('alone') ? { who: 'none', name: '', text: 'Nobody asks if you are all right. You find that you had been waiting for it.' } : guide(x, r.of([`You went somewhere just now. Do not go there too often. It goes there with you.`, 'It does that. It shows you the door, never the room.', 'Put it away. Not because it is dangerous. Because it is nice.']))], { actors: [HERO, ...(tags.has('alone') ? [] : [GUIDE])] }),
      ],
    }
  },

  clue0: x => clue(x, 0),
  clue1: x => clue(x, 1),
  clue2: x => clue(x, 2),

  rival: x => {
    const { r, c } = x
    return {
      title: r.of(['The Other One', 'You Are Being Followed', 'Not a Monster']),
      shots: [
        shot(x, 'bridge', tell(x, `Halfway across, ${r.of(OMENS)}. And you are not alone on the bridge.`), { cue: 'strange', actors: [HERO, { who: 'rival', x: 0.74, flip: true, dark: true, motion: 'fade' }] }),
        shot(x, 'bridge', [...tell(x, `It is ${c.rival.what}.`), rival(x, c.rival.line)], { actors: [HERO, { who: 'rival', x: 0.7, flip: true }], fx: ['shake'], cue: 'doom' }),
        shot(x, 'bridge', [rival(x, `${c.rivalName}. You will want something to call out. I am after {lost} as well, and I will be quicker, and I am sorry, a bit.`)], { isClose: true, actors: [{ who: 'rival', x: 0.5, flip: true, motion: 'breathe' }] }),
        shot(x, 'bridge', tell(x, `A rope parts. ${c.rivalName} drops, and catches the edge with one hand, and looks up at you, and does not ask.`), { actors: [HERO, { who: 'rival', x: 0.66, up: -9, motion: 'shake' }], fx: ['shake'], cue: 'doom' }),
      ],
      ask: 'One hand, on the edge.',
      options: [
        { label: 'Pull them up', hint: 'You will meet again', tag: 'spare', boon: { guard: 0.12 } },
        { label: 'Take their purse first', hint: 'Then pull them up', tag: 'rob', boon: { gold: 0.2, guard: -0.05 } },
        { label: 'Step over the hand', hint: 'You will meet again', tag: 'cruel', boon: { dmg: 0.18, rest: -0.1 } },
      ],
    }
  },

  fire: x => {
    const { r, c, tags } = x
    const talk = r.some(SMALLTALK, 2)
    const isAlone = tags.has('alone')
    return {
      title: r.of(['A Fire, Somehow', 'The Quiet Floor', 'Nobody Is Hunting Us Just Now']),
      shots: [
        shot(x, 'campfire', tell(x, isAlone ? `You had said alone. ${c.guide} has sat down anyway, exactly as far off as is polite.` : `${c.guide} makes a fire out of nothing that you can see.`), { cue: 'warm', actors: [HERO, GUIDE], fx: ['embers'] }),
        shot(x, 'campfire', [guide(x, talk[0]!), guide(x, talk[1]!)], { actors: [HERO, GUIDE], fx: ['embers'] }),
        shot(x, 'campfire', [guide(x, 'Can I ask you a thing? When you find {lost}. If {lost} does not want to come home.'), ...tell(x, 'The fire pops. It is a good question. You hate it.')], { isClose: true, actors: [{ who: 'guide', x: 0.5, flip: true, motion: 'breathe' }], fx: ['embers'] }),
      ],
      ask: 'What do you say?',
      options: [
        { label: '"Then I will carry them."', hint: 'Stubborn', tag: 'carry', boon: { dmg: 0.1 } },
        { label: '"Then I will sit with them."', hint: 'Patient', tag: 'sit', boon: { rest: 0.2 } },
        { label: '"Why? Do you know something?"', hint: 'Watch the hands, not the face', tag: 'press', boon: { crit: 0.05 } },
      ],
    }
  },

  voice: x => {
    const { r, c, story } = x
    const n = story.legacy.runs
    return {
      title: r.of(['Something Clears Its Throat', 'The Walls Say', 'It Knows a Word']),
      shots: [
        shot(x, 'dark', tell(x, `The torches go out. Not one by one. Politely, all together, as if somebody had asked. ${upper(r.of(OMENS))}.`), { cue: 'strange' }),
        shot(x, 'eye', [voice(x, c.plot.whisper)], { cue: 'doom', fx: ['static', 'shake'] }),
        shot(x, 'eye', [voice(x, r.of(['YOU HIT VERY HARD. I DO NOT MIND. IT IS NICE TO BE FELT.', 'THEY TOLD YOU THAT I AM THE BAD THING. DID THEY SAY WHO TOLD THEM?', 'I HAVE COUNTED YOUR FOOTSTEPS. IT IS THE LONGEST CONVERSATION I HAVE EVER HAD.', 'WHEN YOU SLEEP I HOLD THE CEILING UP. I DO NOT SAY IT TO BE THANKED.'])), ...(n >= 2 ? [voice(x, `THIS IS TIME NUMBER ${n + 1}. YOU ARE KINDER WHEN YOU ARE TIRED. I WAIT FOR THAT.`)] : [])], { fx: ['static'] }),
        shot(x, 'room', tell(x, 'And the torches are lit, and always were, and the wall is a wall. Your hand is flat against it. You do not remember putting it there. It is warm.'), { actors: [{ ...HERO, x: 0.5 }] }),
      ],
    }
  },

  deal: x => {
    const { r, c } = x
    return {
      title: r.of(['Halfway', 'A Table, Laid for Two', 'Terms']),
      shots: [
        shot(x, 'throne', tell(x, `Halfway down, there is a chair, and in the chair a coat, and in the coat there is nobody at all.`), { cue: 'strange', actors: [{ ...HERO, x: 0.22 }, { who: 'keeper', x: 0.5, up: 5, motion: 'breathe' }] }),
        shot(x, 'throne', [{ who: 'keeper', name: 'The Keeper', text: r.of(['Sit. I speak for what is below. It has asked me to be charming, so do make allowances.', 'I am the half of it that has manners. You will meet the other half.', 'You have been so loud, and it has been so patient. I am here to talk about the difference.']) }], { isClose: true, actors: [{ who: 'keeper', x: 0.5, up: 5, motion: 'breathe' }] }),
        shot(x, 'throne', [{ who: 'keeper', name: 'The Keeper', text: x.t(`It would like to give you something. It does not know how, so I will put it as a bargain. You people like those. Give it {part}, out of {thing}, and it will lend you its arm.`) }], { actors: [{ ...HERO, x: 0.22 }, { who: 'keeper', x: 0.5, up: 5 }], fx: ['red'] }),
      ],
      ask: x.t(`Give up {part}?`),
      options: [
        { label: x.t('Give it {part}'), hint: 'You will not remember what it was', tag: 'gave', boon: { dmg: 0.35, rest: -0.2 } },
        { label: 'Keep it', hint: 'It is not much. It is yours', tag: 'kept', boon: { guard: 0.2 } },
        { label: 'Offer to listen, instead', hint: 'No one has tried that', tag: 'listen', boon: { crit: 0.06, rest: 0.1 } },
      ],
    }
  },

  turn: x => {
    const { c, tags } = x
    const [a, b, d] = c.plot.turn
    return {
      title: 'What It Is About',
      shots: [
        shot(x, c.plot.id === 'play' ? 'crowd' : c.plot.id === 'garden' ? 'heart' : c.plot.id === 'war' ? 'graves' : c.plot.id === 'mirror' ? 'mirror' : c.plot.id === 'debt' ? 'library' : 'home', tell(x, a!), { cue: 'strange', actors: [{ ...HERO, x: 0.28 }, ...(c.plot.id === 'mirror' || c.plot.id === 'garden' || c.plot.id === 'play' ? [{ who: 'lost', x: 0.66, flip: true } as Actor] : [])] }),
        shot(x, 'dark', tell(x, b!), { actors: [{ who: 'hero', x: 0.5, motion: 'breathe' }], isClose: true }),
        shot(x, c.plot.id === 'play' ? 'eye' : c.plot.id === 'sleeper' ? 'sky' : 'dark', tell(x, d!), { cue: 'doom', fx: ['flash', 'shake'], actors: c.plot.id === 'play' || c.plot.id === 'sleeper' ? [] : [{ who: 'hero', x: 0.5, dark: true }] }),
        shot(x, 'title', tell(x, c.plot.is, ...(tags.has('gave') ? [`You reach for {part}, to hold on to. There is a gap there, with clean edges.`] : [])), { fx: ['rewind'], actors: [] }),
      ],
    }
  },

  liar: x => {
    const { c, r, tags } = x
    const isWarned = tags.has('press') || tags.has('wary')
    const by = c.liar
    const confession: Record<Cast['liar'], readonly Line[]> = {
      guide: [guide(x, c.temper.doubt), guide(x, 'I am how it finds people. I walk them down. I have always walked them down. You are the first one that I hoped would turn round.')],
      rival: [rival(x, 'I found {lost} weeks ago. {lost} asked me to keep you away, and I said I would, and I have been rather bad at it.'), rival(x, 'I was never racing you. I was in front so that things would get to me first.')],
      lost: [lost(x, 'You were not meant to find me. I left you clues that went the wrong way. You are so stubborn. You followed them the right way.'), lost(x, 'I am not trapped here. I did not know how to say it, so I let you think it. For a hundred floors.')],
      voice: [voice(x, 'I TOLD YOU THAT I WAS BELOW. IT WAS EASIER THAN SAYING THAT I AM EVERYWHERE.'), voice(x, 'THERE IS NO BOTTOM. I MAKE IT AS YOU WALK. I DID NOT WANT YOU TO ARRIVE, BECAUSE THEN YOU WOULD GO.')],
    }
    const who: Actor = by === 'voice' ? { who: 'keeper', x: 0.62, dark: true } : { who: by, x: 0.62, flip: true }
    return {
      title: isWarned ? 'You Knew, Though' : r.of(['The Lie', 'Hands Where I Can See Them', 'Say It Again, Slower']),
      shots: [
        shot(x, 'stairs', tell(x, isWarned ? 'You had been watching the hands. You see it a full second before it comes.' : 'It is a small thing. A word in the wrong place. And then the whole of it comes away in your hand, like wallpaper.'), { cue: 'strange', actors: [HERO, { ...who, dark: true }] }),
        shot(x, by === 'voice' ? 'eye' : 'stairs', confession[by].slice(0, 1), { isClose: by !== 'voice', actors: by === 'voice' ? [] : [{ ...who, x: 0.5, motion: 'breathe' }], fx: by === 'voice' ? ['static'] : [] }),
        shot(x, by === 'voice' ? 'eye' : 'stairs', confession[by].slice(1), { actors: by === 'voice' ? [] : [HERO, who], fx: by === 'voice' ? ['static', 'tears'] : ['tears'] }),
      ],
      ask: 'You have a blade in your hand. You have had it all along.',
      options: [
        { label: 'Forgive it', hint: 'It costs something', tag: 'forgive', boon: { guard: 0.15, rest: 0.15 } },
        { label: 'Use it', hint: 'Anger is also a light', tag: 'anger', boon: { dmg: 0.25, guard: -0.1 } },
        { label: 'Say nothing. Keep walking', hint: 'Let them wonder', tag: 'silent', boon: { crit: 0.06 } },
      ],
    }
  },

  duel: x => {
    const { c, tags } = x
    const was = tags.has('spare') ? 'spare' : tags.has('rob') ? 'rob' : 'cruel'
    const open = { spare: 'You pulled me up. I have been trying to work out why. It is extremely annoying.', rob: 'You have my purse. It had a picture in it. I would like the picture.', cruel: 'It was a long way down. I had time to think about your boots.' }[was]
    return {
      title: `${c.rivalName}`,
      shots: [
        shot(x, 'graves', [...tell(x, `${c.rivalName} is sitting on the last stair, with their weapon laid across their knees.`), rival(x, open)], { cue: 'doom', actors: [HERO, { who: 'rival', x: 0.68, flip: true }], fx: ['snow'] }),
        shot(x, 'graves', tell(x, was === 'spare' ? 'You fight. Neither of you means it. It is the best fight of your life.' : 'You fight. There is no music to it. It goes on much longer than the songs would say.'), { actors: [{ ...HERO, x: 0.42, motion: 'left' }, { who: 'rival', x: 0.58, flip: true, motion: 'right' }], fx: ['flash', 'shake'], cue: 'doom' }),
        shot(x, 'graves', [...tell(x, `${c.rivalName} goes down on one knee. You could end it here. ${c.rivalName} looks almost relieved.`)], { isClose: true, actors: [{ who: 'rival', x: 0.5, flip: true, up: -3, motion: 'breathe' }], fx: ['snow'] }),
      ],
      ask: `${c.rivalName} waits.`,
      options: [
        { label: 'Hold out a hand', hint: 'The same hand, or a new one', tag: 'mercy', boon: { guard: 0.15, dmg: 0.08 } },
        { label: 'Finish it', hint: 'Take what they were carrying', tag: 'kill', boon: { dmg: 0.3, rest: -0.15 } },
        { label: 'Sit down beside them', hint: 'You are both so tired', tag: 'beside', boon: { rest: 0.3 } },
      ],
    }
  },

  night: x => {
    const { c, r, tags, story } = x
    const hasRival = tags.has('mercy') || tags.has('beside')
    const isKind = !tags.has('anger')
    return {
      title: r.of(['The Last Fire', 'Before', 'One More Night']),
      shots: [
        shot(x, 'campfire', tell(x, hasRival ? `There are three around the fire tonight. Nobody remarks on it. ${c.rivalName} is bad at cooking, and proud of it.` : tags.has('kill') ? 'There is room at this fire for one more. You keep on looking at the space.' : 'It is a small fire. You keep it small, so that it lasts.'), { cue: 'warm', fx: ['embers'], actors: [HERO, GUIDE, ...(hasRival ? [{ who: 'rival', x: 0.86, flip: true } as Actor] : [])] }),
        shot(x, 'campfire', [guide(x, r.of(['Whatever is behind that door: it has never had anybody get this far who was still themselves. I thought you should know that. It is a compliment.', 'I have thought about what I would do, up there. I got as far as a window. A window that opens.', 'If you do not come back I will tell people. I will make you taller. I will leave out the humming.'])), ...(hasRival ? [rival(x, c.rival.mercy)] : [])], { fx: ['embers'], actors: [HERO, GUIDE, ...(hasRival ? [{ who: 'rival', x: 0.86, flip: true } as Actor] : [])] }),
        shot(x, 'campfire', [guide(x, isKind ? c.temper.bye : 'You are still angry with me. Good. Take it in there with you. It is warm, and it is yours, and you can put it down afterwards.')], { isClose: true, fx: ['embers'], actors: [{ who: 'guide', x: 0.5, flip: true, motion: 'breathe' }] }),
        ...(story.legacy.runs > 0 ? [shot(x, 'dark', [voice(x, 'ARE YOU SCARED? I AM. I NEVER KNOW WHICH ONE YOU WILL PICK.')], { fx: ['static'], cue: 'strange' })] : []),
      ],
    }
  },

  door: x => {
    const { c, tags, story } = x
    const truth: Option = { label: 'Ask it what it wants', hint: 'You have been here before', tag: 'end-true', boon: { dmg: 0.2, crit: 0.05, rest: 0.2 } }
    return {
      title: 'The Last Door',
      shots: [
        shot(x, 'door', tell(x, 'It is the same door that you came in by. The same small door. You have to bow your head.'), { cue: 'doom', actors: [{ who: 'hero', x: 0.5, dark: true, motion: 'rise' }], fx: ['rays'] }),
        shot(x, 'heart', tell(x, `Behind it is ${c.plot.below}. It has been waiting so long that it has gone the shape of waiting.`), { cue: 'doom', fx: ['shake', 'red'], actors: [{ ...HERO, x: 0.2 }] }),
        shot(x, 'eye', [voice(x, c.plot.final)], { cue: 'strange', fx: ['static', 'flash'] }),
        shot(x, 'heart', [...tell(x, 'It is going to be a fight. It was always going to be a fight. But you get to decide what the fight is for.'), ...(tags.has('listen') ? [voice(x, 'YOU LISTENED, ONCE. I KEPT THAT.')] : [])], { actors: [{ ...HERO, x: 0.2 }], fx: ['red', 'embers'] }),
      ],
      ask: 'What is it for?',
      options: [
        { label: 'To break this place', hint: 'No more doors', tag: 'end-break', boon: { dmg: 0.3 } },
        { label: 'To take its place', hint: 'Somebody has to', tag: 'end-stay', boon: { guard: 0.35 } },
        { label: 'So that they can go', hint: 'Not you. Them', tag: 'end-give', boon: { rest: 0.4, crit: 0.05 } },
        ...(canBeTrue(story) ? [truth] : []),
      ],
    }
  },

  end: x => {
    const { c, story, tags } = x
    const how = endOf(story)
    const e = c.plot.ends[how]
    const [a, b, d] = e.lines
    const cost = tags.has('gave') ? 'You never do find out what it was that you gave away. Sometimes, near music, you nearly do.' : tags.has('kill') ? `There is a card on the mat, some mornings, with no name on it. You know whose hand it is. It cannot be ${c.rivalName}'s.` : ''
    const company = tags.has('mercy') || tags.has('beside') ? `${c.rivalName} walks with you a while. "Same time next year?" It is a joke. You are nearly sure.` : ''
    const setting: Place = how === 'break' ? 'sky' : how === 'stay' ? 'throne' : how === 'give' ? 'home' : 'heart'
    return {
      title: e.title,
      shots: [
        shot(x, 'heart', tell(x, `It falls. ${upper(c.plot.below)}. And in the quiet you can hear your own breath, and one other.`), { cue: 'doom', fx: ['flash', 'shake', 'embers'], actors: [{ ...HERO, x: 0.28 }, { who: 'lost', x: 0.7, flip: true, motion: 'fade' }] }),
        shot(x, setting, tell(x, a!), { cue: 'warm', actors: how === 'stay' ? [{ who: 'hero', x: 0.5 }] : [HERO, { who: 'lost', x: 0.62, flip: true }] }),
        shot(x, setting, tell(x, b!), { actors: how === 'give' ? [{ who: 'lost', x: 0.55, flip: true }] : how === 'stay' ? [{ who: 'hero', x: 0.5 }, { who: 'lost', x: 0.86, motion: 'gone' }] : [HERO, { who: 'lost', x: 0.62, flip: true }], fx: how === 'true' ? ['stars'] : [] }),
        shot(x, how === 'true' ? 'eye' : setting, tell(x, d!), { cue: 'warm', fx: how === 'break' ? ['rays'] : ['embers'], actors: how === 'true' ? [] : [{ who: how === 'give' ? 'lost' : 'hero', x: 0.5, motion: 'breathe' }] }),
        ...(cost !== '' || company !== '' ? [shot(x, 'stairs', tell(x, ...[company, cost].filter(q => q !== '')), { actors: [{ ...HERO, motion: 'breathe' }, ...(company !== '' ? [{ who: 'rival', x: 0.5 } as Actor] : [])], fx: ['snow'] })] : []),
        shot(x, 'title', [], { title: e.title, cue: 'end', fx: ['stars'] }),
        shot(x, 'dark', how === 'true'
          ? [voice(x, 'THAT IS A NEW ONE.'), voice(x, 'THERE ARE MORE STAIRS, IF YOU WANT. YOU DO NOT HAVE TO. I WILL LEAVE THE LIGHT ON.')]
          : tell(x, 'And a long way down, where there should be nothing left at all, a small door that nobody closed moves a little in the draft.'), { cue: 'strange', fx: how === 'true' ? ['static'] : [] }),
      ],
    }
  },

  // ---------- asides ----------

  shop: x => ({
    title: 'Everything Must Go',
    shots: [
      shot(x, 'room', tell(x, 'There is a shop. There is no reason for there to be a shop. The slime behind the counter is wearing a tie.'), { cue: 'page', actors: [HERO, { who: 'foe', foe: 'Sewer slime', x: 0.68 }] }),
      shot(x, 'room', [{ who: 'foe', name: 'Slime', text: x.r.of(['Blorp. (It gestures at a jar labelled YOUR SECOND BEST IDEA. It is priced to move.)', 'Blorp? (It shows you a small box of SPARE COURAGE. It has been opened. Someone has had one.)', 'Blorp! (It is a bottle of LAST TUESDAY. You had wondered where that went.)']) }], { isClose: true, actors: [{ who: 'foe', foe: 'Sewer slime', x: 0.5, motion: 'breathe' }] }),
    ],
    ask: 'It waits, professionally.',
    options: [
      { label: 'Buy it', hint: 'It wraps it beautifully', tag: 'bought', boon: { crit: 0.04, gold: -0.05 } },
      { label: 'Haggle', hint: 'It respects this', tag: 'haggled', boon: { gold: 0.12 } },
    ],
  }),
  grave: x => ({
    title: 'Room for One',
    shots: [
      shot(x, 'graves', tell(x, `A row of stones, and on each the same thing: HERE LIES A HERO. SO CLOSE. The last of them is dated ${x.r.of(['tomorrow', 'today, a bit later', 'the day you were born'])}.`), { cue: 'strange', actors: [HERO], fx: ['snow'] }),
      shot(x, 'graves', tell(x, 'Someone has left flowers on yours. They are quite good flowers. You check over your shoulder, and then you smell them.'), { isClose: true, actors: [{ who: 'hero', x: 0.5, motion: 'breathe' }] }),
    ],
    ask: 'The flowers?',
    options: [
      { label: 'Take one', hint: 'You are not using them yet', tag: 'flower', boon: { rest: 0.12 } },
      { label: 'Share them along the row', hint: 'It takes most of an hour', tag: 'shared', boon: { guard: 0.1 } },
    ],
  }),
  game: x => ({
    title: 'Best of Three',
    shots: [
      shot(x, 'bridge', tell(x, 'A skeleton is sitting at a small table. It has set out two cups, and three shells, and the kind of patience that you only get by being dead.'), { cue: 'page', actors: [HERO, { who: 'foe', foe: 'Skeleton', x: 0.68 }] }),
      shot(x, 'bridge', [{ who: 'foe', name: 'Skeleton', text: 'Click. Clack. (It moves the shells. It is not even trying to be hard to follow. It is lonely.)' }], { actors: [HERO, { who: 'foe', foe: 'Skeleton', x: 0.6, motion: 'breathe' }] }),
    ],
    ask: 'Which shell?',
    options: [
      { label: 'The left one', hint: 'Obviously', tag: 'left', boon: { gold: 0.1 } },
      { label: 'The middle one', hint: 'Too obvious', tag: 'middle', boon: { crit: 0.03 } },
      { label: 'Lose on purpose', hint: 'You see its shoulders lift', tag: 'lose', boon: { rest: 0.15 } },
    ],
  }),
  letter: x => ({
    title: 'Undelivered',
    shots: [
      shot(x, 'library', tell(x, `A letter, addressed to you, in a hand you half know. It says: "${x.r.of(['By now you will have met {guide}. Do not believe the first thing, or the last. The middle is all true.', 'You are doing it again, with your shoulders. Put them down. There.', 'I was going to warn you about the next floor, but you are always so much funnier when I do not.', 'If you can read this then I got the address right this time. Turn left more. Love.'])}"`), { cue: 'warm', actors: [HERO] }),
      shot(x, 'library', tell(x, 'It is not signed. It is in your handwriting.'), { isClose: true, actors: [{ who: 'hero', x: 0.5, motion: 'breathe' }], cue: 'strange' }),
    ],
  }),
  choir: x => ({
    title: 'They Were Practicing',
    shots: [
      shot(x, 'crowd', tell(x, 'You kick open the door. Eleven monsters, in two rows, holding sheet music, stop on the high note.'), { cue: 'page', actors: [{ ...HERO, x: 0.2 }, { who: 'foe', foe: 'Skeleton', x: 0.5 }, { who: 'foe', foe: 'Eye onion', x: 0.66 }, { who: 'foe', foe: 'Mummy', x: 0.84 }] }),
      shot(x, 'crowd', tell(x, 'Nobody moves. The smallest turns its page, and it is the loudest page that has ever been turned.'), { actors: [{ ...HERO, x: 0.2 }, { who: 'foe', foe: 'Skeleton', x: 0.5 }, { who: 'foe', foe: 'Eye onion', x: 0.66 }, { who: 'foe', foe: 'Mummy', x: 0.84 }] }),
    ],
    ask: 'Well?',
    options: [
      { label: 'Sing the low part', hint: 'They were missing one', tag: 'sang', boon: { rest: 0.15, guard: 0.05 } },
      { label: 'Close the door again', hint: 'Gently', tag: 'closed', boon: { crit: 0.03 } },
      { label: 'Attack', hint: 'You came here to fight', tag: 'boo', boon: { dmg: 0.12, rest: -0.05 } },
    ],
  }),
  stairs: x => ({
    title: 'The Same Stair',
    shots: [
      shot(x, 'stairs', tell(x, 'You have been going down this stair for an hour. There is a chip in the ninth step. You have passed it forty times.'), { cue: 'strange', actors: [{ ...HERO, motion: 'left' }] }),
      shot(x, 'stairs', tell(x, x.tags.has('alone') ? 'You sit down on the ninth step and refuse. After a while, the stairs give a sort of cough, and end.' : `"It is shy," says ${x.c.guide}. "It does not have a next room ready. Give it a minute." You give it a minute. You can hear furniture.`), { actors: [HERO, ...(x.tags.has('alone') ? [] : [GUIDE])] }),
    ],
  }),
  pet: x => ({
    title: 'It Has Followed You',
    shots: [
      shot(x, 'room', tell(x, 'It is about as big as your boot, and it is meant to be a monster. It has been attacking your ankle for three floors.'), { cue: 'page', actors: [HERO, { who: 'foe', foe: 'Shore crab', x: 0.6 }] }),
      shot(x, 'room', tell(x, 'It stops when you stop. It looks up. It growls: a sound like a very small door.'), { isClose: true, actors: [{ who: 'foe', foe: 'Shore crab', x: 0.5, motion: 'shake' }] }),
    ],
    ask: 'It growls again.',
    options: [
      { label: 'Growl back', hint: 'Establish terms', tag: 'growl', boon: { dmg: 0.08 } },
      { label: 'Give it a crumb', hint: 'You will regret this', tag: 'crumb', boon: { rest: 0.12 } },
    ],
  }),
  boast: x => ({
    title: 'The Hero\'s Wall',
    shots: [
      shot(x, 'library', tell(x, `Everybody who got this far has written something on the wall. THE BIG ONE IS AFRAID OF WHISTLING. DO NOT EAT THE MOSS. I ATE THE MOSS. ${x.r.of(['TELL MY SISTER SHE WAS RIGHT ABOUT THE MOSS.', 'THE MOSS IS FINE ACTUALLY.', 'MOSS UPDATE: I CAN SEE THROUGH TIME.'])}`), { cue: 'page', actors: [HERO] }),
    ],
    ask: 'There is a space, at about your height.',
    options: [
      { label: 'Write something helpful', hint: 'For whoever is next', tag: 'helpful', boon: { guard: 0.08 } },
      { label: 'Write something rude', hint: 'It feels wonderful', tag: 'rude', boon: { dmg: 0.08 } },
      { label: 'Try the moss', hint: '...', tag: 'moss', boon: x.r.is(0.5) ? { crit: 0.08 } : { rest: -0.05, crit: 0.05 } },
    ],
  }),
  well: x => ({
    title: 'A Well, Going Up',
    shots: [
      shot(x, 'well', tell(x, 'It is a well, but the water is on the ceiling. A bucket hangs from it by a rope, upward. You can see stars in it, and one of them is looking for something.'), { cue: 'strange', actors: [HERO], fx: ['stars'] }),
    ],
    ask: 'You have a coin.',
    options: [
      { label: 'Drop it upward', hint: 'Make a wish', tag: 'wish', boon: { crit: 0.04, gold: -0.03 } },
      { label: 'Drink', hint: 'It tastes of last week', tag: 'drank', boon: { rest: 0.15 } },
      { label: 'Take the coins already in it', hint: 'Other people\'s wishes', tag: 'wishes', boon: { gold: 0.2, crit: -0.02 } },
    ],
  }),
  dream: x => ({
    title: 'You Slept, It Seems',
    shots: [
      shot(x, 'sky', tell(x, x.r.of(['You dream that you are very big, and very quiet, and that someone small is walking about inside you with a light.', 'You dream that somebody is watching you through a window. They are at a desk. They are meant to be working.', 'You dream about a hand, on a wall, from the wall\'s side.'])), { cue: 'strange', fx: ['stars'] }),
      shot(x, 'room', tell(x, 'You wake with your boots on. There is a blanket over you. You do not have a blanket.'), { actors: [{ ...HERO, x: 0.5, motion: 'breathe' }] }),
    ],
  }),
}

function clue(x: Ctx, i: 0 | 1 | 2): Omit<SceneOf, 'key' | 'floor'> {
  const { r, c, tags } = x
  const place = r.of(['room', 'library', 'graves', 'stairs'] as const)
  const isAlone = tags.has('alone') && i === 0
  const after = [
    ['You did not see that. I did not see that either. We are both terrible at seeing.', 'It wants you to look. That does not make it a lie.', 'Every time I come past here, it is a bit further along. As if it were being written.'],
    ['Stop. Think about who told you why you were coming here. Not what they said. Who.', 'I have a bad feeling, and I collect them, so I would know.', 'You are quieter than you were. It has noticed that too.'],
    ['We could go back up. I am only saying the words, so that they have been said.', 'I think you know. I think you have known for about ten floors.', 'Whatever you are thinking, think it more softly.'],
  ][i]!
  return {
    title: [r.of(['A Detail', 'Something Left Out', 'Odd']), r.of(['A Second Detail', 'It Does Not Add Up', 'Look Again']), r.of(['It Adds Up', 'The Third Thing', 'Do Not Turn the Page'])][i]!,
    shots: [
      shot(x, place, tell(x, `${upper(r.of(OMENS))}. You slow down.`), { cue: i === 2 ? 'strange' : 'page', actors: [{ ...HERO, motion: 'left' }] }),
      shot(x, place, tell(x, c.plot.clue[i]!), { actors: [{ ...HERO, x: 0.5, motion: 'breathe' }], isClose: true }),
      shot(x, place, isAlone ? tell(x, 'There is nobody to say it to. You say it anyway, under your breath.') : [guide(x, r.of(after))], { actors: [HERO, ...(isAlone ? [] : [GUIDE])] }),
    ],
    ...(i === 1
      ? {
          ask: 'What do you do with that?',
          options: [
            { label: 'Write it down', hint: 'Facts are heavy, and they keep', tag: 'facts', boon: { crit: 0.04 } },
            { label: 'Put it out of your mind', hint: 'There is a fight to be had', tag: 'deny', boon: { dmg: 0.12 } },
          ],
        }
      : {}),
  }
}

// ---------- the scene to show ----------

// The next scene that waits, or null. Always the same one, word for word, until
// it has been watched to its end.
export function sceneOf(s: Save): SceneOf | null {
  if (waiting(s) === 0) return null
  return sceneAt(s, storyOf(s).seen)
}
export function sceneAt(s: Pick<Save, 'story' | 'ascensions'>, i: number): SceneOf | null {
  const story = storyOf(s)
  const beat = beatsOf(story, s.ascensions)[i]
  if (beat === undefined) return null
  const c = castOf(story)
  const key = beat.key.replace('aside-', '') as SpineKey | AsideKey
  const x: Ctx = { c, story, tags: tagsOf(story), r: rngOf(story.seed, 100 + i), floor: Math.min(beat.floor, depthsOf(s.ascensions)), run: s.ascensions, t: fill(c) }
  return { ...SCENES[key](x), key: beat.key, floor: beat.floor }
}

// A scene watched to its end, with what was picked in it, or skipped (null: the
// first way out, so that the story still holds together).
export function finish(s: Save, key: string, option: number | null): Save {
  const scene = sceneOf(s)
  if (scene === null || scene.key !== key) return s
  const story = storyOf(s)
  const got = scene.options?.[option ?? 0]
  const picks = got === undefined ? story.picks : [...story.picks, { tag: got.tag, boon: got.boon }]
  const next: Story = { ...story, seen: story.seen + 1, picks }
  if (scene.key !== 'end') return { ...s, story: next }
  const legacy: Legacy = {
    ends: [...new Set([...story.legacy.ends, `${castOf(story).plot.id}:${endOf(next)}`])],
    plots: [...story.legacy.plots, castOf(story).plot.id].slice(-12),
    runs: story.legacy.runs + 1,
    spared: story.legacy.spared + (tagsOf(next).has('mercy') || tagsOf(next).has('beside') ? 1 : 0),
    struck: story.legacy.struck + (tagsOf(next).has('kill') ? 1 : 0),
    lastGuide: castOf(story).guide,
  }
  return { ...s, story: { ...next, legacy } }
}

// Who waits at the bottom, by this run's name for it.
export const finalName = (story: Story): string => upper(castOf(story).plot.below)

export const ENDINGS = PLOTS.length * 4
export const plotName = (s: Save) => castOf(storyOf(s)).plot.name
