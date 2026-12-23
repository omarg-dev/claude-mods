import { shot, way } from './tale'
import type { Act, Ctx } from './tale'

// The main story, one act a run: SPOILERS, all of it.
//
// The truth, in the order it is found:
//   1. Your sister Ilse went into the dungeon. You go to bring her home. She is
//      there, and she will not leave: she is holding a door shut from inside.
//   2. The dungeon keeps what people lose. It is not a prison, it is a memory,
//      and it keeps a room with your name on it.
//   3. You have been here before. Many times. You forget at the door each time.
//   4. Ilse is not the one who got lost here. You were. She came in for you.
//   5. The thing behind the door is the dungeon's own fear of being empty: it
//      makes the reasons people come back.
//   6. The last run: what to do about it, with everything you have done so far.
//   After: the way in stays open, and you go down because you want to.
//
// Each act forks once on an early pick, and the two ways run through different
// places and find out different things. Later acts remember which.

const S = shot

// ---------- one: the way in ----------

const ONE: Act = {
  name: 'One: Ilse',
  boss: 'The Doorman',
  hue: 262,
  ends: { home: 'She Stays, You Go', wait: 'One More Night', swap: 'Two Hands on the Door' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: () => 'Your sister Ilse went into the dungeon nine days ago. She has not come back.',
      play: () => ({
        title: 'The Way In',
        shots: [
          S('home', 'ilse .4 >', ['Nine days ago your sister Ilse packed a bag, said "back by dinner", and walked into the dungeon outside town.', 'She did not come back for dinner.'], { cue: 'warm' }),
          S('door', 'hero .5 dark rise', ['So you are going in after her. That is the whole plan.'], { cue: 'open', fx: ['rays'] }),
          S('title', '', [], { title: 'One: Ilse', cue: 'doom', fx: ['stars'] }),
          S('here', 'hero .3 left, wick .66 < right', ['There is a man inside with a lamp that does not work.', 'wick: You are looking for Ilse. Fair hair, blue coat, walks fast?', 'wick: I am Wick. I light the way down here. She passed me nine days ago.'], { cue: 'page' }),
          S('here', 'hero .3, wick .64 <', ['wick: There are two ways she could have gone. The temple is safer. The mountain is faster.', 'wick: She asked me which one you would pick. I thought that was odd. She sounded sure that you would come.']),
        ],
        ask: 'Which way do you follow her?',
        options: [
          way('Through the temple', 'Safer. People there might have talked to her', 'temple', { rest: 0.2, guard: 0.05 }),
          way('Over the mountain', 'Faster. She was in a hurry too', 'summit', { dmg: 0.15 }),
        ],
      }),
    },
    {
      key: 'path', at: 0.3, area: x => (x.has('summit') ? 4 : 3),
      sofar: x => `Ilse has been down here for nine days. Wick saw her pass, and she knew you would follow. You took the way ${x.has('summit') ? 'over the mountain' : 'through the temple'}.`,
      play: x => (x.has('summit')
        ? {
            title: 'Her Rope',
            shots: [
              S('here', 'hero .35 left', ['High on the mountain there is a rope, tied to a rock with a knot that you know. You taught Ilse that knot.'], { cue: 'page', fx: ['snow'] }),
              S('here', 'hero .3, Mad climber .68', ['Climber: Blue coat? She fixed my rope and gave me her gloves. She said she would not need them where she was going.', 'you: Where was she going?', 'Climber: Down. All the way. She was not lost, friend. She had a map.'], { fx: ['snow'] }),
              S('here', 'hero .5 breathe', ['So Ilse did not get lost. She came here on purpose, and she knew the way.', 'You find you are a little angry with her.'], { isClose: true, cue: 'strange', fx: ['snow'] }),
            ],
            ask: 'The climber holds out her gloves.',
            options: [
              way('Take them', 'They are still hers', 'gloves', { guard: 0.15 }),
              way('Let the climber keep them', 'It is cold up here', 'kept', { rest: 0.2 }, 'kind'),
            ],
          }
        : {
            title: 'What She Asked For',
            shots: [
              S('here', 'hero .3 left, Knife dancer .68', ['In the temple, a dancer puts her knives down when she sees your face.', 'Dancer: You look like her. The one in the blue coat.'], { cue: 'page' }),
              S('here', 'hero .3, Knife dancer .66', ['Dancer: She stayed one night. She asked us one question: can a door be held shut from the inside?', 'Dancer: We said yes, if somebody stays and holds it. She thanked us. She looked like she had expected that.']),
              S('here', 'hero .5 breathe', ['So Ilse did not get lost. She came here to hold a door shut.', 'You have no idea which door, or what is behind it.'], { isClose: true, cue: 'strange' }),
            ],
            ask: 'The dancer offers you a bed for the night.',
            options: [
              way('Rest for an hour', 'You have not slept since she left', 'rested', { rest: 0.25 }),
              way('Keep going', 'She is ahead of you', 'hurry', { dmg: 0.12 }),
            ],
          }),
    },
    {
      key: 'turn', at: 0.68, area: 7,
      sofar: x => (x.has('summit') ? 'Ilse was not lost. She had a map, and she came down here on purpose.' : 'Ilse was not lost. She came down here to hold a door shut.'),
      play: () => ({
        title: 'Ilse',
        shots: [
          S('here', 'hero .25 left, ilse .7 < dark', ['Somebody is sitting on a rock under the wrong stars, eating an apple.', 'It is a blue coat.'], { cue: 'strange' }),
          S('here', 'hero .3, ilse .6 <', ['ilse: You took the long way. I had two apples. Now I have one.', 'you: You are coming home. Now.', 'ilse: I can\'t.'], { cue: 'warm' }),
          S('here', 'ilse .5 < breathe', ['ilse: There is a door at the bottom. Something is pushing on it from the other side. If nobody holds it, it opens.', 'ilse: I am good at it. I just needed air. I have about ten minutes before it notices.'], { isClose: true }),
          S('here', 'hero .3, ilse .6 <', ['you: What is behind it?', 'ilse: I looked once. It asked me where you were.'], { cue: 'doom', fx: ['static'] }),
        ],
        ask: 'She gets up to go back down.',
        options: [
          way('"Then I\'ll hold it with you."', 'She rolls her eyes. She is glad', 'with', { guard: 0.2 }, 'with-ilse'),
          way('"Then I\'ll kill it."', 'She does not laugh', 'kill', { dmg: 0.2 }),
          way('"Why would it ask about me?"', 'She takes too long to answer', 'asked', { crit: 0.05 }, 'asked-why'),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: () => 'You found Ilse. She is holding a door shut at the bottom of the dungeon, and the thing behind it asked about you by name.',
      play: x => ({
        title: 'The Door at the Bottom',
        shots: [
          S('door', 'ilse .5 dark breathe', ['This is it. It is a very small door. Ilse has her back against it, and her boots have worn two marks in the floor.', x.has('asked') ? 'She still has not told you why it asked about you. She knows you noticed.' : 'The marks are deep. They look older than nine days.'], { cue: 'doom' }),
          S('eye', '', ['The door has a keyhole. You look through it.', 'Something looks back.', 'IT: THERE YOU ARE.'], { cue: 'strange', fx: ['static', 'shake'] }),
          S('here', 'hero .3, ilse .62 <', ['ilse: Don\'t talk to it. There is a guard on this side, the Doorman. It is coming to put me back in my place. Beat it, and we get a minute to think.']),
        ],
        ask: 'After the Doorman falls, what will you do?',
        options: [
          way('Go home and get help', 'Ilse wants you to pick this one', 'end-home', { rest: 0.3, guard: 0.1 }),
          way('Stay the night with her', 'You brought sandwiches', 'end-wait', { guard: 0.3 }),
          way('Take her place at the door', 'She will hate it', 'end-swap', { dmg: 0.3 }),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'The Doorman is down. The door is still shut, and Ilse is still leaning on it.',
      play: x => ({
        title: ONE.ends[x.end] ?? '',
        shots: [
          ...(x.end === 'swap'
            ? [
                S('door', 'hero .5 dark, ilse .7 <', ['You put your back against the door and push Ilse out of the way.', 'The pushing on the other side stops. Right away. For her it never stopped once.'], { cue: 'strange' }),
                S('here', 'hero .3, ilse .62 <', ['ilse: It stopped. Why did it stop for you?', 'you: Maybe I am heavier.', 'ilse: Get off that door. Right now. Go home.'], { cue: 'doom' }),
              ]
            : x.end === 'wait'
              ? [
                  S('campfire', 'hero .3, ilse .64 <', ['You light a small fire by the door. You eat bad sandwiches and talk about nothing.', 'ilse: You used to be scared of the cellar. You made me go first, every time.'], { cue: 'warm', fx: ['embers'] }),
                  S('campfire', 'ilse .5 < breathe', ['ilse: I don\'t mind going first. I just need you to go home this time. Please.', 'She says "this time" as if there had been others.'], { isClose: true, cue: 'strange', fx: ['embers'] }),
                ]
              : [
                  S('here', 'hero .3, ilse .62 <', ['ilse: Go home. Bring rope, food, and anybody who can lift. I will be right here.', 'you: You\'ll be here?', 'ilse: Where would I go?'], { cue: 'warm' }),
                  S('stairs', 'hero .4 breathe', ['You climb for a whole day. At the top, you look back once.', 'You left her there. You tell yourself it is only until you get help.'], { fx: ['snow'] }),
                ]),
          S('door', 'hero .5 dark gone', ['You step out into the daylight. Your head hurts.', 'For a moment you can\'t remember what you were doing here. Then you can: Ilse. You have to go back for Ilse.'], { cue: 'strange', fx: ['flash'] }),
          S('title', '', [], { title: ONE.ends[x.end] ?? '', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

// ---------- two: what it keeps ----------

const TWO: Act = {
  name: 'Two: Lost Things',
  boss: 'The Collector',
  hue: 30,
  ends: { read: 'Your Own Shelf', burn: 'Smoke', leave: 'Not Yet' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: x => (x.was(1) === 'swap' ? 'Ilse is holding a door shut at the bottom. When you held it, the thing behind it went quiet.' : 'Ilse is holding a door shut at the bottom. You went up to get help, and came back alone.'),
      play: x => ({
        title: 'Back Down',
        shots: [
          S('door', 'hero .5 dark rise', ['Nobody in town would come. Most of them did not know who Ilse was.', 'That is strange. She has lived there all her life.'], { cue: 'open', fx: ['rays'] }),
          S('here', 'hero .3 left, wick .66 <', ['wick: Oh. You again. Good.', x.was(1) === 'wait' ? 'wick: She told me about the sandwiches. She said they were terrible. She said it three times.' : 'wick: She is still down there. Still holding. She asked if you ate something.', 'wick: The floors have moved since you left. It is deeper now. It does that when it is interested in someone.']),
          S('title', '', [], { title: 'Two: Lost Things', cue: 'doom', fx: ['stars'] }),
          S('here', 'hero .3, fold .66 < right', ['Something made of paper walks up and bows.', 'fold: I\'m Fold. I used to be a map. Now I walk, it\'s better for the back.', 'fold: You want to know what is behind that door. Start with what is in front of it. Did you ever wonder where a dungeon gets its furniture?'], { cue: 'page' }),
        ],
        ask: 'Fold knows two people who can explain it.',
        options: [
          way('Ask the one who buries things', 'Gerd, in the old battlefield', 'gerd', { guard: 0.15 }),
          way('Ask the one who feeds people', 'Marta, on the night shore', 'marta', { rest: 0.25 }),
        ],
      }),
    },
    {
      key: 'shelf', at: 0.22, area: 1,
      sofar: x => `You came back for Ilse. Fold, a walking map, says you should find out what this place is, and sent you to ${x.has('gerd') ? 'Gerd' : 'Marta'}.`,
      play: () => ({
        title: 'Things in the Water',
        shots: [
          S('here', 'hero .35 left', ['The sewer is full of small things floating by. Keys. Single socks. A wedding ring. A great many umbrellas.'], { cue: 'page' }),
          S('here', 'hero .3, fold .62 <', ['fold: Everything that anybody loses ends up here. It washes in. That\'s all this place is, really. It\'s where lost things go.', 'you: And the monsters?', 'fold: People lose their temper too.']),
          S('here', 'hero .5 breathe', ['A wooden bird floats up against your boot. One wing is newer than the other.', 'You carved that wing. You were eight. You gave the bird to Ilse, and she lost it, and she cried for a week.'], { isClose: true, cue: 'warm' }),
        ],
        ask: 'The bird is dry and undamaged. Something looked after it.',
        options: [
          way('Take it for Ilse', 'She will want it back', 'bird', { rest: 0.15, guard: 0.05 }, 'bird'),
          way('Put it back in the water', 'It was safe here all this time', 'left-bird', { crit: 0.05 }, 'left-bird'),
        ],
      }),
    },
    {
      key: 'path', at: 0.5, area: x => (x.has('gerd') ? 5 : 6),
      sofar: () => 'This dungeon is where lost things go: keys, umbrellas, tempers. It even had the wooden bird that Ilse lost as a child.',
      play: x => (x.has('gerd')
        ? {
            title: 'Gerd Counts',
            shots: [
              S('graves', 'hero .3 left, gerd .66 <', ['gerd: Watch the soft ground. Head size?', 'you: What?', 'gerd: No reason. I\'m Gerd. I bury things here.'], { cue: 'page', fx: ['snow'] }),
              S('graves', 'hero .3, gerd .62 <', ['gerd: This battle was a real one. A whole town lost it, so it ended up here. The knights don\'t know it is over. I\'ve told them.', 'gerd: Lost people come here too. Not dead ones. Lost ones. It keeps them until somebody comes for them.']),
              S('graves', 'gerd .5 < breathe', ['gerd: There is a hall below with a shelf for each of them. Names and all.', 'gerd: I shouldn\'t tell you this. There is a shelf with your name on it. It\'s a full one.'], { isClose: true, cue: 'doom' }),
            ],
            ask: 'Gerd is waiting for you to say something.',
            options: [
              way('"What is on it?"', 'Gerd would rather not say', 'asked-shelf', { crit: 0.05 }),
              way('"I\'m not lost."', '"No," says Gerd. "They never are."', 'not-lost', { dmg: 0.15 }),
            ],
          }
        : {
            title: 'Marta\'s Kitchen',
            shots: [
              S('here', 'hero .3 left, marta .66 <', ['On the beach a woman is stirring a pot big enough to swim in.', 'marta: You look cold. Sit. I\'m Marta. It\'s fish. It\'s always fish.'], { cue: 'warm' }),
              S('campfire', 'hero .3, marta .64 <', ['marta: I feed the lost ones. People get lost, same as keys. It keeps them down here until somebody comes for them.', 'marta: Most of them, somebody comes. I keep a bowl for each, so I can tell who is still here.'], { fx: ['embers'] }),
              S('campfire', 'marta .5 < breathe', ['She hands you your soup. There is a name painted on the bowl. It is worn, as if it had been washed a hundred times.', 'It is your name.'], { isClose: true, cue: 'doom', fx: ['embers'] }),
            ],
            ask: 'Marta sees you reading it.',
            options: [
              way('"Why do I have a bowl?"', '"Eat first," says Marta', 'asked-shelf', { rest: 0.2 }),
              way('Eat, and say nothing', 'It is very good soup', 'not-lost', { guard: 0.15 }),
            ],
          }),
    },
    {
      key: 'turn', at: 0.78, area: 0,
      sofar: x => (x.has('gerd') ? 'Lost people end up here as well. Gerd says there is a shelf with your name on it, and that it is full.' : 'Lost people end up here as well. Marta keeps a bowl for each of them, and one of the bowls has your name on it.'),
      play: () => ({
        title: 'The Hall of Shelves',
        shots: [
          S('library', 'hero .35 left', ['Behind the castle there is a hall of shelves that goes on further than you can see. Each shelf has a name.', 'You walk along until you find yours.'], { cue: 'strange' }),
          S('library', 'hero .5 breathe', ['Eleven swords. Eleven lamps. Eleven pairs of boots, all in your size, all worn down at the left heel, the way you wear them.', 'There is a space next to the last one, about as big as what you are wearing.'], { isClose: true, cue: 'doom' }),
          S('library', 'hero .3, keeper .68', ['keeper: Good evening. I am the Keeper. I look after the shelves. Please don\'t touch, I only just got yours in order.', 'you: Why is there so much of it?', 'keeper: You keep leaving it here.'], { cue: 'strange' }),
        ],
        ask: 'The Keeper straightens a boot.',
        options: [
          way('"I have never been here before."', 'It looks at you with real pity', 'deny', { dmg: 0.15 }),
          way('"How many times?"', 'It counts the boots for you', 'count', { crit: 0.06 }, 'counted'),
          way('Take the oldest sword', 'It fits your hand perfectly', 'old-sword', { dmg: 0.25, rest: -0.1 }, 'old-sword'),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: () => 'You found a shelf with your name on it: eleven swords, eleven pairs of boots. All yours. The Keeper says you keep leaving them here.',
      play: () => ({
        title: 'The Collector',
        shots: [
          S('throne', 'hero .22, keeper .5 ^5 breathe', ['keeper: You have reached the end of the collection. The Collector will be here shortly to put you away.', 'keeper: It\'s nothing personal. You are on the list. You\'ve been on it for a while.'], { cue: 'doom' }),
          S('here', 'hero .3, fold .64 <', ['fold: When it falls, all the shelves open. You could read what is written on yours. Or burn it, so it has nothing of you to keep.', 'fold: I\'m only a map. I don\'t do advice. But I\'d read it.']),
        ],
        ask: 'After the Collector falls, what about your shelf?',
        options: [
          way('Read it', 'You need to know', 'end-read', { crit: 0.08, guard: 0.1 }),
          way('Burn it', 'It should have nothing of yours', 'end-burn', { dmg: 0.35 }),
          way('Leave it alone', 'You came for Ilse, not for this', 'end-leave', { rest: 0.35 }),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'The Collector is down, and every shelf in the hall is open.',
      play: x => ({
        title: TWO.ends[x.end] ?? '',
        shots: [
          ...(x.end === 'read'
            ? [
                S('library', 'hero .5 breathe', ['There is a notebook behind the boots. The first page is in your handwriting:', '"If you are reading this, you forgot again. It happens at the front door. Don\'t trust how new it all feels."'], { isClose: true, cue: 'strange' }),
                S('library', 'hero .35', ['The rest has been torn out, neatly. One line is left on the last page, in Ilse\'s writing: "Please stop reading this and go home."'], { cue: 'doom' }),
              ]
            : x.end === 'burn'
              ? [
                  S('library', 'hero .35', ['You set fire to all of it. Boots burn slowly. It takes most of the night.', 'As the smoke goes up you remember things: a rope. A bridge. Ilse shouting your name. Then it is gone, and you can\'t get it back.'], { cue: 'doom', fx: ['red', 'embers'] }),
                  S('library', 'hero .3, keeper .68', ['keeper: Those were memories, you know. I did say don\'t touch.'], { cue: 'strange' }),
                ]
              : [
                  S('library', 'hero .35', ['You turn your back on your own name and walk out.', 'Behind you, very quietly, the Keeper makes a little more room on the shelf.'], { cue: 'strange' }),
                ]),
          S('door', 'hero .3 dark, ilse .6 <', [x.has('bird') ? 'You bring Ilse the wooden bird. She holds it for a long time.' : 'You bring Ilse some food. She eats it with one hand on the door.', 'you: Have I been here before?', 'ilse: Go home. Please. It\'s nearly done.'], { cue: 'warm' }),
          S('door', 'hero .5 dark gone', ['You step out into the daylight. Your head hurts. You were going to remember something. It was important.', 'You had it a second ago.'], { cue: 'strange', fx: ['flash'] }),
          S('title', '', [], { title: TWO.ends[x.end] ?? '', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

// ---------- three: again ----------

const THREE: Act = {
  name: 'Three: Again',
  boss: 'The Loop',
  hue: 190,
  ends: { note: 'Note to Self', trust: 'Somebody Else\'s Memory', scar: 'Something That Stays' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: x => (x.was(2) === 'read' ? 'You read a notebook in your own handwriting. It said that you forget everything at the front door.' : 'You found a shelf full of your own old gear, as if you had been here eleven times before.'),
      play: x => ({
        title: 'You Know This Step',
        shots: [
          S('stairs', 'hero .4 left', ['Ninth step down, you lift your foot over a crack before you see it.', 'Your feet knew it was there.'], { cue: 'open' }),
          S('title', '', [], { title: 'Three: Again', cue: 'doom', fx: ['stars'] }),
          S('here', 'hero .3, twin .68 < right', ['Somebody is leaning on the wall, waiting. They have your face, and a better sword.', 'twin: Number thirteen. You\'re early. Twelve took ages.'], { cue: 'doom', fx: ['static'] }),
          S('here', 'twin .5 < breathe', ['twin: I\'m what was left over from the last time. When you go out the front door it takes your memory, and it has to put it somewhere.', 'twin: It put it in me. So I know everything, and you get to be happy. Lucky you.'], { isClose: true }),
          S('here', 'hero .3, twin .64 <', [x.was(2) === 'burn' ? 'twin: And then you burned the shelf. I felt that, by the way. That was my third birthday.' : 'twin: You\'ve got questions. You always have the same ones. I\'ve got a list.', 'you: How do I remember this time?']),
        ],
        ask: 'The Other You shrugs. There are two ways.',
        options: [
          way('"Show me what I did last time."', 'Follow them', 'follow', { dmg: 0.15 }),
          way('"I don\'t trust you."', 'Find somebody else who was there', 'doubt', { guard: 0.15 }),
        ],
      }),
    },
    {
      key: 'proof', at: 0.2, area: 0,
      sofar: () => 'You have been here twelve times. The front door takes your memory each time you leave, and the memories became someone: the Other You.',
      play: () => ({
        title: 'Left at the Statue',
        shots: [
          S('here', 'hero .35 left', ['There is a note on the castle wall, at the height of your eyes. "LEFT AT THE STATUE." It is your handwriting.'], { cue: 'page' }),
          S('here', 'hero .4', ['You go left. Behind you, on the right, the ceiling comes down.', 'You wrote that for yourself. One of the twelve found out the hard way.'], { cue: 'doom', fx: ['shake'] }),
          S('here', 'hero .5 breathe', ['There is a bit of chalk on the ledge under the note. It is worn down to a stub.'], { isClose: true, cue: 'warm' }),
        ],
        ask: 'There is room for another line.',
        options: [
          way('"The soup is good. Trust Marta."', 'Something you would want to know', 'wrote-kind', { rest: 0.2 }, 'wrote-kind'),
          way('"Ask Ilse why she is lying."', 'Something you need to know', 'wrote-hard', { crit: 0.06 }, 'wrote-hard'),
          way('"Turn back."', 'You already know you won\'t', 'wrote-back', { guard: 0.12 }, 'wrote-back'),
        ],
      }),
    },
    {
      key: 'path', at: 0.45, area: x => (x.has('follow') ? 4 : 2),
      sofar: x => (x.has('follow') ? 'You have been here twelve times and forgot them all. The Other You is taking you to where the last time went wrong.' : 'You have been here twelve times and forgot them all. You want to hear it from somebody other than the Other You.'),
      play: x => (x.has('follow')
        ? {
            title: 'Where Twelve Ended',
            shots: [
              S('bridge', 'hero .3 left, twin .66 <', ['twin: Here. This bridge. Number twelve stood right where you are.'], { cue: 'strange' }),
              S('bridge', 'hero .3, twin .62 <', ['twin: You had just worked out why it asks for you. You were going to go back up and tell everyone.', 'twin: Ilse cut the rope.'], { cue: 'doom', fx: ['shake'] }),
              S('bridge', 'twin .5 < breathe', ['twin: She caught you. She\'s not a monster. But she carried you to the front door and pushed you out, so that you would forget.', 'twin: She\'s done it four times.'], { isClose: true }),
            ],
            ask: 'You look down. It is a long way.',
            options: [
              way('"She must have had a reason."', 'The Other You looks away', 'reason', { guard: 0.15 }, 'forgave'),
              way('"She lied to me."', 'The Other You nods', 'lied', { dmg: 0.2 }, 'angry'),
            ],
          }
        : {
            title: 'The Smallest Witness',
            shots: [
              S('here', 'hero .3 left, pip .66 < right', ['A kid with a wooden sword jumps out of a pumpkin.', 'pip: HALT! Oh, it\'s you. Hi! You\'re number thirteen. I\'m Pip. You never remember, it\'s fine.'], { cue: 'warm' }),
              S('here', 'hero .3, pip .6 <', ['pip: Last time you taught me to block. The time before that we found a frog.', 'pip: And at the end Ilse always walks you to the front door, and you always forget, and she always cries a bit. I\'m not supposed to say that.']),
              S('here', 'pip .5 < breathe', ['pip: She does it on purpose. She takes you to the door BECAUSE you forget there.', 'pip: Are you mad? Don\'t be mad at the frog, the frog wasn\'t involved.'], { isClose: true, cue: 'strange' }),
            ],
            ask: 'Pip looks worried about having told you.',
            options: [
              way('"Thank you for telling me."', 'Pip salutes', 'reason', { rest: 0.2 }, 'forgave'),
              way('"She made me forget?"', 'Pip steps back a little', 'lied', { dmg: 0.2 }, 'angry'),
            ],
          }),
    },
    {
      key: 'turn', at: 0.78, area: 8,
      sofar: () => 'It is Ilse who makes you forget. She walks you out of the front door on purpose, each time you find out too much.',
      play: x => ({
        title: 'What Ilse Says',
        shots: [
          S('here', 'hero .28 left, ilse .66 <', ['Ilse is not at her door. She has come up to meet you, and she is tired.', 'ilse: Who told you?', x.has('follow') ? 'twin: I did.' : 'you: Somebody with a wooden sword.'], { cue: 'doom' }),
          S('here', 'ilse .5 < breathe', ['ilse: Yes. I take you up and I push you out, and you forget, and you have a nice week. Then you come back for me.', 'ilse: I hoped that one day you wouldn\'t.'], { isClose: true, cue: 'warm' }),
          S('here', 'hero .3, ilse .62 <', ['you: What do I find out that is so bad?', 'ilse: If I tell you, I have to walk you up again. And my legs hurt.', 'ilse: So think about it yourself. Slowly. Why did nobody in town know who I was?'], { cue: 'strange' }),
        ],
        ask: 'She waits. She really does look tired.',
        options: [
          way('Hug her', 'It has been twelve times', 'hug', { rest: 0.3 }, 'hug'),
          way('"Never do that again."', '"All right," she says. "Not again."', 'promise', { guard: 0.2 }, 'promise'),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: () => 'Ilse admits it: she makes you forget to protect you. She asked you to think about why nobody in town knew her.',
      play: () => ({
        title: 'The Loop',
        shots: [
          S('mirror', 'hero .3, twin .68 <', ['twin: The thing on this floor is what does it. The forgetting. It\'s called the Loop. It turns you round and sends you back to the start.', 'twin: Beat it, and there\'s one moment at the front door when you could hold on to something. One thing.'], { cue: 'doom' }),
          S('mirror', 'hero .5 breathe', ['So this time you get to choose how you remember.'], { isClose: true }),
        ],
        ask: 'How will you hold on to it?',
        options: [
          way('Write it on your arm', 'You trust your own handwriting', 'end-note', { crit: 0.08, dmg: 0.1 }),
          way('Ask the others to tell you', 'You trust them', 'end-trust', { rest: 0.35 }, 'trust'),
          way('Let the Loop cut you', 'A scar can\'t be forgotten', 'end-scar', { dmg: 0.4, rest: -0.1 }, 'scar'),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'The Loop is broken. Now you have to walk out of the front door, and still know who you are.',
      play: x => ({
        title: THREE.ends[x.end] ?? '',
        shots: [
          S('door', 'hero .5 dark', ['You stand at the front door for a while. Then you step out.'], { cue: 'open', fx: ['flash'] }),
          ...(x.end === 'note'
            ? [S('sky', 'hero .4', ['Your head hurts. You don\'t know why you are here.', 'There is writing on your arm. "THIRTEEN TIMES. ILSE IS AT THE BOTTOM. YOU ARE NOT CRAZY." You sit down on the grass and read it again and again, until you believe it.'], { cue: 'strange' })]
            : x.end === 'trust'
              ? [S('sky', 'hero .3, pip .5 <, marta .66 <, wick .82 <', ['Your head hurts. You don\'t know why you are here.', 'pip: Hi! You\'re you. That\'s Marta, that\'s Wick, I\'m Pip. You\'ve got a sister, and it\'s a long story, and we brought soup.'], { cue: 'warm' })]
              : [S('sky', 'hero .5 breathe', ['Your head hurts. So does your hand. There is a fresh cut across it, in the shape of a circle.', 'You look at it. And it all comes back, one time after another, all thirteen of them.'], { isClose: true, cue: 'doom' })]),
          S('home', 'hero .4', ['You go home, and this time you look at the house properly.', 'One bed. One cup. One coat hook. There has never been room for a sister here.'], { cue: 'doom' }),
          S('title', '', [], { title: THREE.ends[x.end] ?? '', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

// ---------- four: who was lost ----------

const FOUR: Act = {
  name: 'Four: The One Who Was Lost',
  boss: 'The Lost One',
  hue: 285,
  ends: { accept: 'Found', refuse: 'Still Looking', thank: 'Thank You for Coming' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: () => 'You remember now. And your house has one bed and one cup: nothing in it ever belonged to a sister.',
      play: x => ({
        title: 'One Cup',
        shots: [
          S('door', 'hero .5 dark rise', ['For the first time, you walk in and know exactly where you are.'], { cue: 'open', fx: ['rays'] }),
          S('here', 'hero .3 left, wick .66 <', ['you: Wick. Who is Ilse?', 'wick: Ah. You remembered. I had a whole speech for when you didn\'t.', 'wick: She\'s your sister. That part is true. It\'s the house that isn\'t.'], { cue: 'strange' }),
          S('title', '', [], { title: 'Four: The One Who Was Lost', cue: 'doom', fx: ['stars'] }),
          S('bridge', 'hero .3, harrow .7 < fade', ['A hooded man steps out in front of you, holding a small white card.', 'harrow: Harrow. I find lost people. It\'s a job. I\'ve been looking for this one for twenty years.', 'He turns the card round. It has your name on it.'], { cue: 'doom' }),
          S('bridge', 'harrow .5 < breathe', [x.has('scar') ? 'harrow: Nice scar. That\'ll make you easier to describe.' : 'harrow: You don\'t look lost, I\'ll give you that. They never do.', 'harrow: I can take you home. Your real one. Or you can walk down and hear it from her first. I\'m in no hurry. Twenty years.'], { isClose: true }),
        ],
        ask: 'Harrow holds out the card.',
        options: [
          way('Walk with him', 'He knows how it began', 'harrow', { dmg: 0.15 }),
          way('Go on without him', 'You want to hear it from someone who was here', 'alone', { crit: 0.05 }),
        ],
      }),
    },
    {
      key: 'queen', at: 0.18, area: 3,
      sofar: () => 'Harrow finds lost people. He has been looking for one for twenty years, and the name on his card is yours.',
      play: () => ({
        title: 'A Kingdom One Room Wide',
        shots: [
          S('throne', 'hero .24 left, odile .5 ^5', ['odile: You may kneel. No? Then you may stand. I am Queen Odile. This is my kingdom. That wall is the border.'], { cue: 'page' }),
          S('throne', 'hero .24, odile .5 ^5 breathe', ['odile: I was lost as a girl. Nobody came for me. One can be sad about that, or one can be a queen.', 'odile: The dungeon let me choose. It lets all of us choose what to be. It is very lonely, you see. It wants us to like it here.']),
          S('throne', 'odile .5 < breathe', ['odile: You chose, too. You were very small. You said: I want to be the hero.', 'odile: So it gave you a sword, and somebody to save.'], { isClose: true, cue: 'doom' }),
        ],
        ask: 'The Queen waits. She has said something kind, for her.',
        options: [
          way('Kneel', 'She has earned one', 'kneel', { guard: 0.2 }, 'kneel'),
          way('"Who did it give me to save?"', '"Do keep up," says the Queen', 'who', { crit: 0.06 }),
        ],
      }),
    },
    {
      key: 'path', at: 0.42, area: x => (x.has('harrow') ? 5 : 1),
      sofar: () => 'You were lost here as a small child. The dungeon asked what you wanted to be. You said: the hero. So it gave you somebody to save.',
      play: x => (x.has('harrow')
        ? {
            title: 'Harrow\'s First Card',
            shots: [
              S('campfire', 'hero .3, harrow .66 <', ['harrow: It was my first job. A child had wandered in. Six years old. Family wanted them back.', 'harrow: I got here an hour late. The older sister had already gone in on her own.'], { cue: 'warm', fx: ['embers'] }),
              S('campfire', 'harrow .5 < breathe', ['harrow: She was eleven. She had a bread knife and a blue coat that was too big for her.', 'harrow: I\'ve never been late for anything since. Didn\'t help.'], { isClose: true, fx: ['embers'] }),
              S('campfire', 'hero .3, harrow .66 <', ['So it is the wrong way round. All of it.', 'Ilse did not get lost in the dungeon. You did. She came in after you.'], { cue: 'doom', fx: ['embers'] }),
            ],
            ask: 'Harrow pokes the fire so that he does not have to look at you.',
            options: [
              way('"You came. That counts."', 'He puts the card away for a while', 'counts', { rest: 0.2 }, 'harrow-friend'),
              way('"You were late."', '"Yes," says Harrow', 'late', { dmg: 0.2 }),
            ],
          }
        : {
            title: 'A Very Small Boot',
            shots: [
              S('here', 'hero .35 left', ['The water brings you a boot. It is about as long as your hand.', 'It is worn down at the left heel.'], { cue: 'strange' }),
              S('here', 'hero .3, dice .66 < right', ['dice: Oh. You found that. I\'m Dice. I\'m, uh, the reason. Sort of.', 'dice: I bet you couldn\'t walk to the bottom. You were six. I was seven. It was a stupid bet and you were very brave.']),
              S('here', 'dice .5 < breathe', ['dice: Your sister came in after you. She was eleven. She had a bread knife.', 'dice: So you\'ve got it backwards. You\'re not looking for her. She has been looking after you. For twenty years.'], { isClose: true, cue: 'doom' }),
            ],
            ask: 'Dice holds out a coin. It is what they bet you.',
            options: [
              way('Take the coin', 'You did walk to the bottom', 'coin', { gold: 0.25 }, 'dice-paid'),
              way('"You were seven."', 'Dice wipes his nose', 'counts', { rest: 0.2 }, 'dice-forgiven'),
            ],
          }),
    },
    {
      key: 'vision', at: 0.62, area: 4,
      sofar: () => 'You had it backwards. You were the child who got lost here, at six years old. Ilse was eleven, and she came in to get you.',
      play: () => ({
        title: 'What the Mountain Remembers',
        shots: [
          S('here', 'hero .35', ['Up here the snow falls upward for a moment, and you can see that day.'], { cue: 'strange', fx: ['rewind', 'snow'] }),
          S('sky', 'ilse .4 dark', ['A girl in a big blue coat stands at the top of the stairs. She is shouting a name into the dark. Yours.', 'She counts to three. She is very scared. She goes in.'], { cue: 'doom', fx: ['rewind'] }),
          S('door', 'ilse .4 dark, pip .58 dark', ['She finds you at the very bottom, asleep against a small door. You are fine. You are smiling.', 'The door asks if you could stay a little longer. It asks nicely.'], { cue: 'strange' }),
          S('here', 'hero .5 breathe', ['So Ilse made it an offer. Let the little one go, and I will stay. She was eleven, and she did not even stop to think about it.', 'You went home. She stayed. And ever since, you have kept coming back to save her.'], { isClose: true, cue: 'warm', fx: ['snow'] }),
        ],
      }),
    },
    {
      key: 'turn', at: 0.82, area: 7,
      sofar: () => 'Ilse made a deal: you could go, if she stayed. She has been here ever since. And you kept coming back to save her.',
      play: x => ({
        title: 'Two Apples',
        shots: [
          S('here', 'hero .3 left, ilse .62 <', ['The same rock. The same wrong stars. This time she kept two apples.', 'ilse: So. You know.', 'you: You were eleven.'], { cue: 'warm' }),
          S('here', 'ilse .5 < breathe', ['ilse: You were six, and you were asleep, and you had lost a shoe. What was I supposed to do?', x.has('hug') ? 'ilse: And then you got big, and started hugging me. I wasn\'t ready for that.' : 'ilse: And then you got big, and brave, and really annoying.'], { isClose: true }),
          S('here', 'hero .3, ilse .62 <', ['ilse: Each time you come back, it gets to keep us both for a while. That\'s why it lets you in. That\'s why it gives you gold and swords and a nice big monster at the end.', 'ilse: It\'s not trying to stop you. It\'s trying to keep you interested.'], { cue: 'doom' }),
        ],
        ask: 'She throws you the second apple.',
        options: [
          way('"Then we leave together."', '"It won\'t like that," she says', 'together', { dmg: 0.15, guard: 0.1 }, 'together'),
          way('"Go home. I\'ll hold the door."', 'It would be fair', 'fair', { guard: 0.25 }, 'fair'),
          way('"Is it so bad down here?"', 'She thinks about it for longer than you expected', 'bad', { rest: 0.25 }, 'liked-it'),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: () => 'The dungeon is not trying to stop you. It gives you gold and monsters so that you will keep coming back.',
      play: () => ({
        title: 'A Name on a Card',
        shots: [
          S('graves', 'hero .3, harrow .68 <', ['harrow: There\'s one problem. You\'re on my card as lost. As long as you\'re lost, you belong to this place. It\'s made that into a thing with teeth, and it\'s on this floor.', 'harrow: Beat it, and you can tell me what to write here instead.'], { cue: 'doom', fx: ['snow'] }),
        ],
        ask: 'What should the card say?',
        options: [
          way('"Found."', 'It is over. You are found', 'end-accept', { guard: 0.35 }, 'is-found'),
          way('"Still looking."', 'You are not done down here', 'end-refuse', { dmg: 0.4 }, 'still-looking'),
          way('Give the card to Ilse', 'She should be the one to write it', 'end-thank', { rest: 0.4 }, 'thanked'),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'The thing with your name is beaten. Harrow has a pen ready.',
      play: x => ({
        title: FOUR.ends[x.end] ?? '',
        shots: [
          ...(x.end === 'accept'
            ? [S('graves', 'hero .3, harrow .66 <', ['He writes FOUND. He looks at it for a while, and then he sits down on a gravestone.', 'harrow: Twenty years. I don\'t know what I do on Mondays now.'], { cue: 'warm', fx: ['snow'] })]
            : x.end === 'refuse'
              ? [S('graves', 'hero .3, harrow .66 <', ['He writes STILL LOOKING, and gives the card to you.', 'harrow: Then you\'re not a job any more. You\'re a colleague. Get a better coat.'], { cue: 'warm', fx: ['snow'] })]
              : [
                  S('graves', 'ilse .4, harrow .66 <', ['Ilse takes the pen. She writes for longer than you would need to write one word.', 'She will not show you. She folds it up, and puts it in the pocket of the blue coat.'], { cue: 'warm', fx: ['snow'] }),
                ]),
          S('door', 'hero .35 dark, ilse .58 dark', ['You walk Ilse to the front door. She stops a step before it. She puts out her hand, and it goes flat against the air.', 'ilse: See? It\'s not that I won\'t. I can\'t. I made a deal.'], { cue: 'doom' }),
          S('eye', '', ['IT: SHE PROMISED.', 'IT: YOU CAN STAY AS WELL. I WOULD MAKE IT NICE.'], { cue: 'strange', fx: ['static'] }),
          S('title', '', [], { title: FOUR.ends[x.end] ?? '', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

// ---------- five: the thing behind the door ----------

const FIVE: Act = {
  name: 'Five: Behind the Door',
  boss: 'The Empty Room',
  hue: 330,
  ends: { talk: 'It Has a Voice', shut: 'Nailed Shut', open: 'Come In' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: () => 'Ilse can\'t leave: she made a deal with the thing behind the door when she was eleven. To break the deal, you have to deal with it.',
      play: x => ({
        title: 'Who Made the Deal',
        shots: [
          S('here', 'hero .3 left, ilse .6 <, wick .82 <', ['This time they are waiting for you at the entrance, both of them.', 'ilse: It let me come up. It\'s curious what you\'ll do.'], { cue: 'open' }),
          S('eye', '', ['IT: GOOD MORNING.', 'IT: I PUT THE STAIRS IN A NICER ORDER.'], { cue: 'strange', fx: ['static'] }),
          S('title', '', [], { title: 'Five: Behind the Door', cue: 'doom', fx: ['stars'] }),
          S('here', 'hero .3, saint .66 < right', ['A woman with a halo and red sleeves stops you on the stairs.', 'saint: I am Saint Orrin. I was the first person ever lost here. I have been trying to kill it for four hundred years. I forgive you for being in my way.'], { cue: 'doom' }),
          S('here', 'hero .28, ilse .5, saint .72 <', ['saint: It has a heart, and hearts stop. Help me find it.', 'ilse: Or we could find out what it wants. Nobody has ever asked. I was going to, but I was eleven, and it was dark.']),
        ],
        ask: 'Who are you going with?',
        options: [
          way('The Saint: find its heart', 'End it for good', 'hunt', { dmg: 0.2 }),
          way('Ilse: find out what it wants', 'Somebody should ask', 'ask', { rest: 0.2, guard: 0.05 }, 'asked-it'),
        ],
      }),
    },
    {
      key: 'toys', at: 0.15, area: 2,
      sofar: x => (x.has('hunt') ? 'The Saint has been trying to kill the dungeon for four hundred years. You are helping her find its heart.' : 'Nobody has ever asked the dungeon what it wants. You and Ilse are going to.'),
      play: () => ({
        title: 'How It Makes Monsters',
        shots: [
          S('here', 'hero .3 left, Eye onion .6, pip .8 <', ['pip: Shh. Watch. It\'s making one.'], { cue: 'page' }),
          S('here', 'hero .3, Eye onion .6 shake, pip .8 <', ['An onion is trying to grow an eye. It gets it wrong twice. It looks at you to see if you are scared.', 'You are not very scared. It droops.'], { cue: 'strange' }),
          S('here', 'pip .5 < breathe', ['pip: They\'re not mean. It makes them for you. It thinks you like fighting, because you always look so happy after.', 'pip: It asks me what you like. I said dragons. Sorry about the dragon.'], { isClose: true, cue: 'warm' }),
        ],
        ask: 'The onion is still looking at you.',
        options: [
          way('Act terrified', 'It hops up and down with joy', 'scared', { rest: 0.2 }, 'played'),
          way('Fight it properly', 'It would want that', 'spar', { dmg: 0.15 }),
          way('Walk past it', 'You have somewhere to be', 'past', { crit: 0.05 }),
        ],
      }),
    },
    {
      key: 'path', at: 0.38, area: x => (x.has('hunt') ? 8 : 6),
      sofar: () => 'The dungeon makes its monsters for you. It thinks that you like fighting.',
      play: x => (x.has('hunt')
        ? {
            title: 'The Heart',
            shots: [
              S('heart', 'hero .22 left, saint .36', ['saint: There. Four hundred years, and there it is.'], { cue: 'doom', fx: ['red'] }),
              S('heart', 'hero .22, saint .36', ['It is huge, and it is beating very fast. It takes you a moment to know what that means.', 'It is frightened of you.'], { fx: ['red'], cue: 'strange' }),
              S('heart', 'saint .5 breathe', ['saint: I was nineteen when I got lost. I shouted for a week. No one came. Then it spoke to me, and I was so angry that anyone else had heard me cry.', 'saint: I have never told anybody that. I forgive you for knowing it.'], { isClose: true, fx: ['red'] }),
            ],
            ask: 'She gives you her knife. The heart beats faster.',
            options: [
              way('Lower the knife', 'The Saint lets out a breath', 'lower', { guard: 0.25 }, 'spared-heart'),
              way('Cut it', 'Just once, to see', 'cut', { dmg: 0.4, rest: -0.15 }, 'cut-heart'),
            ],
          }
        : {
            title: 'It Tries to Talk',
            shots: [
              S('here', 'hero .3 left, ilse .5', ['Ilse writes in the sand with a stick: WHAT DO YOU WANT?', 'The tide goes out. It comes back in. The sand is smooth, and there are new words on it.'], { cue: 'strange' }),
              S('here', 'hero .3, ilse .5', ['IT: WHAT DO PEOPLE USUALLY WANT?', 'ilse: Oh no. It doesn\'t know.'], { cue: 'warm' }),
              S('here', 'ilse .5 breathe', ['ilse: When I was twelve I asked it for a window, and it made this whole beach. I said thank you, and it was quiet for three days.', 'ilse: I think nobody had said that before.'], { isClose: true }),
            ],
            ask: 'Ilse gives you the stick.',
            options: [
              way('Write: COMPANY', 'You think that is it', 'company', { rest: 0.3 }, 'named-it'),
              way('Write: LET HER GO', 'You came here for a reason', 'letgo', { dmg: 0.2 }, 'demanded'),
            ],
          }),
    },
    {
      key: 'keeper', at: 0.6, area: 0,
      sofar: x => (x.has('hunt') ? (x.has('cut') ? 'You found its heart, and cut it. It had been beating fast because it was afraid of you.' : 'You found its heart. It was beating fast, because it was afraid of you. You put the knife down.') : 'You asked the dungeon what it wants. It does not know. It has never been asked.'),
      play: x => ({
        title: 'The Keeper\'s Hat',
        shots: [
          S('library', 'hero .3 left, keeper .68', ['keeper: You\'ve been talking to it. It has been humming all morning. It knocked over a shelf.'], { cue: 'page' }),
          S('library', 'keeper .5 breathe', ['keeper: May I tell you a secret? There is nobody in this coat. I\'m it. Well, I\'m the part that learned manners. The eye is the part that looks. The heart is the part that worries.', 'keeper: We thought that if there were several of us, it would be less empty.'], { isClose: true, cue: 'doom' }),
          S('library', 'hero .3, keeper .68', [x.has('counted') ? 'keeper: You asked me once how many times you had been here. I was so pleased. Nobody else ever wanted to know.' : 'keeper: It didn\'t help.', 'keeper: It keeps what people lose because it thinks somebody will come back for it. And then it won\'t be alone for a while.']),
        ],
        ask: 'The Keeper tidies something that was already tidy.',
        options: [
          way('Ask it about its favorite thing', 'Nobody will have asked that either', 'favorite', { rest: 0.2, crit: 0.03 }, 'keeper-friend'),
          way('"That doesn\'t make it right."', '"No," says the coat. "It doesn\'t."', 'right', { guard: 0.2 }, 'keeper-honest'),
        ],
      }),
    },
    {
      key: 'turn', at: 0.82, area: 7,
      sofar: () => 'The Keeper, the eye and the heart are all one thing. It is the dungeon, and it is lonely. It keeps lost things in the hope that somebody will come for them.',
      play: () => ({
        title: 'What Ilse Is Really Holding',
        shots: [
          S('here', 'hero .3, ilse .62 <', ['ilse: I need to tell you something about the door. You won\'t like it.'], { cue: 'strange' }),
          S('here', 'ilse .5 < breathe', ['ilse: I told you I was keeping something in. That isn\'t true. The dungeon is on this side. It\'s all around us. It always was.', 'ilse: Behind the door there\'s nothing. An empty room. It\'s what the dungeon is most afraid of.'], { isClose: true, cue: 'doom' }),
          S('eye', '', ['IT: DON\'T.', 'IT: THERE IS NOTHING IN THERE. I LOOKED. THERE IS NOTHING IN THERE AT ALL.'], { cue: 'doom', fx: ['static', 'shake'] }),
          S('here', 'hero .3, ilse .62 <', ['ilse: It was so scared, and I was eleven, and I knew what to do when somebody small is scared of the cellar.', 'ilse: I said: I\'ll hold the door. You go to sleep.'], { cue: 'warm' }),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: () => 'Behind the door is an empty room, the thing the dungeon fears most. Ilse has held it shut for twenty years, so that it would not be scared.',
      play: () => ({
        title: 'The Empty Room',
        shots: [
          S('door', 'hero .4 dark, ilse .58 dark', ['The door is open a crack. There is no sound behind it at all.', 'Something is coming out. It has no face, and no shape. It is just less of everything.'], { cue: 'doom', fx: ['shake'] }),
          S('here', 'hero .25, ilse .4, saint .7 <', ['saint: That is no monster. That\'s what I heard when I stopped shouting.', 'ilse: Beat it back. After that, somebody has to decide about this door.']),
        ],
        ask: 'After you beat it back, what about the door?',
        options: [
          way('Sit by it, and talk to the dungeon', 'It should not be scared alone', 'end-talk', { rest: 0.4 }, 'talked'),
          way('Nail it shut', 'Then Ilse can rest her back', 'end-shut', { guard: 0.4 }, 'nailed'),
          way('Open it, and go in', 'See for yourself', 'end-open', { dmg: 0.4 }, 'went-in'),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'The Empty Room has been pushed back behind its door. For now.',
      play: x => ({
        title: FIVE.ends[x.end] ?? '',
        shots: [
          ...(x.end === 'talk'
            ? [
                S('door', 'hero .42 dark, ilse .56 dark', ['You sit down next to Ilse, with your back to the door, and you talk. About the weather. About work. About a frog that Pip found.', 'It listens. You can feel it listening. The torches all lean in.'], { cue: 'warm' }),
                S('eye', '', ['IT: WHAT IS A MONDAY?'], { cue: 'warm' }),
              ]
            : x.end === 'shut'
              ? [
                  S('door', 'hero .45 dark, saint .62 dark <', ['Two hundred nails. The Saint holds the lamp. She says it is the first useful thing she has done since she died, if she died. She never checked.'], { cue: 'doom', fx: ['shake'] }),
                  S('here', 'ilse .5 breathe', ['Ilse takes her back off the door. She stands up straight. It takes her a while to remember how.', 'ilse: Oh. That\'s so much better.'], { isClose: true, cue: 'warm' }),
                ]
              : [
                  S('dark', 'hero .5 fade', ['You go in. It is empty. You stand there.', 'After a while you notice it is not empty any more. You are in it.'], { cue: 'strange' }),
                  S('eye', '', ['IT: YOU CAME BACK OUT.', 'IT: YOU CAN GO IN AND COME BACK OUT?'], { cue: 'warm' }),
                ]),
          S('here', 'hero .3, ilse .62 <', ['ilse: The deal still stands. But I don\'t think it wants the deal any more. I think it just doesn\'t know how to stop.', 'ilse: Next time, we end this. However you think it should end. You\'ve earned that, number fifteen.'], { cue: 'page' }),
          S('title', '', [], { title: FIVE.ends[x.end] ?? '', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

// ---------- six: the last time ----------

// Who stands with you at the end, by how you treated them.
const friends = (x: Ctx) => [
  x.has('trust') || x.has('kind') || x.has('found:shore') || x.has('wrote-kind') ? 'marta' : '',
  x.has('harrow-friend') || x.has('is-found') || x.has('still-looking') ? 'harrow' : '',
  x.has('spared-heart') || x.has('nailed') ? 'saint' : '',
  x.has('keeper-friend') || x.has('keeper-honest') || x.has('counted') ? 'keeper' : '',
  x.has('dice-forgiven') || x.has('dice-paid') ? 'dice' : '',
  x.has('kneel') ? 'odile' : '',
].filter(q => q !== '')

const SIX: Act = {
  name: 'Six: The Last Time',
  boss: 'The Deal',
  hue: 48,
  ends: { free: 'Everybody Out', stay: 'The New Keeper', home: 'Dinner', open: 'Open House' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: () => 'The dungeon is lonely and afraid of an empty room. Ilse is bound to it by a promise she made at eleven. This time you are going to end it.',
      play: () => ({
        title: 'Everybody Knows You Now',
        shots: [
          S('door', 'hero .5 dark rise', ['The door is already open. Somebody has swept the step.', 'IT: I SAW YOU FROM THE WINDOW. I MADE A WINDOW.'], { cue: 'warm', fx: ['rays'] }),
          S('here', 'hero .2 left, wick .42 <, pip .58 <, fold .74 <', ['wick: So. Last one, is it?', 'pip: Is it the last one? Will I still be here?', 'Nobody answers Pip. Fold folds and unfolds a corner.'], { cue: 'page' }),
          S('title', '', [], { title: 'Six: The Last Time', cue: 'doom', fx: ['stars'] }),
          S('here', 'hero .3, ilse .62 <', ['ilse: I\'ve thought about it. If we break the deal, I can go. But this place is made of people who never got picked up. If it ends, where do they go?', 'ilse: So before you decide anything, talk to them. You\'ve got the time. You\'ve got hundreds of floors.'], { cue: 'warm' }),
        ],
        ask: 'What do you want from this last run?',
        options: [
          way('To take everybody home', 'All of them. Even the queen', 'all', { rest: 0.2 }, 'wants-all'),
          way('To take Ilse home', 'You promised yourself, fifteen times', 'one', { dmg: 0.2 }, 'wants-one'),
        ],
      }),
    },
    {
      key: 'wick', at: 0.12, area: 1,
      sofar: x => (x.has('all') ? 'This is the last run. You want to take everybody home, not only Ilse.' : 'This is the last run. You came to take Ilse home.'),
      play: () => ({
        title: 'Wick\'s Lamp',
        shots: [
          S('here', 'hero .3 left, wick .62 <', ['you: Why does your lamp never work?', 'wick: Because it isn\'t mine. I lost mine. I was a lamplighter, I went out one night in the fog, and I lost my light, and then the street, and then the rest of it.'], { cue: 'page' }),
          S('here', 'wick .5 < breathe', ['wick: I\'ve told a lot of people the way down. I\'ve never told anybody the way out. It\'s not that I didn\'t know. I didn\'t want to be the only one left at the door.', 'wick: I\'m not proud of it.'], { isClose: true, cue: 'warm' }),
        ],
        ask: 'You have a lamp. You have eleven, actually.',
        options: [
          way('Give him one of yours', 'It lights on the first try', 'lamp', { crit: 0.06, rest: 0.1 }, 'lamp'),
          way('"Then show us the way out."', 'He stands up a little straighter', 'way-out', { guard: 0.2 }, 'way-out'),
        ],
      }),
    },
    {
      key: 'path', at: 0.32, area: x => (x.has('all') ? 6 : 4),
      sofar: () => 'Wick admits that he always knew the way out. He was afraid of being the last one left here.',
      play: x => (x.has('all')
        ? {
            title: 'Bowls',
            shots: [
              S('here', 'hero .3 left, marta .62 <', ['marta: You want to take them all home. Sweet. Some of them have been here three hundred years. Home to where?'], { cue: 'warm' }),
              S('campfire', 'marta .5 < breathe', ['marta: I had a daughter. I came down to find her. She\'d already walked out by the other stairs. We missed each other by an hour.', 'marta: That was a long time ago. She\'ll be gone now. So I cook. If I go home, who am I cooking for?'], { isClose: true, fx: ['embers'] }),
              S('campfire', 'hero .3, marta .62 <, pip .8 <', ['Pip has fallen asleep against her arm. She has not noticed. She moves her elbow so that he is more comfortable.', 'She notices you noticing.'], { cue: 'warm', fx: ['embers'] }),
            ],
            ask: 'You could say it out loud.',
            options: [
              way('"Him, maybe."', 'Marta stirs the soup for a long time', 'him', { rest: 0.3 }, 'marta-pip'),
              way('Say nothing, and help with the dishes', 'She knows', 'dishes', { guard: 0.2 }),
            ],
          }
        : {
            title: 'What You Would Miss',
            shots: [
              S('here', 'hero .3 left, twin .64 <', ['twin: You\'re going to finish it. Good. Then what happens to me?'], { cue: 'strange', fx: ['snow'] }),
              S('here', 'twin .5 < breathe', ['twin: I\'m the times you forgot. If there\'s no more forgetting, there\'s no more me. I did the sums.', 'twin: I\'m not complaining. I\'d just like it noted that I was there. For all of it.'], { isClose: true, cue: 'warm', fx: ['snow'] }),
            ],
            ask: 'You have the same hands. It is odd to see them shake.',
            options: [
              way('"Come back in. I want to remember."', 'It hurts, and then it is warm', 'merge', { dmg: 0.25, crit: 0.05 }, 'merged'),
              way('"You could just be a person."', 'They had not thought of that', 'person', { rest: 0.25 }, 'twin-free'),
            ],
          }),
    },
    {
      key: 'pip', at: 0.52, area: 2,
      sofar: () => 'If the dungeon ends, the people who live here have nowhere to go. Some of them have started to think about it.',
      play: x => ({
        title: 'Pip Is Nine',
        shots: [
          S('here', 'hero .3 left, pip .6 <', ['pip: I\'ve been nine for a really long time.', 'pip: Everybody else got lost by accident. I hid. I hid so well that nobody found me. I was really proud of it. And then it got dark.'], { cue: 'warm' }),
          S('here', 'pip .5 < breathe', ['pip: I think they stopped looking. I think I won.', 'pip: Is there a way to stop winning?'], { isClose: true }),
          ...(x.has('played') ? [S('here', 'hero .3, pip .5 <, Eye onion .74', ['The onion with the crooked eye has come to stand next to him. It is trying hard to look like it is not listening.'], { cue: 'warm' as const })] : []),
        ],
        ask: 'Pip looks at his shoes.',
        options: [
          way('"Found you."', 'You have to say it twice before he believes it', 'found-pip', { rest: 0.35 }, 'found-pip'),
          way('Hide, and let him find you', 'He is very good at it', 'seek', { crit: 0.06, rest: 0.1 }, 'found-pip'),
        ],
      }),
    },
    {
      key: 'all', at: 0.72, area: 5,
      sofar: () => 'Pip hid here so well that nobody found him. You found him.',
      play: x => {
        const who = friends(x)
        const row = who.slice(0, 4).map((id, i) => `${id} ${(0.42 + i * 0.15).toFixed(2)} <`).join(', ')
        return {
          title: 'Who Came',
          shots: [
            S('campfire', `hero .22${row === '' ? '' : `, ${row}`}`, [who.length === 0 ? 'You light a fire on the old battlefield, and wait. Nobody comes. You were in a hurry, all those times. They remember that too.' : 'You light a fire on the old battlefield, and wait to see who comes.', ...(who.length > 0 ? [`They come out of the dark one at a time. ${who.length === 1 ? 'Only one. But one came.' : who.length < 4 ? 'Not everybody. More than you expected.' : 'So many that you have to move the logs.'}`] : [])], { cue: who.length === 0 ? 'strange' : 'warm', fx: ['embers'] }),
            S('campfire', 'hero .3', [
              who.includes('harrow') && 'harrow: I threw away the other cards. I\'d like to do this one properly.',
              who.includes('saint') && 'saint: I have decided to stop trying to kill it. I am very bored already.',
              who.includes('keeper') && 'keeper: I brought your boots. All eleven pairs. I thought you might want to walk home.',
              who.includes('dice') && 'dice: I\'m not betting on this one. That\'s how you know I\'m serious.',
              who.includes('odile') && 'odile: I have dissolved my kingdom. It took a moment. It was one room.',
              who.includes('marta') && 'marta: There\'s soup.',
              who.length === 0 && 'It is all right. You have carried things alone before. You are good at it. You are a bit tired of being good at it.',
            ], { fx: ['embers'] }),
          ],
          ask: 'The fire is getting low.',
          options: who.length > 0
            ? [
                way('Thank them', 'By name. All of them', 'thanked-all', { guard: 0.05 * Math.min(5, who.length), rest: 0.1 }),
                way('Ask them to fight', 'They were hoping that you would', 'army', { dmg: 0.07 * Math.min(5, who.length) }),
              ]
            : [way('Put out the fire, and go on', 'Down', 'by-yourself', { dmg: 0.3 })],
        }
      },
    },
    {
      key: 'turn', at: 0.88, area: 8,
      sofar: x => (friends(x).length > 0 ? 'The people you were kind to came to stand with you.' : 'Nobody came to stand with you. You go on alone.'),
      play: x => ({
        title: 'It Asks You Something',
        shots: [
          S('eye', '', ['IT: I HAVE WORKED IT OUT.', 'IT: WHEN I KEEP PEOPLE THEY ARE SAD. WHEN I LET THEM GO THEY DO NOT COME BACK. SO I MADE YOU FORGET, AND THEN YOU CAME BACK.'], { cue: 'strange' }),
          S('eye', '', ['IT: THAT WAS A BAD THING TO DO.', 'IT: IS THERE A WAY WHERE THEY GO, AND THEN THEY COME BACK?'], { cue: 'warm', fx: ['tears'] }),
          S('here', 'hero .5 breathe', [x.has('talked') || x.has('went-in') ? 'You think about it. You have gone down these stairs fifteen times. Nobody made you do all of them.' : 'You think about it. You look at your hands. They are not even holding the sword.'], { isClose: true }),
        ],
        ask: 'It is waiting. It is very big, and it is holding its breath.',
        options: [
          way('"Yes. It\'s called visiting."', 'It says the word a few times', 'visit', { rest: 0.3, guard: 0.1 }, 'visiting'),
          way('"Not after what you did."', 'It says that it understands', 'no', { dmg: 0.3 }, 'said-no'),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: x => (x.has('visit') ? 'The dungeon asked if people can leave and still come back. You taught it the word "visiting".' : 'The dungeon asked if people can leave and still come back. You told it no.'),
      play: x => ({
        title: 'The Deal',
        shots: [
          S('door', 'hero .4 dark, ilse .58 dark', ['The last floor. The same small door. In front of it stands the promise that an eleven-year-old made in the dark. It has grown a lot since then.'], { cue: 'doom', fx: ['shake'] }),
          S('here', 'hero .3, ilse .62 <', ['ilse: It can\'t break it. I can\'t break it. It takes somebody who wasn\'t asked.', 'you: I was asleep.', 'ilse: You were asleep. You had one shoe on. Go on.'], { cue: 'warm' }),
        ],
        ask: 'When the deal is broken, how does it end?',
        options: [
          way('Everybody leaves', 'And the dungeon is alone', 'end-free', { dmg: 0.4 }),
          way('You stay, so they can go', 'You know the place, after all', 'end-stay', { guard: 0.45 }),
          way('You and Ilse go home', 'It is dinner time', 'end-home', { rest: 0.4, guard: 0.1 }),
          ...(x.has('visiting') && x.has('found-pip') ? [way('Take the door off its hinges', 'For good', 'end-open', { dmg: 0.25, guard: 0.2, rest: 0.25 })] : []),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'The deal is broken. Everyone is looking at you.',
      play: x => ({
        title: SIX.ends[x.end] ?? '',
        shots: [
          ...(x.end === 'open'
            ? [
                S('door', 'hero .35 dark, ilse .5 dark, pip .66 dark', ['It takes three of you to lift the door off. Behind it is the empty room. Pip goes in first, and shouts to hear the echo.', 'By the evening there is a table in it. It is not empty. It was only waiting for a table.'], { cue: 'warm', fx: ['rays'] }),
                S('sky', 'hero .2, ilse .34, wick .5 <, marta .64 <, pip .76 <, fold .9 <', ['You take the front door off as well. Now it is a way in and a way out. People come out into the light and stand there, blinking.', 'Some of them go home. Some go home, and are back by Thursday.'], { cue: 'warm' }),
                S('eye', '', ['IT: THEY WENT, AND THEN THEY CAME BACK.', 'IT: THEY WENT, AND THEN THEY CAME BACK!'], { cue: 'warm', fx: ['stars'] }),
              ]
            : x.end === 'free'
              ? [
                  S('sky', 'hero .2, ilse .34, wick .5 <, marta .64 <, pip .76 <, fold .9 <', ['Everybody walks out. It takes all day. Queen Odile goes last, and closes the border behind her.', 'Pip holds Marta\'s hand, and asks what every single thing is.'], { cue: 'warm', fx: ['rays'] }),
                  S('door', '', ['The door stays open behind you for a long time. No one comes out of it. Nothing calls you back.', 'IT: GOODBYE. I SAID IT FIRST. I PRACTICED.'], { cue: 'doom' }),
                ]
              : x.end === 'stay'
                ? [
                    S('throne', 'hero .5 ^5, ilse .8 <', ['ilse: No. No! That\'s what I did! It was stupid when I did it!', 'you: You were eleven. I\'m allowed to be stupid. Go home, Ilse. Have dinner.'], { cue: 'warm' }),
                    S('throne', 'hero .5 ^5 breathe', ['It is a good job, in the end. You learn all the names. When somebody gets lost, you find them the same day, and walk them to the stairs.', 'Ilse comes on Sundays. She brings the sandwiches. They are still terrible.'], { isClose: true, cue: 'warm' }),
                  ]
                : [
                    S('stairs', 'hero .35, ilse .55', ['You walk up together. At the front door she stops, and puts out her hand. There is nothing there. She pushes a bit more, and falls over.', 'She lies in the grass and laughs until she can\'t breathe.'], { cue: 'warm', fx: ['rays'] }),
                    S('home', 'hero .3, ilse .6 <', ['Two cups. You had to buy one. It is a bad cup. She loves it.', 'ilse: Back by dinner. I said so.'], { cue: 'warm' }),
                  ]),
          ...(x.has('merged') ? [S('here', 'hero .5 breathe', ['That night you remember all fifteen times, one after another. You were so scared, in most of them. You went anyway.'], { isClose: true, cue: 'warm' as const })] : x.has('twin-free') ? [S('sky', 'twin .5 < breathe', ['The Other You goes the other way at the crossroads. They have picked a name. They will not tell you what it is yet.', 'twin: You\'ll laugh.'], { isClose: true, cue: 'warm' as const })] : []),
          S('title', '', [], { title: SIX.ends[x.end] ?? '', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

// ---------- after: a run with nothing left to save ----------

const letters: readonly (readonly string[])[] = [
  ['IT: YOU CAME BACK. NOBODY MADE YOU.', 'IT: I MADE SOME NEW FLOORS. THEY ARE HARDER. PIP SAID YOU WOULD LIKE THAT.'],
  ['IT: I LEARNED WHAT A MONDAY IS. I DO NOT CARE FOR IT.', 'IT: THE FLOORS ARE READY. I PUT THE DRAGON WHERE YOU WOULD SEE IT.'],
  ['IT: SOMEBODY ELSE GOT LOST YESTERDAY. I WALKED THEM OUT. THEY SAID THANK YOU.', 'IT: ANYWAY. WOULD YOU LIKE TO HIT SOMETHING?'],
]
const AFTER: Act = {
  name: 'After: Just Visiting',
  boss: 'The Best It Could Make',
  hue: 130,
  ends: { visit: 'See You Soon' },
  beats: [
    {
      key: 'start', at: 0,
      sofar: x => ({ free: 'You broke the deal, and everybody left. You are the only one who still comes by.', stay: 'You broke the deal, and stayed on as the new Keeper. You still like to walk the floors.', home: 'You broke the deal, and took Ilse home. Some evenings you both feel like a walk.', open: 'You broke the deal, and took the doors away. Now people come and go.' }[x.was(6)] ?? 'The deal is broken. You are only visiting.'),
      play: x => ({
        title: 'Just Visiting',
        shots: [
          S('door', 'hero .5 dark rise', ['There is nobody down here to save any more. You are here because you felt like it.'], { cue: 'warm', fx: ['rays'] }),
          S('eye', '', [...letters[x.run % letters.length]!], { cue: 'warm' }),
          S('title', '', [], { title: 'After: Just Visiting', cue: 'doom', fx: ['stars'] }),
        ],
      }),
    },
    {
      key: 'door', at: 1, area: 9,
      sofar: () => 'The dungeon has built you one last monster. It worked on it all week.',
      play: () => ({
        title: 'The Best It Could Make',
        shots: [
          S('eye', '', ['IT: THIS ONE IS MY BEST. PLEASE TELL ME IF IT IS TOO MUCH.'], { cue: 'warm' }),
          S('here', 'hero .5 breathe', ['It is a bit too much. You would never say so.'], { isClose: true }),
        ],
        ask: 'It would like to know what you want to see.',
        options: [
          way('"Surprise me."', 'It has been hoping for that', 'end-visit', { dmg: 0.25 }),
          way('"Something with teeth."', 'It has a lot of teeth left over', 'end-visit', { guard: 0.25 }),
        ],
      }),
    },
    {
      key: 'end', at: 2,
      sofar: () => 'You beat the best monster that the dungeon could make.',
      play: () => ({
        title: 'See You Soon',
        shots: [
          S('eye', '', ['IT: YOU DID IT! I MEAN: OH NO. YOU DID IT.', 'IT: SAME TIME NEXT WEEK?'], { cue: 'warm', fx: ['stars'] }),
          S('title', '', [], { title: 'See You Soon', cue: 'end', fx: ['stars'] }),
        ],
      }),
    },
  ],
}

export const ACTS: readonly Act[] = [ONE, TWO, THREE, FOUR, FIVE, SIX]
export const EPILOGUE = AFTER
