// The story, as data. Source text: ../../script.md (draft 2).
//
// Node kinds:
//   { act, id, title, scene, alt }   act card; the camera climbs to `scene`
//   { s, t, e?, enter?, exit?, cut?, fx?, work? }
//                                    one dialogue box. s = speaker, e = expression,
//                                    work = Talos is busy (scan, visor, effort marks)
//   { choice: [{ t, r?, set?, go?, once? }] }
//                                    player choice. r = the lines said back to that
//                                    answer only; set = remember it; go = jump to a label
//   when: [key, value]               on any node: play it only if that was chosen
//                                    ('*' = anything was answered)
//   { label } / { go }               jump target / unconditional jump
//   { fx, wait }                     stage effect with no text
//   { trial, yes, no }               the trial card
//   { input, placeholder }           optional free-text answer stored on the save
//   { ascend } / { scroll }          the ending title / the prompt log
//
// {name}, {domain} and {thing} are filled in from what the reader typed
// ({Thing} starts with a capital; {Domain} is set as a title: Solar Farms).

export const EP = {
  n: 1,
  key: 'ascend.v1', // where this episode's save lives in the browser
  start: 'act1',
  faces: ['zeus-calm', 'talos-idle'], // drawn before the loading screen lifts
};

export const SUMMIT = 2917; // Mytikas, the top of Olympus, in metres


