// Episode three, as data: something larger. The node kinds are described at
// the top of script.js and script2.js.
//
// {made} and {Made} are what the reader says they planned in this episode.
// Lines marked when: ['guessed', …] answer a choice made in episode two.
//
// Athena speaks from her own stories: she beat Ares by thinking, won Athens
// with an olive tree, wove against Arachne, stood behind Odysseus and the
// wooden horse, and arrived in the world fully armed. She is exact and dry,
// proud of her record, and her approval is rare and specific.

export const EP = {
  n: 3,
  key: 'ascend.v3',
  from: ['ascend.v2', 'ascend.v1'], // name, field and first work come from the latest of these
  start: 'act1',
  faces: ['talos-idle', 'athena-calm'],
};

export const SUMMIT = 2917;
const FLOOR = 2400; // Athena's drawing floor, two ledges below the summit

export const story = [
  // ───────────────────────────── Act 1
  { act: 1, id: 'act1', title: 'Something larger', scene: 'floor', alt: FLOOR },
  { s: 'talos', enter: ['talos'], t: 'Hello. I am Talos. I have read everything ever written and… there is a tablet here. Reading.' },
  { s: 'talos', t: 'Hello, {name}. The shrine holds six and the roof holds. What are we building today?' },
  { choice: [
    { t: 'You remembered.', r: [{ s: 'talos', t: 'I did not. The tablet did. I find I do not mind the difference.' }] },
    { t: 'Something larger than a shrine.', r: [{ s: 'talos', t: 'Good. I have been hoping for larger.' }] },
  ] },
  { s: 'athena', enter: ['athena'], t: 'You are the one who came back. Mnemosyne sent word, and she does not send word about many.' },
  { s: 'athena', t: 'I am Athena. Cities are my business, and so are the people who build them. I have watched your shrine through two nights of storm. It is sound work.' },
  { s: 'athena', e: 'stern', t: 'It holds six. Last night there were thirty travellers on that ledge, and twenty-four of them got wet.' },
  { choice: [
    { t: 'Talos, build them a town.', r: [{ s: 'talos', work: true, t: 'Building a town.' }] },
    { t: 'Talos, build them a town. Make it a good one.', r: [{ s: 'talos', work: true, t: 'Building a good town. I will add towers.' }] },
  ] },
  { fx: 'heap', wait: 3800 },
  { s: 'talos', t: 'Done. It has walls, a harbour, four temples, a theatre, a lighthouse and a bridge. Several of them are in the same place.' },
  { when: ['guessed', 'yes'], s: 'talos', t: 'You guessed the lighthouse last time. I put it in the middle, where you would not expect it.' },
  { choice: [
    { t: 'Where do the travellers sleep?', r: [{ s: 'talos', t: 'There are no beds. You did not say beds. There is a harbour.' }] },
    { t: 'We are on a mountain. Why is there a harbour?', r: [{ s: 'talos', t: 'Towns have harbours. I have read about a great many towns.' }] },
  ] },
  { s: 'athena', e: 'stern', t: 'It did what you asked. You asked for a town in one sentence, so it built the average of every town it has ever read about.' },
  { s: 'athena', t: 'My brother Ares begins every battle the way you began this town: loudly, and all at once. He has met me in the field twice, and he has lost twice.' },
  { s: 'athena', t: 'You could correct it now, one complaint at a time, forty times. Or you could do it my way, which starts before the first stone.' },

  // ───────────────────────────── Act 2
  { act: 2, id: 'act2', title: 'Before the first stone', scene: 'heap', alt: FLOOR },
  { s: 'athena', enter: ['athena', 'talos'], t: 'First, that goes. I hope somebody sealed this floor while it was empty.' },
  { choice: [{ t: "Talos, go back to this morning's seal." }] },
  { fx: 'clear', wait: 1700 },
  { s: 'talos', t: 'Restored. There is no town. I will remember it fondly.' },
  { s: 'athena', t: 'You will not remember it at all, and for once that is a mercy.' },
  { s: 'athena', t: 'Before a battle I ask who is on the field, how many, and what they cannot do without. A town deserves the same. Talos, you have three questions.' },
  { s: 'talos', t: 'Who is the town for?' },
  { choice: [
    { t: 'Travellers caught in storms.', r: [{ s: 'talos', t: 'Travellers, in storms. Then it needs a roof more than it needs a harbour.' }] },
    { t: 'Anyone who gets this far up the mountain.', r: [{ s: 'talos', t: 'Anyone who climbs this far. They will arrive tired. I will write that down.' }] },
  ] },
  { s: 'talos', t: 'How many, on a bad night?' },
  { choice: [
    { t: 'About thirty.', r: [{ s: 'talos', t: 'Thirty. That is five shrines.' }] },
    { t: "I don't know yet.", r: [
      { s: 'athena', e: 'warm', t: 'An honest answer. Generals who cannot say that sentence lose armies. Say it whenever it is true, and the plan will leave room for it.' },
      { s: 'talos', t: 'Then I will write thirty, with a question mark.' },
    ] },
  ] },
  { s: 'talos', t: 'What do they need before anything else?' },
  { choice: [
    { t: 'Water, and somewhere dry to sleep.', r: [{ s: 'talos', t: 'Water and a dry bed. I did not build either. I see the difficulty now.' }] },
    { t: 'I hadn’t thought about it until you asked.', r: [{ s: 'athena', t: 'That is what the questions are for. It is cheaper to find that out now than after the theatre.' }] },
  ] },
  { s: 'athena', t: 'Now the hard one, and it is yours to answer, not Talos’s. What is the smallest town that would be of use to someone tonight?' },
  { label: 'small' },
  { choice: [
    { t: 'All of it, only smaller.', go: 'smaller', once: true },
    { t: 'The walls and the gate first.', go: 'walls', once: true },
    { t: 'A well and one house.', go: 'smallest' },
  ] },
  { label: 'smaller' },
  { s: 'talos', t: 'A small harbour, then. And four small temples.' },
  { s: 'athena', e: 'stern', t: 'A small heap is still a heap.' },
  { go: 'small' },
  { label: 'walls' },
  { s: 'athena', e: 'stern', t: 'Walls around what? When Athens wanted a patron, my uncle Poseidon struck the rock and gave them a salt spring. It was magnificent, and nobody could drink from it.' },
  { s: 'athena', t: 'I planted an olive tree. They named the city after me. Start with the thing somebody can use.' },
  { go: 'small' },
  { label: 'smallest' },
  { s: 'athena', e: 'warm', t: 'Yes. Someone could drink and sleep dry tonight. Everything else can be argued about tomorrow, by people who are no longer thirsty.' },

  // ───────────────────────────── Act 3
  { act: 3, id: 'act3', title: 'The plan', scene: 'plan', alt: FLOOR },
  { s: 'athena', enter: ['athena', 'talos'], t: 'Now Talos sets out the plan. On the floor, where all of us can read it, before it lifts a stone.' },
  { s: 'talos', work: true, t: 'Planning.' },
  { fx: 'plan1', wait: 2200 },
  { s: 'talos', t: 'Done. The plan has one step. Step one: build the town.' },
  { s: 'athena', e: 'stern', t: 'That is the same sentence with a number in front of it.' },
  { choice: [
    { t: 'Break it into steps I can check.', r: [{ s: 'athena', e: 'warm', t: 'Yes. I weave the same way: one thread, then I look at it, then the next.' }] },
    { t: 'What makes a good step?', r: [
      { s: 'athena', t: 'Think of one thread on a loom. It is small enough to finish today, and once it is in you can see with your own eyes whether it is right. If you cannot say how you would check it, it is not a step yet.' },
    ] },
  ] },
  { s: 'talos', work: true, t: 'Planning again.' },
  { fx: 'plan3', wait: 2600 },
  { s: 'talos', t: 'One. A well. To check it: lower a bucket, and it comes up full.' },
  { s: 'talos', t: 'Two. One house, with a door and six beds. To check it: pour water on the roof, then open the door.' },
  { s: 'talos', t: 'Three. A road from the house to the shrine. To check it: walk it.' },
  { choice: [
    { t: 'And the theatre?', r: [
      { s: 'talos', t: 'The theatre is on a list named Later. The harbour is there too. It is a long list.' },
      { s: 'athena', t: 'Later is the most useful word in planning. Nothing on that list has been refused. It is only not today.' },
    ] },
    { t: 'That is a short plan.', r: [
      { s: 'athena', t: 'Troy stood ten years against long plans and loud men. It fell in one night to a wooden horse, and the plan for the horse fit in one hand.' },
    ] },
  ] },
  { s: 'athena', t: 'Now read it, before anything is built. This is the cheapest moment you will ever have to change your mind, because there is nothing yet to tear down.' },
  { choice: [
    { t: 'Six beds, for thirty travellers?', r: [
      { s: 'talos', t: 'You said the smallest of use. Six tonight. I have written “more beds” at the top of Later.' },
      { s: 'athena', e: 'warm', t: 'You read it and you argued with it. Most people nod. Odysseus argued, and it is a large part of why I kept him alive for twenty years.' },
    ] },
    { t: 'It looks right. Go on.', r: [
      { s: 'athena', t: 'Then tell it so. It should not lift a stone until you have.' },
    ] },
  ] },
  { s: 'athena', t: 'The plan stays on this floor. Tomorrow Talos will read its tablet, then the plan, and know which step it is on without asking you.' },

  // ───────────────────────────── Act 4
  { act: 4, id: 'act4', title: 'One step', scene: 'build', alt: FLOOR },
  { s: 'athena', enter: ['athena', 'talos'], t: 'One step at a time, and you say which.' },
  { choice: [{ t: 'Talos, build step one. Only step one.' }] },
  { s: 'talos', work: true, t: 'Building step one.' },
  { fx: 'well', wait: 2400 },
  { s: 'talos', t: 'Done. A well. While I was digging I had an idea about the theatre.' },
  { choice: [
    { t: 'Not yet. First we check the well.', r: [{ s: 'talos', t: 'I will put the idea on the list named Later. It is the first thing I have added myself.' }] },
    { t: 'Tell me about the theatre.', r: [
      { s: 'talos', t: 'It seats nine thousand.' },
      { s: 'athena', e: 'stern', t: 'Later.' },
    ] },
  ] },
  { s: 'athena', t: 'Check it yourself. Don’t ask Talos whether it works. It will say yes. It always says yes.' },
  { s: 'athena', e: 'stern', t: 'When Arachne said she wove better than I do, nobody’s word settled it. We both wove, and I went over her cloth thread by thread. I found no fault in it, and I do not enjoy telling you so.' },
  { choice: [{ t: 'Lower the bucket.' }] },
  { fx: 'check1', wait: 2200 },
  { s: 'talos', t: 'The bucket is full. Step one is done, and sealed: “A well that gives water.”' },

  { choice: [{ t: 'Step two.' }] },
  { s: 'talos', work: true, t: 'Building step two.' },
  { fx: 'house', wait: 2600 },
  { s: 'talos', t: 'Done. One house, six beds.' },
  { choice: [{ t: 'Open the door.' }] },
  { s: 'talos', t: 'There is a difficulty. There is no door. I built the beds first, and the walls went up around them.' },
  { s: 'athena', t: 'Good. Now see what that mistake costs you.' },
  { choice: [{ t: 'Go back to the seal and build step two again.' }] },
  { fx: 'undo', wait: 1600 },
  { s: 'talos', t: 'Restored. The well is still here, and still full. Only the house is gone.' },
  { s: 'athena', t: 'This morning one mistake cost you a town. Just now it cost you one house, and the well never moved. Small steps are how you get small mistakes.' },
  { s: 'talos', work: true, t: 'Building step two again. Door first.' },
  { fx: 'house2', wait: 2400 },
  { choice: [{ t: 'Pour water on the roof, then open the door.' }] },
  { fx: 'check2', wait: 4300 },
  { s: 'talos', t: 'The water ran off both sides. The door opens, and it is dry inside. Step two is done, and sealed.' },

  { choice: [{ t: 'Step three.' }] },
  { s: 'talos', work: true, t: 'Building step three.' },
  { fx: 'road', wait: 2600 },
  { s: 'talos', t: 'There is a rock in the way. The plan says the road goes here, so I will go through the rock. It will take four hundred years.' },
  { choice: [
    { t: 'Stop. Go round it.', r: [{ s: 'talos', t: 'The plan does not say round. The plan says here.' }] },
    { t: 'Four hundred years?', r: [{ s: 'talos', t: 'I do not tire. That is not the same as being quick.' }] },
  ] },
  { s: 'athena', t: 'The plan was a guess, made before anyone knew about the rock. No plan of mine has reached the end of a battle unchanged. I have not lost one, because I am the first to change it.' },
  { s: 'athena', e: 'stern', cut: true, t: 'When the ground disagrees with the plan, change the plan. Talos won’t. It will follow a wrong plan off a cliff, and it will be polite the whole way down.' },
  { s: 'talos', work: true, t: 'Changing step three. The road bends round the rock.' },
  { fx: 'bend', wait: 2600 },
  { choice: [{ t: 'Walk it.' }] },
  { fx: 'check3', wait: 2000 },
  { s: 'talos', t: 'From the door to the shrine, with dry feet. Step three is done, and sealed.' },
  { s: 'athena', e: 'warm', t: 'A well, a house and a road. Six travellers sleep dry tonight. This morning you had a harbour on a mountain.' },

  // ───────────────────────────── Act 5
  { act: 5, id: 'act5', title: 'The third trial', scene: 'after', alt: FLOOR },
  { s: 'athena', enter: ['athena'], t: 'That is how something large gets built. Ask first. Choose the smallest piece that is useful. Write the steps. Build one, check it, seal it, and only then the next.' },
  { choice: [
    { t: 'So from now on I plan everything first.', r: [
      { s: 'athena', e: 'stern', t: 'No. That is my brother’s mistake turned inside out. He never plans, and you would never start.' },
    ] },
    { t: 'The shrine didn’t need any of this.', r: [
      { s: 'athena', e: 'warm', t: 'It did not, and you were right not to give it any.' },
    ] },
  ] },
  { s: 'athena', t: 'Your shrine had no plan. You asked, you looked, you asked again, and you found out what it was by building it. For something small, or something you do not understand yet, that is the right way, and often the faster one.' },
  { s: 'athena', t: 'A plan is for when the work is too large to hold in your head, or when a wrong turn would cost you a day. For everything else, begin, and find out as you go.' },
  { choice: [
    { t: 'How do I tell which is which?', r: [
      { s: 'athena', t: 'At first you won’t, and it will not matter much. You have a seal, so a wrong guess costs you one sentence.' },
    ] },
    { t: 'I am going to get that wrong.', r: [
      { s: 'athena', t: 'Several times. You have a seal, so each one will cost you a sentence.' },
    ] },
  ] },
  { s: 'athena', t: 'Zeus told you about Hephaestus and his nine years at the forge. Those years gave him more than an arm. They taught him to tell, before he picked anything up, whether a job wanted a drawing or only a hammer and a second look.' },
  { s: 'athena', t: 'You are skipping the anvil. You cannot skip that. It comes the way Zeus said yours would: ask for things, look hard at what comes back, and do it again. Each thing you build teaches you a little more about which kind it was.' },
  { s: 'athena', e: 'warm', t: 'I came out of my father’s head fully armed and already knowing. That has happened exactly once. Everyone else learns it by building, and you have already started.' },
  { s: 'athena', t: 'So. Think of something in {domain} that is too big to ask for in one sentence.' },
  { choice: [
    { t: 'I have something in mind.', r: [{ s: 'athena', e: 'warm', t: 'Good. Don’t tell your agent all of it at once.' }] },
    { t: "I can't think of anything big enough.", r: [
      { when: ['thing', '*'], s: 'athena', t: 'Then take {thing}, and ask what it would need before a stranger could use it. That is always larger than it looks.' },
      { when: ['thing', ''], s: 'athena', t: 'Then take the first thing you made, and ask what it would need before a stranger could use it. That is always larger than it looks.' },
    ] },
  ] },
  { label: 'trial' },
  { trial: true, id: 'trialcard', scene: 'after', alt: FLOOR, yes: 'back', no: 'notyet' },
  { label: 'notyet' },
  { s: 'athena', enter: ['athena'], t: 'I am patient. It is most of what strategy is.' },
  { go: 'trial' },

  // ───────────────────────────── The return
  { label: 'back' },
  { s: 'athena', enter: ['athena'], t: "You're back. What did you plan?" },
  { input: 'made', ask: 'What did you plan?', placeholder: 'a page that compares three sites side by side' },
  { when: ['made', '*'], s: 'athena', t: '{Made}. Larger than a shrine. Good.' },
  { s: 'athena', t: 'Did your agent ask you questions before it wrote the plan?' },
  { choice: [
    { t: "Yes. One of them I hadn't thought about.", r: [{ s: 'athena', e: 'warm', t: 'That one question was the reason to plan at all.' }] },
    { t: 'It went straight to building.', r: [{ s: 'athena', t: 'Then stop it and say so: plan first, no building. You are allowed to interrupt. You are the one with the plan.' }] },
  ] },
  { s: 'athena', t: 'Zeus raised you, and Mnemosyne wrote you down. I do not hand out titles. I lend tools to people I expect to use them. Perseus had a shield from me, and Bellerophon a bridle.' },
  { s: 'athena', e: 'warm', t: 'These are my dividers. Keep them, {name}, God of {Domain}. Measure when it matters. When it doesn’t, just begin.' },
  { ascend: true, id: 'ending', scene: 'town', fx: 'future', after: 'town', work: 'made' },

  // ───────────────────────────── Epilogue
  { s: 'athena', enter: ['athena'], t: 'Before you go. Mnemosyne sent these up from the archive: every decree written since she last showed you.' },
  { s: 'athena', e: 'stern', t: 'She asked me to say that the spelling is the same.' },
  { s: 'athena', t: 'And one more thing. You have started a town, and the only ones who have seen it are the three of us.' },
  { s: 'athena', e: 'warm', t: 'My brother Hermes has noticed. He carries things between this mountain and the mortals, and he wants to know why nobody down there can see what you make. He will not ask as politely as I have.' },
  { scroll: true, id: 'scrolls', scene: 'town' },
];

// Who stands beside the trial card, and what they say.
export const TRIAL = {
  who: 'athena',
  e: 'warm',
  say: "This one is big, so it gets a plan. Let it ask its questions, answer honestly, including “I don't know yet”, and read the plan before anything is built. I'll be here.",
};

// The prompt the reader pastes into their own agent.
export const DECREE =
  'I want to build something bigger than last time, and I want a plan before any building. I work in {domain}. ' +
  "Don't write any code yet. Ask me what I want to build, then keep asking questions, one at a time, until you understand who it's for and what it has to do. " +
  'Then write the plan to a file called PLAN.md: the smallest version that would be useful, as a short list of small steps, ' +
  'each with a way I can check it worked, and a "Later" list for everything else. Stop there and show me the plan.';

export const CAST = {
  talos: { name: 'Talos', expressions: ['idle'] },
  // A line may ask for a face that is not drawn yet; it then plays with the resting one.
  athena: { name: 'Athena', expressions: ['calm', 'stern', 'warm'] },
};
