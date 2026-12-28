// The big sentence bank behind the GPS generator (gps.ts). Pure data: every entry is written so the
// right answer is known by construction. British English, KS2 terminology, kid-friendly themes.
//
// Conventions
// - TAGGED sentences mark each word's class after a slash: "The/d fluffy/a puppy/n chased/v …".
//   Tags: n noun · v main verb · a adjective · d determiner · p preposition · adv adverb ·
//   pr pronoun · pp possessive pronoun · c co-ordinating conjunction · sc subordinating conjunction.
//   Untagged words belong to none of these (e.g. infinitive "to"). Every word of a tested class
//   is tagged, so "circle all the X" answers are complete. No possessive determiners (my, our…),
//   so "circle all the pronouns / determiners" is never ambiguous.
// - lv = difficulty level 0 (easy) … 2 (hard).
type L = { lv?: number };

export const TAGGED: (L & { s: string })[] = [
	{ s: 'The/d fluffy/a puppy/n chased/v a/d red/a ball/n across/p the/d garden/n.', lv: 0 },
	{ s: 'A/d hungry/a seagull/n grabbed/v the/d sandwich/n from/p Mia/n.', lv: 0 },
	{ s: 'The/d brave/a firefighters/n rescued/v a/d frightened/a kitten/n from/p the/d tree/n.', lv: 1 },
	{ s: 'Leo/n quickly/adv tidied/v the/d messy/a bedroom/n before/p tea/n.', lv: 1 },
	{ s: 'The/d enormous/a dragon/n slept/v peacefully/adv in/p a/d gloomy/a cave/n.', lv: 1 },
	{ s: 'Every/d pupil/n wore/v a/d warm/a woolly/a hat/n on/p the/d trip/n.', lv: 1 },
	{ s: 'The/d astronauts/n floated/v gently/adv past/p the/d window/n.', lv: 1 },
	{ s: 'Grandma/n baked/v a/d delicious/a cake/n for/p the/d party/n.', lv: 0 },
	{ s: 'The/d children/n splashed/v happily/adv in/p the/d shallow/a pool/n.', lv: 0 },
	{ s: 'Those/d noisy/a geese/n waddled/v towards/p the/d pond/n.', lv: 1 },
	{ s: 'A/d tiny/a crab/n scuttled/v under/p a/d rock/n.', lv: 0 },
	{ s: 'The/d tired/a explorers/n climbed/v slowly/adv up/p the/d steep/a hill/n.', lv: 2 },
	{ s: 'Zara/n scored/v a/d brilliant/a goal/n in/p the/d final/a minute/n.', lv: 1 },
	{ s: 'The/d curious/a monkey/n peeled/v a/d banana/n with/p great/a care/n.', lv: 2 },
	{ s: 'Some/d children/n built/v an/d amazing/a sandcastle/n beside/p the/d sea/n.', lv: 1 },
	{ s: 'The/d robot/n carefully/adv lifted/v the/d heavy/a box/n onto/p a/d shelf/n.', lv: 1 },
	{ s: 'Dad/n painted/v the/d old/a fence/n on/p Saturday/n.', lv: 0 },
	{ s: 'The/d excited/a fans/n cheered/v loudly/adv during/p the/d match/n.', lv: 1 },
	{ s: 'A/d mysterious/a parcel/n arrived/v at/p the/d school/n yesterday/adv.', lv: 2 },
	{ s: 'The/d clever/a fox/n crept/v silently/adv through/p the/d dark/a forest/n.', lv: 1 },
	{ s: 'Raj/n found/v a/d shiny/a coin/n behind/p the/d sofa/n.', lv: 0 },
	{ s: 'The/d pirates/n buried/v the/d golden/a treasure/n on/p a/d deserted/a island/n.', lv: 1 },
	{ s: 'An/d owl/n hooted/v softly/adv in/p the/d tall/a trees/n.', lv: 1 },
	{ s: 'The/d teacher/n read/v an/d exciting/a story/n to/p the/d class/n.', lv: 1 },
	{ s: 'Freya/n and/c Noah/n won/v a/d prize/n at/p the/d fair/n.', lv: 1 },
	{ s: 'The/d baby/n giggled/v at/p the/d silly/a clown/n.', lv: 0 },
	{ s: 'We/pr visited/v the/d museum/n on/p a/d rainy/a Tuesday/n.', lv: 1 },
	{ s: 'She/pr passed/v the/d ball/n to/p him/pr and/c he/pr scored/v.', lv: 1 },
	{ s: 'They/pr invited/v us/pr to/p a/d party/n.', lv: 0 },
	{ s: 'I/pr dropped/v the/d keys/n into/p a/d puddle/n.', lv: 0 },
	{ s: 'He/pr gave/v them/pr some/d sweets/n after/p lunch/n.', lv: 1 },
	{ s: 'It/pr rained/v heavily/adv during/p the/d night/n.', lv: 1 },
	{ s: 'We/pr wanted/v a/d picnic/n, but/c the/d weather/n turned/v stormy/a.', lv: 2 },
	{ s: 'The/d cat/n hid/v under/p the/d table/n because/sc thunder/n frightened/v it/pr.', lv: 2 },
	{ s: 'Mum/n smiled/v when/sc she/pr opened/v the/d present/n.', lv: 1 },
	{ s: 'The/d puzzle/n looked/v tricky/a, yet/c Leo/n solved/v it/pr quickly/adv.', lv: 2 },
	{ s: 'Although/sc the/d sea/n felt/v cold/a, we/pr swam/v for/p hours/n.', lv: 2 },
	{ s: 'The/d knight/n polished/v the/d silver/a shield/n until/sc it/pr gleamed/v.', lv: 2 },
	{ s: 'A/d gust/n of/p wind/n blew/v the/d kite/n over/p the/d hedge/n.', lv: 2 },
	{ s: 'Ella/n whispered/v a/d secret/n to/p Sam/n.', lv: 0 },
	{ s: 'The/d chef/n chopped/v some/d crunchy/a carrots/n and/c a/d juicy/a pepper/n.', lv: 1 },
	{ s: 'Those/d boots/n belong/v to/p me/pr.', lv: 1 },
	{ s: 'The/d ponies/n galloped/v across/p the/d sandy/a beach/n.', lv: 0 },
	{ s: 'A/d sleepy/a hedgehog/n snuffled/v among/p the/d leaves/n.', lv: 1 },
	{ s: 'The/d submarine/n dived/v beneath/p the/d icy/a waves/n.', lv: 1 },
	{ s: 'Kai/n carried/v the/d wobbly/a jelly/n into/p the/d kitchen/n.', lv: 0 },
	{ s: 'The/d lifeguard/n blew/v a/d whistle/n, so/c we/pr left/v the/d water/n.', lv: 2 },
	{ s: 'The/d giraffe/n stretched/v towards/p the/d juicy/a leaves/n.', lv: 0 },
	{ s: 'Isla/n practised/v the/d piano/n every/d evening/n.', lv: 1 },
	{ s: 'The/d volcano/n erupted/v suddenly/adv in/p the/d night/n.', lv: 1 },
	{ s: 'A/d friendly/a dolphin/n swam/v beside/p the/d boat/n.', lv: 0 },
	{ s: 'The/d farmer/n fed/v the/d hungry/a pigs/n before/p sunrise/n.', lv: 1 },
	{ s: 'We/pr watched/v the/d fireworks/n from/p the/d hill/n.', lv: 0 },
	{ s: 'The/d rocket/n roared/v into/p the/d sky/n.', lv: 0 },
	{ s: 'Oliver/n kicked/v the/d muddy/a ball/n over/p the/d wall/n.', lv: 0 },
	{ s: 'The/d squirrel/n buried/v an/d acorn/n near/p the/d fence/n.', lv: 1 },
	{ s: 'Priya/n wrote/v a/d funny/a poem/n about/p a/d greedy/a hamster/n.', lv: 1 },
	{ s: 'The/d wizard/n waved/v the/d magic/a wand/n and/c the/d frog/n vanished/v.', lv: 2 },
	{ s: 'They/pr ate/v ice-cream/n on/p the/d pier/n.', lv: 0 },
	{ s: 'The/d brave/a goalkeeper/n stopped/v the/d penalty/n easily/adv.', lv: 1 },
	{ s: 'If/sc it/pr snows/v, we/pr build/v a/d snowman/n.', lv: 2 },
	{ s: 'A/d busy/a bee/n buzzed/v around/p the/d colourful/a flowers/n.', lv: 1 },
	{ s: 'The/d twins/n raced/v excitedly/adv down/p the/d slide/n.', lv: 1 },
	{ s: 'Several/d sheep/n wandered/v onto/p the/d road/n.', lv: 2 }
];

// fronted adverbials (G1.6a): right = begins with one (and a comma); wrong = none at the start
export const FRONTED_RIGHT: (L & { s: string })[] = [
	{ s: 'After lunch, we played rounders on the field.', lv: 0 },
	{ s: 'In the middle of the night, the dragon woke up.', lv: 2 },
	{ s: 'Without a sound, the fox slipped into the woods.', lv: 1 },
	{ s: 'Last Saturday, Mia went to the seaside.', lv: 0 },
	{ s: 'Every morning, Grandad feeds the ducks.', lv: 0 },
	{ s: 'Before breakfast, Leo walks the dog.', lv: 0 },
	{ s: 'Under the old bridge, a troll was snoring.', lv: 1 },
	{ s: 'As quickly as possible, the children tidied the classroom.', lv: 2 },
	{ s: 'Later that day, the storm finally passed.', lv: 1 },
	{ s: 'With a mighty roar, the rocket blasted off.', lv: 1 },
	{ s: 'On Friday afternoon, our class performed a play.', lv: 1 },
	{ s: 'Deep in the forest, an owl hooted.', lv: 2 },
	{ s: 'Carefully, Ava lifted the baby bird.', lv: 1 },
	{ s: 'Behind the sofa, Dad found the remote control.', lv: 0 },
	{ s: 'At the end of the match, the players shook hands.', lv: 2 }
];
export const FRONTED_WRONG = [
	'We played rounders on the field after lunch.', 'The dragon woke up in the middle of the night.', 'The fox slipped into the woods without a sound.',
	'Mia went to the seaside last Saturday.', 'The rounders match was very exciting.', 'Jamie, my best friend, hit the ball over the fence.',
	'Grandad feeds the ducks every morning.', 'The rocket blasted off with a mighty roar.', 'Our class performed a play on Friday afternoon.',
	'An owl hooted deep in the forest.', 'Ava carefully lifted the baby bird.', 'The hungry dragon was grumpy.',
	'Dad found the remote control behind the sofa.', 'The children and their teacher tidied the classroom.', 'The players shook hands at the end of the match.'
];

