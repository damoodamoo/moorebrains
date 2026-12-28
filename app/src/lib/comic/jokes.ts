// The reward-comic joke library: manic, silly, kind 3-beat gags (setup → it gets worse → ridiculous twist).
// Each joke builds its panels from a small layout language:
//   kid:  "pose[:emote][:mess][+ride][!][@x,y][*scale][~rot]"   poses: down up out wave hip point shrug
//         emotes: shock confused dizzy love sweat sleep idea angry · messes: jelly pie confetti soot feathers water
//         "!" = face left · "none" = not in this panel
//   cast: "id[:mood][@x,y][*scale][!][~rot] …"   (co-stars face left towards the kid unless "!")
//   props: "id@x,y[*scale][~rot] …"
//   say: [speaker, text, kind?]   speaker = 'kid' | 'pet' | a cast id | 'off' · kind = shout | think | whisper
//   sfx: "KA-BLAMMO!|SPLOOSH!"
import type { BgId, CastId } from './types.ts';

export type Theme =
	| 'fractions' | 'percent' | 'decimals' | 'division' | 'multiply' | 'placevalue' | 'addsub' | 'measure'
	| 'commas' | 'apostrophes' | 'speech' | 'colons' | 'passive' | 'tense' | 'prefixes' | 'wordclass' | 'clauses' | 'spelling' | 'general';
export type Ctx = { name: string; topic: string; theme: Theme; pet: string | null; stars: number; r: () => number; ride: boolean };
export type BeatSpec = {
	bg: BgId; cap?: string; kid?: string; cast?: string; props?: string;
	say?: [string, string, ('shout' | 'think' | 'whisper' | 'speech')?][]; sfx?: string; fx?: 'speed' | 'burst' | 'stars';
};
export type Joke = { id: string; themes: Theme[]; cast: CastId[]; make: (c: Ctx) => { title: string; beats: [BeatSpec, BeatSpec, BeatSpec] } };

export function themeOf(topic: string): Theme {
	const t = topic.toLowerCase();
	const rules: [RegExp, Theme][] = [
		[/fraction|numerator|denominator|mixed number/, 'fractions'], [/percent|%/, 'percent'], [/decimal/, 'decimals'],
		[/divi|share|remainder/, 'division'], [/multipl|times|product|squared|cubed|power/, 'multiply'],
		[/place value|round|thousand|million|negative|roman/, 'placevalue'], [/add|subtract|taking away|sum|missing number/, 'addsub'],
		[/measure|time|money|length|mass|capacity|angle|area|perimeter|shape|coordinate/, 'measure'],
		[/speech|inverted|quotation|direct/, 'speech'], [/comma/, 'commas'], [/apostroph|possessi|contraction/, 'apostrophes'],
		[/colon|semi|dash|bracket|hyphen|bullet/, 'colons'], [/passive|active/, 'passive'],
		[/tense|verb|modal|perfect|progressive|subjunctive/, 'tense'], [/prefix|suffix|root|word family|synonym|antonym/, 'prefixes'],
		[/noun|adjective|adverb|pronoun|determiner|preposition|word class/, 'wordclass'],
		[/clause|conjunction|sentence|question|command|exclamation|statement|relative/, 'clauses'], [/spell/, 'spelling']
	];
	return rules.find(([re]) => re.test(t))?.[1] ?? 'general';
}

const J = (id: string, themes: Theme[], cast: CastId[], make: Joke['make']): Joke => ({ id, themes, cast, make });
/** the third panel depends on how today's dash went: 3 stars = ridiculous triumph, fewer = lovable mishap */
const end = (c: Ctx, win: BeatSpec, oops: BeatSpec) => (c.stars >= 3 ? win : oops);
const pick = <T,>(c: Ctx, xs: T[]) => xs[Math.floor(c.r() * xs.length)];
const petLine = (c: Ctx, text: string): [string, string] => (c.pet ? ['pet', `(The ${c.pet}: "${text}")`] : ['kid', text]);

