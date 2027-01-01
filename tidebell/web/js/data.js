'use strict';
// ------------------------------------------------------------------ balance
const DIFF = {
  easy:   { name: 'Easy',   hp: .7,  dmg: .55, xp: 1.15, gold: 1.25, speed: .9,  p: 0, desc: 'Gentle foes and short puzzles. For enjoying the tale.' },
  normal: { name: 'Normal', hp: 1,   dmg: 1,   xp: 1,    gold: 1,    speed: 1,   p: 1, desc: 'The intended balance of steel and thought.' },
  hard:   { name: 'Hard',   hp: 1.5, dmg: 1.65, xp: 1,   gold: .9,   speed: 1.15, p: 2, desc: 'Ruthless foes, longer puzzles, tighter timers.' }
};
const XP_NEED = l => Math.round(14 * Math.pow(l, 1.55) + 16);
const MAXLV = 40;
const WEAPONS = ['sword', 'hammer', 'bow'];
const WINFO = {
  sword: { name: 'Founder\'s Edge', desc: 'Swift three-hit combo. Cuts brambles.', base: 10, special: 'Tide Cyclone', cost: 16 },
  hammer: { name: 'Bram\'s Maul', desc: 'Slow and heavy. Breaks armour and cracked stone.', base: 19, special: 'Quake Toll', cost: 22 },
  bow: { name: 'Gullwing Bow', desc: 'Strikes from afar. Wakes distant crystals.', base: 8, special: 'Gale Volley', cost: 20 }
};
const WTIER = ['Plain', 'Tempered', 'Tidesteel', 'Starbrass', 'Resonant', 'Unbroken'];
const WCOST = [null, { g: 150, ore: 2 }, { g: 400, ore: 4 }, { g: 900, ore: 7 }, { g: 1800, ore: 11 }, { g: 3200, ore: 16 }];
// enemy stat = base curve(level) * per-type multiplier
const FOES = {
  pricklet: { name: 'Pricklet', hp: 1, atk: 1, spd: 2.6, ai: 'hop', r: .5, xp: 1 },
  snipclaw: { name: 'Snipclaw', hp: 1.4, atk: 1.15, spd: 2.5, ai: 'melee', r: .6, reach: 1.7, xp: 1.2 },
  gullwraith: { name: 'Gullwraith', hp: .8, atk: 1, spd: 3.6, ai: 'dive', r: .5, fly: 1, xp: 1.2 },
  mosslurk: { name: 'Mosslurk', hp: 1.6, atk: 1.2, spd: 2.7, ai: 'hop', r: .6, xp: 1.3, spore: 1 },
  thornling: { name: 'Thornling', hp: 1.1, atk: 1, spd: 1.5, ai: 'shoot', r: .5, shot: 'thorn', xp: 1.2 },
  wispmoth: { name: 'Wispmoth', hp: .8, atk: .9, spd: 3, ai: 'shoot', r: .5, fly: 1, shot: 'wisp', xp: 1.3 },
  coalback: { name: 'Coalback', hp: 1.5, atk: 1.4, spd: 3, ai: 'charge', r: .7, armor: 1, xp: 1.5 },
  flarekin: { name: 'Flarekin', hp: 1.1, atk: 1.1, spd: 3.2, ai: 'shoot', r: .45, shot: 'fire', xp: 1.3 },
  rimehound: { name: 'Rimehound', hp: 1.3, atk: 1.25, spd: 4.6, ai: 'lunge', r: .6, xp: 1.4 },
  shardling: { name: 'Shardling', hp: 1.1, atk: 1, spd: 2, ai: 'shoot', r: .5, fly: .4, shot: 'ice', xp: 1.3 },
  hushknight: { name: 'Hushed Knight', hp: 2.3, atk: 1.5, spd: 2.7, ai: 'melee', r: .6, reach: 2.6, armor: 1, xp: 1.9 },
  choirmask: { name: 'Choirmask', hp: 1.5, atk: 1.2, spd: 2.4, ai: 'caster', r: .55, fly: .3, shot: 'dirge', xp: 1.8 }
};
const foeHP = l => Math.round(20 + l * 9 + l * l * .9), foeATK = l => 5 + l * 2.1, foeXP = l => Math.round(7 * Math.pow(l, 1.2)), foeGold = l => Math.round(5 + l * 2.2);
const BOSSES = {
  brinemaw: { name: 'Brinemaw', title: 'Hermit of the Broken Bell', lv: 7, hp: 620, atk: 19, r: 1.7, music: 'boss', ability: 'dj' },
  bramblehart: { name: 'Bramblehart', title: 'The Rooted Requiem', lv: 12, hp: 1250, atk: 30, r: 1.5, music: 'boss', ability: 'dash' },
  kilnwarden: { name: 'Kilnwarden', title: 'Furnace Without a Master', lv: 17, hp: 2200, atk: 42, r: 1.5, music: 'boss', ability: 'ember' },
  rimecantor: { name: 'Sister Aurelle', title: 'The Rime Cantor', lv: 22, hp: 3500, atk: 52, r: .9, music: 'boss', ability: 'rime' },
  vhorl: { name: 'Vhorl', title: 'King of Drowned Caldrith', lv: 27, hp: 3900, atk: 62, r: 1, music: 'final' },
  unrung: { name: 'The Unrung', title: 'The Bell That Swallowed a Kingdom', lv: 29, hp: 6200, atk: 68, r: 1.9, music: 'final' }
};
// ------------------------------------------------------------------ items
const ITEMS = {
  salve: { name: 'Kelp Salve', icon: 'salve', price: 30, desc: 'Restores 45% HP.', use: 1 },
  tonic: { name: 'Chime Tonic', icon: 'tonic', price: 40, desc: 'Restores 60% MP.', use: 1 },
  elixir: { name: 'Founder\'s Elixir', icon: 'elixir', price: 220, desc: 'Fully restores HP and MP.', use: 1 },
  charm: { name: 'Second Breath', icon: 'charm', price: 350, desc: 'Revives you once when you fall. Used automatically.' },
  ore: { name: 'Bellmetal Ore', icon: 'ore', price: 120, desc: 'Hest forges weapons with this.' },
  shell: { name: 'Echo Shell', icon: 'shell', desc: 'A fragment of a lost voice sings inside. There are twelve.' },
  pearl: { name: 'Tarn\'s Lure', icon: 'pearl', desc: 'A hand-carved silver lure, badly chewed.' },
  page: { name: 'Torn Page', icon: 'page', desc: 'A page from Quill\'s history of Caldrith.' }
};
const ARMOR = [
  { name: 'Apprentice Coat', def: 0, price: 0 }, { name: 'Saltleather Coat', def: 5, price: 180 }, { name: 'Brasswoven Coat', def: 12, price: 520 }, { name: 'Tidescale Coat', def: 21, price: 1300 }, { name: 'Founder\'s Mantle', def: 32, price: 0 }
];
const ACC = {
  none: { name: 'None', desc: 'No trinket worn.' },
  urchin: { name: 'Urchin Ring', desc: '+15% attack.' }, kelp: { name: 'Kelp Anklet', desc: '+12% move speed.' }, moth: { name: 'Moth Lantern', desc: 'MP recovers twice as fast.' },
  ember: { name: 'Cinder Brooch', desc: 'Lava and burns deal half damage; +10% attack.' }, rime: { name: 'Rime Locket', desc: '-20% damage taken.' }, gull: { name: 'Gull Feather', desc: 'Find 50% more gold and XP.' }, founder: { name: 'Isaura\'s Seal', desc: '+15% attack, -15% damage taken, specials cost 25% less.' }
};
// ------------------------------------------------------------------ skill tree (unlocks at level 10)
const TREE = [
  { id: 's1', w: 'sword', x: 0, y: 0, name: 'Keen Edge', max: 3, desc: '+8% sword damage per rank.' },
  { id: 's2', w: 'sword', x: 0, y: 1, req: 's1', name: 'Quick Hands', max: 2, desc: '+12% sword speed per rank.' },
  { id: 's3', w: 'sword', x: 0, y: 2, req: 's2', name: 'Riptide Finish', max: 1, desc: 'The third slash launches a cutting wave.' },
  { id: 's4', w: 'sword', x: 0, y: 3, req: 's3', name: 'Twin Cyclone', max: 1, desc: 'Tide Cyclone spins longer, wider, and pulls foes in.' },
  { id: 'h1', w: 'hammer', x: 1, y: 0, name: 'Heavy Head', max: 3, desc: '+8% hammer damage per rank.' },
  { id: 'h2', w: 'hammer', x: 1, y: 1, req: 'h1', name: 'Deep Ring', max: 2, desc: 'Hammer stuns last 40% longer per rank.' },
  { id: 'h3', w: 'hammer', x: 1, y: 2, req: 'h2', name: 'Meteor Drop', max: 1, desc: 'Attack in the air to slam down with a shockwave.' },
  { id: 'h4', w: 'hammer', x: 1, y: 3, req: 'h3', name: 'Great Quake', max: 1, desc: 'Quake Toll strikes three widening rings.' },
  { id: 'b1', w: 'bow', x: 2, y: 0, name: 'Strong Draw', max: 3, desc: '+8% bow damage per rank.' },
  { id: 'b2', w: 'bow', x: 2, y: 1, req: 'b1', name: 'Split Shot', max: 2, desc: 'Fire one extra arrow per rank.' },
  { id: 'b3', w: 'bow', x: 2, y: 2, req: 'b2', name: 'Piercing Wind', max: 1, desc: 'Arrows pass through foes.' },
  { id: 'b4', w: 'bow', x: 2, y: 3, req: 'b3', name: 'Stormcall', max: 1, desc: 'Gale Volley rains a second wave that seeks targets.' },
  { id: 't1', w: 'body', x: 3, y: 0, name: 'Sea Legs', max: 3, desc: '+10% max HP per rank.' },
  { id: 't2', w: 'body', x: 3, y: 1, req: 't1', name: 'Deep Breath', max: 2, desc: '+20% max MP per rank.' },
  { id: 't3', w: 'body', x: 3, y: 2, req: 't2', name: 'Slipstream', max: 1, desc: 'Dodge lasts longer and recovers MP when it evades a blow.' },
  { id: 't4', w: 'body', x: 3, y: 3, req: 't3', name: 'Last Toll', max: 1, desc: 'Below 30% HP, deal 35% more damage and slowly heal.' }
];
const ABIL = {
  dj: { name: 'Tide Note — Wavestep', desc: 'Jump again in mid-air.' }, dash: { name: 'Root Note — Galestride', desc: 'Dodge in mid-air to dash across wide gaps.' },
  ember: { name: 'Ember Note — Kindled Steel', desc: 'Your weapons burn. Strike ice walls to melt them.' }, rime: { name: 'Rime Note — Stillwater', desc: 'The sea will hold your weight. The drowned road is open.' }
};
// ------------------------------------------------------------------ story
const PROLOGUE = [
  'Long ago, King Vhorl of Caldrith cast a bell from the voices of his own people — and when it tolled, the sea itself knelt.',
  'But the bell was always hungry. When only one voice was left to take, its maker, the founder Isaura, tore out the bell\'s tongue and broke it into four Notes.',
  'Caldrith sank without a sound.',
  'Three hundred years have passed. Last night, with no hand upon it, the drowned bell stirred.'
];
const W = (who, text) => [who, text];
const SCENES = {
  wake: [W('maren', 'Ivo! Ivo Sandrel! You sleep like an anchor. Get up — something is wrong in the village.'), W('ivo', 'Maren? It\'s barely light. Did Master Bram come back?'), W('maren', 'No. That\'s three days now. And this morning old Tarn opened his mouth to curse at the gulls and nothing came out. Nothing at all.'), W('ivo', '...The same as the baker. The same as the twins.'), W('maren', 'They\'re calling it the Hush. Elder Odalys wants you on the bell terrace. Bring whatever Bram left you that has an edge on it.')],
  elder: [W('odalys', 'Bram\'s apprentice. Come, stand where I can hear you. I have little use for eyes these days.'), W('odalys', 'You know the tale of Caldrith. The bell, the king, the four broken Notes. Bram knew it better than anyone. He said he heard it ringing.'), W('ivo', 'There hasn\'t been a bell in Saltmere since before I was born.'), W('odalys', 'No. Which is why I told him to rest. That night he took his lantern and walked into the surf caves.'), W('maren', 'Isaura gave each Note to a guardian — tide, root, ember, rime. If the drowned bell is calling, the guardians will have heard it first.'), W('odalys', 'Then find them, child. If someone gathers those Notes before you do, the Hush will not stop at our shore.'), W('odalys', 'Hest has Bram\'s hammer at the forge. He would want it in your hands. Then take the west road to Gullwind Strand.')],
  hammer: [W('hest', 'There you are. Took you long enough.'), W('hest', 'This was your master\'s. Founding maul, forty years old. It\'s rung more bells than this coast has gulls.'), W('hest', 'It\'ll crack weak stone and it\'ll crack a shell. Swap between your tools with the shoulder buttons and use the one that fits the job.'), W('ivo', 'He never let me touch it.'), W('hest', 'He never went missing, either. Go on. Bring me Bellmetal Ore when you find it and I\'ll put a proper temper on your gear.')],
  bow: [W('ivo', 'A bow, wrapped in sailcloth... There\'s a note in Bram\'s handwriting.'), W('ivo', '"If you followed me, turn around. If you won\'t turn around, at least learn to hit something from a distance."'), W('ivo', '...He knew I would come after him.')],
  brinemaw_in: [W('maren', 'Ivo, stop. That shell on its back — that\'s no shell. That\'s a bell.'), W('ivo', 'The guardian of the tide. It looks like it\'s in pain.'), W('maren', 'It is hearing something it can\'t shut out. Strike the soft body, not the brass! And keep the hammer close!')],
  brinemaw_out: [W('maren', 'It\'s quiet again. Look — it\'s letting go of the Tide Note.'), W('ivo', 'It\'s light. Like holding a breath.'), W('maren', 'You can step on the air with it, the way a wave steps on sand. The north ledge above the village won\'t stop you now.'), W('ivo', 'Bram\'s bootprints lead back out of the cave. He was here. He didn\'t take the Note.'), W('maren', '...Then what was he looking for?')],
  moss: [W('mossgrave', 'Hoom. Two-legs in my wood. One with silver hair, one who smells of old rain.'), W('maren', 'I do not smell.'), W('mossgrave', 'Old rain is a good smell, girl. Listen: the Hart beneath the roots has gone wrong. It weeps flowers and tramples what grows.'), W('mossgrave', 'A bell-man passed. He asked the Hart a question and it screamed for a night and a day. He wept too.'), W('ivo', 'What did he ask?'), W('mossgrave', '"Is she still in there?"')],
  bramblehart_in: [W('ivo', 'There\'s a light in its chest. That\'s where the Note is.'), W('maren', 'It\'s grieving, Ivo. Be quick about it, and be kind.')],
  bramblehart_out: [W('ivo', 'The Root Note. It feels like leaning into wind.'), W('maren', 'Galestride. You could cross the broken bridge on the east road with this.'), W('ivo', 'Maren. "Is she still in there." Bram had a daughter. He never talks about her. She drowned off the Caldrith shelf.'), W('maren', 'The bell was cast from voices. If hers was taken...'), W('ivo', 'Then he isn\'t trying to stop the bell. He\'s trying to get her out.')],
  dagna: [W('dagna', 'Mind your feet! The mountain is in a mood. Name\'s Dagna. I dig, I curse, and as of yesterday I\'m the only one on this crew who still can do the second part.'), W('ivo', 'The Hush reached here as well?'), W('dagna', 'Took forty miners in an hour. Then the old Foundry lit itself. There\'s a thing down there stoking a fire with nobody left to forge for.'), W('dagna', 'Coalbacks wear plate a sword won\'t scratch. Hit \'em with that maul first.')],
  kilnwarden_in: [W('ivo', 'It\'s still working. Three hundred years and nobody ever told it to stop.'), W('maren', 'Its belly is where the heat is. When it opens the door to vent, strike!')],
  kilnwarden_out: [W('ivo', 'Rest now. Shift\'s over.'), W('maren', 'The Ember Note. Your blade is glowing, Ivo. Ice won\'t stand against that.'), W('ivo', 'There\'s a fresh mould on the casting floor. Someone has been here... someone poured a bell clapper.'), W('maren', 'A tongue for the bell. He only needs the Notes to fill it.')],
  vey: [W('vey', 'Travellers? Above the snowline? Then the bell truly is waking.'), W('vey', 'I am Vey, last novice of the Belfry. Sister Aurelle kept the Rime Note for sixty years in silence. Then she began to sing, and everyone who heard her froze where they stood.'), W('maren', 'And an old man with a lantern?'), W('vey', 'He went in two days ago. He did not freeze. I think he could not hear her over whatever he was already listening to.')],
  rimecantor_in: [W('rimecantor', 'Hush now. Hush. If we are quiet enough it will not find us.'), W('ivo', 'Sister Aurelle, we\'re not here to hurt you.'), W('rimecantor', 'Everyone who speaks is swallowed. I will keep you safe. I will keep you so very still.')],
  rimecantor_out: [W('rimecantor', 'Ah... the song has stopped. Thank you, child. Take the Note. Take it far from—'), W('bram', 'Far from me. That was wise of her.'), W('ivo', 'Master Bram!'), W('bram', 'You\'ve done what I couldn\'t, lad. Four guardians. I only ever had the heart to ask them questions.'), W('bram', 'The Notes know the hand that made that hammer. Come here, little ones.'), W('ivo', 'They\'re — Bram, stop! They\'re going to you!'), W('bram', 'My Linnet is in that bell. Twenty-two years I have heard her calling. One toll, and every voice comes home.'), W('maren', 'One toll and it will swallow every voice there is! That is what it\'s for!'), W('bram', 'Then I\'m sorry, Ivo. You were the best thing I ever made.'), W('maren', 'He\'s gone — to Caldrith. What the Notes taught you is still yours. The sea will hold you now. To the pier in Saltmere, quickly!')],
  pier: [W('maren', 'The tide is standing still. There\'s a road beneath it, all the way down to Caldrith.'), W('ivo', 'You\'ve known too much from the beginning, Maren. About Isaura. About the bell.'), W('maren', 'When this is done I will tell you. I think I would like you to know. ...Are you ready?')],
  bram_last: [W('bram', 'It\'s done, lad. The tongue is hung. I held the rope in my hands.'), W('ivo', 'Did you ring it?'), W('bram', 'She asked me not to. My Linnet. Clear as morning. "Papa, don\'t, he\'s standing right behind you."'), W('bram', 'The king, Ivo. There was never any bell that wanted voices. There was only ever him. Take my mantle. I\'ll hold the door as long as I have breath.')],
  vhorl_in: [W('vhorl', 'A founder\'s apprentice. How fitting. It was one of your craft who robbed me.'), W('maren', 'She took back what was never yours, Vhorl.'), W('vhorl', 'That voice. I know that voice. The last one. The one she hid from me.'), W('ivo', 'Maren...?'), W('maren', 'Isaura cast one thing more before the end, Ivo. She poured her own voice into it and taught it to walk. I am the fifth Note.'), W('vhorl', 'Then the peal is complete. Kneel, boy, and be quiet.')],
  vhorl_mid: [W('vhorl', 'Enough. If I cannot wear the crown of a silent world... I will BE the silence!'), W('maren', 'He\'s pouring himself into the bell! Ivo, when it tolls, jump! Break the mask!')],
  unrung_out: [W('ivo', 'It\'s cracking. Listen — you can hear them. All of them.'), W('maren', 'Three hundred years of things people never got to finish saying.')]
};
const ENDING_N = [W('bram', 'Linnet... There you are, little bird. Yes. Yes, I hear you. Go on home.'), W('ivo', 'Maren, your hands. They\'re fading.'), W('maren', 'The peal is over. A note isn\'t meant to last, Ivo. That is what makes it music.'), W('maren', 'But you heard me. You heard all of it. That\'s more than Isaura dared to hope for.'), W('ivo', 'I\'ll cast a bell. A small one. For the harbour. So you can find the way.'), W('maren', 'Then I\'ll be listening.')];
const ENDING_T = [W('bram', 'Linnet... There you are, little bird. Yes. Yes, I hear you. Go on home.'), W('ivo', 'Maren, your hands. They\'re fading.'), W('maren', 'The peal is over. A note isn\'t meant to— Ivo? What is that sound?'), W('ivo', 'Twelve Echo Shells. I picked one up on every shore. They\'ve been humming the same tune this whole time, and I only just recognised it.'), W('maren', 'That\'s... my voice. Isaura scattered it. She didn\'t make me to be spent. She made me to be found.'), W('ivo', 'Stay, then. Saltmere needs a tide-reader, and I need someone to wake me up in the morning.'), W('maren', 'You do sleep like an anchor.'), W('maren', '...All right. I\'ll stay.')];
const CREDITS = ['TIDEBELL', 'The Unrung King', '', 'The village of Saltmere found its voice again, and was unbearably loud for a week.', '', 'Hest Durn reopened the foundry. Dagna\'s crew sang all the way down the mountain.', '', 'Mossgrave planted a flowering tree where the Hart lay down to sleep.', '', 'Vey rings the Belfry each dawn. It is just a bell.', '', 'And in the harbour, when the tide turns, a small bronze bell sounds once, though no one has ever been seen to ring it.', '', 'Thank you for playing.'];
const CREDITS_T = CREDITS.map(l => l.startsWith('And in the harbour') ? 'And in the harbour, when the tide turns, a girl with sea-glass horns rings a small bronze bell, and a silver-haired founder pretends he was already awake.' : l);
// objectives: first entry whose condition fails is the current one
const GOALS = [
  ['met_elder', 'Speak with Elder Odalys on the bell terrace, north of the plaza.', 'saltmere'], ['hammer', 'Collect Bram\'s hammer from Hest at the forge.', 'saltmere'], ['bow', 'Take the west road and search Gullwind Strand.', 'strand'], ['b_brinemaw', 'Enter Tidegrave Grotto and find the guardian of the tide.', 'grotto'],
  ['b_bramblehart', 'Leap the north ledge above Saltmere into Mirewood. Find the Hollow of Roots.', 'roots'], ['b_kilnwarden', 'Cross the broken bridge east of Saltmere. Descend into the Foundry.', 'foundry'], ['b_rimecantor', 'Melt the ice on the village\'s north-east road and climb to the Rime Belfry.', 'belfry'],
  ['b_unrung', 'From Saltmere pier, walk the drowned road to Caldrith and stop King Vhorl.', 'caldrith'], ['never', 'The bell is silent. Seek out any secrets you missed.', 'saltmere']
];
// NPC lines: list of [condition flag or null, lines]; the last entry whose flag is set wins
const TALK = {
  odalys: [[null, 'elder'], ['met_elder', ['Hest has the hammer. The west road has the trouble. In that order, please.']], ['b_brinemaw', ['The tide is breathing easier. Three Notes remain. North of this terrace, the old ledge leads to Mirewood.']], ['b_bramblehart', ['Bram had a daughter, yes. Linnet. We do not say her name because he could not bear to hear it. Perhaps that was our mistake.']], ['b_kilnwarden', ['The north-east road has been iced over since autumn. You carry something warmer than a torch now.']], ['b_rimecantor', ['So it was Bram. Bring him home, child. Scold him first, and then bring him home.']], ['b_unrung', ['Listen to that racket. Gossip, hammering, somebody singing flat. I have never heard anything lovelier.']]],
  hest: [['met_elder', 'hammer'], ['hammer', 'FORGE']],
  pella: [[null, 'SHOP']], joss: [[null, 'INN']],
  wick: [[null, ['I\'m going to be a hero too! Did you know some walls sound hollow? If a wall has cracks, whack it with something BIG.']], ['b_brinemaw', ['I found a secret once, behind the houses at the top of the village. Mum says I\'m not allowed to jump that high.']], ['b_kilnwarden', ['Is it true your sword is ON FIRE?']], ['b_unrung', ['When I grow up I\'m going to be you. Except taller.']]],
  tarn: [[null, 'Q_TARN']], quill: [[null, 'Q_QUILL']],
  maren: [[null, ['Elder Odalys is waiting on the bell terrace, just up the steps to the north.']], ['met_elder', ['I\'ll be close by. I always seem to know where you are. Odd, isn\'t it?']], ['b_brinemaw', ['The guardians weren\'t cruel. They were lonely. Remember that, when it gets hard.']], ['b_kilnwarden', ['Sometimes I dream of a city with fish in its windows. I don\'t like the snow. It\'s too quiet.']], ['b_rimecantor', 'pier'], ['b_unrung', ['Hear that? That\'s just the wind. Isn\'t it marvellous?']]],
  mossgrave: [[null, 'moss'], ['met_moss', ['The Hollow is north, past the pools. Brambles fear a sword. Mushrooms fear nothing.']], ['b_bramblehart', ['It sleeps. Sapling by spring, I think. Hoom. Good.']]],
  dagna: [[null, 'dagna'], ['met_dagna', ['Foundry\'s at the top of the switchback. Don\'t touch the orange bits. That\'s lava.']], ['b_kilnwarden', ['It\'s gone cold in there. First quiet shift in weeks. Drink\'s on me.']]],
  vey: [[null, 'vey'], ['met_vey', ['The Belfry doors are north. Please... if you can spare her, spare her.']], ['b_rimecantor', ['She is resting. She asked for soup. Sixty years, and she asked for soup.']]],
  bram: [[null, 'bram_last'], ['met_bram', ['Go on, lad. Ring true.']]],
  guard: [[null, ['Road\'s washed out past the chasm. Unless you can fly, nobody\'s getting to Cinder Pass.']], ['b_bramblehart', ['You\'re going to jump THAT? ...Can I watch?']], ['b_kilnwarden', ['I did watch. I\'ve told everyone.']]]
};
const TIPS = ['Cracked stone breaks under the hammer.', 'Armoured foes shrug off blades until a hammer blow cracks them.', 'Dodge through an attack: you cannot be hurt mid-roll.', 'Bell shrines heal you, save your game, and let you travel.', 'Twelve Echo Shells are hidden across the isles. They matter more than they seem.', 'Hest can strengthen each weapon with Bellmetal Ore.', 'If the wall looks different, it probably is.', 'The skill tree opens at level 10.'];