// subordinate clauses (G3.1)
export const SUBORD_RIGHT: (L & { s: string })[] = [
	{ s: 'We went home because it was raining.', lv: 0 },
	{ s: 'When the bell rang, everyone lined up.', lv: 1 },
	{ s: 'The fans cheered as the players ran onto the pitch.', lv: 2 },
	{ s: 'Although she was tired, Ella finished the race.', lv: 1 },
	{ s: 'If it snows tomorrow, we will build a snowman.', lv: 0 },
	{ s: 'The dog barked until the postman left.', lv: 1 },
	{ s: 'Since it was sunny, we ate lunch outside.', lv: 1 },
	{ s: 'Leo read a comic while he waited for the bus.', lv: 1 },
	{ s: 'Before the film started, we bought some popcorn.', lv: 0 },
	{ s: 'The cake will burn unless you take it out now.', lv: 2 },
	{ s: 'After the match finished, the team celebrated.', lv: 2 },
	{ s: 'We stayed indoors because the wind was so strong.', lv: 0 }
];
export const SUBORD_WRONG = [
	'We went home and had tea.', 'The rain fell all afternoon.', 'Mum made pancakes, but I was not hungry.', 'The bell rang and everyone lined up.',
	'Everyone lined up quickly.', 'The bell was loud, so everyone jumped.', 'The fans cheered and waved their flags.', 'The players ran onto the pitch.',
	'The players were nervous, yet they played well.', 'Ella was tired, but she finished the race.', 'We built a snowman in the garden.',
	'The dog barked at the postman.', 'Leo read a comic on the bus.', 'You can have soup or you can have a sandwich.'
];

// relative clauses (G3.1a): the relative pronoun is in [brackets] for the circle questions
export const RELCL_RIGHT: (L & { s: string })[] = [
	{ s: 'The boy [who] sits next to me plays the drums.', lv: 0 },
	{ s: 'Our school, [which] opened in 1960, has a huge field.', lv: 1 },
	{ s: 'The shark [that] we saw at the aquarium was enormous.', lv: 2 },
	{ s: 'My aunt, [who] lives in Cardiff, is a vet.', lv: 0 },
	{ s: 'The book [that] I borrowed was about volcanoes.', lv: 1 },
	{ s: 'The girl [whose] painting won the prize is in my class.', lv: 2 },
	{ s: 'The castle, [which] stands on a hill, is very old.', lv: 1 },
	{ s: 'The pizza [that] Dad made was delicious.', lv: 1 },
	{ s: 'Mr Lee, [who] teaches us PE, can juggle.', lv: 0 },
	{ s: 'The puppy [that] we adopted loves chewing socks.', lv: 1 },
	{ s: 'The rocket, [which] was painted red, zoomed into the sky.', lv: 2 },
	{ s: 'The man [whose] dog ran away put up posters.', lv: 2 },
	{ s: 'The children [who] won the quiz were given medals.', lv: 0 },
	{ s: 'The bike, [which] was brand new, had a flat tyre.', lv: 0 },
	{ s: 'The cake [that] Grandma baked won first prize.', lv: 1 },
	{ s: 'The author [whose] books we love came to our school.', lv: 2 },
	{ s: 'Our neighbour, [who] keeps bees, gave us some honey.', lv: 1 },
	{ s: 'The path [that] leads to the beach is very steep.', lv: 1 },
	{ s: 'The spaceship, [which] had been to Mars, landed safely.', lv: 2 }
];
export const RELCL_WRONG = [
	'The boy next to me plays the drums.', 'When the bell rings, the boy plays the drums.', 'The boy plays the drums and the piano.',
	'Our school has a huge field and a pond.', 'Because it is old, our school has a huge field.', 'Our old school has a huge field.',
	'The shark at the aquarium was enormous.', 'We saw a shark, and it was enormous.', 'When we saw the shark, it was enormous.',
	'My aunt lives in Cardiff and works as a vet.', 'The delicious pizza was made by Dad.', 'Mr Lee can juggle three balls at once.',
	'If we adopt a puppy, it will chew our socks.'
];
/** "Which relative pronoun completes the sentence?" – the blank stands for the answer */
export const REL_FRAMES: (L & { frame: string; right: 'who' | 'which' | 'whose' })[] = [
	{ frame: 'The boy ________ kite got stuck in the tree was upset.', right: 'whose', lv: 2 },
	{ frame: 'The astronaut ________ visited our school had been to space twice.', right: 'who', lv: 1 },
	{ frame: 'The volcano, ________ last erupted in 1902, is now quiet.', right: 'which', lv: 1 },
	{ frame: 'The lady ________ runs the bakery gave us a free bun.', right: 'who', lv: 0 },
	{ frame: 'The bike, ________ was brand new, had a flat tyre.', right: 'which', lv: 0 },
	{ frame: 'The girl ________ dog won the show was delighted.', right: 'whose', lv: 1 },
	{ frame: 'Our coach, ________ used to play for Wales, shouted instructions.', right: 'who', lv: 1 },
	{ frame: 'The museum, ________ is free on Sundays, was packed.', right: 'which', lv: 1 },
	{ frame: 'The farmer ________ cows escaped chased them down the lane.', right: 'whose', lv: 2 },
	{ frame: 'Grandad, ________ loves fishing, caught a huge trout.', right: 'who', lv: 0 },
	{ frame: 'The pie, ________ smelled delicious, was still too hot to eat.', right: 'which', lv: 1 },
	{ frame: 'The author ________ books we love came to our school.', right: 'whose', lv: 2 },
	{ frame: 'The children ________ won the quiz were given medals.', right: 'who', lv: 1 },
	{ frame: 'The bridge, ________ was built in 1890, needs repairing.', right: 'which', lv: 2 },
	{ frame: 'The pilot ________ plane landed safely waved to the crowd.', right: 'whose', lv: 2 },
	{ frame: 'The shop, ________ sells comics, has closed down.', right: 'which', lv: 0 },
	{ frame: 'The nurse ________ looked after me was very kind.', right: 'who', lv: 0 },
	{ frame: 'The boy ________ bike was stolen called the police.', right: 'whose', lv: 1 },
	{ frame: 'The forest, ________ is full of bluebells, is beautiful in May.', right: 'which', lv: 1 },
	{ frame: 'My uncle, ________ is a firefighter, visited our class.', right: 'who', lv: 1 },
	{ frame: 'The village ________ church has a golden clock is near the sea.', right: 'whose', lv: 2 }
];

// noun phrases (G3.2)
export const NPHRASE_RIGHT: (L & { s: string })[] = [
	{ s: 'the old wooden boat', lv: 0 }, { s: 'a huge pile of muddy football kits', lv: 1 }, { s: 'the brave knight with the silver shield', lv: 2 },
	{ s: 'three hungry penguins', lv: 0 }, { s: 'an enormous chocolate cake', lv: 0 }, { s: 'the girl in the red coat', lv: 1 },
	{ s: 'a tiny spider with long legs', lv: 1 }, { s: 'the tallest tree in the forest', lv: 2 }, { s: 'some shiny new trainers', lv: 1 },
	{ s: 'the noisy crowd at the match', lv: 2 }, { s: 'a box of colourful crayons', lv: 1 }, { s: 'the friendly dog next door', lv: 2 }
];
export const NPHRASE_WRONG = [
	'sailed across the lake', 'very slowly indeed', 'because it was windy', 'washed them on Monday', 'quite quickly', 'after the long match',
	'rode bravely into battle', 'before the sun rose', 'was extremely tired', 'jumped over the gate', 'in a hurry', 'laughed loudly',
	'when it started to rain', 'ran as fast as possible'
];

// questions that must end with a question mark (shown without end punctuation)
export const QM_RIGHT: (L & { s: string })[] = [
	{ s: 'Can you pass me the glue', lv: 1 }, { s: 'Would you like to come to the cinema', lv: 1 }, { s: 'Is the swimming pool open today', lv: 2 },
	{ s: 'Where are my football boots', lv: 0 }, { s: 'Have you seen my homework', lv: 0 }, { s: 'What time does the film start', lv: 1 },
	{ s: 'Why is the sky blue', lv: 0 }, { s: 'Did you feed the cat', lv: 0 }, { s: 'How many legs does a spider have', lv: 1 },
	{ s: 'Who left the door open', lv: 1 }, { s: 'Are we nearly there yet', lv: 0 }, { s: 'Which planet is the biggest', lv: 2 }
];
export const QM_WRONG = [
	'I wonder if it will snow tomorrow', 'Tell me where you live', 'We asked whether the shop was open', 'Ask Mum if you can come to the cinema',
	'I would like to go to the cinema', 'She asked if we wanted to come', 'Find out if the swimming pool is open', 'The swimming pool is open today',
	'I wonder whether the pool is open', 'Help me find my football boots', 'My football boots are in the hall', 'I don’t know where my boots are',
	'Please tell me what time the film starts', 'He wanted to know why the sky is blue', 'Let me know if you have fed the cat'
];

