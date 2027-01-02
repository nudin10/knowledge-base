// Episode four, as data: the road down. The node kinds are described at
// the top of script.js.
//
// {made} and {Made} are who the reader says they sent their work to.
//
// Hermes is the trickster: quick, amused, a little shameless, and always on his
// way somewhere else. He is only passing through with the post. He teaches from
// the wrong side of the law: he knows what gets taken on a road because he is the
// one who takes it. He bets, he claims a fee, he plays the stranger himself
// instead of asking the reader to imagine one, and when he hears himself
// explaining he cuts it short. He likes the reader and shows it by teasing.
// His own stories come up three times, where they have the shape of the point:
// the cattle (he had to work for what the reader gave away), the herms, and the
// lyre he traded the morning he made it.
//
// The stage effects named here (haul, recall, mark, sign1, sign2, open, visitor,
// update) live in road.js, which adds them to episode three's finished town.


export const EP = {
  n: 4,
  key: 'ascend.v4',
  from: ['ascend.v3', 'ascend.v2', 'ascend.v1'], // name, field and first work come from the latest of these
  start: 'act1',
  faces: ['talos-idle', 'hermes-calm'],
  cover: 'quiet', // what the title screen looks at
};

export const SUMMIT = 2917;
const FLOOR = 2400; // the town on Athena's floor, where the road down begins