export const JOKES: Joke[] = [
	// ======================================================== fractions
	J('pizza-thirds', ['fractions'], ['robochef'], (c) => ({ title: `${c.name} and the Pizza Panic`, beats: [
		{ bg: 'kitchen', cap: 'Lunchtime at Brain HQ…', kid: 'wave', cast: 'robochef:happy', props: 'pizza@200,250', say: [['robochef', 'I WILL CUT THIS PIZZA INTO THIRDS!'], ['kid', 'Ooh, fair shares!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'robochef:angry~-8', props: 'pizza@200,120*1.4~20', sfx: 'WHIRRR-CHOP!', fx: 'speed', say: [['robochef', 'THIRDS! THIRTEENTHS! THIRTY-THIRDS!']] },
		end(c, { bg: 'kitchen', kid: 'up:love', cast: 'robochef:dizzy', props: 'pizza@200,270*0.7', sfx: 'TA-DAA!', say: [['kid', 'Stop! 1/3 each. I did the maths!'], ['robochef', 'Beep… delicious.']] },
			{ bg: 'kitchen', kid: 'shrug:sweat', cast: 'robochef:sad', sfx: 'crumble…', say: [['robochef', 'Now it is pizza DUST.'], ['kid', 'Fine. We share the crumbs!']] })
	] })),
	J('fraction-dog', ['fractions'], ['pigeon'], (c) => ({ title: 'Half a Pigeon Problem', beats: [
		{ bg: 'park', kid: 'point', cast: 'pigeon:sly', props: 'cake@200,290', say: [['pigeon', 'I only want HALF your cake. Coo.'], ['kid', 'Hmm… OK.']] },
		{ bg: 'park', kid: 'out:shock', cast: 'pigeon:happy*1.5@290,340', sfx: 'GULP!', say: [['pigeon', 'Now half of what is LEFT…']] },
		end(c, { bg: 'park', kid: 'hip:idea', cast: 'pigeon:dizzy', props: 'cake@120,290*0.5', say: [['kid', 'Half, then half again = 1/4 left. I counted!'], ['pigeon', 'Out-mathed by a child. Coo.']] },
			{ bg: 'park', kid: 'shrug:confused', cast: 'pigeon:love*1.6@290,340', say: [['pigeon', 'Half of a crumb is… still MINE.'], ['kid', 'Next time I get the bigger half!']] })
	] })),
	J('jelly-fifths', ['fractions'], ['jellyking'], (c) => ({ title: 'The Wobbly Banquet', beats: [
		{ bg: 'castle', cap: 'In the Kingdom of Wobble…', kid: 'wave', cast: 'jellyking:happy', say: [['jellyking', 'Divide my royal jelly into FIFTHS!']] },
		{ bg: 'castle', kid: 'out:sweat', cast: 'jellyking:shock~10', sfx: 'WIBBLE!|WOBBLE!', say: [['kid', 'It keeps WOBBLING off the plate!']] },
		end(c, { bg: 'castle', kid: 'up:confetti', cast: 'jellyking:love', props: 'crown@110,140*0.8', sfx: 'HOORAY!', say: [['jellyking', 'Five perfect fifths! Be my royal mathematician!']] },
			{ bg: 'castle', kid: 'hip:jelly', cast: 'jellyking:happy', sfx: 'SPLORT!', say: [['kid', 'So… is one fifth of a jelly a hat now?'], ['jellyking', 'A VERY fine hat.']] })
	] })),
	J('fraction-twins', ['fractions'], ['sock'], (c) => ({ title: `${c.name} vs. the Missing Socks`, beats: [
		{ bg: 'bedroom', kid: 'shrug:confused', props: 'socks@220,300', say: [['kid', `I had 8 socks. Now I have 2/8 of my socks.`]] },
		{ bg: 'bedroom', kid: 'point:shock', cast: 'sock:sly@300,330', sfx: 'SHHHLURP!', say: [['sock', 'I ate 3/4 of them. DELICIOUS.']] },
		end(c, { bg: 'bedroom', kid: 'hip', cast: 'sock:sad', props: 'socks@200,320', say: [['kid', '2/8 is 1/4, so you ate 3/4. Cough them up!'], ['sock', 'Blegh. Fair.']] },
			{ bg: 'bedroom', kid: 'down:sweat', cast: 'sock:happy*1.4@290,340', say: [['sock', 'And now… YOUR SHOE.'], ['kid', 'NOT the shoe!!']] })
	] })),
	J('fraction-race', ['fractions'], ['alien'], (c) => ({ title: 'Lost in Fraction Space', beats: [
		{ bg: 'space', cap: 'Far, far away…', kid: 'out+ride', cast: 'alien:happy', say: [['alien', 'Greetings! Is 3/6 bigger than 1/2?']] },
		{ bg: 'space', kid: 'shrug:idea', cast: 'alien:shock', fx: 'stars', say: [['kid', 'They are the SAME. Equivalent!'], ['alien', 'My brain… it is MELTING!']] },
		end(c, { bg: 'space', kid: 'up', cast: 'alien:love', sfx: 'ZOOOOM!', props: 'rocket@300,180~20', say: [['alien', 'I name this planet after you!'], ['kid', `Planet ${c.name}. Sounds right.`]] },
			{ bg: 'space', kid: 'wave:dizzy', cast: 'alien:happy', sfx: 'BLOOP?', say: [['alien', 'We will practise TOGETHER. Every day.'], ['kid', 'In space?!']] })
	] })),
	// ======================================================== percentages
	J('percent-pigeon', ['percent'], ['pigeon'], (c) => ({ title: 'Gary Wants 100%', beats: [
		{ bg: 'park', kid: 'down', cast: 'pigeon:sly', props: 'sandwichstack@190,290', say: [['pigeon', 'Can I have 10% of your sandwich?'], ['kid', 'One small bite…']] },
		{ bg: 'park', kid: 'out:shock', cast: 'pigeon:happy*1.3', sfx: 'CHOMP!', say: [['pigeon', 'Now 50%. Now 99%. NOW 100%!!']] },
		end(c, { bg: 'park', kid: 'hip:idea', cast: 'pigeon:shock', props: 'books@120,300', say: [['kid', 'You owe me 150%. That is one and a half sandwiches!'], ['pigeon', 'Coo… I am bankrupt.']] },
			{ bg: 'park', kid: 'shrug', cast: 'pigeon:love*1.5@290,340', say: [['pigeon', 'Is 120% possible? Asking for me.'], ['kid', 'Only for pigeons, apparently.']] })
	] })),
	J('percent-battery', ['percent'], ['homeworkbot'], (c) => ({ title: 'Low Battery Robot', beats: [
		{ bg: 'classroom', kid: 'wave', cast: 'homeworkbot:sad', say: [['homeworkbot', 'My battery is at 25%. Bzzt…']] },
		{ bg: 'lab', kid: 'point:sweat', cast: 'homeworkbot:dizzy~-12', sfx: 'BZZZT!', say: [['homeworkbot', 'Now 12.5%… I am speaking… in… slow… motion…']] },
		end(c, { bg: 'lab', kid: 'up', cast: 'homeworkbot:love', fx: 'burst', sfx: 'POWER UP!', say: [['kid', 'I charged you with MATHS!'], ['homeworkbot', '100%! I can feel my BOLTS!']] },
			{ bg: 'lab', kid: 'hip:sleep', cast: 'homeworkbot:dizzy', say: [['homeworkbot', 'Charging… 1%… 2%…'], ['kid', 'This could take a while.']] })
	] })),
	J('sale-potato', ['percent'], ['potato'], (c) => ({ title: 'The Great Potato Sale', beats: [
		{ bg: 'beach', kid: 'down', cast: 'potato:happy', props: 'treasure@200,300', say: [['potato', 'Arr! Treasure, 50% off!']] },
		{ bg: 'beach', kid: 'point:confused', cast: 'potato:sly', say: [['potato', 'Then another 50% off! That be FREE, matey!'], ['kid', 'Are you SURE?']] },
		end(c, { bg: 'beach', kid: 'hip:idea', cast: 'potato:shock', say: [['kid', 'Half of half is 25%. You still owe me treasure!'], ['potato', 'Shiver me spuds!']], sfx: 'ARRR!' },
			{ bg: 'beach', kid: 'shrug:sweat', cast: 'potato:happy', props: 'treasure@120,300*0.6', say: [['potato', 'Ye bought a box of… more potatoes!'], ['kid', 'Why is it always potatoes?']] })
	] })),
	// ======================================================== decimals
	J('decimal-point', ['decimals'], ['gremlin'], (c) => ({ title: 'The Runaway Decimal Point', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'gremlin:sly', say: [['kid', 'My answer is 4.5!'], ['gremlin', 'Not if I steal your DOT!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'gremlin:happy@280,300', sfx: 'YOINK!', fx: 'speed', say: [['kid', 'Now it says 45! That is TEN TIMES too big!']] },
		end(c, { bg: 'classroom', kid: 'hip', cast: 'gremlin:dizzy', sfx: 'PLINK!', say: [['kid', 'Dot goes BACK, between the 4 and the 5.'], ['gremlin', 'My one weakness: place value.']] },
			{ bg: 'classroom', kid: 'shrug:dizzy', cast: 'gremlin:love', say: [['gremlin', 'Now it is 0.045! Teehee!'], ['kid', 'Give. It. BACK.']] })
	] })),
	J('decimal-money', ['decimals', 'measure'], ['calculator'], (c) => ({ title: 'Calcu-Later Goes Shopping', beats: [
		{ bg: 'kitchen', kid: 'down', cast: 'calculator:happy', say: [['calculator', 'Sweets cost £0.35 each. I will do it… LATER.']] },
		{ bg: 'kitchen', kid: 'point:sweat', cast: 'calculator:dizzy~10', sfx: 'snooore…', say: [['kid', 'The shop shuts in 1 minute!']] },
		end(c, { bg: 'kitchen', kid: 'up:confetti', cast: 'calculator:shock', say: [['kid', '4 sweets = £1.40. Done in my HEAD!'], ['calculator', 'I am… obsolete.']], sfx: 'KA-CHING!' },
			{ bg: 'kitchen', kid: 'hip:angry', cast: 'calculator:happy', say: [['calculator', 'Answer: 58008. Hee hee.'], ['kid', 'That is NOT a price!']] })
	] })),
	// ======================================================== division
	J('dragon-treasure', ['division'], ['dragon'], (c) => ({ title: `${c.name} and the Greedy Dragon`, beats: [
		{ bg: 'castle', cap: 'Deep in Dragon Mountain…', kid: 'wave', cast: 'dragon:sly', props: 'treasure@200,300', say: [['dragon', '144 gold coins. 12 dragons. I keep them ALL.']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'dragon:angry*1.2', sfx: 'ROOOAR!', fx: 'burst', say: [['dragon', 'SHARING IS FOR SQUIRRELS!']] },
		end(c, { bg: 'castle', kid: 'hip', cast: 'dragon:love', props: 'treasure@110,300*0.6', say: [['kid', '144 ÷ 12 = 12 each. Now hug it out.'], ['dragon', 'I… have FRIENDS now?!']] },
			{ bg: 'castle', kid: 'shrug:soot', cast: 'dragon:happy', sfx: 'puff', say: [['dragon', 'Oops. Sneezed.'], ['kid', 'Still worth it for the maths.']] })
	] })),
	J('remainder', ['division'], ['duck'], (c) => ({ title: 'The Leftover Duck', beats: [
		{ bg: 'park', kid: 'point', cast: 'duck:happy', props: 'duckie@200,320', say: [['kid', '25 ducks into 4 boats is 6 each…'], ['duck', 'Quack?']] },
		{ bg: 'underwater', kid: 'out:water', cast: 'duck:sad', sfx: 'SPLASH!', say: [['duck', 'I am the REMAINDER. I have no boat.']] },
		end(c, { bg: 'beach', kid: 'up+ride', cast: 'duck:love', sfx: 'WHEEE!', fx: 'speed', say: [['kid', 'Remainder 1 rides with ME!'], ['duck', 'Best. Remainder. EVER.']] },
			{ bg: 'beach', kid: 'wave:water', cast: 'duck:happy', say: [['duck', 'I will just swim. Ducks can swim.'], ['kid', 'Oh yeah. You are a DUCK.']] })
	] })),
	J('long-division-chef', ['division'], ['robochef', 'sandwich'], (c) => ({ title: 'The Sandwich Split', beats: [
		{ bg: 'kitchen', kid: 'wave', cast: 'sandwich:happy@200,330*0.8 robochef:happy@310,330', say: [['robochef', 'Divide this sandwich between 3 friends!'], ['sandwich', 'Wait. WHAT?!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'sandwich:shock~12', sfx: 'EEEK!', fx: 'speed', say: [['sandwich', 'I am NOT a fraction! I am a PERSON! Sort of!']] },
		end(c, { bg: 'kitchen', kid: 'hip', cast: 'sandwich:happy@200,330*0.8 robochef:sad@310,330', props: 'pizza@120,280*0.6', say: [['kid', 'We will share a pizza instead.'], ['sandwich', 'My hero!']] },
			{ bg: 'kitchen', kid: 'shrug', cast: 'sandwich:dizzy~-20', say: [['sandwich', 'I feel… one third of myself.'], ['kid', 'Sorry, Sir Sandwich!']] })
	] })),
	// ======================================================== multiplication
	J('times-rabbits', ['multiply'], ['alien'], (c) => ({ title: 'Too Many Aliens', beats: [
		{ bg: 'space', kid: 'wave', cast: 'alien:happy', say: [['alien', 'I am lonely. I will make 7 copies of me.']] },
		{ bg: 'space', kid: 'out:shock', cast: 'alien:happy@200,330*0.7 alien:happy@280,330*0.8 alien:sly@350,330*0.7', sfx: 'BLIP BLIP BLIP!', say: [['alien', 'Now each copy makes 7 copies!']] },
		end(c, { bg: 'space', kid: 'hip:idea', cast: 'alien:shock@300,330', say: [['kid', '7 × 7 = 49 aliens. That is a football team… times four!'], ['alien', 'We will need a bigger planet.']] },
			{ bg: 'stage', kid: 'shrug:sweat', cast: 'alien:love@220,330*0.7 alien:love@300,330*0.8', say: [['alien', 'We are forming a choir!'], ['kid', 'Please… no singing.']] })
	] })),
	J('long-mult-pencil', ['multiply'], ['pencil'], (c) => ({ title: 'The Pencil That Never Stopped', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'pencil:happy', say: [['pencil', '345 × 27? I will write EVERY step!']] },
		{ bg: 'classroom', kid: 'out:dizzy', cast: 'pencil:angry*0.7~30', sfx: 'SCRIBBLE-SCRIBBLE!', fx: 'speed', say: [['pencil', 'I am down to a STUB!']] },
		end(c, { bg: 'classroom', kid: 'up', cast: 'pencil:love', sfx: 'DING!', say: [['kid', '9,315! Neat columns, no fuss.'], ['pencil', 'You made me proud. And SHORT.']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'pencil:dizzy*0.5', say: [['pencil', 'I need… a sharpener… and a holiday.'], ['kid', 'Me too.']] })
	] })),
	J('times-table-dance', ['multiply'], ['jellyking'], (c) => ({ title: 'The Times Table Disco', beats: [
		{ bg: 'stage', kid: 'wave', cast: 'jellyking:happy', say: [['jellyking', 'Dance for every 9 in the 9 times table!']] },
		{ bg: 'stage', kid: 'up:dizzy~12', cast: 'jellyking:love~-10', sfx: 'BOOGIE!|WOBBLE!', fx: 'stars', say: [['kid', '9, 18, 27, 36…']] },
		end(c, { bg: 'stage', kid: 'hip:confetti', cast: 'jellyking:shock', say: [['kid', '…108! All the way to 12 × 9!'], ['jellyking', 'My legs… I do not HAVE legs!']], sfx: 'TA-DAA!' },
			{ bg: 'stage', kid: 'down:sweat', cast: 'jellyking:happy', say: [['jellyking', 'Again! Faster!'], ['kid', 'My feet need a remainder.']] })
	] })),
	// ======================================================== place value / rounding / negatives
	J('rounding-ladder', ['placevalue'], ['owl'], (c) => ({ title: 'Professor Owl Rounds Up', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'owl:happy', say: [['owl', 'Round 4,672 to the nearest thousand!']] },
		{ bg: 'sky', kid: 'out:shock+ride', cast: 'owl:shock@280,250', sfx: 'WHOOOSH!', fx: 'speed', say: [['kid', 'Hold on, it is ROLLING UPHILL!']] },
		end(c, { bg: 'park', kid: 'up', cast: 'owl:love', props: 'trophy@200,300*0.8', say: [['kid', '5,000! It rounds UP because of the 6.'], ['owl', 'Hoo-ray! Hoo-hoo-ray!']] },
			{ bg: 'park', kid: 'shrug:feathers', cast: 'owl:dizzy', say: [['owl', 'We rounded… into a tree.'], ['kid', 'Nearest tree: 1.']] })
	] })),
	J('negative-snow', ['placevalue', 'measure'], ['cloud'], (c) => ({ title: 'The Grumpcloud Freeze', beats: [
		{ bg: 'park', kid: 'wave', cast: 'cloud:sad@280,180', say: [['cloud', 'It is 3°C. I shall make it 8 degrees COLDER.']] },
		{ bg: 'sky', kid: 'out:shock:water', cast: 'cloud:angry@280,170*1.3', sfx: 'BRRRRR!', say: [['kid', 'That is MINUS 5! My nose is a lolly!']] },
		end(c, { bg: 'park', kid: 'hip+ride', cast: 'cloud:happy@290,170', props: 'umbrella@180,250', sfx: 'WHEEE!', say: [['kid', 'Minus 5? Perfect for sledging!'], ['cloud', 'Wait, you are ENJOYING it?!']] },
			{ bg: 'park', kid: 'shrug:sweat', cast: 'cloud:love@280,170', say: [['cloud', 'Fine. I will rain jelly instead.'], ['kid', 'That is… worse? Better?']] })
	] })),
	J('million-ducks', ['placevalue'], ['duck'], (c) => ({ title: 'A Million Ducks', beats: [
		{ bg: 'beach', kid: 'point', cast: 'duck:happy', say: [['duck', 'I invited my friends. All 1,000,000 of them.']] },
		{ bg: 'beach', kid: 'out:shock', cast: 'duck:happy@180,330*0.5 duck:happy@240,330*0.6 duck:sly@310,330*0.7', props: 'duckie@120,330*0.5 duckie@350,300*0.5', sfx: 'QUACKQUACKQUACK!', say: [['kid', 'That is SIX zeros of ducks!']] },
		end(c, { bg: 'beach', kid: 'up:feathers', cast: 'duck:love', say: [['kid', 'One million! Seven digits! I counted the zeros!'], ['duck', 'Quack quack. (She is good.)']] },
			{ bg: 'underwater', kid: 'shrug:water', cast: 'duck:happy', say: [['duck', 'They all jumped in at once.'], ['kid', 'Million-duck SPLASH.']], sfx: 'SPLOOSH!' })
	] })),
	// ======================================================== adding / subtracting
	J('missing-number', ['addsub'], ['gremlin'], (c) => ({ title: 'The Number Burglar', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'gremlin:sly', say: [['kid', '□ + 357 = 900. Easy!'], ['gremlin', 'Not if I hide the box!']] },
		{ bg: 'bedroom', kid: 'out:confused', cast: 'gremlin:happy@300,240', sfx: 'TEEHEE!', say: [['gremlin', 'Find it! It is under… SOMETHING!']] },
		end(c, { bg: 'bedroom', kid: 'hip:idea', cast: 'gremlin:shock', say: [['kid', '900 − 357 = 543. Found you!'], ['gremlin', 'NOBODY finds me!']], sfx: 'GOTCHA!' },
			{ bg: 'bedroom', kid: 'shrug', cast: 'gremlin:love', props: 'socks@200,320', say: [['gremlin', 'It was under your socks. Ew.'], ['kid', 'Rude but fair.']] })
	] })),
	J('column-subtract', ['addsub'], ['calculator', 'pencil'], (c) => ({ title: 'Battle of the Borrow', beats: [
		{ bg: 'classroom', kid: 'down', cast: 'pencil:happy@230,330*0.8 calculator:happy@320,330*0.8', say: [['pencil', '5,002 − 1,847? I need to BORROW!'], ['calculator', 'Borrow from WHO?']] },
		{ bg: 'burst', kid: 'out:sweat', cast: 'pencil:angry@230,330*0.8 calculator:angry@320,330*0.8', sfx: 'BORROW!|EXCHANGE!', say: [['kid', 'From the thousands! Pass it down!']] },
		end(c, { bg: 'classroom', kid: 'up:confetti', cast: 'pencil:love@230,330*0.8 calculator:shock@320,330*0.8', say: [['kid', '3,155!'], ['calculator', 'She is faster than my BATTERIES.']] },
			{ bg: 'classroom', kid: 'shrug:dizzy', cast: 'pencil:dizzy@230,330*0.8 calculator:dizzy@320,330*0.8', say: [['kid', 'Everyone borrowed from everyone.'], ['pencil', 'Nobody has ANY numbers left.']] })
	] })),
	// ======================================================== measures / time / shape
	J('clock-rush', ['measure'], ['owl'], (c) => ({ title: 'Late for Lunch', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'owl:happy', props: 'clock@200,120', say: [['owl', 'Lunch is in 1 hour 45 minutes.']] },
		{ bg: 'burst', kid: 'out:shock+ride', props: 'clock@280,140*1.3~15', sfx: 'TICK-TOCK-TICK!', fx: 'speed', say: [['kid', 'The clock is running AWAY!']] },
		end(c, { bg: 'kitchen', kid: 'up', props: 'cake@250,290', sfx: 'YUM!', say: [['kid', '11:15 + 1:45 = 1:00. Lunch o\'clock!']] },
			{ bg: 'kitchen', kid: 'shrug:sweat', cast: 'owl:dizzy', say: [['owl', 'It is now… dinner. Hoo.'], ['kid', 'Double lunch it is!']] })
	] })),
	J('angle-pigeon', ['measure'], ['pigeon'], (c) => ({ title: 'The 360° Pigeon', beats: [
		{ bg: 'park', kid: 'wave', cast: 'pigeon:happy', say: [['pigeon', 'Watch me turn 90 degrees!']] },
		{ bg: 'park', kid: 'point:dizzy', cast: 'pigeon:dizzy~90', sfx: 'SPIN!|SPIN!', fx: 'speed', say: [['pigeon', '180! 270! 3,600!!']] },
		end(c, { bg: 'park', kid: 'hip', cast: 'pigeon:dizzy~360', say: [['kid', '3,600 is ten whole turns. You are facing… the same way.'], ['pigeon', 'Coo. Pointless. Brilliant.']] },
			{ bg: 'park', kid: 'down:feathers', cast: 'pigeon:love~-30', say: [['pigeon', 'I can see FOUR of you.'], ['kid', 'There is only one me, Gary.']] })
	] })),
	J('area-cake', ['measure'], ['robochef'], (c) => ({ title: 'The Biggest Cake Ever', beats: [
		{ bg: 'kitchen', kid: 'wave', cast: 'robochef:happy', props: 'cake@200,300', say: [['robochef', 'I will make a cake 10 m by 10 m!']] },
		{ bg: 'park', kid: 'out:shock', cast: 'robochef:love@320,330*0.6', props: 'cake@170,290*2.6', sfx: 'FWUMP!', say: [['kid', 'It is 100 SQUARE METRES of cake!']] },
		end(c, { bg: 'park', kid: 'up:pie', props: 'cake@250,300*1.4', sfx: 'NOM!', say: [['kid', 'Area = 10 × 10. And I will eat EVERY square!']] },
			{ bg: 'park', kid: 'down:sweat', cast: 'robochef:sad', say: [['robochef', 'It will not fit through the door.'], ['kid', 'Perimeter problems.']] })
	] })),
	// ======================================================== commas
	J('comma-gremlin', ['commas'], ['gremlin'], (c) => ({ title: 'The Comma Gremlin Strikes', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'gremlin:sly', props: 'comma@300,140', say: [['kid', '"Let\'s eat, Grandma!"'], ['gremlin', 'I will steal your COMMA!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'gremlin:happy@290,300', sfx: 'YOINK!', fx: 'speed', say: [['kid', 'Now it says "Let\'s eat Grandma!" NOOO!']] },
		end(c, { bg: 'kitchen', kid: 'hip', cast: 'gremlin:sad', props: 'comma@170,120*1.5', sfx: 'PLONK!', say: [['kid', 'Comma goes back. Grandma is SAFE.'], ['gremlin', 'Grandma makes good biscuits anyway.']] },
			{ bg: 'kitchen', kid: 'shrug:sweat', cast: 'gremlin:love', say: [['gremlin', 'Grandma says she\'s not on the menu.'], ['kid', 'Phew!']] })
	] })),
	J('comma-list', ['commas'], ['sandwich'], (c) => ({ title: 'Sir Sandwich\'s Shopping List', beats: [
		{ bg: 'kitchen', kid: 'wave', cast: 'sandwich:happy', say: [['sandwich', 'Buy cheese ham lettuce and a pet tiger.']] },
		{ bg: 'kitchen', kid: 'out:confused', cast: 'sandwich:shock', say: [['kid', 'A CHEESEHAMLETTUCE? Is that a creature?!'], ['sandwich', 'I needed COMMAS!']] },
		end(c, { bg: 'kitchen', kid: 'point', cast: 'sandwich:love', props: 'sandwichstack@200,300', say: [['kid', 'Cheese, ham, lettuce… and NO tiger.'], ['sandwich', 'Fine. Delicious though.']] },
			{ bg: 'kitchen', kid: 'hip:sweat', cast: 'sandwich:happy', sfx: 'RAWR?', say: [['sandwich', 'So… where do we keep the tiger?'], ['kid', 'There IS no tiger!']] })
	] })),
	J('fronted-adverbial', ['commas', 'wordclass'], ['potato'], (c) => ({ title: 'Captain Spud Sets Sail', beats: [
		{ bg: 'beach', kid: 'wave', cast: 'potato:happy', say: [['potato', 'Early one morning the potato sailed!']] },
		{ bg: 'underwater', kid: 'out:water', cast: 'potato:shock~-20', sfx: 'GLUG GLUG!', say: [['potato', 'I forgot the comma… and the BOAT!']] },
		end(c, { bg: 'beach', kid: 'hip', cast: 'potato:love', props: 'treasure@200,310*0.6', say: [['kid', '"Early one morning, the potato sailed." Fixed!'], ['potato', 'A comma AND treasure? Arrr!']] },
			{ bg: 'underwater', kid: 'down:water', cast: 'potato:happy', say: [['potato', 'Underwater pirating be fun too!'], ['kid', 'Blub blub.']] })
	] })),
	// ======================================================== apostrophes
	J('apostrophe-dog', ['apostrophes'], ['sock'], (c) => ({ title: 'Whose Sock Is It Anyway?', beats: [
		{ bg: 'bedroom', kid: 'point', cast: 'sock:happy', say: [['kid', `This is ${c.name}s sock!`], ['sock', 'Wait. Who is ' + c.name + 's?']] },
		{ bg: 'bedroom', kid: 'out:confused', cast: 'sock:sly', sfx: 'HMMM?', say: [['sock', `Is there a whole GANG of ${c.name}s?!`]] },
		end(c, { bg: 'bedroom', kid: 'hip:idea', cast: 'sock:love', say: [['kid', `${c.name}'s sock. Apostrophe for ME, and only me!`], ['sock', 'I belong somewhere!']] },
			{ bg: 'bedroom', kid: 'shrug', cast: 'sock:happy@220,330*0.8 sock:happy@320,330', sfx: 'BOING!', say: [['sock', `We are ALL ${c.name}s socks now.`]] })
	] })),
	J('its-its', ['apostrophes'], ['dragon'], (c) => ({ title: 'It\'s Its Dragon', beats: [
		{ bg: 'castle', kid: 'wave', cast: 'dragon:happy', say: [['dragon', 'Its a lovely day. The castle lost it\'s flag.']] },
		{ bg: 'castle', kid: 'point:shock', cast: 'dragon:sad', sfx: 'APOSTRO-OOPS!', say: [['kid', 'You put the apostrophe in the WRONG it\'s!']] },
		end(c, { bg: 'castle', kid: 'up', cast: 'dragon:love', sfx: 'ROAR OF JOY!', say: [['kid', 'It\'s = it is. Its = belongs to it.'], ['dragon', 'My brain is on FIRE. In a good way.']] },
			{ bg: 'castle', kid: 'shrug:soot', cast: 'dragon:happy', say: [['dragon', 'I got so excited I sneezed.'], ['kid', 'Its fine. IT\'S fine!']] })
	] })),
	// ======================================================== speech marks
	J('speech-parrot', ['speech'], ['pigeon'], (c) => ({ title: 'Gary Copies Everything', beats: [
		{ bg: 'park', kid: 'wave', cast: 'pigeon:sly', say: [['kid', 'Hello, Gary!'], ['pigeon', '"Hello, Gary!"']] },
		{ bg: 'park', kid: 'hip:angry', cast: 'pigeon:happy', say: [['kid', 'Stop copying me!'], ['pigeon', '"Stop copying me!" — inverted commas included!']] },
		end(c, { bg: 'park', kid: 'up:idea', cast: 'pigeon:shock', say: [['kid', '"I am a genius," said Gary.'], ['pigeon', '"I am a gen…" WAIT.']], sfx: 'HA!' },
			{ bg: 'park', kid: 'shrug:sweat', cast: 'pigeon:love', say: [['pigeon', '"I love pigeons," said the girl.'], ['kid', 'I did NOT say that!']] })
	] })),
	J('speech-bubble-thief', ['speech'], ['gremlin'], (c) => ({ title: 'The Bubble Burglar', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'gremlin:sly', say: [['kid', 'I need inverted commas for my story!'], ['gremlin', 'I EAT inverted commas!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'gremlin:happy*1.3@290,330', sfx: 'CHOMP CHOMP!', fx: 'burst', say: [['kid', 'Now nobody knows who is TALKING!']] },
		end(c, { bg: 'classroom', kid: 'hip', cast: 'gremlin:dizzy', say: [['kid', '"Give them back," she said, holding out a hand.'], ['gremlin', '"Fine," said the gremlin, burping.']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'gremlin:love', say: [['gremlin', 'They taste like story.'], ['kid', 'Of COURSE they do.']] })
	] })),
	// ======================================================== colons, semi-colons, dashes, brackets, hyphens
	J('semi-colon-bridge', ['colons'], ['homeworkbot'], (c) => ({ title: 'The Semi-colon Bridge', beats: [
		{ bg: 'park', kid: 'point', cast: 'homeworkbot:happy', say: [['homeworkbot', 'Two clauses want to hold hands. Build a bridge!']] },
		{ bg: 'park', kid: 'out:sweat', cast: 'homeworkbot:shock', sfx: 'CREEEAK!', say: [['kid', 'A comma is too WOBBLY!']] },
		end(c, { bg: 'park', kid: 'up', cast: 'homeworkbot:love', props: 'comma@190,190*1.5', sfx: 'CLUNK!', say: [['kid', 'A semi-colon: dot on top, comma below. SOLID!'], ['homeworkbot', 'The clauses are holding hands!']] },
			{ bg: 'underwater', kid: 'shrug:water', cast: 'homeworkbot:dizzy', say: [['homeworkbot', 'We used a full stop. We fell in.'], ['kid', 'Wet but grammatical.']] })
	] })),
	J('brackets-hat', ['colons'], ['jellyking'], (c) => ({ title: 'The King\'s Secret (Shh!)', beats: [
		{ bg: 'castle', kid: 'wave', cast: 'jellyking:sly', say: [['jellyking', 'I have a secret (I am mostly sugar).']] },
		{ bg: 'castle', kid: 'out:shock', cast: 'jellyking:shock', say: [['kid', 'Everyone can read inside the brackets!'], ['jellyking', 'THEY WERE MEANT TO HIDE IT!']] },
		end(c, { bg: 'castle', kid: 'hip:idea', cast: 'jellyking:love', props: 'crown@110,150*0.8', say: [['kid', 'Brackets add extra info. They are not a hiding place.'], ['jellyking', '(Clever girl.)']] },
			{ bg: 'castle', kid: 'shrug:jelly', cast: 'jellyking:happy', sfx: 'WOBBLE!', say: [['jellyking', '(I am also very sticky.)'], ['kid', 'I noticed.']] })
	] })),
	J('hyphen-shark', ['colons'], ['potato'], (c) => ({ title: 'The Man-Eating Potato', beats: [
		{ bg: 'beach', kid: 'point', cast: 'potato:happy', say: [['kid', 'Sign says: "man eating potato".']] },
		{ bg: 'beach', kid: 'out:shock', cast: 'potato:angry*1.3', sfx: 'GULP!', say: [['potato', 'ARRR! Without a hyphen I be TERRIFYING!']] },
		end(c, { bg: 'beach', kid: 'hip', cast: 'potato:love', say: [['kid', '"Man-eating" needs a hyphen. "Man eating potato" is just lunch.'], ['potato', 'I be lunch?!']] },
			{ bg: 'beach', kid: 'shrug:sweat', cast: 'potato:sly', say: [['potato', 'I be a PEOPLE-PLEASING potato now.'], ['kid', 'Much better.']] })
	] })),
	// ======================================================== active / passive
	J('passive-pie', ['passive'], ['robochef'], (c) => ({ title: 'The Pie Was Thrown (By Whom?!)', beats: [
		{ bg: 'kitchen', kid: 'wave', cast: 'robochef:sly', props: 'pie@250,220', say: [['robochef', 'A pie was thrown.']] },
		{ bg: 'kitchen', kid: 'out:pie', cast: 'robochef:happy', sfx: 'SPLAT!', say: [['kid', 'BY WHOM?!'], ['robochef', 'Passive voice. I do not have to SAY.']] },
		end(c, { bg: 'kitchen', kid: 'hip:pie', cast: 'robochef:shock', props: 'pie@300,200', sfx: 'SPLAT!', say: [['kid', 'Active voice: Chef Bot threw a pie. And now… I throw one back!']] },
			{ bg: 'kitchen', kid: 'shrug:pie', cast: 'robochef:love', say: [['robochef', 'The pie was eaten.'], ['kid', 'By ME. It was tasty.']] })
	] })),
	J('passive-castle', ['passive'], ['dragon'], (c) => ({ title: 'The Castle Was Sat On', beats: [
		{ bg: 'castle', kid: 'point', cast: 'dragon:happy', say: [['kid', 'Rewrite it: "The dragon sat on the castle."']] },
		{ bg: 'castle', kid: 'out:shock', cast: 'dragon:love*1.4@290,330', sfx: 'CRUNCH!', say: [['dragon', '"The castle was sat on by the dragon." Like THIS?']] },
		end(c, { bg: 'castle', kid: 'up:soot', cast: 'dragon:happy', say: [['kid', 'Perfect passive! But please… get OFF.'], ['dragon', 'It is a very comfy castle.']] },
			{ bg: 'park', kid: 'shrug', cast: 'dragon:sad', say: [['dragon', 'The castle was squashed.'], ['kid', 'By whom? Oh… right.']] })
	] })),
	// ======================================================== tenses / verbs
	J('time-machine', ['tense'], ['homeworkbot'], (c) => ({ title: `${c.name}'s Tense Time Machine`, beats: [
		{ bg: 'lab', kid: 'point', cast: 'homeworkbot:happy', say: [['homeworkbot', 'Say "I eat". I will zap you into the PAST tense!']] },
		{ bg: 'burst', kid: 'out:dizzy', cast: 'homeworkbot:shock', sfx: 'ZAP!|FIZZ!', fx: 'burst', say: [['kid', 'I ATE! I HAVE EATEN! I WILL HAVE EATEN!']] },
		end(c, { bg: 'lab', kid: 'up', cast: 'homeworkbot:love', props: 'trophy@200,300', say: [['kid', 'Past, present perfect, future perfect. Sorted.'], ['homeworkbot', 'You have been… EXCELLENT.']] },
			{ bg: 'castle', kid: 'shrug:confused', cast: 'homeworkbot:dizzy', say: [['homeworkbot', 'Oops. We are in the Middle Ages.'], ['kid', 'I was eating a sandwich…']] })
	] })),
	J('modal-pigeon', ['tense'], ['pigeon'], (c) => ({ title: 'Gary MIGHT Fly', beats: [
		{ bg: 'park', kid: 'wave', cast: 'pigeon:sly', say: [['pigeon', 'I might fly. I could fly. I SHOULD fly.']] },
		{ bg: 'park', kid: 'point:confused', cast: 'pigeon:happy', sfx: '…', say: [['kid', 'So… will you fly?'], ['pigeon', 'Modal verbs, my dear. I MAY.']] },
		end(c, { bg: 'sky', kid: 'up+ride', cast: 'pigeon:love@280,200', fx: 'speed', sfx: 'FLAP FLAP!', say: [['kid', 'I WILL fly. Watch me!'], ['pigeon', 'Show-off.']] },
			{ bg: 'park', kid: 'down:sleep', cast: 'pigeon:dizzy', say: [['pigeon', 'I shall… nap instead.'], ['kid', 'Classic Gary.']] })
	] })),
	// ======================================================== prefixes / suffixes / word families
	J('prefix-un', ['prefixes'], ['sandwich'], (c) => ({ title: 'The Un-Sandwich', beats: [
		{ bg: 'kitchen', kid: 'point', cast: 'sandwich:happy', say: [['kid', 'Watch: happy… UNhappy!'], ['sandwich', 'Oh no. Not the prefix gun.']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'sandwich:dizzy~20', sfx: 'ZAPPP!', fx: 'burst', say: [['sandwich', 'I have been UN-MADE! I am bread and cheese again!']] },
		end(c, { bg: 'kitchen', kid: 'hip', cast: 'sandwich:love', props: 'sandwichstack@200,300', say: [['kid', 'RE-made! The prefix re- means again.'], ['sandwich', 'Rebuilt, refreshed, REDELICIOUS.']] },
			{ bg: 'kitchen', kid: 'shrug:sweat', cast: 'sandwich:sad', props: 'sandwichstack@200,310', say: [['sandwich', 'I am… DISassembled.'], ['kid', 'At least you know the prefix.']] })
	] })),
	J('suffix-pencil', ['prefixes', 'spelling'], ['pencil'], (c) => ({ title: 'Too Many Suffixes', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'pencil:happy', say: [['pencil', 'Add "-ful" to "hope"!'], ['kid', 'Hopeful!']] },
		{ bg: 'classroom', kid: 'out:dizzy', cast: 'pencil:sly', sfx: 'SCRIBBLE!', say: [['pencil', 'Hopefulness-ish-ly-ification!']] },
		end(c, { bg: 'classroom', kid: 'up', cast: 'pencil:love', say: [['kid', 'Hopefully. That one is real!'], ['pencil', 'Wonderful-ly done!']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'pencil:dizzy*0.6', say: [['pencil', 'I have used all my lead.'], ['kid', 'Pencil-less-ness.']] })
	] })),
	J('synonym-owl', ['prefixes'], ['owl'], (c) => ({ title: 'The Synonym Showdown', beats: [
		{ bg: 'classroom', kid: 'wave', cast: 'owl:happy', say: [['owl', 'Give me a synonym for "big"!']] },
		{ bg: 'burst', kid: 'up:shock', cast: 'owl:shock*1.4@290,340', sfx: 'ENORMOUS!', fx: 'burst', say: [['kid', 'HUGE! GIGANTIC! COLOSSAL! MAHOOSIVE!']] },
		end(c, { bg: 'classroom', kid: 'hip', cast: 'owl:love', props: 'trophy@200,300*0.8', say: [['owl', 'Ginormous effort! Hoo!'], ['kid', 'Is "ginormous" a word?']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'owl:dizzy*1.6@290,345', say: [['owl', 'I am now… gigantic.'], ['kid', 'Antonym, please! TINY!']] })
	] })),
	// ======================================================== word classes
	J('adverb-snail', ['wordclass'], ['duck'], (c) => ({ title: 'The Speediest Duck', beats: [
		{ bg: 'park', kid: 'point', cast: 'duck:happy', say: [['kid', 'The duck waddled… slowly.'], ['duck', 'Rude.']] },
		{ bg: 'park', kid: 'out:shock', cast: 'duck:angry~-15', sfx: 'ZOOOM!', fx: 'speed', say: [['duck', 'Change the ADVERB!']] },
		end(c, { bg: 'park', kid: 'up+ride', cast: 'duck:love', fx: 'speed', sfx: 'WHOOSH!', say: [['kid', 'The duck waddled… RAPIDLY!'], ['duck', 'Quack-tastic!']] },
			{ bg: 'park', kid: 'shrug:feathers', cast: 'duck:dizzy', say: [['duck', 'I waddled… into a tree.'], ['kid', 'Painfully.']] })
	] })),
	J('noun-alien', ['wordclass'], ['alien'], (c) => ({ title: 'Zorp Learns English', beats: [
		{ bg: 'space', kid: 'wave', cast: 'alien:happy', say: [['alien', 'Teach me a NOUN, Earth child.'], ['kid', 'Banana!']] },
		{ bg: 'space', kid: 'point:shock', cast: 'alien:love', props: 'banana@200,200*2', sfx: 'BLOOP!', say: [['alien', 'Now an ADJECTIVE!'], ['kid', 'GIANT banana!']] },
		end(c, { bg: 'space', kid: 'up', cast: 'alien:happy', props: 'banana@200,240*3~-20', sfx: 'BOING!', say: [['kid', 'And a verb: the giant banana… BOUNCED!'], ['alien', 'Earth is AMAZING.']] },
			{ bg: 'space', kid: 'down:sweat', cast: 'alien:sly', props: 'banana@200,160*4', say: [['alien', 'GIANTER banana!'], ['kid', 'That is not even a word!']] })
	] })),
	J('pronoun-confusion', ['wordclass'], ['sock', 'pigeon'], (c) => ({ title: 'Who Is HE?', beats: [
		{ bg: 'park', kid: 'down', cast: 'sock:happy@230,330*0.8 pigeon:happy@320,330*0.8', say: [['sock', 'He said he took his hat.'], ['kid', 'Who is HE?']] },
		{ bg: 'park', kid: 'shrug:confused', cast: 'sock:shock@230,330*0.8 pigeon:sly@320,330*0.8', sfx: 'HUH?!', say: [['pigeon', 'HE is HIM. Obviously.']] },
		end(c, { bg: 'park', kid: 'hip:idea', cast: 'sock:love@230,330*0.8 pigeon:shock@320,330*0.8', props: 'crown@320,150*0.6', say: [['kid', 'Use the NOUN: Gary took Sock\'s hat!'], ['pigeon', 'Busted. Coo.']] },
			{ bg: 'park', kid: 'down:dizzy', cast: 'sock:dizzy@230,330*0.8 pigeon:dizzy@320,330*0.8', say: [['sock', 'Now WE do not know who we are.']] })
	] })),
	// ======================================================== clauses / conjunctions / sentence types
	J('conjunction-glue', ['clauses'], ['homeworkbot'], (c) => ({ title: 'The Sentence Glue', beats: [
		{ bg: 'lab', kid: 'point', cast: 'homeworkbot:happy', say: [['homeworkbot', 'I have two sentences. I want ONE.']] },
		{ bg: 'lab', kid: 'out:sweat', cast: 'homeworkbot:shock~10', sfx: 'SPLODGE!', say: [['homeworkbot', 'I used real glue. Bad idea.']] },
		end(c, { bg: 'lab', kid: 'up', cast: 'homeworkbot:love', say: [['kid', 'Use a conjunction! "I was hungry, SO I ate."'], ['homeworkbot', 'So clean. So joined.']] },
			{ bg: 'lab', kid: 'down:jelly', cast: 'homeworkbot:dizzy', say: [['homeworkbot', 'Now WE are stuck together.'], ['kid', 'Because, although, unless… HELP!']] })
	] })),
	J('question-mark', ['clauses'], ['pigeon'], (c) => ({ title: 'Is Gary a Question?', beats: [
		{ bg: 'park', kid: 'point', cast: 'pigeon:sly', say: [['pigeon', 'Give me your chips.'], ['kid', 'Is that a question or a command?']] },
		{ bg: 'park', kid: 'shrug:confused', cast: 'pigeon:happy', sfx: '?!', say: [['pigeon', 'It is a COMMAND-QUESTION-EXCLAMATION!?']] },
		end(c, { bg: 'park', kid: 'hip', cast: 'pigeon:sad', say: [['kid', 'It is a command. And the answer is NO.'], ['pigeon', '(sad coo)']] },
			{ bg: 'park', kid: 'down:sweat', cast: 'pigeon:love*1.4@290,340', sfx: 'NOM!', say: [['pigeon', 'Statement: I have your chips now.']] })
	] })),
	J('relative-clause', ['clauses'], ['jellyking'], (c) => ({ title: 'The King, Who Wobbles', beats: [
		{ bg: 'castle', kid: 'wave', cast: 'jellyking:happy', say: [['jellyking', 'Describe me in ONE sentence!']] },
		{ bg: 'castle', kid: 'point:sweat', cast: 'jellyking:love', say: [['kid', 'The king, who is green, who wobbles, who is sticky, who…'], ['jellyking', 'More! MORE!']] },
		end(c, { bg: 'castle', kid: 'up', cast: 'jellyking:happy', props: 'crown@110,150*0.8', say: [['kid', 'The king, who wobbles, ruled happily. ONE relative clause is plenty.'], ['jellyking', 'Royal approval!']] },
			{ bg: 'castle', kid: 'down:dizzy', cast: 'jellyking:sly', say: [['jellyking', 'That sentence is now 3 pages long.'], ['kid', 'Whoops.']] })
	] })),
	// ======================================================== spelling
	J('spelling-bee', ['spelling'], ['duck'], (c) => ({ title: 'The Spelling Quack-Off', beats: [
		{ bg: 'stage', kid: 'wave', cast: 'duck:happy', say: [['duck', 'Spell "necessary"!']] },
		{ bg: 'stage', kid: 'up:sweat', cast: 'duck:sly', sfx: 'DRUMROLL…', say: [['kid', 'One collar, two sleeves! N-E-C-E-S-S-A-R-Y!']] },
		end(c, { bg: 'stage', kid: 'up:confetti', cast: 'duck:love', props: 'trophy@200,280', sfx: 'QUACK-TASTIC!', say: [['duck', 'Correct! Your prize: a duck!'], ['kid', 'Wait, YOU?!']] },
			{ bg: 'stage', kid: 'shrug:feathers', cast: 'duck:happy', say: [['duck', 'Close! Have a consolation duck.'], ['kid', 'I keep getting ducks.']] })
	] })),
	J('spelling-ghost-letter', ['spelling'], ['gremlin'], (c) => ({ title: 'The Silent Letter Gang', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'gremlin:sly', say: [['kid', 'K-N-I-G-H-T. Why is there a K?!'], ['gremlin', 'Shhh! It is SILENT!']] },
		{ bg: 'castle', kid: 'out:shock', cast: 'gremlin:happy@200,330*0.7 gremlin:sly@300,330*0.7', sfx: 'shhhhh!', say: [['gremlin', 'We are the silent letters. We hide in WORDS!']] },
		end(c, { bg: 'castle', kid: 'hip', cast: 'gremlin:love@200,330*0.7 gremlin:shock@300,330*0.7', say: [['kid', 'Knight, gnome, wrist, thumb. I know where you live!'], ['gremlin', '(silently impressed)']] },
			{ bg: 'castle', kid: 'shrug:confused', cast: 'gremlin:happy@200,330*0.7 gremlin:happy@300,330*0.7', say: [['gremlin', 'Now spell "Wednesday"!'], ['kid', 'NOOO!']] })
	] })),
	// ======================================================== general (any topic)
	J('homework-robot', ['general'], ['homeworkbot'], (c) => ({ title: `${c.name} vs. Robo-Homework`, beats: [
		{ bg: 'bedroom', cap: 'After school…', kid: 'wave', cast: 'homeworkbot:sly', say: [['homeworkbot', 'I AM ALL YOUR HOMEWORK. IN ROBOT FORM!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'homeworkbot:angry*1.3', sfx: 'KA-BLAMMO!', fx: 'burst', say: [['homeworkbot', `ANSWER ME THIS: ${c.topic.toUpperCase()}!`]] },
		end(c, { bg: 'bedroom', kid: 'up:confetti', cast: 'homeworkbot:dizzy~-15', sfx: 'BZZT… CLUNK!', say: [['kid', 'Done, done and DONE!'], ['homeworkbot', 'I have been… COMPLETED.']] },
			{ bg: 'bedroom', kid: 'shrug:sweat', cast: 'homeworkbot:love', say: [['homeworkbot', 'We will meet AGAIN tomorrow.'], ['kid', 'Same time, same robot.']] })
	] })),
	J('stapler-heist', ['general'], ['stapler'], (c) => ({ title: 'Doctor Staples\' Evil Plan', beats: [
		{ bg: 'classroom', cap: 'In a secret drawer…', kid: 'none', cast: 'stapler:sly@190,330*1.3', say: [['stapler', 'I shall STAPLE all the pages of the world TOGETHER!']] },
		{ bg: 'classroom', kid: 'point:shock', cast: 'stapler:angry', sfx: 'KA-CHUNK!|KA-CHUNK!', say: [['kid', 'Not the reading books!']] },
		end(c, { bg: 'classroom', kid: 'hip', cast: 'stapler:dizzy~-90', props: 'books@120,300*0.8', sfx: 'BOING!', say: [['kid', 'I opened your jaws. You are just… a stapler now.'], ['stapler', 'Curses!']] },
			{ bg: 'classroom', kid: 'shrug:sweat', cast: 'stapler:happy', say: [['stapler', 'I stapled your sock to your homework.'], ['kid', 'Honestly? Improvement.']] })
	] })),
	J('jelly-tsunami', ['general'], ['jellyking'], (c) => ({ title: 'The Great Jelly Flood', beats: [
		{ bg: 'castle', kid: 'wave', cast: 'jellyking:happy', say: [['jellyking', `${c.name}! You did your SATs Dash! I shall celebrate!`]] },
		{ bg: 'burst', kid: 'out:shock', cast: 'jellyking:love*1.5@300,345', sfx: 'WOBBLE-WOBBLE-WOBBLE!', fx: 'burst', say: [['jellyking', 'With a JELLY PARTY!']] },
		end(c, { bg: 'castle', kid: 'up:jelly+ride', props: 'balloons@300,160', sfx: 'SPLOOSH!', fx: 'speed', say: [['kid', 'I am JELLY-SURFING!!']] },
			{ bg: 'castle', kid: 'down:jelly', cast: 'jellyking:happy', sfx: 'SPLORT.', say: [['kid', 'I am now 40% jelly.'], ['jellyking', 'Welcome to the family!']] })
	] })),
	J('pigeon-boss', ['general'], ['pigeon'], (c) => ({ title: 'Gary the Giant Pigeon', beats: [
		{ bg: 'park', kid: 'wave', cast: 'pigeon:happy*0.5@300,330', say: [['kid', 'Aww, a little pigeon!']] },
		{ bg: 'park', kid: 'out:shock', cast: 'pigeon:sly*2@300,370', sfx: 'COOOO!', say: [['pigeon', 'I ate a growth formula. It was in a muffin.']] },
		end(c, { bg: 'sky', kid: 'up+ride@140,250', cast: 'pigeon:love*1.6@260,330', fx: 'speed', sfx: 'FLAP FLAP!', say: [['kid', 'Best. Taxi. EVER.']] },
			{ bg: 'park', kid: 'down:feathers', cast: 'pigeon:happy*2@300,370', say: [['pigeon', 'Sorry, I sneezed.'], ['kid', 'Feathers. Everywhere.']] })
	] })),
	J('potato-pirate', ['general'], ['potato'], (c) => ({ title: 'Captain Spud\'s Treasure Map', beats: [
		{ bg: 'beach', cap: 'Ahoy!', kid: 'wave', cast: 'potato:happy', props: 'treasure@200,310*0.5', say: [['potato', 'X marks the spot, matey!']] },
		{ bg: 'beach', kid: 'point:confused', cast: 'potato:sly', sfx: 'DIG DIG DIG!', say: [['kid', 'The map is upside down.'], ['potato', 'Then we dig UP!']] },
		end(c, { bg: 'sky', kid: 'up', cast: 'potato:love@280,280', props: 'treasure@200,140~-10', sfx: 'KA-CHING!', say: [['potato', 'The treasure was in the CLOUDS all along!']] },
			{ bg: 'beach', kid: 'shrug:sweat', cast: 'potato:happy', props: 'socks@200,320', say: [['potato', 'Treasure! …It be socks.'], ['kid', 'Pirate socks?']] })
	] })),
	J('sandwich-hero', ['general'], ['sandwich'], (c) => ({ title: 'Super Sandwich Saves the Day', beats: [
		{ bg: 'kitchen', kid: 'down:sweat', cast: 'sandwich:happy', say: [['kid', 'I am SO hungry after my Daily Dash.'], ['sandwich', 'Fear not!']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'sandwich:angry*1.2~-15@260,300', fx: 'speed', sfx: 'WHOOSH!', say: [['sandwich', 'I AM SUPER SANDWICH!']] },
		end(c, { bg: 'kitchen', kid: 'up:love', cast: 'sandwich:love', props: 'trophy@200,300*0.7', say: [['sandwich', 'Please… do NOT eat me.'], ['kid', 'You are my best friend now.']] },
			{ bg: 'kitchen', kid: 'hip:confused', cast: 'sandwich:sad@300,330*0.6', say: [['sandwich', 'Someone already ate my left half.'], ['kid', 'Gary.']] })
	] })),
	J('calculator-strike', ['general'], ['calculator'], (c) => ({ title: 'The Calculators Go On Strike', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'calculator:angry', say: [['calculator', 'We refuse to do sums! NO CALCULATORS IN SATS ANYWAY!']] },
		{ bg: 'classroom', kid: 'out:shock', cast: 'calculator:angry@210,330*0.7 calculator:angry@300,330*0.8', sfx: 'BEEP BEEP BOO!', say: [['calculator', 'Who will count now? HAHA!']] },
		end(c, { bg: 'classroom', kid: 'up', cast: 'calculator:shock@300,330*0.8', say: [['kid', 'My BRAIN will. It has excellent batteries.'], ['calculator', 'She does not even need solar!']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'calculator:love@300,330*0.8', say: [['calculator', 'Fine. We will be a xylophone.'], ['kid', 'Beep-boop-bong?']] })
	] })),
	J('owl-teacher', ['general'], ['owl'], (c) => ({ title: 'Professor Owl\'s Pop Quiz', beats: [
		{ bg: 'classroom', kid: 'down', cast: 'owl:sly', say: [['owl', 'POP QUIZ! Hoo hoo!'], ['kid', 'Uh oh.']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'owl:happy', props: 'balloons@200,140', sfx: 'POP! POP! POP!', say: [['owl', 'A quiz… about BALLOONS!']] },
		end(c, { bg: 'classroom', kid: 'up:confetti', cast: 'owl:love', sfx: 'TA-DAA!', say: [['kid', `I aced it! ${c.stars} stars today!`], ['owl', 'Hoo-ray for you!']] },
			{ bg: 'classroom', kid: 'shrug:confused', cast: 'owl:happy', say: [['owl', 'Question 1: what is a balloon?'], ['kid', 'Air in a coat?']] })
	] })),
	J('alien-abduction', ['general'], ['alien'], (c) => ({ title: `Zorp Kidnaps ${c.name}'s Brain`, beats: [
		{ bg: 'park', kid: 'wave', cast: 'alien:sly', props: 'rocket@300,200~10', say: [['alien', 'We have heard of your MIGHTY BRAIN.']] },
		{ bg: 'space', kid: 'up:shock~15', cast: 'alien:happy', fx: 'stars', sfx: 'BEAM ME UP!', say: [['alien', 'We need help with our homework.']] },
		end(c, { bg: 'space', kid: 'hip', cast: 'alien:love', props: 'trophy@200,300', say: [['kid', 'Easy! It is just maths with more tentacles.'], ['alien', 'Earth child… is GENIUS.']] },
			{ bg: 'space', kid: 'shrug:dizzy', cast: 'alien:happy', say: [['alien', 'Our homework is 4,000 pages.'], ['kid', 'I need a snack first.']] })
	] })),
	J('cloud-picnic', ['general'], ['cloud'], (c) => ({ title: 'The Grumpcloud Picnic', beats: [
		{ bg: 'park', kid: 'wave', cast: 'cloud:sad@280,170', props: 'cake@200,300*0.7', say: [['kid', 'Perfect day for a picnic!'], ['cloud', 'Not if I have anything to do with it.']] },
		{ bg: 'park', kid: 'out:water', cast: 'cloud:angry@280,160*1.3', sfx: 'DRIP DRIP DOWNPOUR!', say: [['cloud', 'RAIN! SO MUCH RAIN!']] },
		end(c, { bg: 'park', kid: 'up', cast: 'cloud:love@280,160', props: 'rainbow@190,200', fx: 'stars', sfx: 'RAINBOW!', say: [['kid', 'Rain plus sun equals… RAINBOW!'], ['cloud', 'I… made something pretty?']] },
			{ bg: 'park', kid: 'down:water', cast: 'cloud:happy@280,160', say: [['cloud', 'Soggy cake for everyone!'], ['kid', 'Cake soup. Not bad.']] })
	] })),
	J('sock-monster', ['general'], ['sock'], (c) => ({ title: 'The Sock Monster Returns', beats: [
		{ bg: 'bedroom', cap: 'Laundry day…', kid: 'down', cast: 'sock:sly', say: [['sock', 'I have eaten 1,000 left socks.']] },
		{ bg: 'bedroom', kid: 'out:shock', cast: 'sock:happy*1.6@290,345', sfx: 'BURRRP!', say: [['sock', 'Now I want… RIGHT socks!']] },
		end(c, { bg: 'bedroom', kid: 'hip', cast: 'sock:love@290,345', props: 'socks@150,320', say: [['kid', 'Give back 500 pairs and we will call it even.'], ['sock', 'You drive a hard bargain.']] },
			{ bg: 'bedroom', kid: 'shrug:sweat', cast: 'sock:happy*1.6@290,345', say: [['sock', 'I have eaten your socks. And your shoes. And your door.'], ['kid', 'Not the door!']] })
	] })),
	J('duck-army', ['general'], ['duck'], (c) => ({ title: 'Attack of the Rubber Ducks', beats: [
		{ bg: 'underwater', kid: 'down:water', props: 'duckie@200,140', say: [['kid', 'Bath time is relaxing.']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'duck:angry@200,330*0.6 duck:angry@300,330*0.8', props: 'duckie@120,200*0.8', sfx: 'SQUEAK SQUEAK!', say: [['duck', 'WE WANT A BIGGER BATH!']] },
		end(c, { bg: 'beach', kid: 'up+ride', cast: 'duck:love', props: 'duckie@300,280', fx: 'speed', sfx: 'WHEEE!', say: [['kid', 'The biggest bath is the SEA!'], ['duck', 'Squeak of joy!']] },
			{ bg: 'underwater', kid: 'shrug:water', cast: 'duck:happy', say: [['duck', 'We will share your bath. All 40 of us.'], ['kid', 'Cosy.']] })
	] })),
	J('dragon-sneeze', ['general'], ['dragon'], (c) => ({ title: 'Achoo-ga the Dragon', beats: [
		{ bg: 'castle', kid: 'wave', cast: 'dragon:sad', say: [['dragon', 'I have a cold. I might… a-a-a…']] },
		{ bg: 'burst', kid: 'out:soot', cast: 'dragon:shock', sfx: 'A-CHOOOOO!', fx: 'burst', say: [['kid', 'My eyebrows!']] },
		end(c, { bg: 'kitchen', kid: 'up', cast: 'dragon:love', props: 'cake@200,290', say: [['kid', 'Your sneeze baked a CAKE!'], ['dragon', 'Bless me!']] },
			{ bg: 'castle', kid: 'down:soot', cast: 'dragon:happy', say: [['dragon', 'Sorry. Tissue?'], ['kid', 'A fireproof one, please.']] })
	] })),
	J('pencil-race', ['general'], ['pencil', 'stapler'], (c) => ({ title: 'The Great Desk Race', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'pencil:happy@220,330*0.8 stapler:sly@320,330*0.8', say: [['kid', 'On your marks…'], ['stapler', 'I shall WIN. Mwahaha.']] },
		{ bg: 'classroom', kid: 'out:shock', cast: 'pencil:angry~-30@230,310*0.8 stapler:angry@320,330*0.8', fx: 'speed', sfx: 'ZOOOM!|CHUNK!', say: [['pencil', 'He stapled my laces!']] },
		end(c, { bg: 'classroom', kid: 'up+ride', cast: 'pencil:love@230,330*0.8', props: 'trophy@320,300*0.7', sfx: 'WINNER!', say: [['kid', 'Hop on, Pencilina! WE ride!']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'pencil:dizzy@230,330*0.8 stapler:dizzy@320,330*0.8', say: [['kid', 'Everyone fell off the desk.'], ['stapler', 'Draw.']] })
	] })),
	J('robo-chef-soup', ['general'], ['robochef'], (c) => ({ title: 'Chef Bot-a-Lot\'s Mystery Soup', beats: [
		{ bg: 'kitchen', kid: 'down', cast: 'robochef:happy', say: [['robochef', 'Today\'s soup: everything in the fridge!']] },
		{ bg: 'kitchen', kid: 'out:shock', cast: 'robochef:sly', props: 'socks@220,170 banana@280,130 duckie@180,120', sfx: 'BLUB BLUB!', say: [['kid', 'Is that… a SOCK?']] },
		end(c, { bg: 'kitchen', kid: 'up:love', cast: 'robochef:love', say: [['kid', 'Surprisingly… DELICIOUS!'], ['robochef', 'Secret ingredient: chaos.']] },
			{ bg: 'kitchen', kid: 'down:sweat', cast: 'robochef:happy', props: 'duckie@200,250', say: [['robochef', 'Your soup is quacking.'], ['kid', 'I will have toast.']] })
	] })),
	J('trampoline-moon', ['general'], ['alien'], (c) => ({ title: 'Trampoline to the Moon', beats: [
		{ bg: 'park', kid: 'up', props: 'trampoline@120,350', say: [['kid', 'Higher! HIGHER!']] },
		{ bg: 'sky', kid: 'up:shock~10@140,240', fx: 'speed', sfx: 'BOOOOING!', say: [['kid', 'TOO HIGH!']] },
		end(c, { bg: 'space', kid: 'wave', cast: 'alien:love', say: [['alien', 'Welcome to the Moon! Biscuit?'], ['kid', 'Best. Bounce. EVER.']] },
			{ bg: 'park', kid: 'down:dizzy', props: 'trampoline@120,350', say: [['kid', 'I bounced to the Moon and back.'], ...(c.pet ? [petLine(c, 'Again! Again!')] : [])] })
	] })),
	J('pet-takeover', ['general'], ['owl'], (c) => ({ title: c.pet ? `The ${c.pet} Takes Over` : 'Who\'s the Boss?', beats: [
		{ bg: 'bedroom', kid: 'down', say: [['kid', 'Right. Time for my Daily Dash.'], ...(c.pet ? [petLine(c, 'I will help!')] : [])] },
		{ bg: 'classroom', kid: 'out:shock', cast: 'owl:shock', sfx: 'SQUEAK!|FLAP!', say: [['owl', c.pet ? `Is the ${c.pet} doing your SATs?!` : 'Who is doing your SATs?!']] },
		end(c, { bg: 'classroom', kid: 'up:confetti', cast: 'owl:love', props: 'trophy@200,300*0.7', say: [['kid', 'Teamwork! But I did ALL the thinking.'], ['owl', 'Full marks to the human.']] },
			{ bg: 'classroom', kid: 'shrug', cast: 'owl:happy', say: [['owl', c.pet ? `The ${c.pet} got 2 marks. You got the rest.` : 'Good try! Again tomorrow!'], ['kid', 'We are a team.']] })
	] })),
	J('cannon-confetti', ['general'], ['potato', 'jellyking'], (c) => ({ title: 'The Celebration Cannon', beats: [
		{ bg: 'stage', kid: 'wave', cast: 'potato:happy@230,330*0.8 jellyking:happy@320,330*0.8', props: 'cannon@180,300*0.8', say: [['potato', `Fire the cannon for ${c.name}!`]] },
		{ bg: 'burst', kid: 'out:shock', cast: 'jellyking:shock', sfx: 'KA-BOOOOM!', fx: 'burst', say: [['jellyking', 'Was it meant to be THAT big?!']] },
		end(c, { bg: 'stage', kid: 'up:confetti', cast: 'potato:love@230,330*0.8 jellyking:love@320,330*0.8', sfx: 'HOORAY!', say: [['kid', 'Confetti for EVERYONE!']] },
			{ bg: 'stage', kid: 'down:confetti', cast: 'jellyking:dizzy', say: [['jellyking', 'Now there is confetti in my jelly.'], ['kid', 'Sprinkles!']] })
	] })),
	J('banana-slip', ['general'], ['pigeon'], (c) => ({ title: 'The Banana Incident', beats: [
		{ bg: 'park', kid: 'point', cast: 'pigeon:sly', props: 'banana@200,330', say: [['pigeon', 'Nobody step on that banana. Coo.']] },
		{ bg: 'sky', kid: 'out:shock~40@150,250', cast: 'pigeon:shock@300,330', fx: 'speed', sfx: 'WHEEEE-OOPS!', say: [['kid', 'I STEPPED ON IT!']] },
		end(c, { bg: 'park', kid: 'up', cast: 'pigeon:love', props: 'trophy@120,300*0.6', sfx: 'PERFECT 10!', say: [['pigeon', 'A triple backflip! The judges say 10!']] },
			{ bg: 'park', kid: 'down:dizzy', cast: 'pigeon:happy', props: 'banana@220,330', say: [['pigeon', 'Want to go again?'], ['kid', 'NO.']] })
	] })),
	J('magnet-mischief', ['general'], ['homeworkbot', 'calculator'], (c) => ({ title: 'The Mega Magnet', beats: [
		{ bg: 'lab', kid: 'point', props: 'magnet@250,220', say: [['kid', 'A super magnet! What could go wrong?']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'homeworkbot:shock~25@240,300*0.7 calculator:shock~-25@330,300*0.7', fx: 'speed', sfx: 'KLANG! KLONG!', say: [['homeworkbot', 'WE ARE STUCK TOGETHER!']] },
		end(c, { bg: 'lab', kid: 'hip', cast: 'homeworkbot:love@240,330*0.7 calculator:love@330,330*0.7', say: [['calculator', 'Actually… we make a great team.'], ['kid', 'Robo-Calc-Work!']] },
			{ bg: 'lab', kid: 'down:sweat', cast: 'homeworkbot:dizzy@240,330*0.7 calculator:dizzy@330,330*0.7', props: 'magnet@120,180', say: [['kid', 'Now the FRIDGE is coming.']] })
	] })),
	J('book-avalanche', ['general'], ['owl'], (c) => ({ title: 'Library Landslide', beats: [
		{ bg: 'classroom', kid: 'point', cast: 'owl:happy', props: 'books@200,300', say: [['owl', 'Take ONE book, carefully.']] },
		{ bg: 'burst', kid: 'out:shock', cast: 'owl:shock', props: 'books@140,140*1.2~20 books@260,110~-25 books@200,240~10', sfx: 'THUD-THUD-THUD!', say: [['kid', 'I pulled the BOTTOM one!']] },
		end(c, { bg: 'classroom', kid: 'up', cast: 'owl:love', props: 'books@120,310 books@250,310', say: [['kid', 'Now I have 300 books to read!'], ['owl', 'A true scholar!']] },
			{ bg: 'classroom', kid: 'down:dizzy', cast: 'owl:happy', props: 'books@180,320', say: [['owl', 'You are a book sandwich.'], ['kid', 'Reading from the inside.']] })
	] })),
	J('ghost-race', ['general'], ['alien'], (c) => ({ title: `${c.name} Races Her Ghost`, beats: [
		{ bg: 'park', kid: 'point+ride', cast: 'alien:happy', say: [['alien', 'Your ghost from yesterday wants a rematch!']] },
		{ bg: 'burst', kid: 'out:shock+ride~-10', fx: 'speed', sfx: 'VROOOOM!', say: [['kid', 'She is FAST! She is ME!']] },
		end(c, { bg: 'park', kid: 'up:confetti+ride', cast: 'alien:love', props: 'trophy@300,300*0.7', sfx: 'NEW RECORD!', say: [['kid', 'Beat my own ghost! Today-me is the best me!']] },
			{ bg: 'park', kid: 'shrug+ride', cast: 'alien:happy', say: [['alien', 'The ghost won. By a nose.'], ['kid', 'Tomorrow-me will get her.']] })
	] }))
];

// a second helping: quick-fire general gags so strips stay fresh for months
const QUICK: [string, string, CastId, BgId, string, string, string, string][] = [
	// id, title, co-star, background, setup line (co-star), panic line (kid), win line (kid), oops line (co-star)
	['jelly-sea', 'Jelly at Sea', 'jellyking', 'beach', 'I am going swimming!', 'You will MELT, your majesty!', 'Jelly lifeboat: deployed!', 'I am now a jelly puddle. Very relaxing.'],
	['stapler-art', 'Doctor Staples Makes Art', 'stapler', 'classroom', 'I shall make a SCULPTURE… of STAPLES!', 'It is 3 metres tall!', 'Best art project EVER. Gold star!', 'It is a sculpture of… a stapler.'],
	['pigeon-chips', 'Chips Ahoy, Gary!', 'pigeon', 'beach', 'Is that a CHIP?', 'He has brought 400 friends!', 'Chips for everyone, in neat rows!', 'Coo. Mine now.'],
	['potato-dance', 'The Potato Polka', 'potato', 'stage', 'Teach me to dance, matey!', 'His legs are SO short!', 'Captain Spud: dance champion!', 'I be a mashed potato now.'],
	['robot-birthday', 'Robo-Homework\'s Birthday', 'homeworkbot', 'bedroom', 'It is my birthday. I want… MORE HOMEWORK.', 'He is eating my maths book!', 'Happy birthday! I wrapped a worksheet!', 'I ate the cake. It was paper.'],
	['owl-night', 'Professor Owl Stays Up Late', 'owl', 'bedroom', 'Owls stay up ALL night. Revision time!', 'It is 3 in the morning!', 'One quick quiz, then bed!', 'Zzz… I fell asleep first. Hoo.'],
	['dragon-bath', 'Bath Time for Divvy', 'dragon', 'underwater', 'I need a bath. A HOT one.', 'He boiled the whole pool!', 'Hot tub for everyone!', 'Now the pool is soup.'],
	['alien-snack', 'Zorp Tries Toast', 'alien', 'kitchen', 'What is this "TOAST"?', 'He put it in his EAR!', 'Toast: mouth first. Lesson done!', 'Toast is now my hat.'],
	['sock-wedding', 'The Sock Wedding', 'sock', 'stage', 'I have found my missing PAIR!', 'They are getting MARRIED?!', 'I now pronounce you… a pair!', 'We are both left socks. Awkward.'],
	['sandwich-gym', 'Sir Sandwich Gets Fit', 'sandwich', 'park', 'I must become a… TOASTIE!', 'He is doing press-ups!', 'Golden, crispy, and STRONG!', 'I am just warm bread now.'],
	['cloud-holiday', 'Grumpcloud Goes on Holiday', 'cloud', 'beach', 'I deserve a holiday. In the SUN.', 'You are raining on the beach!', 'He made a splash pool. Genius!', 'Holiday cancelled. Due to me.'],
	['calc-karaoke', 'Calcu-Later Sings', 'calculator', 'stage', 'I will sing… in NUMBERS!', '"Seven-eight-nine, OH YEAH!"', 'A number one hit! Literally!', 'Error. Song not found.'],
	['pencil-rocket', 'Pencilina Blasts Off', 'pencil', 'space', 'I am pointy. I am basically a ROCKET.', 'She is going to SPACE!', 'First pencil on the Moon!', 'I wrote "help" in the stars.'],
	['gremlin-party', 'The Gremlins Throw a Party', 'gremlin', 'bedroom', 'Party! In your BEDROOM!', 'They stole all the punctuation!', 'Party over. Commas returned!', 'There are crisps in my bed now.'],
	['duck-detective', 'Detective Duck', 'duck', 'classroom', 'Someone ate the last biscuit. I will find them!', 'He is following ME!', 'It was Gary. Case closed!', 'It was… me. Quack.'],
	['chef-giant', 'Chef Bot\'s Giant Burger', 'robochef', 'park', 'A burger as big as a BUS!', 'It is rolling down the hill!', 'Burger caught! Lunch for the whole school!', 'It is in the pond now. Duck burger.']
];
for (const [id, title, star, bg, setup, panic, win, oops] of QUICK)
	JOKES.push(J(id, ['general'], [star], (c) => ({ title, beats: [
		{ bg, kid: 'wave', cast: `${star}:happy`, say: [[star, setup]] },
		{ bg: c.r() < 0.5 ? 'burst' : bg, kid: 'out:shock', cast: `${star}:${pick(c, ['shock', 'sly', 'angry'])}`, fx: pick(c, ['speed', 'burst']), sfx: pick(c, ['KA-BLAMMO!', 'WHAMMO!', 'KER-SPLAT!', 'BOINNNG!', 'ZOINKS!']), say: [['kid', panic.toUpperCase()]] },
		end(c, { bg, kid: 'up:confetti', cast: `${star}:love`, sfx: pick(c, ['HOORAY!', 'TA-DAA!', 'YESSS!']), say: [['kid', win]] },
			{ bg, kid: 'shrug:sweat', cast: `${star}:dizzy`, say: [[star, oops]] })
	] })));

// topic-flavoured fill-ins: one per theme, using whatever she practised today
const TOPIC_GAGS: [Theme, CastId, string, string][] = [
	['fractions', 'robochef', 'I cut everything into quarters. Even the CHAIRS.', 'A quarter of a chair is just a stool.'],
	['percent', 'calculator', 'I am 100% sure… 50% of the time.', 'That is 50% sure. Do the maths!'],
	['decimals', 'gremlin', 'I hid the decimal point in your sandwich!', 'Found it! It was the crunchy bit.'],
	['division', 'dragon', 'I divided my treasure… by ZERO!', 'You cannot divide by zero, Divvy!'],
	['multiply', 'alien', 'I multiplied myself by 10!', '10 Zorps. 30 eyes. Too many eyes!'],
	['placevalue', 'owl', 'The digit 7 moved to the thousands. It is now RICH.', '7,000! It bought a tiny castle.'],
	['addsub', 'pencil', 'I added 1 to infinity!', 'Infinity plus one is still infinity, Pencilina!'],
	['measure', 'pigeon', 'I am exactly 2 metres of pigeon.', 'That is 200 centimetres of COO.'],
	['commas', 'gremlin', 'I put commas, EVERYWHERE, in your, story!', 'Only where, they are NEEDED!'],
	['apostrophes', 'sock', 'Is this the sock\'s or the socks\'?', 'Both! One sock. Many socks. Two apostrophes!'],
	['speech', 'duck', '"Quack," said the duck.', 'Inverted commas round the QUACK. Perfect.'],
	['colons', 'stapler', 'I need three things: paper, staples, POWER!', 'A colon before a list. Evil but correct.'],
	['passive', 'robochef', 'The cookies were eaten.', 'By you! Active voice, Chef!'],
	['tense', 'homeworkbot', 'I will have been doing homework yesterday.', 'That is THREE tenses at once!'],
	['prefixes', 'sandwich', 'I am super-mega-ultra-sandwich!', 'Those are a LOT of prefixes.'],
	['wordclass', 'jellyking', 'I am a noun. A WOBBLY noun.', 'Wobbly is the adjective, your majesty!'],
	['clauses', 'potato', 'I sailed, because I wanted treasure, although I cannot swim.', 'Two subordinate clauses! Bravo, Captain!'],
	['spelling', 'owl', 'Spell "rhythm"!', 'R-H-Y-T-H-M. No vowels needed!']
];
for (const [theme, star, line, answer] of TOPIC_GAGS)
	JOKES.push(J(`topic-${theme}`, [theme], [star], (c) => ({ title: `${c.name} and the ${c.topic.replace(/\b\w/g, (m) => m.toUpperCase())} Mayhem`, beats: [
		{ bg: 'classroom', cap: `Today: ${c.topic}!`, kid: 'point', cast: `${star}:sly`, say: [[star, line]] },
		{ bg: 'burst', kid: 'out:shock', cast: `${star}:happy`, fx: 'burst', sfx: pick(c, ['WHAT?!', 'KA-POW!', 'NOOOO!']), say: [['kid', 'THAT IS NOT HOW IT WORKS!']] },
		end(c, { bg: 'classroom', kid: 'hip:idea', cast: `${star}:love`, sfx: 'NAILED IT!', say: [['kid', answer]] },
			{ bg: 'classroom', kid: 'shrug', cast: `${star}:dizzy`, say: [['kid', answer], [star, `Grr. Rematch TOMORROW, ${c.name}!`]] })
	] })));