export const FUNCS_MORE = {
	statement: ['The museum opens at nine o’clock.', 'Our class is going to the zoo next week.', 'Penguins cannot fly.', 'The match was cancelled because of the snow.', 'My sister plays the trumpet.', 'Owls hunt at night.', 'The library is next to the park.', 'We have a new teacher this term.', 'Volcanoes can be very dangerous.', 'The bus leaves at half past three.'],
	question: ['Have you finished your painting?', 'Where did you put the scissors?', 'Can penguins swim underwater?', 'Why is the sky blue?', 'Who ate the last biscuit?', 'Is it time for lunch yet?', 'How far away is the moon?', 'Which team won the match?', 'Did you hear that noise?', 'When does the film start?'],
	command: ['Put your coat on the hook.', 'Close the door quietly.', 'Mix the flour and the butter together.', 'Take your seats, everyone.', 'Wash your hands before lunch.', 'Turn left at the traffic lights.', 'Write your name at the top of the page.', 'Pass me the ketchup, please.', 'Line up by the door.', 'Stir the soup gently.'],
	exclamation: ['What a brilliant goal that was!', 'How tall you have grown!', 'What an amazing rocket you have built!', 'How beautiful the sunset is!', 'What a mess this room is!', 'How fast that cheetah runs!', 'What a delicious cake you have baked!', 'How cold it is today!', 'What a huge wave that was!', 'How brightly the stars shine!']
} as const;

// modal verbs (G4.1c)
export const MODAL_RIGHT: (L & { s: string })[] = [
	{ s: 'We might visit the zoo tomorrow.', lv: 0 }, { s: 'You should wear a helmet when you ride your bike.', lv: 1 }, { s: 'Leo can juggle four balls.', lv: 0 },
	{ s: 'It may rain this afternoon.', lv: 1 }, { s: 'You must hand in your homework on Friday.', lv: 1 }, { s: 'We could build a den in the woods.', lv: 0 },
	{ s: 'I would love a hot chocolate.', lv: 2 }, { s: 'The bus will arrive soon.', lv: 2 }, { s: 'Penguins cannot fly.', lv: 2 },
	{ s: 'She could swim when she was four.', lv: 2 }, { s: 'Everyone must wear a seatbelt.', lv: 1 }
];
export const MODAL_WRONG = [
	'We visited the zoo yesterday.', 'We are visiting the zoo tomorrow.', 'We love visiting the zoo.', 'You wear a helmet when you ride your bike.',
	'You wore a helmet when you rode your bike.', 'You are wearing a helmet on your bike.', 'Leo juggles four balls.', 'It rained this afternoon.',
	'We built a den in the woods.', 'The bus arrived early.', 'Penguins love the cold.', 'She swam across the pool.'
];
export const CERTAIN_MORE: (L & { who: string; act: string })[] = [
	{ who: 'the parcel', act: 'arrive today', lv: 1 }, { who: 'our team', act: 'score a goal', lv: 0 }, { who: 'the cake', act: 'be ready soon', lv: 1 },
	{ who: 'Mia', act: 'come to the party', lv: 0 }, { who: 'the train', act: 'leave on time', lv: 2 }, { who: 'Dad', act: 'bake some cookies', lv: 0 },
	{ who: 'the river', act: 'flood', lv: 2 }, { who: 'we', act: 'see a rainbow', lv: 1 }, { who: 'the plants', act: 'grow', lv: 1 }
];

// one bank of verbs drives the tense, perfect and progressive questions (G4.1a/b/d)
export type Verb = { subj: string; pl: boolean; base: string; s3: string; past: string; ing: string; pp: string; rest: string };
export const VERBS_MORE: (L & Verb)[] = [
	{ subj: 'Mia', pl: false, base: 'paint', s3: 'paints', past: 'painted', ing: 'painting', pp: 'painted', rest: 'a picture of the sea', lv: 0 },
	{ subj: 'The puppies', pl: true, base: 'chase', s3: 'chases', past: 'chased', ing: 'chasing', pp: 'chased', rest: 'their tails', lv: 0 },
	{ subj: 'Grandad', pl: false, base: 'grow', s3: 'grows', past: 'grew', ing: 'growing', pp: 'grown', rest: 'huge tomatoes', lv: 1 },
	{ subj: 'The pupils', pl: true, base: 'draw', s3: 'draws', past: 'drew', ing: 'drawing', pp: 'drawn', rest: 'maps of the island', lv: 1 },
	{ subj: 'Our teacher', pl: false, base: 'teach', s3: 'teaches', past: 'taught', ing: 'teaching', pp: 'taught', rest: 'us about volcanoes', lv: 1 },
	{ subj: 'The divers', pl: true, base: 'find', s3: 'finds', past: 'found', ing: 'finding', pp: 'found', rest: 'an old shipwreck', lv: 1 },
	{ subj: 'Leo', pl: false, base: 'ride', s3: 'rides', past: 'rode', ing: 'riding', pp: 'ridden', rest: 'his scooter to school', lv: 1 },
	{ subj: 'The friends', pl: true, base: 'make', s3: 'makes', past: 'made', ing: 'making', pp: 'made', rest: 'a den in the garden', lv: 0 },
	{ subj: 'Zara', pl: false, base: 'speak', s3: 'speaks', past: 'spoke', ing: 'speaking', pp: 'spoken', rest: 'to the head teacher', lv: 2 },
	{ subj: 'The chefs', pl: true, base: 'bake', s3: 'bakes', past: 'baked', ing: 'baking', pp: 'baked', rest: 'fresh bread', lv: 0 },
	{ subj: 'My cousin', pl: false, base: 'throw', s3: 'throws', past: 'threw', ing: 'throwing', pp: 'thrown', rest: 'the ball over the fence', lv: 2 },
	{ subj: 'The explorers', pl: true, base: 'climb', s3: 'climbs', past: 'climbed', ing: 'climbing', pp: 'climbed', rest: 'the mountain', lv: 0 },
	{ subj: 'Raj', pl: false, base: 'drink', s3: 'drinks', past: 'drank', ing: 'drinking', pp: 'drunk', rest: 'a glass of milk', lv: 2 },
	{ subj: 'The dragons', pl: true, base: 'fly', s3: 'flies', past: 'flew', ing: 'flying', pp: 'flown', rest: 'over the castle', lv: 2 },
	{ subj: 'Isla', pl: false, base: 'sing', s3: 'sings', past: 'sang', ing: 'singing', pp: 'sung', rest: 'in the school choir', lv: 1 },
	{ subj: 'The scientists', pl: true, base: 'test', s3: 'tests', past: 'tested', ing: 'testing', pp: 'tested', rest: 'the new robot', lv: 0 },
	{ subj: 'Dad', pl: false, base: 'mend', s3: 'mends', past: 'mended', ing: 'mending', pp: 'mended', rest: 'the broken chair', lv: 0 },
	{ subj: 'The ducks', pl: true, base: 'swim', s3: 'swims', past: 'swam', ing: 'swimming', pp: 'swum', rest: 'across the pond', lv: 2 },
	{ subj: 'The knights', pl: true, base: 'ride', s3: 'rides', past: 'rode', ing: 'riding', pp: 'ridden', rest: 'into battle', lv: 2 },
	{ subj: 'Freya', pl: false, base: 'take', s3: 'takes', past: 'took', ing: 'taking', pp: 'taken', rest: 'photos of the birds', lv: 1 },
	{ subj: 'The class', pl: false, base: 'write', s3: 'writes', past: 'wrote', ing: 'writing', pp: 'written', rest: 'a letter to the mayor', lv: 1 },
	{ subj: 'My sister', pl: false, base: 'break', s3: 'breaks', past: 'broke', ing: 'breaking', pp: 'broken', rest: 'the world record', lv: 2 },
	{ subj: 'They', pl: true, base: 'win', s3: 'wins', past: 'won', ing: 'winning', pp: 'won', rest: 'the quiz', lv: 1 },
	{ subj: 'The children', pl: true, base: 'eat', s3: 'eats', past: 'ate', ing: 'eating', pp: 'eaten', rest: 'a picnic in the park', lv: 0 }
];

/** irregular past tenses (G4.1a): "Yesterday, ___ ________ <rest>." */
export const IRREGULAR: (L & { verb: string; past: string; rest: string })[] = [
	{ verb: 'swim', past: 'swam', rest: 'in the sea', lv: 0 }, { verb: 'catch', past: 'caught', rest: 'a huge fish', lv: 1 },
	{ verb: 'bring', past: 'brought', rest: 'a hamster to school', lv: 1 }, { verb: 'teach', past: 'taught', rest: 'the class a new song', lv: 2 },
	{ verb: 'fly', past: 'flew', rest: 'a kite on the hill', lv: 0 }, { verb: 'choose', past: 'chose', rest: 'the blue paint', lv: 1 },
	{ verb: 'sing', past: 'sang', rest: 'a song in assembly', lv: 0 }, { verb: 'run', past: 'ran', rest: 'all the way to the park', lv: 0 },
	{ verb: 'write', past: 'wrote', rest: 'a letter to Father Christmas', lv: 1 }, { verb: 'think', past: 'thought', rest: 'about the puzzle', lv: 2 },
	{ verb: 'buy', past: 'bought', rest: 'some new trainers', lv: 1 }, { verb: 'eat', past: 'ate', rest: 'three pancakes', lv: 0 },
	{ verb: 'drink', past: 'drank', rest: 'a glass of lemonade', lv: 1 }, { verb: 'throw', past: 'threw', rest: 'a stick for the dog', lv: 1 },
	{ verb: 'draw', past: 'drew', rest: 'a picture of a dragon', lv: 1 }, { verb: 'grow', past: 'grew', rest: 'sunflowers in the garden', lv: 2 },
	{ verb: 'ride', past: 'rode', rest: 'a pony on the beach', lv: 1 }, { verb: 'speak', past: 'spoke', rest: 'to the head teacher', lv: 2 },
	{ verb: 'break', past: 'broke', rest: 'the school record', lv: 2 }, { verb: 'wake', past: 'woke', rest: 'up very early', lv: 2 },
	{ verb: 'sleep', past: 'slept', rest: 'in a tent', lv: 1 }, { verb: 'build', past: 'built', rest: 'a sandcastle', lv: 0 },
	{ verb: 'find', past: 'found', rest: 'a shiny shell', lv: 0 }, { verb: 'keep', past: 'kept', rest: 'a diary of the trip', lv: 2 },
	{ verb: 'hold', past: 'held', rest: 'the baby rabbit', lv: 2 }, { verb: 'freeze', past: 'froze', rest: 'some fruit for later', lv: 2 },
	{ verb: 'dig', past: 'dug', rest: 'a hole in the sand', lv: 1 }, { verb: 'sit', past: 'sat', rest: 'next to the window', lv: 0 }
];
export const PAST_WHEN = ['Yesterday', 'Last week', 'This morning', 'On Saturday', 'Last summer', 'Two days ago'];
export const PAST_WHO = ['Ben', 'Amy', 'we', 'the children', 'my brother', 'Priya'];

