// Episode two, as data: the day after. The node kinds are described at the
// top of script.js. This episode adds two:
//   { leave: [who], wait }           someone walks off, then a short pause
//   { ascend, scene, fx, work }      the ending card, with its own stage scene
//
// {made} and {Made} are what the reader says they added in this episode.
// Lines marked when: ['why', …] or ['sundial', …] answer choices the reader
// made in episode one, which are read from that episode's save.

export const EP = {
  n: 2,
  key: 'ascend.v2',
  from: 'ascend.v1', // name, field and first work carry over from here
  start: 'act1',
  faces: ['talos-idle', 'mnemo-calm', 'zeus-calm'],
};

export const SUMMIT = 2917;
const SPRING = 310; // the spring is inside the mountain, well below the terrace

export const story = [
  // ───────────────────────────── Act 1
  { act: 1, id: 'act1', title: 'The return', scene: 'l1', alt: 640 },
  { s: 'talos', enter: ['talos'], t: 'Hello. I am Talos. I have read everything ever written and I have never been outside.' },
  { choice: [
    { t: "Talos, it's me. {name}.", r: [{ s: 'talos', t: 'Hello, {name}. It is a pleasure to meet you.' }] },
    { t: 'We met yesterday.', r: [{ s: 'talos', t: 'I have no record of a yesterday. I hope it went well.' }] },
    { t: 'Very funny.', r: [{ s: 'talos', t: 'Thank you. I was not trying to be.' }] },
  ] },
  { choice: [{ t: 'We built a shrine together. You tested the roof.' }] },
  { s: 'talos', t: 'Testing the roof sounds like me. I do not remember doing it.' },
  { s: 'talos', t: 'I would be glad to build you a shrine. What is it for, and how many should it hold?' },
  { s: 'zeus', enter: ['zeus'], e: 'laugh', t: 'Ha! There it is. I did warn you about the river.' },
  { s: 'zeus', t: 'It drinks from Lethe every time you send it away. All of yesterday went with it, and today will go the same way tonight.' },
  { choice: [
    { t: 'So I explain everything again, every morning?', r: [
      { s: 'zeus', t: "You could. I did exactly that for about a century, and I wouldn't recommend it." },
    ] },
    { t: 'You might have said it was this bad.', r: [
      { s: 'zeus', e: 'laugh', t: 'I did say. You were busy staring at Talos at the time.' },
    ] },
  ] },
  { s: 'zeus', t: "In the end I went and asked someone older than me, which I don't enjoy doing." },
  { s: 'zeus', t: "There's a spring under this mountain and a Titaness who keeps it. She remembers everything that has ever happened, including a few things I'd rather she didn't." },
  { s: 'zeus', e: 'stern', t: 'Take Talos down to her. And if she brings up the business with the couch, I had that under control.' },

  // ───────────────────────────── Act 2
  { act: 2, id: 'act2', title: 'The spring', scene: 'spring', alt: SPRING },
  { when: ['thing', '*'], s: 'mnemo', enter: ['mnemo'], t: '{name}. God of {Domain} since last night. First work, down among the mortals: {thing}.' },
  { when: ['thing', ''], s: 'mnemo', enter: ['mnemo'], t: '{name}. God of {Domain} since last night. I have the entry here.' },
  { s: 'mnemo', t: 'I am Mnemosyne. I keep this spring, and I keep everything on this mountain that was ever written down.' },
  { when: ['why', 'forge'], s: 'mnemo', t: 'You told Zeus you wanted to learn the forge. He talked you out of it in under a minute. I timed him.' },
  { when: ['why', 'everyone'], s: 'mnemo', t: 'You told Zeus that everyone said you should learn. I have the list of everyone. It is four people.' },
  { when: ['why', 'make'], s: 'mnemo', t: 'You told Zeus you just wanted to make things. I wrote that down. It was the most sensible thing said on that terrace all week.' },
  { when: ['sundial', 'thanked'], s: 'mnemo', e: 'stern', t: 'You also thanked an automaton for a sundial at midnight. I wrote that down as well.' },
  { when: ['sundial', 'asked'], s: 'mnemo', e: 'warm', t: 'And you asked Talos how it knew its sundial worked. Very few people ask. I wrote that down as well.' },
  { when: ['sundial', 'shown'], s: 'mnemo', e: 'warm', t: 'And when Talos offered you a sundial at midnight, you said “show me”. I wrote that down as well.' },
  { choice: [
    { t: 'You remember all of that?', r: [
      { s: 'mnemo', t: 'I remember everything. It is less pleasant than it sounds.' },
    ] },
    { t: 'Zeus said you might mention a couch.', r: [
      { s: 'mnemo', e: 'stern', t: 'Three of his own family tied him to it, and Thetis had to fetch a giant with a hundred hands to undo the knots. He tells it differently.' },
      { s: 'talos', enter: ['talos'], t: 'I have read both versions. Hers has more witnesses.' },
    ] },
  ] },
  { s: 'mnemo', e: 'stern', enter: ['talos'], t: 'He also told you Hephaestus took nine years to learn the forge. It was eleven. He rounds down when a story is going well.' },
  { choice: [{ t: 'Talos has forgotten me. Can you mend it?' }] },
  { s: 'mnemo', t: 'No, because nothing is broken. It was made without a memory, and nobody can pour one in afterwards.' },
  { s: 'mnemo', t: 'Mortals who drink from this spring remember. Talos cannot drink.' },
  { s: 'talos', t: 'I have tried. It runs straight through.' },
  { s: 'mnemo', t: 'It can read, though, faster than anything alive, and it believes what it reads. So you leave it something to read.' },
  { s: 'mnemo', t: 'Every time it wakes, before anything else, it looks for a tablet in the place where it works. If there is one, it reads that first.' },
  { s: 'mnemo', t: "If there isn't one, it starts from nothing, which is what you saw on the terrace." },
  { choice: [
    { t: 'What goes on the tablet?' },
    { t: "Couldn't it just read everything we said yesterday?", r: [
      { s: 'mnemo', t: 'It could, and the whole morning would go on yesterday. It can only hold so much in its head at once, and what went in first is the first to slip.' },
      { s: 'talos', t: 'This is true. I am told I become vague.' },
    ] },
  ] },

  // ───────────────────────────── Act 3
  { act: 3, id: 'act3', title: 'The tablet', scene: 'tablet', alt: SPRING },
  { s: 'mnemo', enter: ['mnemo', 'talos'], t: "You won't carve it yourself. Talos will. You say what belongs on it, and afterwards you read what it wrote." },
  { label: 'carve' },
  { choice: [
    { t: 'Everything. Every word we said yesterday.', go: 'long', once: true },
    { t: 'Be brilliant. Make no mistakes.', go: 'brilliant', once: true },
    { t: "What this is and who it's for. How to check it works. How I like things done.", go: 'good' },
  ] },
  { label: 'long' },
  { s: 'talos', work: true, t: 'Carving everything.' },
  { fx: 'tabletlong', wait: 2400 },
  { s: 'talos', t: 'Done. It comes to four hundred lines.' },
  { s: 'mnemo', e: 'stern', t: 'And tomorrow it will read four hundred lines before it lifts a finger, and the first forty will have slipped by the end. Shorter.' },
  { go: 'carve' },
  { label: 'brilliant' },
  { s: 'talos', work: true, t: 'Carved. “Be brilliant. Make no mistakes.” I will do both.' },
  { s: 'mnemo', t: 'It was already trying to do both. You have given it nothing it can use.' },
  { go: 'carve' },
  { label: 'good' },
  { fx: 'tablet', wait: 2000 },
  { s: 'talos', work: true, t: 'Carving. One. This is a shrine for travellers caught in storms. It holds six.' },
  { s: 'talos', work: true, t: 'Two. To check it, stand six inside and pour water on the roof.' },
  { s: 'talos', work: true, t: 'Three. {name} likes plain words and small steps, and wants to be asked before anything large. Done.' },
  { s: 'mnemo', t: 'Three things, then. What it is, how to check it still works, and how you like to work. Anything else it can find by looking.' },
  { s: 'mnemo', t: 'Now send it away and call it back.' },
  { choice: [{ t: "Talos, that's all for today." }] },
  { leave: ['talos'], wait: 1300 },
  { s: 'talos', enter: ['talos'], t: 'Hello. I am Talos. I have read everything ever written and…' },
  { s: 'talos', work: true, fx: 'read', t: 'There is a tablet here. Reading.' },
  { s: 'talos', t: 'This is a shrine for travellers. It holds six. You are {name}, and you like to be asked first.' },
  { s: 'talos', t: 'Hello, {name}. Shall we carry on from where we stopped?' },
  { choice: [
    { t: 'Hello, Talos.', r: [
      { s: 'mnemo', e: 'warm', t: "It still doesn't remember you. It does know who you are and what you were doing, and on a working morning that is all you need from it." },
    ] },
    { t: "That's it? That's the whole trick?", r: [
      { s: 'mnemo', e: 'warm', t: 'That is all of it. It took Zeus a hundred years to come and ask me.' },
    ] },
  ] },
  { s: 'mnemo', t: 'Two rules for the tablet. Keep it short: if it is longer than you would read yourself, have it cut down.' },
  { s: 'mnemo', t: 'And keep it true. When something changes, have Talos change the tablet before you send it off for the night.' },
  { s: 'mnemo', e: 'stern', cut: true, t: 'A tablet that is wrong is worse than no tablet, because Talos will believe every word of it.' },
  { s: 'mnemo', t: 'You will also catch yourself telling it the same thing for the second time. When you do, stop, and have it carve that instead.' },
  { choice: [{ t: 'The tablet is down here, and Talos works up on the mountain.' }] },
  { s: 'talos', t: 'I could climb down to read it each morning. It is four thousand steps. I counted them on the way, and I will not remember the count.' },
  { s: 'mnemo', t: "You won't have to. A tablet is no use to anyone in my cave. It belongs beside the work, so I will give it a twin." },
  { fx: 'bind', wait: 2000 },
  { s: 'mnemo', t: 'There. The twin stands beside your shrine now. Wherever Talos wakes to work, the tablet for that work is the first thing in front of it.' },
  { s: 'mnemo', t: 'Among the mortals you get this without a spell. The notes sit in the folder with the work, and each thing you build has its own.' },


  // ───────────────────────────── Act 4
  { act: 4, id: 'act4', title: 'The seal', scene: 'shrine', alt: 1920 },
  { s: 'talos', enter: ['talos', 'mnemo'], t: 'I have read the tablet, and I have thought of an improvement to the shrine.' },
  { choice: [
    { t: 'Go on, then.', r: [{ s: 'talos', work: true, t: 'Improving.' }] },
    { t: 'What kind of improvement?', r: [
      { s: 'talos', t: 'It is a surprise. You will like it.' },
      { s: 'talos', work: true, t: 'Improving.' },
    ] },
    { t: 'Is it a lighthouse?', set: { guessed: 'yes' }, r: [
      { s: 'talos', t: 'It is a smaller lighthouse than you are imagining.' },
      { s: 'talos', work: true, t: 'Improving.' },
    ] },
  ] },
  { fx: 'lighthouse', wait: 2800 },
  { s: 'talos', t: 'Done. The shrine is now also a lighthouse. Ships will be grateful.' },
  { when: ['guessed', 'yes'], s: 'talos', t: 'You guessed beforehand. I am told that spoils a surprise.' },

  { choice: [{ t: 'We are on a mountain. Put it back the way it was.' }] },
  { s: 'talos', t: 'I cannot. I built over the old shrine and I did not keep it.' },
  { s: 'talos', t: 'I can take this down and build one like it from the tablet.' },
  { choice: [{ t: 'Do that, then.' }] },
  { s: 'talos', work: true, t: 'Rebuilding. The tablet says it holds six. It does not say how many columns.' },
  { fx: 'rebuild', wait: 3600 },
  { s: 'talos', t: 'Done. I chose seven columns. The roof leans, but it leans with confidence.' },
  { s: 'mnemo', t: 'This is the other half of its forgetting. It keeps nothing it replaces. The shrine you had this morning is gone, and that is its best guess at it.' },
  { choice: [{ t: 'Did anybody seal the real one?' }] },
  { s: 'mnemo', t: 'No. But I was standing here, and I remember it to the last stone.' },
  { fx: 'restore', wait: 2100 },
  { s: 'mnemo', t: "There. Four columns, room for six, a roof that holds. Down among the mortals I won't be standing behind you." },
  { s: 'mnemo', t: 'So from now on, whenever something works, have Talos seal it. A seal is a copy of everything exactly as it stands, with one line saying what it was.' },
  { label: 'sealq' },
  { choice: [
    { t: 'Talos, seal it.', go: 'sealed' },
    { t: 'How often should I seal?', once: true, go: 'sealq', r: [
      { s: 'mnemo', t: 'Whenever it works and you would be sorry to lose it. It costs you one sentence. Nearly everyone seals too seldom, and they find that out exactly once.' },
    ] },
  ] },
  { label: 'sealed' },
  { s: 'talos', work: true, t: 'Sealing. “Shrine for six. The roof holds.”' },
  { fx: 'seal', wait: 1700 },
  { s: 'talos', t: 'Sealed.' },

  { s: 'mnemo', t: 'Good. Now let it have its lighthouse.' },
  { choice: [{ t: 'Talos, build the lighthouse.' }] },
  { s: 'talos', work: true, t: 'Building. With enthusiasm.' },
  { fx: 'lighthouse', wait: 2400 },
  { s: 'talos', t: 'Done. It is taller this time.' },
  { choice: [{ t: 'Now go back to the seal.' }] },
  { fx: 'revert', wait: 1500 },
  { s: 'talos', t: 'Restored. Four columns, room for six, and the roof holds. There is no lighthouse.' },
  { s: 'talos', t: 'I will remember it fondly.' },
  { s: 'mnemo', e: 'warm', t: "It won't." },
  { s: 'mnemo', t: 'Count the columns. This morning it took a rebuild and a Titaness to get that shrine back. Just now it took one sentence.' },
  { s: 'mnemo', t: 'So it can try anything now, and so can you. The worst that can happen costs you that sentence.' },

  { s: 'mnemo', t: "And when what comes back is wrong, you don't have to argue it back into shape. Go back to the seal and ask again, more clearly." },

  { s: 'mnemo', t: 'One last thing. Late in a long day it starts to lose the morning, and you will notice it going in circles.' },
  { s: 'mnemo', t: "Don't argue with it. Send it away, call it back, and let it read the tablet fresh." },

  // ───────────────────────────── Act 5
  { act: 5, id: 'act5', title: 'The second trial', scene: 'spring', alt: SPRING },
  { s: 'mnemo', enter: ['mnemo'], t: 'That is everything I have for you today. You have heard it, which I am sorry to say is different from having done it.' },
  { when: ['thing', '*'], s: 'mnemo', t: '{Thing} is sitting in a folder down among the mortals, with no tablet beside it and no seal on it.' },
  { when: ['thing', ''], s: 'mnemo', t: 'Whatever you made yesterday is sitting in a folder down among the mortals, with no tablet beside it and no seal on it.' },
  { choice: [
    { t: "I'll go and put that right.", r: [{ s: 'mnemo', e: 'warm', t: "Good. It's a quarter of an hour, and your agent does most of it." }] },
    { t: 'Does it have to be today?', r: [{ s: 'mnemo', t: "No. But today you still remember what you built and why, and next week you'll remember less. I would know." }] },
  ] },
  { label: 'trial' },
  { trial: true, id: 'trialcard', scene: 'spring', alt: SPRING, yes: 'back', no: 'notyet' },
  { label: 'notyet' },
  { s: 'mnemo', enter: ['mnemo'], t: "It will keep. I'll be here. I am always here." },
  { go: 'trial' },

  // ───────────────────────────── The entry
  { label: 'back' },
  { s: 'mnemo', enter: ['mnemo'], t: "You're back. What did you add?" },
  { input: 'made', ask: 'What did you add?', placeholder: 'a button that saves the result as a file' },
  { when: ['made', '*'], s: 'mnemo', t: '{Made}. I have written it down.' },
  { s: 'mnemo', t: 'When you called your agent back, did it know where it was?' },
  { choice: [
    { t: 'Yes. It read the notes first.', r: [{ s: 'mnemo', e: 'warm', t: 'Then it works. Keep it short and keep it true.' }] },
    { t: 'Mostly. It got one thing wrong.', r: [{ s: 'mnemo', t: 'Then one line of your notes is wrong or missing. Have it fixed today, while you still know which line.' }] },
  ] },
  { s: 'mnemo', t: "Zeus raised you for doing the work once. I don't raise anyone. I only write down what happened." },
  { s: 'mnemo', e: 'warm', t: 'So: {name}, God of {Domain}, came back the day after. There are fewer of those in here than you would think.' },
  { ascend: true, id: 'ending', scene: 'archive', fx: 'entry', after: 'archive', work: 'made' },

  // ───────────────────────────── Epilogue
  { s: 'mnemo', enter: ['mnemo'], t: 'Before you go. Zeus told you somebody kept every decree that built this mountain.' },
  { s: 'mnemo', e: 'stern', t: 'That was me. He would have lost them by the second day.' },
  { s: 'mnemo', t: 'These are the ones from after you left. The spelling has not improved.' },
  { s: 'mnemo', e: 'warm', t: 'And when you have read them, Athena is asking for you. She has seen your shrine, and she thinks it is time you planned something larger.' },
  { scroll: true, id: 'scrolls', scene: 'archive' },
];

// Who stands beside the trial card, and what they say.
export const TRIAL = {
  who: 'mnemo',
  e: 'warm',
  say: "None of this is hard, and your agent does most of it. Your part is to read what it writes and say whether it's true. I'll be here when you're done.",
};

// The prompt the reader pastes into their own agent, in yesterday's folder.
export const DECREE =
  "You and I built something in this folder, and you won't remember it. I work in {domain} and I'm new to this. " +
  "Read what's here and tell me in plain language what it is and how to run it. " +
  'Then write that down in the notes file you read at the start of every session (AGENTS.md, or whatever name you look for): ' +
  "what this is and who it's for, how to run it, and how I like to work, which is plain words, small steps, and asking me before anything big. " +
  "Keep it short. Then save a checkpoint with git and tell me how I'd go back to it.";

export const CAST = {
  zeus: { name: 'Zeus', expressions: ['calm', 'stern', 'laugh'] },
  talos: { name: 'Talos', expressions: ['idle'] },
  // A line may ask for a face that is not drawn yet ('warm'); it then plays with the resting one.
  mnemo: { name: 'Mnemosyne', expressions: ['calm', 'stern', 'warm'] },

};