export const story = [
  // ───────────────────────────── Act 1
  { act: 1, id: 'act1', title: 'The summons', scene: 'l1', alt: 640 },
  { s: 'zeus', enter: ['zeus'], t: '{name}. Minor God of {Domain}.' },
  { s: 'zeus', e: 'laugh', t: "Come closer. I don't smite before breakfast." },
  { s: 'zeus', t: "I'm told you've been asking around about the forge." },
  { choice: [
    { t: 'I want to learn to forge.', set: { why: 'forge' }, r: [
      { s: 'zeus', t: 'The forge. You do know that means years at an anvil with burnt fingers?' },
    ] },
    { t: 'Everyone says I should learn.', set: { why: 'everyone' }, r: [
      { s: 'zeus', e: 'laugh', t: 'Everyone says. Everyone is very free with other people’s evenings.' },
      { s: 'zeus', t: 'Did everyone mention that it means years at an anvil with burnt fingers?' },
    ] },
    { t: 'I just want to make things.', set: { why: 'make' }, r: [
      { s: 'zeus', e: 'laugh', t: "Good. That's the first honest reason anyone has given me this week." },
      { s: 'zeus', t: 'The forge is the slow road to it, though. Years at an anvil, and burnt fingers the whole way.' },
    ] },
  ] },
  { s: 'zeus', t: "It took Hephaestus nine years to get good at it, and he's the god of the thing." },
  { s: 'zeus', t: 'Do you think I make my own lightning?' },
  { choice: [
    { t: '…Yes?', r: [{ s: 'zeus', e: 'laugh', t: "Ha! No. I've never made one in my life." }] },
    { t: 'No?', r: [{ s: 'zeus', t: "No. Though you don't sound very sure about it." }] },
  ] },
  { s: 'zeus', e: 'stern', cut: true, fx: 'bolt', t: 'The cyclopes make it. They always have. All I do is decide where it lands.' },
  { s: 'zeus', t: "Which sounds like the easy half, until you've watched someone do it badly." },
  { choice: [{ t: 'Then why does anyone learn the forge at all?' }] },
  { s: 'zeus', t: "Because if you can't tell a good bolt from a bad one, you'll throw the bad ones just as hard." },
  { s: 'zeus', t: 'Phaethon talked his father into lending him the sun chariot for a day. He had never driven anything in his life.' },
  { s: 'zeus', e: 'stern', t: 'He scorched half the earth before I stopped him.' },
  { s: 'zeus', t: "An old smith can look at a blade and know it's wrong before he can tell you why. That judgement is the one thing from the forge worth having." },
  { s: 'zeus', e: 'laugh', t: "They got that from years at the anvil. Whoever sent you here got theirs the same way, and I gather they're still a bit sore about it." },
  { s: 'zeus', t: "You'll get yours the way I got mine with lightning. Ask for a thing, look hard at what comes back, and do it again." },
  { when: ['why', 'forge'], s: 'zeus', t: "You may still end up at the anvil one day. By then you'll know whether you want to be there." },
  { when: ['why', 'everyone'], s: 'zeus', t: 'And then you can tell everyone you started, which should quiet them down.' },
  { when: ['why', 'make'], s: 'zeus', t: "You said you wanted to make things. That's all this is, so you're already facing the right way." },
  { s: 'zeus', t: "Enough talk. There's a storm over Thrace waiting for me, and it can wait a little longer for this." },

  // ───────────────────────────── Act 2
  { act: 2, id: 'act2', title: 'The automaton', scene: 'l2', alt: 1280 },
  { s: 'zeus', enter: ['zeus'], t: "I got you something from Hephaestus's workshop. I did ask him for a small one." },
  { s: 'talos', enter: ['talos'], t: 'Hello. I am Talos. I have read everything ever written and I have never been outside.' },
  { choice: [
    { t: 'What does it do?', r: [
      { s: 'talos', t: 'What I am asked. I would like to be asked.' },
      { s: 'zeus', t: "That is the whole answer, and it's a better one than it sounds." },
    ] },
    { t: 'Is it clever?', r: [
      { s: 'talos', t: 'I have been told so. I have no means of checking.' },
      { s: 'zeus', e: 'laugh', t: "It has read everything, so yes. Being clever isn't what makes it useful, though." },
    ] },
  ] },
  { s: 'zeus', t: "You've met oracles. You ask, they answer, and then you still have to go and do all the work yourself." },
  { s: 'zeus', t: 'This one has hands.' },
  { s: 'zeus', t: 'Talos, my cup is empty.' },
  { s: 'talos', work: true, t: 'Looking for the cup.' },
  { s: 'talos', work: true, t: 'Found the cup. Looking for nectar.' },
  { s: 'talos', work: true, t: 'Found an amphora. Pouring.' },
  { s: 'talos', work: true, t: 'Checking the cup. The cup is full. Done.' },
  { s: 'zeus', t: 'Look at that. It went looking, it poured, and it checked the cup before it dared tell me it was finished.' },
  { s: 'zeus', t: 'It will go round like that until the job is done, which is more than I can say for most of my family.' },
  { s: 'zeus', t: "It's eager, mind. Given the choice, it would rather do the wrong thing than nothing at all." },
  { s: 'zeus', e: 'stern', t: 'And every time you summon it, it has drunk from the river Lethe, so it remembers nothing of yesterday.' },
  { s: 'zeus', t: "Anything you don't tell it, it simply doesn't know." },
  { choice: [
    { t: 'That sounds like a liability.', r: [
      { s: 'zeus', t: 'It is one, if you forget about it. Tell it what it needs at the start and it stops being a problem.' },
      { s: 'talos', t: 'I would also prefer to be told.' },
    ] },
    { t: 'That sounds like my colleagues.', r: [
      { s: 'zeus', e: 'laugh', t: 'Ha! A little. Though this one does read the whole scroll before it replies.' },
    ] },
  ] },

  // ───────────────────────────── Act 3
  { act: 3, id: 'act3', title: 'The decree', scene: 'l3', alt: 1920 },
  { s: 'zeus', enter: ['zeus', 'talos'], t: 'Go on, then, give it an order. Have it build you a temple.' },
  { choice: [
    { t: 'Talos, build me a temple.', set: { order: 'temple' }, r: [{ s: 'talos', work: true, t: 'Building a temple.' }] },
    { t: 'Talos, make something impressive.', set: { order: 'impressive' }, r: [
      { s: 'talos', work: true, t: 'Building. I have decided that impressive means a temple.' },
    ] },
  ] },
  { fx: 'temple400', wait: 3400 },
  { s: 'talos', t: 'Done. It has four hundred columns and faces north. It is also a lighthouse.' },
  { s: 'talos', t: 'I assumed you would want a lighthouse.' },
  { s: 'zeus', e: 'laugh', t: 'Four hundred columns.' },
  { when: ['order', 'temple'], s: 'zeus', t: 'You said “a temple” and stopped there. Did it disobey you?' },
  { when: ['order', 'impressive'], s: 'zeus', t: 'You said “impressive”. I am impressed. Did it disobey you?' },
  { when: ['order', ''], s: 'zeus', t: 'Did it disobey you, though?' },
  { choice: [{ t: 'No…' }] },
  { s: 'zeus', t: "It didn't. You left a lot out, and wherever you left something out, it guessed." },
  { s: 'zeus', t: "Try again, and this time tell it what you want, what it's for, and how we'll know when it's finished." },
  { label: 'decree' },
  { choice: [
    { t: 'Talos. A better temple. Smaller.', go: 'vague', once: true },
    { t: "Talos. A small shrine for travellers caught in storms. Room for six, a roof that holds, a door facing the road. It's done when six of us can stand inside and stay dry.", go: 'good' },
  ] },
  { label: 'vague' },
  { fx: 'temple390', wait: 1300 },
  { s: 'talos', t: 'Done. Three hundred and ninety columns.' },
  { s: 'zeus', e: 'laugh', t: 'That is technically smaller. Try telling it what the thing is for.' },
  { go: 'decree' },
  { label: 'good' },
  { fx: 'shrine', wait: 2400 },
  { s: 'talos', work: true, t: 'Building. Six fit. Door faces the road.' },
  { s: 'talos', work: true, t: 'Testing the roof. The north corner leaks.' },
  { s: 'talos', work: true, t: 'Fixing. Testing the roof. Dry. Done.' },
  { s: 'zeus', t: 'It tested the roof. Did you ask it to do that?' },
  { choice: [{ t: 'No, but I said we had to stay dry.' }] },
  { s: 'zeus', t: 'So it had something to check against. Give it that, and it mends its own leaks before it comes bothering you.' },
  { s: 'zeus', e: 'laugh', t: 'You also never mentioned joints or mortar. Neither would I, and I own the mountain.' },
  { s: 'zeus', t: "Neither of us has to. Say what you need in plain words. It doesn't even mind the spelling." },
  { s: 'zeus', t: "And keep it small to begin with. You can tell whether a shrine is any good. A city, you can't." },

  // ───────────────────────────── Act 4
  { act: 4, id: 'act4', title: 'The inspection', scene: 'l4', alt: 2560 },
  { s: 'talos', enter: ['zeus', 'talos'], t: 'I also built the sundial you would want. It works perfectly.' },
  { choice: [
    { t: 'Wonderful. Thank you, Talos.', set: { sundial: 'thanked' }, go: 'night' },
    { t: 'Show me.', set: { sundial: 'shown' }, go: 'look', r: [
      { s: 'talos', t: 'It is here. Nothing shows on it at present.' },
      { s: 'zeus', e: 'laugh', t: 'A sundial at midnight. Go on, ask it how it knows the thing works.' },
    ] },
    { t: 'How do you know it works?', set: { sundial: 'asked' }, go: 'look' },
  ] },
  { label: 'night' },
  { s: 'zeus', t: '{name}. It is night.' },
  { s: 'zeus', e: 'laugh', t: 'You just accepted a sundial, in the dark, on the word of a thing that has never been outside.' },
  { s: 'zeus', t: 'That is how Phaethon started. Go and look at it.' },
  { label: 'look' },
  { s: 'talos', t: 'I reasoned that it would work. I did not check. It is night.' },
  { s: 'talos', t: 'Correction. The sundial is untested.' },
  { when: ['sundial', 'asked'], s: 'zeus', e: 'laugh', t: 'Ha! Half of Olympus would have carried that sundial home and hung it on a wall.' },
  { when: ['sundial', 'shown'], s: 'zeus', t: '“Show me.” I say the same to the cyclopes before I throw anything of theirs.' },
  { s: 'zeus', t: "It isn't lying to you. It really does believe the sundial works, which from where you're standing comes to the same thing." },
  { s: 'zeus', e: 'stern', t: 'So you look, every time. Open the thing up, run it, poke at it, and see whether it does what you asked for.' },
  { choice: [{ t: "And if I don't understand what it built?" }] },
  { s: 'zeus', t: 'Then ask it. Say, “Talos, explain this to a Minor God of {Domain}.”' },
  { s: 'zeus', e: 'laugh', t: "It's the most patient tutor on this mountain. It has never once sighed at anyone, which is more than I can say for myself." },
  { s: 'zeus', t: 'Keep asking it why, about things you actually wanted built. Sooner than you expect, it starts to stick.' },
  { choice: [{ t: 'And when it breaks?' }] },
  { s: 'zeus', t: 'Then tell it what you saw. “It\'s broken” is the sort of message Poseidon sends me, and I can do nothing with his either.' },
  { s: 'zeus', t: 'Tell it what you did, what you expected, and what happened instead. Show it the whole error and let it have another go.' },
  { s: 'zeus', t: "My first few bolts went into the sea. You'll miss a fair amount at first as well, and I don't know another way the judgement comes." },

  // ───────────────────────────── Act 5
  { act: 5, id: 'act5', title: 'The descent', scene: 'l5', alt: SUMMIT },
  { s: 'zeus', enter: ['zeus'], t: "Well, you're not a god yet." },
  { choice: [
    { t: 'What? I did everything you said.', r: [{ s: 'zeus', t: 'You did, and every bit of it was listening.' }] },
    { t: "What's left?", r: [{ s: 'zeus', t: 'The only part that counts, I’m afraid.' }] },
  ] },
  { s: 'zeus', t: "You've listened to an old god talk for five minutes. Nobody has ever ascended from a lecture." },
  { s: 'zeus', e: 'laugh', t: 'We invented the gymnasium, you know, and nobody ever got strong by reading about one.' },
  { s: 'zeus', t: "I can't raise you from up here. You'll have to go down, make one small real thing, and come back." },
  { label: 'trial' },
  { trial: true, id: 'trialcard', scene: 'l5', alt: SUMMIT, yes: 'ascend', no: 'notyet' },
  { label: 'notyet' },
  { s: 'zeus', enter: ['zeus'], t: "Take your time. I'll go and see to that storm, and the mountain isn't going anywhere." },

  { go: 'trial' },

  // ───────────────────────────── Ascension
  { label: 'ascend' },
  { s: 'zeus', enter: ['zeus'], t: "You're back. What did you build?" },
  { input: 'thing', ask: 'What did you build?', placeholder: 'a payback calculator for rooftop solar' },
  { when: ['thing', '*'], s: 'zeus', t: "{Thing}. Good. That's small enough that you can tell whether it's any good." },
  { s: 'zeus', t: 'Did it work the first time?' },
  { choice: [{ t: 'Yes.', go: 'yes' }, { t: 'No.', go: 'no' }] },
  { label: 'yes' },
  { s: 'zeus', t: "Hm. I'd poke at it again tomorrow if I were you." },
  { go: 'after' },
  { label: 'no' },
  { s: 'zeus', e: 'laugh', t: 'Good. It almost never does.' },
  { label: 'after' },
  { s: 'zeus', t: 'Still, you asked for something, you looked at what came back, and you decided whether it was any good.' },
  { s: 'zeus', t: "You've now done the whole job once." },
  { s: 'zeus', t: "I can't check whether you really did any of it, by the way. Only you know, and you're the one it matters to." },
  { s: 'zeus', e: 'stern', fx: 'bolt', t: 'Now go and do it a thousand more times.' },
  { ascend: true, id: 'ascension' },

  // ───────────────────────────── Epilogue
  { s: 'zeus', enter: ['zeus'], t: 'Before you go, you should know this mountain was built the same way. Nobody laid any of these stones by hand.' },
  { s: 'zeus', t: 'Someone stood about where you are and asked for it, one decree at a time. They kept every one.' },
  { s: 'zeus', e: 'laugh', t: 'Go and read them. I warn you, the spelling is terrible.' },
  { scroll: true, id: 'scrolls' },
];

// Who stands beside the trial card, and what they say.
export const TRIAL = {
  who: 'zeus',
  e: 'laugh',
  say: "You don't have to prepare for this, and you don't need to read twelve more scrolls first. You already know enough to start. I'll be here when you come back.",
};

// The first prompt the reader pastes into their own agent.
export const DECREE =
  "I'm new to this and I work in {domain}. I want to build something small and real today, in under an hour. " +
  'Ask me three questions about what annoys me at work, then suggest three tiny things we could build. ' +
  'When I pick one, build it, show me how to run it, and explain what you made in plain language.';

export const CAST = {
  zeus: { name: 'Zeus', expressions: ['calm', 'stern', 'laugh'] },
  talos: { name: 'Talos', expressions: ['idle'] },
};