/** present perfect (G4.1b): "<who> ________ <rest>." with has/have + participle */
export const PERFECT: (L & { verb: string; pp: string; rest: string })[] = [
	{ verb: 'lose', pp: 'lost', rest: 'the football boots again', lv: 1 }, { verb: 'finish', pp: 'finished', rest: 'the science project', lv: 0 },
	{ verb: 'see', pp: 'seen', rest: 'the film three times', lv: 1 }, { verb: 'grow', pp: 'grown', rest: 'taller than the fence', lv: 2 },
	{ verb: 'visit', pp: 'visited', rest: 'the castle twice', lv: 0 }, { verb: 'write', pp: 'written', rest: 'a brilliant story', lv: 2 },
	{ verb: 'eat', pp: 'eaten', rest: 'all the biscuits', lv: 1 }, { verb: 'break', pp: 'broken', rest: 'the window', lv: 2 },
	{ verb: 'learn', pp: 'learnt', rest: 'the times tables', lv: 0 }, { verb: 'find', pp: 'found', rest: 'the missing key', lv: 1 },
	{ verb: 'draw', pp: 'drawn', rest: 'a map of the island', lv: 2 }, { verb: 'paint', pp: 'painted', rest: 'the fence', lv: 0 }
];
export const PERFECT_WHO: { s: string; pl: boolean }[] = [
	{ s: 'Tom', pl: false }, { s: 'We', pl: true }, { s: 'Priya', pl: false }, { s: 'The twins', pl: true }, { s: 'Our class', pl: false }, { s: 'They', pl: true }
];

/** subjunctive (G4.3) */
export const IF_WERE: (L & { cond: string; then: string; who?: string[] })[] = [
	{ cond: 'you', then: 'I would say sorry', who: ['I'], lv: 1 },
	{ cond: 'a bird', then: '{s} would fly over the mountains', lv: 1 },
	{ cond: 'taller', then: '{s} could reach the top shelf', lv: 1 },
	{ cond: 'the ruler of the country', then: '{s} would ban homework', lv: 2 },
	{ cond: 'warmer', then: 'we would swim in the sea', who: ['it'], lv: 2 },
	{ cond: 'invisible', then: '{s} would sneak into the kitchen', lv: 1 },
	{ cond: 'braver', then: '{s} would try the zip wire', lv: 2 },
	{ cond: 'a millionaire', then: '{s} would buy a rocket', lv: 2 },
	{ cond: 'a dragon', then: '{s} would guard a mountain of gold', lv: 1 },
	{ cond: 'sunny', then: 'we could have a picnic', who: ['it'], lv: 2 },
	{ cond: 'a superhero', then: '{s} would rescue stranded kittens', lv: 1 }
];
export const THAT_BASE: (L & { lead: string; who: string; base: string; s3: string; past: string; ing: string; rest: string })[] = [
	{ lead: 'The head teacher insists that', who: 'every pupil', base: 'wear', s3: 'wears', past: 'wore', ing: 'wearing', rest: 'a sun hat', lv: 2 },
	{ lead: 'The coach demands that', who: 'the team', base: 'arrive', s3: 'arrives', past: 'arrived', ing: 'arriving', rest: 'on time', lv: 2 },
	{ lead: 'It is essential that', who: 'everyone', base: 'bring', s3: 'brings', past: 'brought', ing: 'bringing', rest: 'a packed lunch', lv: 2 },
	{ lead: 'The doctor recommended that', who: 'Leo', base: 'rest', s3: 'rests', past: 'rested', ing: 'resting', rest: 'for a week', lv: 2 },
	{ lead: 'The rules require that', who: 'each player', base: 'shake', s3: 'shakes', past: 'shook', ing: 'shaking', rest: 'hands after the match', lv: 2 },
	{ lead: 'Mum suggested that', who: 'Ava', base: 'tidy', s3: 'tidies', past: 'tidied', ing: 'tidying', rest: 'the bedroom', lv: 2 },
	{ lead: 'The judge asked that', who: 'the winner', base: 'stand', s3: 'stands', past: 'stood', ing: 'standing', rest: 'on the stage', lv: 2 },
	{ lead: 'The teacher insisted that', who: 'Sam', base: 'apologise', s3: 'apologises', past: 'apologised', ing: 'apologising', rest: 'to his friend', lv: 2 },
	{ lead: 'It is important that', who: 'the dog', base: 'be', s3: 'is', past: 'was', ing: 'being', rest: 'fed every day', lv: 2 },
	{ lead: 'The captain ordered that', who: 'the crew', base: 'lower', s3: 'lowers', past: 'lowered', ing: 'lowering', rest: 'the sails', lv: 2 },
	{ lead: 'The librarian requests that', who: 'every visitor', base: 'speak', s3: 'speaks', past: 'spoke', ing: 'speaking', rest: 'quietly', lv: 2 },
	{ lead: 'It is vital that', who: 'the gate', base: 'be', s3: 'is', past: 'was', ing: 'being', rest: 'kept shut', lv: 2 }
];

/** active / passive (G4.4): agent verb object */
export const VOICE_MORE: (L & { agent: string; name?: boolean; past: string; pp: string; obj: string; objPl: boolean })[] = [
	{ agent: 'the cat', past: 'chased', pp: 'chased', obj: 'the mouse', objPl: false, lv: 0 },
	{ agent: 'the wind', past: 'blew', pp: 'blown', obj: 'the leaves', objPl: true, lv: 1 },
	{ agent: 'the chef', past: 'cooked', pp: 'cooked', obj: 'a delicious meal', objPl: false, lv: 0 },
	{ agent: 'the pupils', past: 'planted', pp: 'planted', obj: 'the trees', objPl: true, lv: 0 },
	{ agent: 'the volcano', past: 'destroyed', pp: 'destroyed', obj: 'the village', objPl: false, lv: 1 },
	{ agent: 'the teacher', past: 'marked', pp: 'marked', obj: 'the tests', objPl: true, lv: 0 },
	{ agent: 'Grandma', name: true, past: 'knitted', pp: 'knitted', obj: 'the scarf', objPl: false, lv: 1 },
	{ agent: 'the goalkeeper', past: 'saved', pp: 'saved', obj: 'the penalty', objPl: false, lv: 1 },
	{ agent: 'the builders', past: 'built', pp: 'built', obj: 'the bridge', objPl: false, lv: 1 },
	{ agent: 'the robot', past: 'cleaned', pp: 'cleaned', obj: 'the floors', objPl: true, lv: 0 },
	{ agent: 'a lion', past: 'chased', pp: 'chased', obj: 'the zebras', objPl: true, lv: 1 },
	{ agent: 'the storm', past: 'damaged', pp: 'damaged', obj: 'the roof', objPl: false, lv: 1 },
	{ agent: 'Mr Patel', name: true, past: 'repaired', pp: 'repaired', obj: 'the bikes', objPl: true, lv: 2 },
	{ agent: 'the children', past: 'decorated', pp: 'decorated', obj: 'the hall', objPl: false, lv: 0 },
	{ agent: 'the police', past: 'caught', pp: 'caught', obj: 'the thieves', objPl: true, lv: 2 },
	{ agent: 'the bees', past: 'made', pp: 'made', obj: 'the honey', objPl: false, lv: 1 },
	{ agent: 'the queen', past: 'opened', pp: 'opened', obj: 'the new hospital', objPl: false, lv: 2 },
	{ agent: 'the dog', past: 'ate', pp: 'eaten', obj: 'the sausages', objPl: true, lv: 2 },
	{ agent: 'the scientists', past: 'discovered', pp: 'discovered', obj: 'a new planet', objPl: false, lv: 2 },
	{ agent: 'a huge crowd', past: 'watched', pp: 'watched', obj: 'the match', objPl: false, lv: 1 },
	{ agent: 'the farmer', past: 'sold', pp: 'sold', obj: 'the eggs', objPl: true, lv: 1 },
	{ agent: 'Zara', name: true, past: 'wrote', pp: 'written', obj: 'the poem', objPl: false, lv: 2 },
	{ agent: 'the pirates', past: 'stole', pp: 'stolen', obj: 'the treasure', objPl: false, lv: 2 },
	{ agent: 'the waves', past: 'flattened', pp: 'flattened', obj: 'the sandcastle', objPl: false, lv: 1 }
];