export const story = [
  // ───────────────────────────── Act 1
  { act: 1, id: 'act1', title: 'Nobody has seen it', scene: 'quiet', alt: FLOOR },
  { s: 'talos', enter: ['talos'], t: 'Hello. I am Talos. I have read the tablet, and then the plan. Hello, {name}. Step three is done.' },
  { s: 'talos', t: 'The well gives water, the house is dry, and the road goes round the rock. Nobody has used any of them.' },
  { choice: [
    { t: 'Nobody?', r: [{ s: 'talos', t: 'The travellers are at the bottom of the mountain and the town is at the top. I have checked the plan. It does not say how they find out.' }] },
    { t: 'It was built for the travellers.', r: [{ s: 'talos', t: 'Yes. They are four thousand steps down and do not know it exists. I have checked the plan. It does not mention telling them.' }] },
  ] },
  { s: 'hermes', enter: ['hermes'], t: 'Hermes. Don’t get up, I’m only passing through with Athena’s post. She would not stop talking about your town, so I came to look.' },
  { s: 'hermes', t: 'I stepped over thirty travellers asleep in a ditch on the way up. Nice place. Very quiet.' },
  { choice: [
    { t: 'Talos, show it to everyone.', r: [{ s: 'talos', work: true, t: 'Showing everyone.' }] },
    { t: 'Talos, take it down to them.', r: [{ s: 'talos', work: true, t: 'Taking it down.' }] },
  ] },
  { fx: 'haul', wait: 3600 },
  { s: 'talos', t: 'Done. I have carried all of it to the crossroads at the bottom: the well, the house, the road, the tablet, the plan, the list named Later, yesterday’s heap, and the key to your house.' },
  { choice: [
    { t: 'The key to my house?', r: [{ s: 'talos', t: 'It was on the floor. You said everything.' }] },
    { t: 'The heap? We got rid of the heap.', r: [{ s: 'talos', t: 'It was under the floor. I keep things tidy by putting them under other things.' }] },
  ] },
  { s: 'hermes', e: 'warm', t: 'When I wanted Apollo’s cattle I had to wait for dark and walk them out backwards. Your house key is lying at a crossroads, and nobody had to lift a finger.' },
  { s: 'hermes', t: 'Talos did exactly what you asked, mind. You said everyone, so everything on the floor went, and half of it was never meant to leave the mountain.' },

  // ───────────────────────────── Act 2
  { act: 2, id: 'act2', title: 'What you are carrying', scene: 'bag', alt: FLOOR },
  { s: 'hermes', enter: ['hermes', 'talos'], t: 'Call it back. Quickly, before the rest of them wake up.' },
  { choice: [{ t: 'Talos, bring all of it back.' }] },
  { fx: 'recall', wait: 1800 },
  { s: 'talos', t: 'Done. It is all back. Seven travellers had already read the tablet.' },
  { s: 'hermes', e: 'stern', cut: true, t: 'Mnemosyne’s seal can put your floor back the way it was. It can’t do that to seven travellers. What they read down there, they have read.' },
  { choice: [
    { t: 'So the key is still safe?', r: [{ s: 'hermes', e: 'stern', t: 'Change the lock. If I’d had that key for an hour there would be a copy by now, and I am not the only thief who uses that road.' }] },
    { t: 'Then we check before it goes, not after.', r: [{ s: 'hermes', e: 'warm', t: 'Oh, you’re quick. That saves me a speech, and I’m bad at the speech.' }] },
  ] },
  { s: 'hermes', t: 'So this time we empty the bag up here first. Talos, what is on this floor that I would take?' },
  { s: 'talos', t: 'One. The key to {name}’s house.' },
  { choice: [
    { t: 'That stays here.', r: [{ s: 'hermes', t: 'It does. A key, a password, anything that opens a door stays on the mountain, even if it’s only for an afternoon.' }] },
    { t: 'It’s only a key. Who would take it?', r: [{ s: 'hermes', t: 'Me, before breakfast. Anyone who finds a key tries it in a door, so keys and passwords stay on the mountain.' }] },
  ] },
  { s: 'talos', t: 'Two. A list of the thirty travellers, with their names and what each one owes.' },
  { choice: [
    { t: 'That isn’t mine to show.', r: [{ s: 'hermes', t: 'No, and I could sell a list of who owes what before noon. It stays. None of those thirty asked to be on a stall.' }] },
    { t: 'It’s useful, though. It shows who the town is for.', r: [{ s: 'hermes', t: 'Then write “thirty travellers” and keep the names indoors. I could sell that list before noon, and none of them asked to be sold.' }] },
  ] },
  { s: 'talos', t: 'Three. The heap.' },
  { s: 'hermes', t: 'Now that, nobody would steal. Leave it behind anyway. A stranger shouldn’t have to climb over your old harbour to get to the well.' },
  { choice: [{ t: 'Talos, mark what stays.' }] },
  { fx: 'mark', wait: 2200 },
  { s: 'talos', t: 'Done. There is a stone beside each thing that stays, and a list named Stays Here. I will read it before I carry anything.' },
  { s: 'hermes', t: 'A key, other people’s names, and a mess. Have Talos go looking for those three before anything leaves, every time you send something down.' },
  { s: 'hermes', e: 'warm', t: 'Also, a pile of stones at a boundary is called a herm, which makes those three mine. Call it my fee.' },

  // ───────────────────────────── Act 3
  { act: 3, id: 'act3', title: 'A stranger at the door', scene: 'door', alt: FLOOR },
  { s: 'hermes', enter: ['hermes', 'talos'], t: 'Right. I’m a stranger. It’s raining, I’ve walked all day and I have never heard of you. What do I come to first?' },
  { choice: [
    { t: 'The well.', r: [{ s: 'hermes', t: 'A well with nothing written on it. I’d drink, and then I’d take the bucket, since nobody has said it isn’t mine.' }] },
    { t: 'The house.', r: [{ s: 'hermes', t: 'A shut door with nothing written on it. I’d go in by the window, and I’d assume whatever was inside was there for the taking.' }] },
  ] },
  { s: 'hermes', e: 'stern', t: 'Talos, put up a sign before I start helping myself.' },
  { s: 'talos', work: true, t: 'Writing a sign.' },
  { fx: 'sign1', wait: 2200 },
  { s: 'talos', t: 'Done. The sign has four hundred lines. It begins with the history of wells.' },
  { choice: [
    { t: 'Shorter.', r: [{ s: 'talos', t: 'Mnemosyne said that too. I am beginning to see a pattern.' }] },
    { t: 'Who is going to read that in the rain?', r: [{ s: 'talos', t: 'Nobody. I will make it shorter.' }] },
  ] },
  { fx: 'sign2', wait: 1800 },
  { s: 'talos', t: 'The sign now says: “Shelter for travellers. Water from the well. Six beds, take one. Built by {name}, God of {Domain}.”' },
  { s: 'hermes', e: 'warm', t: 'What it is, what to do when you get here, and whose it is. I read that without slowing down, and you weren’t standing beside me explaining.' },
  { choice: [
    { t: 'Should it say it isn’t finished?', r: [{ s: 'hermes', t: 'Write “six beds so far”. Thirty travellers and six beds is a fight, unless the sign warned them on the way in.' }] },
    { t: 'It looks ready to me.', r: [{ s: 'hermes', t: 'One more line: what it can’t do yet. Six beds, thirty travellers. I’d want to know that before I climbed four thousand steps.' }] },
  ] },

  // ───────────────────────────── Act 4
  { act: 4, id: 'act4', title: 'The road down', scene: 'road', alt: FLOOR },
  { s: 'hermes', enter: ['hermes', 'talos'], t: 'That’s the sign. Now give me a road, because I have a letter for Thebes and I’m not walking round the rock with it.' },
  { choice: [
    { t: 'Talos, open a road down to the crossroads.', r: [{ s: 'talos', t: 'Before I do: the well, the house, the road and the sign will be seen by anyone who walks up. The key, the names and the heap stay here. Shall I?' }] },
    { t: 'Talos, what would they see if you opened a road?', r: [{ s: 'talos', t: 'The well, the house, the road and the sign. The key, the names and the heap stay here. Shall I open it?' }] },
  ] },
  { s: 'hermes', e: 'stern', t: 'Hear that? It said what would be seen, and then it waited. Nothing goes down that road until you say yes. If your agent ever skips the asking, stop it right there.' },
  { choice: [{ t: 'Yes. Open it.' }] },
  { s: 'talos', work: true, t: 'Opening the road.' },
  { fx: 'open', wait: 3000 },
  { s: 'talos', t: 'Done. The road has a name, one short line of letters. Anyone who has the name can walk it.' },
  { s: 'hermes', t: 'And that one line is the whole parcel. You hand somebody the name of the road, and they walk up on their own feet.' },
  { choice: [
    { t: 'Who can use it?', r: [{ s: 'hermes', t: 'Anyone who hears it. Tell one friend and the market has it by noon, so count it as said out loud.' }] },
    { t: 'Can I close it again?', r: [{ s: 'hermes', t: 'Any time, and that stops the next traveller. It does nothing about the ones who have already been up.' }] },
  ] },
  { s: 'hermes', t: 'I’m off to Thebes. A drachma says the first stranger up this road finds something wrong with your town before I’m back.' },
  { choice: [
    { t: 'You’re on.', r: [{ s: 'hermes', e: 'warm', t: 'Good. I like people who lose cheerfully.' }] },
    { t: 'I’m not betting against the god of thieves.', r: [{ s: 'hermes', e: 'warm', t: 'Sensible. I’ll collect anyway.' }] },
  ] },
  { leave: ['hermes'], wait: 900 },
  { fx: 'visitor', wait: 4300 },
  { s: 'talos', t: 'A traveller has arrived. She drank from the well and slept in the house, and she left a note on the sign.' },
  { choice: [{ t: 'What does it say?' }] },
  { s: 'talos', t: '“Thank you. The door opens inward and hits the first bed.”' },
  { s: 'hermes', e: 'warm', enter: ['hermes', 'talos'], t: 'Ha! That’s my drachma. One night, and a stranger found what you and Talos have walked past since the day you built it.' },
  { choice: [{ t: 'Talos, move the bed. Then send it down again.' }] },
  { fx: 'update', wait: 2000 },
  { s: 'talos', t: 'Done, and sealed. It is the same road with the same name. Whoever walks it tomorrow finds the bed moved.' },

  // ───────────────────────────── Act 5
  { act: 5, id: 'act5', title: 'The fourth trial', scene: 'sent', alt: FLOOR },
  { s: 'hermes', enter: ['hermes'], t: 'That’s your road. I’m expected in three places, so if you have a question, now is when.' },
  { choice: [
    { t: 'So I should put everything I make out there.', r: [
      { s: 'hermes', t: 'Gods, no. Most of what I carry goes to one person and nobody else ever sees it.' },
    ] },
    { t: 'What if it isn’t good enough to show?', r: [
      { s: 'hermes', t: 'The lyre I traded Apollo was a tortoise shell I had strung that same morning. He took it, and he let me off fifty cattle for it.' },
    ] },
  ] },
  { s: 'hermes', t: 'Some of what you make is only for you and never needs a road. The rest can start with one person, shown before it feels ready.' },
  { s: 'hermes', t: 'Zeus told you the same about starting, and he is unbearable when he’s right. Pick somebody in {domain} who will tell you the truth about it.' },
  { choice: [
    { t: 'I know who.', r: [{ s: 'hermes', e: 'warm', t: 'Then send them the road’s name, and don’t apologise for it first. Ask what tripped them up.' }] },
    { t: 'I can’t think of anyone who would care.', r: [{ s: 'hermes', t: 'Whoever talked you into climbing this mountain. They have waited four days to see something.' }] },
  ] },
  { label: 'trial' },
  { trial: true, id: 'trialcard', scene: 'sent', alt: FLOOR, yes: 'back', no: 'notyet' },
  { label: 'notyet' },
  { s: 'hermes', enter: ['hermes'], t: 'Take your time. I won’t be standing here, but I come through more often than you’d think.' },
  { go: 'trial' },

  // ───────────────────────────── The return
  { label: 'back' },
  { s: 'hermes', enter: ['hermes'], t: 'There you are. I’ve been to Thebes and back. Who got the road?' },
  { input: 'made', ask: 'Who did you send it to?', placeholder: 'the friend who sent me here' },
  { when: ['made', '*'], s: 'hermes', t: '{Made}. Brave. What did they say?' },
  { when: ['made', ''], s: 'hermes', t: 'Keeping the name to yourself. I respect that, professionally. What did they say?' },
  { choice: [
    { t: 'They found something I hadn’t noticed.', r: [{ s: 'hermes', e: 'warm', t: 'They always do. It cost you one message and it saved you a week.' }] },
    { t: 'They liked it.', r: [{ s: 'hermes', t: 'People lie to be kind. I would know. Go back and ask what they would change.' }] },
    { t: 'Nothing yet.', r: [{ s: 'hermes', t: 'Give it a day, then ask them one thing: what tripped you up?' }] },
  ] },
  { s: 'hermes', e: 'warm', t: 'Your name has gone down the mountain, {name}, God of {Domain}. I carried it myself, and I told them the town was good.' },
  { ascend: true, id: 'ending', scene: 'town', fx: 'future', after: 'town', work: 'made' },

  // ───────────────────────────── Epilogue
  { s: 'hermes', enter: ['hermes'], t: 'Before I run. The decrees since Athena’s. I carried them up myself and I did not read them.' },
  { s: 'hermes', e: 'warm', t: 'I read them.' },
  { s: 'hermes', t: 'Also, I may have told the bed story at dinner. Hephaestus now knows there is a door on this mountain that opens into a bed.' },
  { s: 'hermes', e: 'stern', t: 'He’s on his way up, and I plan to be gone. He won’t be gentle about it. Listen anyway, because nobody sees what is wrong with a thing faster than he does.' },
  { scroll: true, id: 'scrolls', scene: 'town' },
];

// Who stands beside the trial card, and what they say.
export const TRIAL = {
  who: 'hermes',
  e: 'warm',
  say: 'Let it empty the bag first, and read what it finds. Nothing goes down the road until you say yes. I’ll be somewhere along it.',
};

// The prompt the reader pastes into their own agent.
export const DECREE =
  'I want to share what is in this folder with one other person, as a link they can open. I work in {domain} and I am new to this. ' +
  "Don't publish anything yet. First check this folder for anything that should not be public: passwords, keys, personal details, real data from my work, and leftover files. " +
  'Tell me what you found and what you would leave out. Then write a short README: what this is, how to use it, and what it cannot do yet. ' +
  'Then tell me the simplest free way to put it online, exactly what will be visible and to whom, and wait for my yes before you do it. When it is up, give me the link.';

export const CAST = {
  talos: { name: 'Talos', expressions: ['idle'] },
  // A line may ask for a face that is not drawn yet; it then plays with the resting one.
  hermes: { name: 'Hermes', expressions: ['calm', 'stern', 'warm'] },
};
