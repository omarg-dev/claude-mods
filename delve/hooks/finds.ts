import { shot, way } from './tale'
import type { Find } from './tale'

// The finds: scenes that belong to a place, a hero, a thing you own or
// something you did. Each is seen once, in whatever run it fits. SPOILERS.

const S = shot

// The hero's looks, by how good the armor is.
const [WANDERER, ATHLETE, TROOPER, PLUMED, ROYAL, VOID] = [0, 1, 2, 3, 4, 5]

export const FINDS: readonly Find[] = [
  // ---------- who you are, where it matters ----------
  {
    key: 'wanderer-temple', rumor: 'Travellers in plain clothes are welcome at the temple.', areas: [3],
    when: x => x.tier('armor') === WANDERER,
    play: () => ({
      title: 'No Armor',
      shots: [
        S('here', 'hero .3 left, Bandit .66', ['A bandit steps out, looks at you, and lowers his sword.', 'Dancer: Leave that one. Look at those sandals. That one walked here.'], { cue: 'page' }),
        S('here', 'hero .3, Knife dancer .62', ['The temple has a rule: a traveller with no armor is a guest. Nobody has used it for a hundred years, because nobody has been that brave, or that broke.', 'They give you tea. It is very sweet. Nobody asks what you are here for.'], { cue: 'warm' }),
      ],
      ask: 'They ask if they can give you something for the road.',
      options: [way('A blessing', 'It cannot be sold', 'blessed', { guard: 0.2 }, 'temple-guest'), way('More tea', 'It really is good', 'tea', { rest: 0.3 }, 'temple-guest')],
    }),
  },
  {
    key: 'athlete-sewers', rumor: 'Somebody in the sewers is looking for a pair of strong arms.', areas: [1],
    when: x => x.tier('armor') === ATHLETE,
    play: () => ({
      title: 'Home Turf',
      shots: [
        S('here', 'hero .3 left', ['You stop. You know this smell. You know that pipe. There is a dent in it the exact size of your fist.', 'You trained here. Not this time. Some other time.'], { cue: 'strange' }),
        S('here', 'hero .3, Giant rat .66', ['A giant rat comes round the corner, sees you, and sits down like a dog.', 'It drops a towel at your feet. It has kept it dry.'], { cue: 'warm' }),
        S('here', 'hero .5 breathe', ['On the wall somebody has been counting push-ups. The number is ridiculous. It is in your handwriting.'], { isClose: true }),
      ],
      ask: 'The rat looks at the pipe, then at you.',
      options: [way('Hit the pipe', 'For old times', 'pipe', { dmg: 0.25 }, 'rat-friend'), way('Take the rat for a run', 'It has been waiting for ages', 'jog', { rest: 0.25, guard: 0.05 }, 'rat-friend')],
    }),
  },
  {
    key: 'trooper-planet', rumor: 'The greys on the alien planet are waiting for a soldier in a mask.', areas: [7],
    when: x => x.tier('armor') === TROOPER,
    play: x => ({
      title: 'First Contact',
      shots: [
        S('here', 'hero .3 left, Grey gunner .66', ['Every grey on the ridge has a gun on you. You have a gun on every grey on the ridge.', 'Nobody shoots.'], { cue: 'doom', fx: ['shake'] }),
        S('here', 'hero .3, Grey gunner .6', ['Grey: You have the mask. You are the one who came before.', 'you: Before what?', 'Grey: Before the first floor. There was no dungeon. There was a hole in the ground, and you were sent to see how deep it was.'], { cue: 'strange' }),
        S('here', 'hero .5 breathe', ['Your radio clicks. It has been dead since you found it. A voice says: "Team one, report. Team one, how deep does it go?"', 'It is a recording. It has been playing for a very long time.'], { isClose: true, cue: 'doom', fx: ['static'] }),
        S('here', 'hero .3, Grey gunner .6', ['Grey: We were sent too. By someone else, from the other side. It let us in and it never let us out. It wanted to know what we were.', x.found('void-asteroids') ? 'you: I think I have met the end of this story. In black armor.' : 'So this place is older than the castle. Older than the town. Somebody dug down and found it already here.']),
      ],
      ask: 'You are still holding the radio.',
      options: [
        way('Answer it: "It goes all the way down."', 'The greys salute. Three fingers', 'report', { crit: 0.08 }, 'grey-truce'),
        way('Give the radio to the greys', 'They have a home to call too', 'radio', { guard: 0.25 }, 'grey-truce'),
        way('Shoot the radio', 'You were never on that team', 'silence', { dmg: 0.3 }, 'off-the-record'),
      ],
    }),
  },
  {
    key: 'plumed-siege', rumor: 'On the old battlefield they still keep a place for a knight with a plume.', areas: [5],
    when: x => x.tier('armor') === PLUMED,
    play: () => ({
      title: 'Reinforcements',
      shots: [
        S('here', 'hero .3 left, Siege knight .62, Shield guard .8', ['A horn sounds. Nobody attacks. The whole line turns to look at the plume on your helmet.', 'Recruit: Sir! They\'ve come! I TOLD you they would come!'], { cue: 'doom' }),
        S('here', 'hero .3, Shield guard .62', ['They have been holding this wall for longer than the wall has been here. They were told that a knight with a plume would come and relieve them.', 'It is just a hat. You bought it for the armor.'], { cue: 'strange' }),
      ],
      ask: 'Four hundred people are waiting for you to say something.',
      options: [
        way('"You are relieved."', 'It takes them a while to put down the shields', 'relieved', { rest: 0.35 }, 'relieved-siege'),
        way('"Hold the line. With me."', 'They cheer so loud that the wall shakes', 'line', { dmg: 0.25 }, 'led-siege'),
      ],
    }),
  },
  {
    key: 'royal-castle', rumor: 'The castle has an empty post by the throne, and a uniform to match.', areas: [0], from: 101,
    when: x => x.tier('armor') === ROYAL,
    play: () => ({
      title: 'The Guard Returns',
      shots: [
        S('throne', 'hero .3 left', ['The throne room is empty. There are two spots worn into the carpet, one on each side of the throne, where two guards used to stand.', 'Your boots fit the left one.'], { cue: 'strange' }),
        S('throne', 'hero .38, Skeleton .64', ['A skeleton in the rags of the same uniform is standing in the right one. It looks at you. Its jaw drops, and it has to pick it up.', 'Skeleton: You said five minutes.'], { cue: 'warm' }),
        S('throne', 'hero .38, Skeleton .62', ['Skeleton: There was a king. He lost his way one night looking for the kitchen. We were meant to watch him. You went to look for him.', 'Skeleton: Did you find him?']),
      ],
      ask: 'It has waited a very long time to ask.',
      options: [
        way('"He got home safe."', 'You have no idea. It believes you', 'king-safe', { guard: 0.25 }, 'kind-lie'),
        way('"I\'m still looking."', 'It nods, and goes back to its post', 'king-lost', { crit: 0.06 }, 'true-guard'),
        way('Stand with it for five minutes', 'It is the least you can do', 'post', { rest: 0.3 }, 'true-guard'),
      ],
    }),
  },
  {
    key: 'void-asteroids', rumor: 'Out among the asteroids, something wears the same black armor as you.', areas: [9],
    when: x => x.tier('armor') === VOID,
    play: () => ({
      title: 'The Last One to Wear It',
      shots: [
        S('here', 'hero .3 left, Void reaper .68 dark', ['It is standing at the edge of the last rock, looking out. It wears your armor. It has worn it for much longer.'], { cue: 'doom', fx: ['stars'] }),
        S('here', 'hero .3, Void reaper .62', ['Watcher: This is as strong as anyone gets. I did it all. Every floor, every sword. I thought there would be something at the end.', 'Watcher: So I went on past the end. There is nothing there. You just stop being anyone.'], { cue: 'strange', fx: ['stars'] }),
        S('here', 'hero .5 breathe', ['The reapers were heroes who got everything and kept on going down.', 'You check your hands. They are still yours.'], { isClose: true, cue: 'doom' }),
      ],
      ask: 'It would like to know your name. It has forgotten its own.',
      options: [
        way('Tell it', 'It says it twice, to keep it', 'named', { guard: 0.2, rest: 0.1 }, 'reaper-named'),
        way('Ask it to turn round', 'It has not looked back for a thousand years', 'turned', { dmg: 0.3 }, 'reaper-turned'),
      ],
    }),
  },

  // ---------- the eye: your own, and the one that watches ----------
  {
    key: 'eye-amber', rumor: 'With a keener eye, you might notice who is watching.', areas: [2, 8],
    when: x => x.tier('eye') >= 2,
    play: () => ({
      title: 'Eye Contact',
      shots: [
        S('here', 'hero .3 left, Winged eye .66', ['All of these monsters have eyes. You have seen a hundred of them. This is the first time that you see what they are looking at.', 'They are not looking at you. They look at your eye, the one you bought in the shop.'], { cue: 'strange' }),
        S('eye', '', ['So you look back, properly, through that eye. And for a second you see yourself, from above, standing among the vegetables.', 'IT: OH! YOU CAN SEE ME.'], { cue: 'doom', fx: ['static'] }),
        S('here', 'hero .5 breathe', ['The eyes down here are all one eye. It is the dungeon\'s. And you have been carrying a piece of it around.'], { isClose: true }),
      ],
      ask: 'It blinks. It is waiting for you to do something.',
      options: [
        way('Wave', 'Every eye on the floor waves a stalk back', 'wave', { crit: 0.06 }, 'eye-friend'),
        way('Close your eye', 'It should ask first', 'shut-eye', { guard: 0.2 }, 'eye-shut'),
      ],
    }),
  },
  {
    key: 'eye-ruby', rumor: 'An eye as red as a ruby can see further back than most.', areas: [2, 8, 6],
    when: x => x.tier('eye') >= 4 && x.found('eye-amber'),
    play: x => ({
      title: 'Through Its Eye',
      shots: [
        S('eye', '', [x.has('eye-friend') ? 'IT: YOU WAVED. I HAVE THOUGHT ABOUT IT EVERY DAY.' : 'IT: YOU CLOSED YOUR EYE. I WAITED. I AM GOOD AT WAITING.', 'IT: DO YOU WANT TO SEE THE FIRST THING THAT I EVER SAW?'], { cue: 'strange' }),
        S('dark', '', ['It is dark. It has always been dark. You are very big, and there is nobody in you.', 'Then there is a tiny light, a long way up. Somebody has dropped a lantern down a hole, to see how deep it is.'], { cue: 'doom' }),
        S('sky', '', ['It is the most beautiful thing that you have ever seen. You grow a floor, so that it will not break when it lands.', 'That was the first floor.'], { cue: 'warm', fx: ['stars'] }),
      ],
      ask: 'You are back in your own head. Your cheeks are wet.',
      options: [
        way('"Thank you for showing me."', 'The light on this floor gets a bit warmer', 'saw', { crit: 0.08, rest: 0.1 }, 'saw-first'),
        way('"What happened to the lantern?"', 'IT: I KEPT IT. OF COURSE I KEPT IT', 'lantern', { gold: 0.25 }, 'saw-first'),
      ],
    }),
  },
  {
    key: 'eye-all', rumor: 'They say that an all-seeing eye can even look out.', areas: [9, 7],
    when: x => x.tier('eye') >= 5 && x.found('eye-ruby'),
    play: () => ({
      title: 'Looking Out',
      shots: [
        S('eye', '', ['With this eye you see all of it at once. Every floor. Every shelf. Every lost sock.', 'IT: NOW LOOK UP. FURTHER. NO, FURTHER THAN THAT.'], { cue: 'strange', fx: ['stars'] }),
        S('home', '', ['There is a room. It is warm. There is a desk, and a screen, and somebody sitting in front of it who is supposed to be working.', 'They look a bit tired. They are reading this.'], { cue: 'doom', fx: ['static'] }),
        S('eye', '', ['IT: THAT ONE COMES BACK EVERY DAY. I DO NOT KNOW WHAT THEY LOST.', 'IT: I LIKE THEM.'], { cue: 'warm' }),
      ],
      ask: 'They can\'t hear you. Probably.',
      options: [
        way('Wave anyway', 'You never know', 'wave-out', { crit: 0.1, rest: 0.1 }, 'waved-out'),
        way('Leave them to their work', 'They have things to finish', 'let-work', { gold: 0.3 }, 'waved-out'),
      ],
    }),
  },

  // ---------- what you own ----------
  {
    key: 'blade-soul', rumor: 'The sharpest sword of all has something to say.', areas: [8, 0],
    when: x => x.tier('blade') >= 5,
    play: () => ({
      title: 'The Sword Speaks',
      shots: [
        S('here', 'hero .5 breathe', ['The sword clears its throat. You did not know that it had one.', '"Excuse me," it says. "Could we do fewer slimes? They get in the handle."'], { isClose: true, cue: 'strange' }),
        S('here', 'hero .35', ['It used to be a person, it says. It asked the dungeon to make it useful. "I should have been more specific."', 'It does not want to be rescued. It just wants to be asked, before you swing.'], { cue: 'warm' }),
      ],
      ask: '"So? Do we have a deal?"',
      options: [
        way('"May I?"', '"You may," it says, very pleased', 'may-i', { dmg: 0.3 }, 'sword-friend'),
        way('Clean the handle', 'It hums', 'clean', { crit: 0.07 }, 'sword-friend'),
      ],
    }),
  },
  {
    key: 'pet-first', rumor: 'A small light might follow you home, if you had one.',
    when: x => x.tier('familiar') >= 1,
    play: () => ({
      title: 'It Followed You',
      shots: [
        S('here', 'hero .35', ['You bought it to fight for you. It has been doing that. But tonight it came back with something in its mouth.', 'It is a button. It is from your own coat. You had not noticed that you had lost it.'], { cue: 'warm' }),
        S('here', 'hero .5 breathe', ['It brings back things that people lose. Nobody taught it that. It thinks this is what being good is.'], { isClose: true }),
      ],
      ask: 'It is waiting to hear if it did well.',
      options: [way('"Good. Very good."', 'It does a loop', 'praised', { rest: 0.2 }, 'pet-good'), way('Give it the button', 'It is its favorite thing now', 'button', { gold: 0.15 }, 'pet-button')],
    }),
  },
  {
    key: 'pet-dragon', rumor: 'The mountain is where dragons learn to be big.', areas: [4],
    when: x => x.tier('familiar') >= 4,
    play: x => ({
      title: 'The Other Dragon',
      shots: [
        S('here', 'hero .28 left, Null Dragon .7', ['The dragon of the mountain looks at your dragon. Your dragon hides behind your leg. It no longer fits behind your leg.'], { cue: 'doom', fx: ['snow'] }),
        S('here', 'hero .28, Null Dragon .68', ['The big one leans down, slowly, and breathes out. It is not fire. It is just warm.', x.found('pet-first') ? 'Your dragon thinks about it. Then it spits something out at the big one\'s feet: a button.' : 'Your dragon comes out, one foot at a time.'], { cue: 'warm', fx: ['snow'] }),
      ],
      ask: 'They would both like to know if it has to come with you.',
      options: [
        way('Let it choose', 'It chooses you. It takes its time', 'chose', { dmg: 0.2, rest: 0.1 }, 'dragon-chose'),
        way('Promise to visit', 'The mountain gets a little less cold', 'visit-dragon', { guard: 0.2 }, 'dragon-visit'),
      ],
    }),
  },
  {
    key: 'mine-deep', rumor: 'A deep enough mine will reach somebody else\'s.', areas: [8],
    when: x => x.tier('mine') >= 3,
    play: () => ({
      title: 'Whose Gold Is This?',
      shots: [
        S('here', 'hero .3 left, Furnace imp .66', ['An imp with a helmet and a clipboard is standing in your mine.', 'Imp: Is this yours? You\'ve dug into ours. Look. That\'s our ceiling.'], { cue: 'page' }),
        S('here', 'hero .3, Furnace imp .62', ['It turns out that they make the gold. All of it. It is made of whatever people lose without noticing: afternoons, mostly.', 'Imp: Every coin is about a minute. We thought that you knew.'], { cue: 'strange' }),
      ],
      ask: 'You think about how many coins you have spent on boots.',
      options: [
        way('Offer the imps a share', 'They have never been paid', 'share', { guard: 0.2, gold: 0.05 }, 'imps-paid'),
        way('Keep digging', 'You will spend them well', 'dig', { gold: 0.35 }, 'dug-on'),
      ],
    }),
  },
  {
    key: 'hoard', rumor: 'A big enough pile of gold gets noticed on the shore.', areas: [6],
    when: x => x.tier('coin') >= 4,
    play: () => ({
      title: 'The Pirate\'s Advice',
      shots: [
        S('here', 'hero .3 left, Drowned pirate .66', ['Pirate: That\'s a lot of gold. I had that much once. Know what I bought with it?', 'you: What?', 'Pirate: The bottom of the sea.'], { cue: 'page' }),
        S('here', 'hero .3, Drowned pirate .62', ['Pirate: I could have dropped it and swum. I had time to think about it, too. I thought: one more minute.', 'He does not sound sad. He sounds like a man who has told this story a lot, and hopes it will work on somebody.'], { cue: 'strange' }),
      ],
      ask: 'The tide is coming in.',
      options: [
        way('Drop a handful in the water', 'He watches every coin go down', 'drop', { rest: 0.25, guard: 0.05 }, 'let-go'),
        way('Hold on to all of it', '"Aye," he says. "Me too."', 'hold', { gold: 0.3 }, 'held-on'),
      ],
    }),
  },

  // ---------- souls ----------
  {
    key: 'past-self', rumor: 'The ghost that fights beside you is not only a ghost.', act: 2,
    when: x => (x.gifts.past ?? 0) > 0,
    play: () => ({
      title: 'The One Beside You',
      shots: [
        S('here', 'hero .3, twin .6', ['Every fifth hit, somebody hits with you. You have never turned round to look. This time you do.', 'It is you. A bit see-through. It has the armor that you wore last time.'], { cue: 'strange' }),
        S('here', 'twin .5 < breathe', ['It does not speak. It points at a scratch on your arm, and then at its own arm. The same scratch, a bit older.', 'It is showing you where the next hit will come from.'], { isClose: true, cue: 'warm' }),
      ],
      ask: 'It holds up a fist.',
      options: [way('Bump it', 'It is cold, and it is there', 'bump', { dmg: 0.2 }, 'past-friend'), way('Ask if it hurt', 'It thinks. It wobbles its hand: so-so', 'hurt', { guard: 0.2 }, 'past-friend')],
    }),
  },
  {
    key: 'second-life', rumor: 'You only learn what dying is like if you come back from it.',
    when: (_, s) => s.saved,
    play: () => ({
      title: 'For About a Second',
      shots: [
        S('dark', 'hero .5 float', ['You did die. For about a second. You remember it now.', 'It was quiet. And somebody very large was holding you with great care, like something made of glass.'], { cue: 'doom' }),
        S('eye', '', ['IT: NO NO NO NO NO.', 'IT: NOT THIS ONE. PUT IT BACK.'], { cue: 'strange', fx: ['static', 'tears'] }),
        S('here', 'hero .5 breathe', ['Then you were standing up again. You had thought that the second life was yours. It was a gift, from the thing that you are fighting.'], { isClose: true, cue: 'warm' }),
      ],
    }),
  },
  {
    key: 'memory-gift', rumor: 'Remember enough, and you start to remember things that were taken from you.', areas: [0, 4], act: 2,
    when: x => (x.gifts.memory ?? 0) >= 2,
    play: () => ({
      title: 'A Smell of Bread',
      shots: [
        S('home', 'hero .3 dark', ['You paid for a better memory, and you got one. It brought something with it that you did not ask for.', 'A kitchen. A yellow flower in a jar. A girl on tiptoe, cutting bread with a knife that is much too big for her.'], { cue: 'warm' }),
        S('home', 'ilse .5 dark', ['"One for you," she says, "and one for you." She does not take one herself. There are only two slices.', 'You were too small to notice. You notice now.'], { cue: 'warm' }),
      ],
    }),
  },
  {
    key: 'soul-fire', rumor: 'Somebody on the summit is cold enough to ask you for your fire.', areas: [4],
    when: x => (x.gifts.fire ?? 0) >= 2,
    play: () => ({
      title: 'Got a Light?',
      shots: [
        S('here', 'hero .3 left, Stone golem .66', ['A stone golem is sitting in the snow in front of a pile of sticks. It is holding two stones. It has been hitting them together for eighty years.', 'They are its own fingers.'], { cue: 'page', fx: ['snow'] }),
      ],
      ask: 'It looks at the purple fire in your chest.',
      options: [
        way('Light it', 'It has never seen its own hands in color', 'lit', { rest: 0.3 }, 'lit-golem'),
        way('Teach it how', 'It is a slow student. It is a very happy one', 'taught', { crit: 0.05, guard: 0.1 }, 'lit-golem'),
      ],
    }),
  },

  // ---------- what you did ----------
  {
    key: 'fell-down', rumor: 'Get knocked down often enough, and somebody will start keeping score.',
    when: (_, s) => s.falls >= 3,
    play: () => ({
      title: 'Three Holes',
      shots: [
        S('graves', 'hero .3 left, gerd .62 <', ['Gerd is standing next to three neat holes.', 'gerd: One each time you went down. I\'m quick. You\'re quicker. It\'s getting embarrassing.'], { cue: 'page', fx: ['snow'] }),
        S('graves', 'gerd .5 < breathe', ['gerd: I\'ve done this job for a long time. Do you know how many people get up again after three?', 'gerd: Me neither. I\'d stopped digging by then for most of them.'], { isClose: true, cue: 'warm' }),
      ],
      ask: 'Gerd hands you the shovel.',
      options: [way('Fill them in', 'It feels very good', 'filled', { guard: 0.2 }, 'gerd-friend'), way('Plant something in them', 'Gerd has never thought of that', 'planted', { rest: 0.25 }, 'gerd-friend')],
    }),
  },
  {
    key: 'thousand', rumor: 'Beat enough monsters, and they will send somebody to talk.',
    when: (_, s) => s.kills >= 500,
    play: () => ({
      title: 'The Union',
      shots: [
        S('here', 'hero .28 left, Skeleton .56, Sewer slime .72, Shore crab .87', ['Three monsters are standing in the way. They are not attacking. One of them has a list.', 'Skeleton: We are here about the working conditions.'], { cue: 'page' }),
        S('here', 'hero .28, Skeleton .56, Sewer slime .72, Shore crab .87', ['It does not hurt, they explain. They fall over, they go to the back, they come out again on another floor. But nobody ever says "well fought".', 'Slime: Blorp. (It would also like a hat.)'], { cue: 'warm' }),
      ],
      ask: 'It is a reasonable list.',
      options: [
        way('Agree to all of it', 'They shake on it. The slime takes some time', 'union', { rest: 0.2, guard: 0.1 }, 'union'),
        way('"Well fought."', 'The crab has to turn away for a moment', 'well-fought', { dmg: 0.2 }, 'union'),
      ],
    }),
  },
  {
    key: 'gone-long', rumor: 'Stay away for a day or two. See if anyone asks where you were.',
    when: (_, s) => s.awayHours >= 36,
    play: () => ({
      title: 'Where Were You?',
      shots: [
        S('here', 'hero .3 left, pip .62 <', ['pip: You were gone for AGES. I counted. I got to a hundred and then I had to start again.', 'pip: Everything just stops when you go, you know. It\'s really boring. The torches don\'t even move.'], { cue: 'warm' }),
        S('eye', '', ['IT: I WAS NOT WORRIED.', 'IT: I MADE FORTY CHAIRS.'], { cue: 'warm' }),
      ],
      ask: 'There are, in fact, forty chairs.',
      options: [way('Sit in one', 'It is a very good chair', 'chair', { rest: 0.3 }, 'missed'), way('Say sorry', 'IT: FOR WHAT? (IT IS VERY PLEASED)', 'sorry', { guard: 0.2 }, 'missed')],
    }),
  },
  {
    key: 'glass-vow', rumor: 'A vow of glass is easy to see through, on the right planet.', areas: [7, 9, 4],
    when: (_, s) => s.vow === 'glass',
    play: () => ({
      title: 'Handle with Care',
      shots: [
        S('here', 'hero .5 breathe', ['You hold your hand up to the light, and you can see the light through it. That is what the vow does. It was not just a word.'], { isClose: true, cue: 'strange' }),
        S('here', 'hero .3, fold .62 <', ['fold: Oh, look at you. I can read your whole route.', 'fold: You\'re not scared of breaking? I\'m paper, and I think about it all the time. Mostly near soup.'], { cue: 'page' }),
      ],
      ask: 'Fold really would like to know.',
      options: [way('"I\'m terrified."', 'Fold folds a corner around your hand', 'terrified', { guard: 0.25 }, 'fold-friend'), way('"It makes me careful."', 'Fold writes that down', 'careful', { crit: 0.08 }, 'fold-friend')],
    }),
  },
  {
    key: 'giant-vow', rumor: 'Take the vow of giants, and see who else is tall on the battlefield.', areas: [5, 0],
    when: (_, s) => s.vow === 'giants',
    play: () => ({
      title: 'Big Trouble',
      shots: [
        S('here', 'hero .3 left, Siege knight .66', ['Recruit: Why are we all so BIG today? I can\'t get my helmet on.', 'you: That was me. Sorry. I made a vow.'], { cue: 'page' }),
        S('here', 'hero .3, Siege knight .62', ['Recruit: You did this? To yourself? On PURPOSE?', 'He sits down so that you can talk face to face. The ground shakes.'], { cue: 'warm', fx: ['shake'] }),
      ],
      ask: '"But why?" he says.',
      options: [way('"I wanted to see if I could."', 'He understands that completely', 'could', { dmg: 0.25 }), way('"The pay is better."', 'He would like to hear more about pay', 'pay', { gold: 0.25 })],
    }),
  },

  // ---------- people, again ----------
  {
    key: 'ilse-bird', rumor: 'Ilse has something in her pocket that she wants to show you.', act: 3, areas: [6, 4],
    when: x => x.has('bird') || x.has('left-bird'),
    play: x => ({
      title: 'The Wooden Bird',
      shots: [
        S('here', 'hero .3 left, ilse .62 <', [x.has('bird') ? 'Ilse takes out the wooden bird. She has mended the other wing.' : 'Ilse is holding the wooden bird, the one that you put back in the water. It floated down to her in the end.', 'ilse: I didn\'t lose it, you know. When we were small. I put it in the river, to see where it would go.'], { cue: 'warm' }),
        S('here', 'ilse .5 < breathe', ['ilse: It went under the hill. I followed it, and I found a door. I told you about the door. I made it sound really exciting.', 'ilse: So if you ever wonder whose fault it was.'], { isClose: true, cue: 'strange' }),
      ],
      ask: 'She does not look at you.',
      options: [way('"It was the bird\'s fault."', 'She laughs. It comes out crooked', 'bird-fault', { rest: 0.3 }, 'ilse-forgiven'), way('Put it in the water again, together', 'You both watch it go', 'bird-go', { guard: 0.2 }, 'ilse-forgiven')],
    }),
  },
  {
    key: 'climber-again', rumor: 'You gave somebody their gloves back on the mountain. They have not forgotten.', act: 2, areas: [4],
    when: x => x.has('kind'),
    play: () => ({
      title: 'Warm Hands',
      shots: [
        S('here', 'hero .3 left, Mad climber .64', ['Climber: Hey! Glove person! I got to the top! You can see EVERYTHING from up there!', 'you: What does it look like?', 'Climber: Like more mountain. It\'s great.'], { cue: 'warm', fx: ['snow'] }),
      ],
      ask: 'They want to give you their second best rope.',
      options: [way('Take it', 'It is a very good rope', 'rope', { guard: 0.2 }), way('"What will you do now?"', '"There\'s got to be a taller one."', 'taller', { dmg: 0.15 })],
    }),
  },
  {
    key: 'soup-two', rumor: 'There is a line on a castle wall that you wrote for yourself.', act: 4, areas: [0],
    when: x => x.has('wrote-kind') || x.has('wrote-hard') || x.has('wrote-back'),
    play: x => ({
      title: 'Your Handwriting',
      shots: [
        S('here', 'hero .35 left', ['The note on the castle wall is still there. LEFT AT THE STATUE. And under it, what you wrote the last time you passed.', x.has('wrote-kind') ? '"The soup is good. Trust Marta."' : x.has('wrote-hard') ? '"Ask Ilse why she is lying."' : '"Turn back."'], { cue: 'page' }),
        S('here', 'hero .5 breathe', ['Under that there is a third line. It is new. The letters are very big, and they were clearly hard work.', '"I LIKE IT WHEN YOU WRITE."'], { isClose: true, cue: 'warm' }),
      ],
      ask: 'The chalk is still on the ledge.',
      options: [way('Write back: "Hello."', 'The wall gets warm', 'hello', { rest: 0.25 }, 'pen-pal'), way('Correct its spelling', 'There is nothing to correct. It checked', 'spelling', { crit: 0.05 }, 'pen-pal')],
    }),
  },

  // ---------- how deep you are ----------
  {
    key: 'deep-250', rumor: 'Below floor 250, the walls are not finished yet.', from: 250,
    play: () => ({
      title: 'Wet Paint',
      shots: [
        S('here', 'hero .35 left', ['You lean on a wall, and your hand comes away with some wall on it. It is not dry.', 'Nobody has ever been this deep. The dungeon did not expect it. It is building this floor right now, just in front of you.'], { cue: 'strange' }),
        S('eye', '', ['IT: SLOW DOWN. PLEASE. I HAVE NOT DONE THE CEILING.'], { cue: 'warm', fx: ['shake'] }),
      ],
      ask: 'You can hear hammering ahead.',
      options: [way('Wait a minute', 'You hear a small "thank you"', 'waited', { rest: 0.2, guard: 0.1 }, 'patient'), way('Help with the ceiling', 'You are not good at it', 'ceiling', { gold: 0.2 }, 'patient')],
    }),
  },
  {
    key: 'deep-500', rumor: 'Nobody has said what is on floor 500. Nobody has come back up from it.', from: 500,
    play: () => ({
      title: 'Floor Five Hundred',
      shots: [
        S('well', 'hero .3 left', ['There is a well here, and it goes up. At the end of it there is a very small circle of daylight.', 'You know that light. That is the hole. The first one, the one that somebody dropped a lantern into.'], { cue: 'doom', fx: ['stars'] }),
        S('well', 'hero .3', ['Somebody is up there right now, looking in. You can see the shape of a head.', '"Hello?" it calls. "Is there anybody down there?"'], { cue: 'strange' }),
        S('dark', 'hero .5 breathe', ['Time is not straight, this deep. That is the first person who ever looked into this hole. If nobody answers, they will go home, and none of this will ever happen.', 'If somebody answers, they will drop a lantern.'], { isClose: true, cue: 'doom' }),
      ],
      ask: 'They are about to leave.',
      options: [
        way('"HELLO!"', 'There is a pause. Then a small light begins to fall', 'answered', { dmg: 0.25, crit: 0.05 }, 'answered'),
        way('Say nothing', 'They wait for a bit. They drop the lantern anyway', 'quiet', { guard: 0.3 }, 'kept-quiet'),
      ],
    }),
  },
  {
    key: 'deep-700', rumor: 'Past floor 700 the monsters stop to ask for directions.', from: 700,
    play: x => ({
      title: 'Lost Property',
      shots: [
        S('here', 'hero .3 left, Star watcher .64', ['Watcher: Excuse me. Is this the way down or the way up? They look the same from here.', 'you: Down.', 'Watcher: Oh. Then I have been going the wrong way since before there were stars.'], { cue: 'page' }),
        S('here', 'hero .3, Star watcher .62', [x.has('answered') ? 'Watcher: I heard someone say hello once. A long way off. I\'ve been trying to find them, to say it back.' : 'Watcher: I heard something fall once. A small light. I have been trying to find whoever lost it.', 'It is the loneliest thing you have ever heard, and it is said very cheerfully.'], { cue: 'warm' }),
      ],
      ask: 'It has a lot of eyes, and they are all hopeful.',
      options: [way('"That was me. Hello."', 'It says it back. It has been practicing', 'said-hello', { rest: 0.35 }, 'hello-back'), way('Walk with it for a while', 'You do not have to talk', 'walked', { guard: 0.25 }, 'hello-back')],
    }),
  },

  // ---------- places ----------
  {
    key: 'castle', rumor: 'A skeleton in the castle is looking for someone to play with.', areas: [0], isPlace: true,
    play: () => ({
      title: 'Best of Three',
      shots: [
        S('here', 'hero .3 left, Skeleton .66', ['A skeleton is sitting at a small table with three cups on it. It points at the other chair.', 'Skeleton: Nobody plays any more. They all just run in and hit me. Find the coin. Best of three.'], { cue: 'page' }),
      ],
      ask: 'It moves the cups. It is not very fast.',
      options: [way('Pick the right cup', 'You saw it. Everybody would have', 'won-cups', { gold: 0.15 }), way('Pick the wrong one', 'It is so happy to win', 'lost-cups', { rest: 0.2 }, 'let-win')],
    }),
  },
  {
    key: 'sewers', rumor: 'There is a shop in the sewers. The owner is a bit slimy.', areas: [1], isPlace: true,
    play: () => ({
      title: 'Lost and Found',
      shots: [
        S('here', 'hero .3 left, Sewer slime .66', ['A slime in a tie is standing behind a plank. On the plank there are things that washed in: a comb, a trumpet, somebody\'s left shoe.', 'Slime: Blorp. (Everything is one coin. It does not know what a coin is. It just likes them.)'], { cue: 'page' }),
      ],
      ask: 'It pushes the trumpet toward you.',
      options: [way('Buy the trumpet', 'You can\'t play it. The slime claps', 'trumpet', { dmg: 0.12 }), way('Buy the shoe', 'It is a child\'s shoe. You could not say why', 'shoe', { guard: 0.12 }, 'shoe')],
    }),
  },
  {
    key: 'fields', rumor: 'The vegetables of the Green Revolt have a leader now.', areas: [2], isPlace: true,
    play: () => ({
      title: 'The Revolt',
      shots: [
        S('here', 'hero .3 left, Carrot lancer .58, Lantern pumpkin .76', ['A carrot is giving a speech. You do not understand carrot, but it is clearly a very good speech.', 'Onion: They want to be more than vegetables. Personally I just want to be left alone. Look at me, I\'m crying.'], { cue: 'page' }),
      ],
      ask: 'The carrot has seen you. It is waiting for your view.',
      options: [way('Applaud', 'You are now an honorary turnip', 'turnip', { guard: 0.15 }, 'turnip'), way('Ask what they are revolting against', 'A long silence. Then: "Soup."', 'soup', { dmg: 0.12 })],
    }),
  },
  {
    key: 'temple', rumor: 'There is a well in the temple that takes wishes.', areas: [3], isPlace: true,
    play: () => ({
      title: 'The Wishing Well',
      shots: [
        S('well', 'hero .3 left', ['In the courtyard is a well with the water on the wrong end. It is above you, and it is full of coins.', 'Every coin is somebody\'s wish. If you listen, you can hear them. Most of them are quite small. "Let it not rain." "Let her write back."'], { cue: 'strange', fx: ['stars'] }),
      ],
      ask: 'You have one coin in your hand.',
      options: [way('Make a wish for yourself', 'You do not tell anyone', 'wished', { crit: 0.05 }), way('Pay for someone else\'s', 'Somewhere, she writes back', 'granted', { rest: 0.2 }, 'granted'), way('Take a few out', 'They were not being used', 'took-wishes', { gold: 0.25, crit: -0.02 })],
    }),
  },
  {
    key: 'summit', rumor: 'Somebody has left something at the very top of the mountain.', areas: [4], isPlace: true,
    play: () => ({
      title: 'The Visitor\'s Book',
      shots: [
        S('here', 'hero .35 left', ['There is a book in a tin box on the summit. Everybody who got here has written something in it.', '"Nice view." "Cold." "I came up to think, and all I thought was: cold." "Is there another way down?"'], { cue: 'page', fx: ['snow'] }),
        S('here', 'hero .5 breathe', ['On the last page, in very big letters: "I MADE THIS ONE. DO YOU LIKE IT?"', 'Nobody has answered.'], { isClose: true, cue: 'warm', fx: ['snow'] }),
      ],
      ask: 'There is a pencil on a string.',
      options: [way('"Yes. Very much."', 'The snow stops for a moment', 'liked', { rest: 0.2 }, 'liked-summit'), way('"Needs a bench."', 'When you look up, there is a bench', 'bench', { guard: 0.15 }, 'liked-summit')],
    }),
  },
  {
    key: 'siege', rumor: 'The war on the battlefield stops for lunch.', areas: [5], isPlace: true,
    play: () => ({
      title: 'Half Past Twelve',
      shots: [
        S('here', 'hero .3 left, Fire archer .6, Shield guard .78', ['A bell rings, and everybody stops. The archers put down their bows. Someone lays out a tablecloth between the two armies.', 'Recruit: Lunch. We\'re not animals. You\'re with them or with us?'], { cue: 'page' }),
        S('here', 'hero .3, Fire archer .6, Shield guard .78', ['It has been the same battle for so long that they all know each other\'s birthdays. Nobody can remember who started it. They are afraid that if they stop, they will have to talk about it.'], { cue: 'warm' }),
      ],
      ask: 'There is a seat free on both sides.',
      options: [way('Sit in the middle', 'Both sides pass you the salt', 'middle', { rest: 0.2 }, 'peace'), way('Ask who started it', 'Lunch goes very quiet', 'started', { dmg: 0.15 })],
    }),
  },
  {
    key: 'shore', rumor: 'Someone on the night shore cooks for anybody who turns up.', areas: [6], isPlace: true, act: 2,
    play: x => ({
      title: 'Seconds',
      shots: [
        S('campfire', 'hero .3, marta .62 <', ['marta: There you are. I made too much. I always make too much. Sit.', x.has('asked-shelf') || x.has('not-lost') ? 'marta: I put your bowl away somewhere safe.' : 'She has a bowl ready. She must have seen you coming from a long way off.'], { cue: 'warm', fx: ['embers'] }),
        S('campfire', 'marta .5 < breathe', ['marta: Do you know what I like about you? You come back and you never say what is wrong. So I made it with extra pepper.'], { isClose: true, fx: ['embers'] }),
      ],
      ask: 'It is fish.',
      options: [way('Have seconds', 'It makes her evening', 'seconds', { rest: 0.3 }), way('Ask for the recipe', '"It\'s fish," she says. "And time."', 'recipe', { guard: 0.15 })],
    }),
  },
  {
    key: 'planet', rumor: 'On the alien planet they are studying something, and it is you.', areas: [7], isPlace: true,
    play: () => ({
      title: 'Field Notes',
      shots: [
        S('here', 'hero .3 left, Mind eater .66', ['Something with too many tentacles is hiding behind a rock with a notebook. You can read a bit of it.', '"DAY 912. IT CAME DOWN THE STAIRS AGAIN. IT HIT EVERYTHING. IT ATE A SANDWICH. IT SEEMED HAPPY."'], { cue: 'page' }),
      ],
      ask: 'It has seen that you have seen.',
      options: [way('Do something interesting', 'It fills four pages', 'interesting', { crit: 0.05 }), way('Ask to read the rest', 'It is a kinder book than you expected', 'read-notes', { rest: 0.2 }, 'studied')],
    }),
  },
  {
    key: 'works', rumor: 'A saw bot in the Crimson works has made something that is not a saw.', areas: [8], isPlace: true,
    play: () => ({
      title: 'Night Shift',
      shots: [
        S('here', 'hero .3 left, Saw bot .66', ['Behind the furnace, a saw bot is working on something in secret. It hides it when it sees you.', 'Bot: SAWS. I AM MAKING SAWS. I LOVE SAWS.'], { cue: 'page' }),
        S('here', 'hero .3, Saw bot .62', ['It is a flower, cut out of a sheet of iron. It is quite bad. One petal is much too big.', 'Bot: IT IS A SAW FOR LOOKING AT.'], { cue: 'warm' }),
      ],
      ask: 'It holds it up a little higher.',
      options: [way('"It\'s a beautiful saw."', 'Its lights all go on', 'nice-saw', { rest: 0.2 }, 'nice-saw'), way('Wear it on your coat', 'It is heavy, and it stops arrows', 'wear-saw', { guard: 0.18 }, 'nice-saw')],
    }),
  },
  {
    key: 'asteroids', rumor: 'You can hear singing in the asteroid field.', areas: [9], isPlace: true,
    play: () => ({
      title: 'The Quiet Part',
      shots: [
        S('here', 'hero .3 left, Lost spirit .6, Crystal shard .8', ['The spirits out here sing at night. No words. They stop when they see you, very embarrassed.', 'The small one says that it is a song about a street. None of them can remember which street.'], { cue: 'strange', fx: ['stars'] }),
      ],
      ask: 'You think you know the tune.',
      options: [way('Hum the part they are missing', 'They all turn to look at you', 'hummed', { rest: 0.2, crit: 0.02 }, 'hummed'), way('Sit and listen', 'It takes all night. It is worth it', 'listened', { guard: 0.15 })],
    }),
  },
]