// capital letters (G5.1): everything lower case; [bracketed] words need capitals
export const CAP_FRAMES = [
	'[on] {day}, {person} took us to {place}.', '[in] {month}, we went to {place} with {person}.', '[last] {day}, {person} visited {place}.',
	'[my] cousin {name} lives in {place}.', '[every] {day}, {name} goes swimming.', '[next] {month}, {person} is flying to {place}.'
];
export const CAP_DAYS = ['[monday]', '[tuesday]', '[wednesday]', '[thursday]', '[friday]', '[saturday]', '[sunday]'];
export const CAP_MONTHS = ['[january]', '[february]', '[march]', '[april]', '[june]', '[july]', '[september]', '[october]', '[november]', '[december]'];
export const CAP_PEOPLE = ['[mrs] [patel]', '[mr] [lee]', '[aunt] [rosa]', '[uncle] [tom]', '[miss] [jones]'];
export const CAP_NAMES = ['[sophie]', '[oliver]', '[amir]', '[ruby]', '[jack]', '[isla]'];
export const CAP_PLACES = ['[london]', '[cardiff]', '[edinburgh]', '[belfast]', '[york]', '[paris]', '[wales]', '[scotland]', '[cornwall]', '[liverpool]'];

// commas in lists (G5.5): lead + items (+ tail)
export const LIST_FRAMES: { lead: string; tail?: string; items: string[] }[] = [
	{ lead: 'We packed', tail: 'for the picnic', items: ['sandwiches', 'crisps', 'apples', 'juice', 'grapes', 'cheese'] },
	{ lead: 'The recipe needs', items: ['flour', 'sugar', 'eggs', 'butter', 'milk', 'a pinch of salt'] },
	{ lead: 'At the zoo we saw', items: ['lions', 'giraffes', 'penguins', 'zebras', 'a sleepy sloth', 'two otters'] },
	{ lead: 'My pencil case holds', items: ['a ruler', 'a rubber', 'a sharpener', 'a glue stick', 'two pens'] },
	{ lead: 'For the trip you will need', items: ['a coat', 'a packed lunch', 'a notebook', 'a pencil', 'a water bottle'] },
	{ lead: 'Our garden has', items: ['roses', 'tulips', 'a pond', 'a shed', 'an apple tree'] },
	{ lead: 'The superheroes were', items: ['brave', 'strong', 'clever', 'kind', 'fast'] },
	{ lead: 'In the rock pool we found', items: ['crabs', 'shrimps', 'a starfish', 'some seaweed', 'a tiny fish'] }
];

// pair of commas / brackets (G5.6a, G5.9): subject + extra information + the rest
export const PARENTHESIS: { subj: string; extra: string[]; rest: string[] }[] = [
	{ subj: 'Jenna', extra: ['a very gifted singer', 'my best friend', 'the youngest in our class'], rest: ['won the talent competition', 'sang a solo in assembly'] },
	{ subj: 'Mr Lee', extra: ['our football coach', 'the tallest teacher in school'], rest: ['gave us all medals', 'blew the whistle loudly'] },
	{ subj: 'Our dog', extra: ['who is twelve years old', 'a scruffy terrier'], rest: ['still loves chasing balls', 'snores in front of the fire'] },
	{ subj: 'The castle', extra: ['which was built in 1280', 'the oldest building in town'], rest: ['is now a museum', 'attracts many visitors'] },
	{ subj: 'Mount Everest', extra: ['the highest mountain in the world'], rest: ['is in the Himalayas', 'is covered in snow'] },
	{ subj: 'Grandma', extra: ['who loves gardening', 'a brilliant cook'], rest: ['grew enormous pumpkins', 'baked us a huge cake'] },
	{ subj: 'The blue whale', extra: ['the largest animal on Earth'], rest: ['eats tiny shrimp', 'can live for ninety years'] },
	{ subj: 'Max', extra: ['our class hamster', 'who is very greedy'], rest: ['escaped from his cage', 'ate all the sunflower seeds'] },
	{ subj: 'London', extra: ['the capital of England'], rest: ['has many famous museums', 'is on the River Thames'] },
	{ subj: 'Ms Shah', extra: ['the head teacher', 'who used to be a pilot'], rest: ['led the assembly', 'told us an amazing story'] }
];

// comma after a fronted adverbial (G5.6b): adverbials and clauses that fit together
export const FRONT_COMMA: { adv: string[]; clause: string[] }[] = [
	{ adv: ['Every morning', 'On Saturdays', 'After school', 'Before breakfast', 'Once a week'], clause: ['Dad takes the dog for a walk', 'my brother feeds the rabbits', 'we practise our spellings', 'Grandma waters the plants', 'Leo cycles to the park'] },
	{ adv: ['After the storm', 'Last summer', 'Yesterday afternoon', 'During the night', 'Without warning', 'A few minutes later'], clause: ['the river burst its banks', 'a fox crept into the garden', 'the lights went out', 'we heard a strange noise', 'the old tree fell down'] }
];

// inverted commas (G5.7): the speech already has its own punctuation; quotes are inserted
export const SPEECH_PARTS: { said: string[]; speech: string[] }[] = [
	{ speech: ['Can we go to the park?', 'Is it time to go home yet?', 'Where did you hide the treasure?', 'Have you seen my hamster?', 'Who wants some cake?'], said: ['asked Ruby', 'asked Leo', 'asked the teacher', 'asked Grandad'] },
	{ speech: ['Watch out for the jellyfish!', 'Look at that enormous wave!', 'Run for your lives!', 'We won the cup!', 'The dragon is awake!'], said: ['shouted Sam', 'gasped Ella', 'yelled the lifeguard', 'cried Priya'] },
	{ speech: ['We need more sandcastles,', 'The cake is ready,', 'I think it will rain,', 'This is the best day ever,', 'Please be quiet,'], said: ['said Grandad', 'whispered Priya', 'announced the captain', 'explained Mum'] }
];

// contractions (G5.8)
export const CONTRACT_MORE: (L & { full: string; short: string; s: string })[] = [
	{ full: 'I am', short: 'I’m', s: 'I am going to the party.', lv: 0 }, { full: 'you are', short: 'you’re', s: 'You are my best friend.', lv: 0 },
	{ full: 'she is', short: 'she’s', s: 'She is learning the violin.', lv: 0 }, { full: 'he will', short: 'he’ll', s: 'He will be late for school.', lv: 1 },
	{ full: 'they are', short: 'they’re', s: 'They are playing football.', lv: 1 }, { full: 'we have', short: 'we’ve', s: 'We have finished our project.', lv: 1 },
	{ full: 'is not', short: 'isn’t', s: 'The shop is not open yet.', lv: 0 }, { full: 'are not', short: 'aren’t', s: 'The puppies are not asleep.', lv: 1 },
	{ full: 'did not', short: 'didn’t', s: 'I did not see the rainbow.', lv: 0 }, { full: 'cannot', short: 'can’t', s: 'Penguins cannot fly.', lv: 1 },
	{ full: 'would not', short: 'wouldn’t', s: 'The door would not open.', lv: 1 }, { full: 'have not', short: 'haven’t', s: 'We have not had lunch yet.', lv: 1 },
	{ full: 'she will', short: 'she’ll', s: 'She will love the present.', lv: 1 }, { full: 'I would', short: 'I’d', s: 'I would like a drink, please.', lv: 2 },
	{ full: 'there is', short: 'there’s', s: 'There is a spider in the bath!', lv: 1 }, { full: 'let us', short: 'let’s', s: 'Let us go to the beach.', lv: 2 },
	{ full: 'was not', short: 'wasn’t', s: 'It was not my fault.', lv: 0 }, { full: 'they will', short: 'they’ll', s: 'They will arrive soon.', lv: 1 },
	{ full: 'I have', short: 'I’ve', s: 'I have lost my glove.', lv: 1 }, { full: 'what is', short: 'what’s', s: 'What is that noise?', lv: 2 },
	{ full: 'has not', short: 'hasn’t', s: 'The bus has not come yet.', lv: 1 }, { full: 'we will', short: 'we’ll', s: 'We will see you tomorrow.', lv: 0 },
	{ full: 'you will', short: 'you’ll', s: 'You will need a coat.', lv: 0 }
];
export const APOS_RIGHT: (L & { s: string })[] = [
	{ s: 'The dog’s bowl was empty.', lv: 0 }, { s: 'The children’s coats were soaking wet.', lv: 2 }, { s: 'It’s time for the girls’ football match.', lv: 2 },
	{ s: 'Jack’s rabbit has a fluffy tail.', lv: 1 }, { s: 'The teacher’s desk was covered in books.', lv: 0 }, { s: 'We’re going to Grandma’s house.', lv: 1 },
	{ s: 'The boys’ changing room was messy.', lv: 2 }, { s: 'Mia’s kite got stuck in a tree.', lv: 0 }, { s: 'The cat licked its paws.', lv: 2 },
	{ s: 'The women’s race starts at noon.', lv: 2 }, { s: 'I can’t find Leo’s scarf.', lv: 1 }
];
export const APOS_WRONG = [
	'The dog’s were barking loudly.', 'The dogs bowl’ was empty.', 'The dogs’ is very noisy.', 'The childrens’ coats were soaking wet.', 'The children’s were soaking wet.',
	'Its time for the girl’s’ football match.', 'Jacks’ rabbit has a fluffy tail.', 'The cat licked it’s paws.', 'We’re going to Grandmas’ house.',
	'The teachers desk’ was messy.', 'Mias kite’s got stuck in a tree.', 'I ca’nt find Leo’s scarf.', 'The banana’s are yellow.', 'Leos’ scarf was red.'
];

// colons (G5.10)
export const COLON_LISTS: { lead: string; items: string[] }[] = [
	{ lead: 'The school offered three clubs', items: ['art', 'drama', 'chess', 'football', 'cooking'] },
	{ lead: 'Our pizza had three toppings', items: ['cheese', 'mushrooms', 'peppers', 'olives', 'ham'] },
	{ lead: 'The zoo has three new animals', items: ['a tiger', 'a sloth', 'a penguin', 'two meerkats', 'a giraffe'] },
	{ lead: 'I packed three things', items: ['a torch', 'a map', 'a compass', 'a blanket', 'some snacks'] },
	{ lead: 'We need three colours', items: ['red', 'yellow', 'blue', 'green', 'orange'] }
];
export const COLON_EXPLAIN: (L & { s: string })[] = [
	{ s: 'The weather was terrible{:} it rained all week.', lv: 1 }, { s: 'There was only one thing left to do{:} run!', lv: 2 },
	{ s: 'Leo was thrilled{:} he had won the race.', lv: 1 }, { s: 'The garden was a mess{:} the storm had flattened everything.', lv: 2 },
	{ s: 'We had a problem{:} the bridge was closed.', lv: 1 }, { s: 'I know why the cake sank{:} we forgot the eggs.', lv: 2 },
	{ s: 'Ava made a decision{:} she would learn the drums.', lv: 1 }, { s: 'The answer was simple{:} we needed a bigger boat.', lv: 2 }
];

/** two closely linked main clauses (G5.11 semi-colons, G5.12 dashes): <first> | <second> */
export const CLAUSE_PAIRS: (L & { a: string; b: string })[] = [
	{ a: 'The sun was setting', b: 'the beach was almost empty', lv: 0 }, { a: 'There are Roman ruins near our village', b: 'they are nearly 2,000 years old', lv: 1 },
	{ a: 'My sister loves team sports', b: 'I prefer swimming', lv: 1 }, { a: 'The match was cancelled', b: 'the pitch was flooded', lv: 0 },
	{ a: 'We opened the box', b: 'it was empty', lv: 0 }, { a: 'African elephants are the largest land animals', b: 'they can weigh over six tonnes', lv: 2 },
	{ a: 'The film was brilliant', b: 'everyone cheered at the end', lv: 0 }, { a: 'Leo loves maths', b: 'his brother prefers art', lv: 1 },
	{ a: 'The snow fell all night', b: 'by morning the town was white', lv: 2 }, { a: 'It was the final question', b: 'the whole class held its breath', lv: 2 },
	{ a: 'The puppy was exhausted', b: 'it fell asleep on my feet', lv: 0 }, { a: 'Some birds fly south for the winter', b: 'others stay here all year', lv: 2 },
	{ a: 'Our team trained hard', b: 'we won every match', lv: 1 }, { a: 'The volcano rumbled', b: 'smoke poured from the top', lv: 1 },
	{ a: 'Dad burnt the toast', b: 'the smoke alarm went off', lv: 0 }, { a: 'The museum opens at nine', b: 'we should arrive early', lv: 1 },
	{ a: 'Penguins cannot fly', b: 'they are excellent swimmers', lv: 1 }, { a: 'The storm grew stronger', b: 'the ships stayed in the harbour', lv: 2 },
	{ a: 'I forgot my umbrella', b: 'I got soaked on the way home', lv: 0 }, { a: 'The cake looked perfect', b: 'it tasted even better', lv: 1 },
	{ a: 'Our cat is very lazy', b: 'she sleeps for most of the day', lv: 0 }, { a: 'The river was too deep', b: 'we had to find a bridge', lv: 1 },
	{ a: 'Mia practised every day', b: 'she became a brilliant pianist', lv: 2 }, { a: 'The lights went out', b: 'everyone screamed', lv: 0 },
	{ a: 'The tide was coming in', b: 'we moved our towels', lv: 1 }, { a: 'Spiders are not insects', b: 'they have eight legs', lv: 2 },
	{ a: 'The bus was late', b: 'we missed the start of the show', lv: 1 }, { a: 'The dragon woke up', b: 'the knights ran for their lives', lv: 0 },
	{ a: 'The bakery sells delicious bread', b: 'there is always a queue', lv: 2 }, { a: 'The library was silent', b: 'nobody dared to speak', lv: 2 },
	{ a: 'The kitten was tiny', b: 'it fitted in my hand', lv: 0 }, { a: 'The road was icy', b: 'the cars drove very slowly', lv: 1 },
	{ a: 'Grandad loves crosswords', b: 'he does one every morning', lv: 0 }, { a: 'The concert was sold out', b: 'we watched it online instead', lv: 1 },
	{ a: 'The castle was enormous', b: 'it had over a hundred rooms', lv: 1 }, { a: 'My brother hates mushrooms', b: 'I love them', lv: 0 },
	{ a: 'The wind howled all night', b: 'nobody got much sleep', lv: 1 }, { a: 'The hedgehog curled into a ball', b: 'its spikes kept it safe', lv: 2 },
	{ a: 'The test was tricky', b: 'most of the class finished it', lv: 2 }, { a: 'The ice cream was melting', b: 'we ate it as fast as we could', lv: 0 },
	{ a: 'Owls hunt at night', b: 'they sleep during the day', lv: 1 }, { a: 'The waves were huge', b: 'the surfers were thrilled', lv: 2 },
	{ a: 'Our car broke down', b: 'we had to walk home', lv: 0 }, { a: 'The fair arrived in town', b: 'everyone wanted a ride on the big wheel', lv: 2 },
	{ a: 'The lake had frozen', b: 'the ducks skated across it', lv: 2 }, { a: 'The baby was hungry', b: 'she cried until her bottle arrived', lv: 1 }
];

/** hyphens (G5.13): one hyphenated compound per sentence; wrong versions move the hyphen */
export const HYPHEN_RIGHT: (L & { s: string })[] = [
	{ s: 'The man-eating shark swam past the boat.', lv: 1 }, { s: 'My brother is a well-known footballer.', lv: 1 }, { s: 'We need to re-cover the old sofa.', lv: 2 },
	{ s: 'Our class has twenty-four pupils.', lv: 0 }, { s: 'The ice-cold lemonade was refreshing.', lv: 0 }, { s: 'A long-haired cat sat on the wall.', lv: 1 },
	{ s: 'It was a fast-moving river.', lv: 1 }, { s: 'Grandad told a hair-raising story.', lv: 2 }, { s: 'We stayed in a three-bedroom cottage.', lv: 1 },
	{ s: 'The kind-hearted girl shared her sweets.', lv: 1 }, { s: 'My aunt has a part-time job.', lv: 0 }, { s: 'Zara scored a last-minute goal.', lv: 1 },
	{ s: 'The baby has a sugar-free snack.', lv: 0 }, { s: 'The old-fashioned clock chimed loudly.', lv: 2 }, { s: 'A thirty-minute walk took us to the beach.', lv: 2 }
];

// vocabulary (G6.x)
export const SYN_CIRCLE_MORE: (L & { s: string; kind: 'synonyms' | 'antonyms' })[] = [
	{ s: 'The [tiny] mouse lived under a [minuscule] door.', kind: 'synonyms', lv: 2 },
	{ s: 'The [noisy] classroom suddenly became [silent].', kind: 'antonyms', lv: 0 },
	{ s: 'The [hot] soup cooled down in the [freezing] air.', kind: 'antonyms', lv: 1 },
	{ s: 'The [angry] giant was [furious] that his gold had gone.', kind: 'synonyms', lv: 1 },
	{ s: 'Some questions were [easy], but others were [difficult].', kind: 'antonyms', lv: 0 },
	{ s: 'We were [exhausted] after the walk and the dog was [tired] too.', kind: 'synonyms', lv: 1 },
	{ s: 'The [wealthy] king gave coins to the [poor] villagers.', kind: 'antonyms', lv: 1 },
	{ s: 'The path was [rough] at the start but [smooth] by the river.', kind: 'antonyms', lv: 2 },
	{ s: 'The [ancient] statue stood in an [old] temple.', kind: 'synonyms', lv: 2 },
	{ s: 'Leo felt [nervous] before the show and [anxious] when it began.', kind: 'synonyms', lv: 2 }
];
export const SYNONYMS: (L & { w: string; syn: string[]; ant: string[]; other: string[] })[] = [
	{ w: 'brave', syn: ['courageous', 'bold'], ant: ['cowardly', 'timid'], other: ['careful', 'lonely', 'hungry'], lv: 1 },
	{ w: 'begin', syn: ['start', 'commence'], ant: ['finish', 'end'], other: ['try', 'wait', 'laugh'], lv: 0 },
	{ w: 'tiny', syn: ['minute', 'small'], ant: ['massive', 'enormous'], other: ['slow', 'shiny', 'wet'], lv: 1 },
	{ w: 'happy', syn: ['cheerful', 'joyful'], ant: ['miserable', 'sad'], other: ['hungry', 'early', 'loud'], lv: 0 },
	{ w: 'difficult', syn: ['hard', 'tricky'], ant: ['easy', 'simple'], other: ['heavy', 'early', 'tall'], lv: 0 },
	{ w: 'quick', syn: ['fast', 'rapid'], ant: ['slow', 'sluggish'], other: ['green', 'tidy', 'cold'], lv: 0 },
	{ w: 'shout', syn: ['yell', 'bellow'], ant: ['whisper', 'murmur'], other: ['jump', 'eat', 'sleep'], lv: 1 },
	{ w: 'angry', syn: ['furious', 'cross'], ant: ['calm', 'content'], other: ['tired', 'tall', 'wet'], lv: 1 },
	{ w: 'wet', syn: ['damp', 'soaking'], ant: ['dry', 'parched'], other: ['bright', 'sharp', 'loud'], lv: 1 },
	{ w: 'noisy', syn: ['loud', 'rowdy'], ant: ['quiet', 'silent'], other: ['sleepy', 'tidy', 'round'], lv: 0 },
	{ w: 'huge', syn: ['enormous', 'gigantic'], ant: ['tiny', 'minuscule'], other: ['purple', 'bumpy', 'early'], lv: 0 },
	{ w: 'rich', syn: ['wealthy', 'well-off'], ant: ['poor', 'penniless'], other: ['kind', 'tall', 'fast'], lv: 1 },
	{ w: 'hot', syn: ['boiling', 'scorching'], ant: ['cold', 'freezing'], other: ['noisy', 'sharp', 'round'], lv: 0 },
	{ w: 'clever', syn: ['intelligent', 'bright'], ant: ['foolish', 'silly'], other: ['tall', 'sleepy', 'rough'], lv: 1 },
	{ w: 'shy', syn: ['timid', 'bashful'], ant: ['confident', 'outgoing'], other: ['tidy', 'purple', 'early'], lv: 2 },
	{ w: 'old', syn: ['elderly', 'aged'], ant: ['young', 'youthful'], other: ['purple', 'soft', 'salty'], lv: 1 },
	{ w: 'dirty', syn: ['filthy', 'grubby'], ant: ['clean', 'spotless'], other: ['early', 'round', 'quiet'], lv: 1 },
	{ w: 'friendly', syn: ['welcoming', 'amiable'], ant: ['hostile', 'unfriendly'], other: ['tall', 'fast', 'rich'], lv: 2 },
	{ w: 'dark', syn: ['gloomy', 'dim'], ant: ['bright', 'light'], other: ['quiet', 'cold', 'heavy'], lv: 1 },
	{ w: 'strong', syn: ['powerful', 'mighty'], ant: ['weak', 'feeble'], other: ['tall', 'quick', 'kind'], lv: 0 },
	{ w: 'polite', syn: ['courteous', 'well-mannered'], ant: ['rude', 'impolite'], other: ['quick', 'tidy', 'loud'], lv: 2 },
	{ w: 'calm', syn: ['peaceful', 'tranquil'], ant: ['stormy', 'agitated'], other: ['green', 'heavy', 'sharp'], lv: 2 },
	{ w: 'beautiful', syn: ['lovely', 'gorgeous'], ant: ['ugly', 'hideous'], other: ['tall', 'quiet', 'cold'], lv: 1 },
	{ w: 'full', syn: ['packed', 'crammed'], ant: ['empty', 'vacant'], other: ['round', 'early', 'green'], lv: 1 },
	{ w: 'boring', syn: ['dull', 'tedious'], ant: ['exciting', 'thrilling'], other: ['tall', 'wet', 'early'], lv: 2 },
	{ w: 'hungry', syn: ['starving', 'ravenous'], ant: ['full', 'satisfied'], other: ['tired', 'cold', 'quick'], lv: 2 },
	{ w: 'smooth', syn: ['silky', 'sleek'], ant: ['rough', 'bumpy'], other: ['quiet', 'hot', 'tall'], lv: 2 },
	{ w: 'ancient', syn: ['old', 'antique'], ant: ['modern', 'new'], other: ['huge', 'broken', 'noisy'], lv: 1 },
	{ w: 'generous', syn: ['giving', 'unselfish'], ant: ['mean', 'selfish'], other: ['rich', 'tall', 'quiet'], lv: 2 },
	{ w: 'whisper', syn: ['murmur', 'mutter'], ant: ['shout', 'yell'], other: ['walk', 'read', 'jump'], lv: 2 }
];
/** prefixes that make the opposite; the wrong ones don't make a real word with that root */
export const PREFIX_MORE: (L & { root: string; right: string; wrong: string[] })[] = [
	{ root: 'happy', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 0 }, { root: 'honest', right: 'dis', wrong: ['un', 'mis', 'im'], lv: 1 },
	{ root: 'polite', right: 'im', wrong: ['un', 'dis', 'mis'], lv: 1 }, { root: 'responsible', right: 'ir', wrong: ['un', 'dis', 'mis'], lv: 2 },
	{ root: 'visible', right: 'in', wrong: ['un', 'dis', 'mis'], lv: 1 }, { root: 'tidy', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 0 },
	{ root: 'obey', right: 'dis', wrong: ['un', 'mis', 'im'], lv: 1 }, { root: 'like', right: 'dis', wrong: ['mis', 'im', 'in'], lv: 0 },
	{ root: 'lock', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 0 }, { root: 'mature', right: 'im', wrong: ['un', 'dis', 'mis'], lv: 2 },
	{ root: 'able', right: 'un', wrong: ['mis', 'im', 'il'], lv: 1 }, { root: 'fair', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 0 },
	{ root: 'active', right: 'in', wrong: ['un', 'dis', 'mis'], lv: 1 }, { root: 'relevant', right: 'ir', wrong: ['un', 'dis', 'mis'], lv: 2 },
	{ root: 'logical', right: 'il', wrong: ['un', 'dis', 'mis'], lv: 2 }, { root: 'perfect', right: 'im', wrong: ['un', 'dis', 'mis'], lv: 1 },
	{ root: 'pack', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 0 }, { root: 'connect', right: 'dis', wrong: ['un', 'mis', 'im'], lv: 1 },
	{ root: 'complete', right: 'in', wrong: ['un', 'dis', 'mis'], lv: 1 }, { root: 'usual', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 0 },
	{ root: 'loyal', right: 'dis', wrong: ['un', 'mis', 'im'], lv: 2 }, { root: 'known', right: 'un', wrong: ['dis', 'mis', 'im'], lv: 1 }
];
export const SUFFIX_MORE: (L & { w: string; to: string; frame: string; ok: string[] })[] = [
	{ w: 'beauty', to: 'an adjective', frame: 'The garden looked ________ in spring.', ok: ['beautiful'], lv: 1 },
	{ w: 'sad', to: 'a noun', frame: 'There was ________ in her voice.', ok: ['sadness'], lv: 1 },
	{ w: 'move', to: 'a noun', frame: 'The cat watched every ________ of the mouse.', ok: ['movement'], lv: 1 },
	{ w: 'slow', to: 'an adverb', frame: 'The tortoise walked ________ across the lawn.', ok: ['slowly'], lv: 0 },
	{ w: 'fame', to: 'an adjective', frame: 'One day she will be a ________ singer.', ok: ['famous'], lv: 1 },
	{ w: 'dark', to: 'a noun', frame: 'The torch shone through the ________.', ok: ['darkness'], lv: 1 },
	{ w: 'wonder', to: 'an adjective', frame: 'We had a ________ time at the fair.', ok: ['wonderful'], lv: 0 },
	{ w: 'happy', to: 'a noun', frame: 'Their faces were full of ________.', ok: ['happiness'], lv: 2 },
	{ w: 'quiet', to: 'an adverb', frame: 'The children crept ________ past the sleeping dog.', ok: ['quietly'], lv: 0 },
	{ w: 'agree', to: 'a noun', frame: 'The two friends came to an ________.', ok: ['agreement'], lv: 2 },
	{ w: 'help', to: 'an adjective', frame: 'Thank you for being so ________.', ok: ['helpful'], lv: 0 },
	{ w: 'brave', to: 'an adverb', frame: 'The firefighter ________ climbed the ladder.', ok: ['bravely'], lv: 1 },
	{ w: 'child', to: 'a noun', frame: 'Grandma told us all about her ________.', ok: ['childhood'], lv: 2 },
	{ w: 'pain', to: 'an adjective', frame: 'The bee sting was very ________.', ok: ['painful'], lv: 1 },
	{ w: 'fit', to: 'a noun', frame: 'Running every day improves your ________.', ok: ['fitness'], lv: 2 },
	{ w: 'mystery', to: 'an adjective', frame: 'A ________ stranger knocked on the door.', ok: ['mysterious'], lv: 2 },
	{ w: 'excite', to: 'a noun', frame: 'We could hardly hide our ________.', ok: ['excitement'], lv: 2 },
	{ w: 'kind', to: 'an adverb', frame: 'The lady ________ helped us find the station.', ok: ['kindly'], lv: 1 },
	{ w: 'colour', to: 'an adjective', frame: 'The parrot had ________ feathers.', ok: ['colourful'], lv: 0 },
	{ w: 'lead', to: 'a noun', frame: 'The ________ of the team lifted the cup.', ok: ['leader'], lv: 1 },
	{ w: 'poison', to: 'an adjective', frame: 'Some mushrooms are ________.', ok: ['poisonous'], lv: 2 },
	{ w: 'careful', to: 'an adverb', frame: 'Carry the eggs ________.', ok: ['carefully'], lv: 1 }
];
export const FAMILY_MORE: (L & { w: string; right: string; wrong: string[] })[] = [
	{ w: 'play', right: 'playful', wrong: ['plate', 'plan', 'planet'], lv: 0 }, { w: 'happy', right: 'happiness', wrong: ['harp', 'hippo', 'hop'], lv: 0 },
	{ w: 'care', right: 'careful', wrong: ['car', 'card', 'cart'], lv: 0 }, { w: 'teach', right: 'teacher', wrong: ['tea', 'teeth', 'tease'], lv: 0 },
	{ w: 'light', right: 'lighthouse', wrong: ['lift', 'lime', 'line'], lv: 1 }, { w: 'music', right: 'musician', wrong: ['mushroom', 'museum', 'must'], lv: 1 },
	{ w: 'electric', right: 'electricity', wrong: ['elect', 'elegant', 'element'], lv: 2 }, { w: 'sun', right: 'sunny', wrong: ['sum', 'sung', 'sunk'], lv: 0 },
	{ w: 'grow', right: 'growth', wrong: ['grey', 'groan', 'grumble'], lv: 1 }, { w: 'breath', right: 'breathe', wrong: ['bread', 'break', 'breeze'], lv: 2 },
	{ w: 'bake', right: 'bakery', wrong: ['back', 'bale', 'bark'], lv: 0 }, { w: 'know', right: 'knowledge', wrong: ['knot', 'knee', 'now'], lv: 2 },
	{ w: 'strong', right: 'strength', wrong: ['string', 'strange', 'strap'], lv: 1 }, { w: 'deep', right: 'depth', wrong: ['deer', 'deck', 'den'], lv: 2 },
	{ w: 'wide', right: 'width', wrong: ['wild', 'wire', 'wind'], lv: 2 }, { w: 'sleep', right: 'sleepy', wrong: ['sleet', 'sleeve', 'slip'], lv: 0 },
	{ w: 'heal', right: 'health', wrong: ['heel', 'heap', 'heat'], lv: 2 }, { w: 'please', right: 'pleasure', wrong: ['plead', 'pleat', 'plenty'], lv: 2 },
	{ w: 'hero', right: 'heroic', wrong: ['her', 'herb', 'hen'], lv: 1 }, { w: 'invent', right: 'invention', wrong: ['invite', 'inside', 'invade'], lv: 1 },
	{ w: 'comfort', right: 'comfortable', wrong: ['comet', 'comic', 'common'], lv: 1 }, { w: 'photo', right: 'photograph', wrong: ['phone', 'phrase', 'phantom'], lv: 1 },
	{ w: 'magic', right: 'magician', wrong: ['magnet', 'maggot', 'magpie'], lv: 1 }, { w: 'appear', right: 'disappear', wrong: ['apple', 'apart', 'appeal'], lv: 2 },
	{ w: 'paint', right: 'painter', wrong: ['pain', 'pair', 'pane'], lv: 0 }
];
export const ROOTS_MORE: (L & { root: string; words: string[]; right: string })[] = [
	{ root: 'aqua', words: ['aquarium', 'aquatic', 'aqualung', 'aquaplane'], right: 'water', lv: 0 },
	{ root: 'graph', words: ['autograph', 'paragraph', 'photograph', 'graphic'], right: 'write', lv: 1 },
	{ root: 'tele', words: ['telescope', 'telephone', 'television', 'telepathy'], right: 'far', lv: 1 },
	{ root: 'bio', words: ['biology', 'biography', 'biodegradable', 'biome'], right: 'life', lv: 2 },
	{ root: 'micro', words: ['microscope', 'microphone', 'microchip', 'microwave'], right: 'small', lv: 1 },
	{ root: 'struct', words: ['structure', 'construct', 'destruction', 'instruct'], right: 'build', lv: 2 },
	{ root: 'port', words: ['transport', 'export', 'portable', 'import'], right: 'carry', lv: 2 },
	{ root: 'phon', words: ['telephone', 'microphone', 'phonics', 'symphony'], right: 'sound', lv: 2 },
	{ root: 'scope', words: ['telescope', 'microscope', 'periscope', 'kaleidoscope'], right: 'look at', lv: 2 },
	{ root: 'photo', words: ['photograph', 'photocopy', 'photosynthesis'], right: 'light', lv: 2 },
	{ root: 'auto', words: ['automatic', 'autograph', 'autobiography'], right: 'self', lv: 2 },
	{ root: 'aud', words: ['audience', 'audible', 'audio', 'auditorium'], right: 'hear', lv: 1 },
	{ root: 'vis', words: ['visible', 'vision', 'visitor', 'television'], right: 'see', lv: 1 },
	{ root: 'geo', words: ['geography', 'geology', 'geometry'], right: 'earth', lv: 2 },
	{ root: 'mono', words: ['monorail', 'monologue', 'monotone'], right: 'one', lv: 1 },
	{ root: 'tri', words: ['triangle', 'tricycle', 'triathlon', 'tripod'], right: 'three', lv: 0 },
	{ root: 'dict', words: ['dictionary', 'predict', 'dictate'], right: 'say', lv: 2 },
	{ root: 'therm', words: ['thermometer', 'thermal', 'thermos'], right: 'heat', lv: 2 }
];
export const ROOT_MEANINGS_MORE = ['water', 'write', 'far', 'life', 'small', 'build', 'carry', 'light', 'sound', 'see', 'self', 'hear', 'earth', 'one', 'three', 'say', 'heat', 'look at', 'run', 'eat'];

// Standard English (G7.1) and formality (G7.2)
export const STANDARD_RIGHT: (L & { s: string })[] = [
	{ s: 'We were late for school.', lv: 0 }, { s: 'I did my homework last night.', lv: 0 }, { s: 'There isn’t any milk left.', lv: 1 },
	{ s: 'Sam and I went to the cinema.', lv: 2 }, { s: 'Those books are mine.', lv: 1 }, { s: 'She has eaten her lunch.', lv: 1 },
	{ s: 'They were playing football.', lv: 0 }, { s: 'I saw the film yesterday.', lv: 0 }, { s: 'He doesn’t like broccoli.', lv: 1 },
	{ s: 'We haven’t got any homework.', lv: 1 }, { s: 'You were right all along.', lv: 0 }, { s: 'My brother and I went swimming.', lv: 2 },
	{ s: 'We should have brought a coat.', lv: 2 }
];
export const STANDARD_WRONG = [
	'We was late for school.', 'I done my homework last night.', 'There isn’t no milk left.', 'Me and Sam went to the cinema.', 'Them books are mine.',
	'She has ate her lunch.', 'They was playing football.', 'I seen the film yesterday.', 'He don’t like broccoli.', 'We haven’t got no homework.',
	'You was right all along.', 'Me and my brother went swimming.', 'I ain’t got any money.', 'She drawed a picture.', 'We should of brought a coat.'
];
export const FORMAL_RIGHT: (L & { s: string })[] = [
	{ s: 'Pupils are requested to arrive punctually.', lv: 1 }, { s: 'I would be grateful if you could reply soon.', lv: 1 },
	{ s: 'Visitors must not feed the animals.', lv: 0 }, { s: 'Should you require assistance, please ask a member of staff.', lv: 2 },
	{ s: 'We regret to inform you that the trip has been cancelled.', lv: 2 }, { s: 'Please ensure that all forms are returned by Friday.', lv: 1 },
	{ s: 'Children must be accompanied by an adult.', lv: 0 }, { s: 'The library will be closed for refurbishment.', lv: 1 },
	{ s: 'Applicants should submit their entries before noon.', lv: 2 }, { s: 'Mobile phones must be switched off during the performance.', lv: 1 },
	{ s: 'Thank you for your kind invitation.', lv: 0 }, { s: 'It is advisable to wear sensible footwear.', lv: 2 }
];
export const FORMAL_WRONG = [
	'Make sure you get here on time, guys!', 'Don’t be late, OK?', 'Try and turn up on time.', 'Get back to me soon, yeah?', 'Can you write back quick?',
	'Let me know ASAP!', 'Don’t give the animals any grub.', 'No feeding the animals, OK?', 'Stop chucking food at the animals!', 'If you need help, just shout.',
	'Need a hand? Grab someone!', 'Ask one of us if you’re stuck.', 'The trip’s off, sorry!', 'Hand your forms in by Friday, OK?', 'Kids need a grown-up with them.',
	'The library’s shut for a bit.', 'Get your entries in before twelve!', 'Phones off, everyone!', 'Cheers for inviting me!', 'Wear decent shoes, yeah?'
];

/** subject and object (G1.9): <subject> <verb> <object> <prep> <place> */
export const SUBJ_OBJ_MORE: (L & { subject: string; verb: string; object: string; prep: string; place: string })[] = [
	{ subject: 'My friend', verb: 'bought', object: 'a cake', prep: 'from', place: 'the bakery', lv: 0 },
	{ subject: 'The goalkeeper', verb: 'caught', object: 'the ball', prep: 'with', place: 'both hands', lv: 0 },
	{ subject: 'The dragon', verb: 'frightened', object: 'the villagers', prep: 'in', place: 'the valley', lv: 1 },
	{ subject: 'Mia', verb: 'painted', object: 'a rainbow', prep: 'on', place: 'the wall', lv: 0 },
	{ subject: 'The puppy', verb: 'chewed', object: 'a slipper', prep: 'under', place: 'the table', lv: 0 },
	{ subject: 'Our teacher', verb: 'read', object: 'a story', prep: 'in', place: 'the library', lv: 1 },
	{ subject: 'The chef', verb: 'chopped', object: 'the onions', prep: 'with', place: 'a sharp knife', lv: 1 },
	{ subject: 'Leo', verb: 'kicked', object: 'the ball', prep: 'over', place: 'the fence', lv: 0 },
	{ subject: 'The astronauts', verb: 'repaired', object: 'the satellite', prep: 'during', place: 'the mission', lv: 2 },
	{ subject: 'Grandma', verb: 'knitted', object: 'a scarf', prep: 'by', place: 'the fire', lv: 1 },
	{ subject: 'The farmer', verb: 'fed', object: 'the sheep', prep: 'in', place: 'the field', lv: 1 },
	{ subject: 'A seagull', verb: 'stole', object: 'some chips', prep: 'on', place: 'the pier', lv: 1 },
	{ subject: 'The children', verb: 'built', object: 'a snowman', prep: 'in', place: 'the garden', lv: 0 },
	{ subject: 'The knight', verb: 'rescued', object: 'the princess', prep: 'from', place: 'the tower', lv: 2 },
	{ subject: 'Zara', verb: 'won', object: 'the trophy', prep: 'at', place: 'the competition', lv: 2 }
];
export const SUBJ_OBJ_WHEN = ['', 'On Tuesday,', 'After school,', 'Last night,', 'Before lunch,'];

/** possessive pronouns (G1.5a) */
export const OWNERS: { who: string; pron: string }[] = [
	{ who: 'me', pron: 'mine' }, { who: 'you', pron: 'yours' }, { who: 'Ella', pron: 'hers' }, { who: 'Sam', pron: 'his' },
	{ who: 'Tom and Raj', pron: 'theirs' }, { who: 'my class and me', pron: 'ours' }
];
export const THINGS = ['kite', 'trophy', 'tent', 'umbrella', 'scooter', 'football', 'lunchbox', 'painting', 'skateboard', 'rocket model'];
export const POSS_FRAMES = ['The {thing} by the gate is [{pron}].', 'Is this muddy {thing} [{pron}]?', 'That shiny {thing} is [{pron}].', 'The {thing} on the table is definitely [{pron}].'];
export const POSS_PRONS = ['mine', 'yours', 'hers', 'his', 'ours', 'theirs'];

/** conjunction word lists (G3.3, G3.4) */
export const COORDINATING = ['and', 'but', 'or', 'so', 'yet'];
export const SUBORDINATING = ['because', 'although', 'when', 'if', 'until', 'while', 'since', 'unless', 'after', 'before'];
