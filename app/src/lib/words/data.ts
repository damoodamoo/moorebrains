// Seed word lists (England national curriculum statutory spellings).
// Format per line: word|tricky bits (comma-separated substrings, matched in order)|sentence
// KS2 spelling-rule words live in ks2.ts.
// Edit freely — the database re-syncs tricky bits and sentences from here on startup.

import { KS2 } from './ks2.ts';

export type ListId = 'y56' | 'y34' | 'y2' | 'y1' | 'ks2';

export const LIST_NAMES: Record<ListId, string> = {
	y56: 'Year 5–6 statutory list',
	y34: 'Year 3–4 statutory list',
	y2: 'Year 2 common exception words',
	y1: 'Year 1 common exception words',
	ks2: 'KS2 spelling rules'
};

const Y56 = `
equip|qu|We need to equip the team with new boots.
equipped|qu,pp|The explorers were equipped with torches.
immediate|mm,ate|The doctor gave immediate help.
sincerely|ere,ly|Yours sincerely, Mrs Patel.
accommodate|cc,mm|The hotel can accommodate forty guests.
accompany|cc|Will you accompany me to the shops?
according|cc|According to the map, the treasure is buried here.
achieve|ie|If you practise, you will achieve your goal.
aggressive|gg,ss|The aggressive goose chased us across the field.
amateur|eur|She is an amateur painter who paints for fun.
ancient|ci|The ancient temple was hidden in the jungle.
apparent|pp,e|It was apparent that someone had eaten the cake.
appreciate|pp,ci|I really appreciate your help.
attached|tt,ch|The label was attached to the parcel.
available|ai|Are there any seats available?
average|er|The average age of the class is ten.
awkward|wk|There was an awkward silence after the joke.
bargain|ai|The bike was a bargain at only ten pounds.
bruise|ui|She had a purple bruise on her knee.
category|eg|Pick a category for the quiz.
cemetery|ery|The old church has a cemetery behind it.
committee|mm,tt,ee|The committee voted to build a new playground.
communicate|mm|Dolphins communicate using clicks and whistles.
community|mm|Our community planted trees in the park.
competition|pe|She won first prize in the competition.
conscience|sc|His conscience told him to own up.
conscious|sc|The patient was awake and conscious.
controversy|ro|The new rule caused a lot of controversy.
convenience|e,ie|The shop is open late for our convenience.
correspond|rr|Pen pals correspond by writing letters.
criticise|ise|It is unkind to criticise someone's drawing.
curiosity|os|Curiosity made the cat peek inside the box.
definite|ite|We need a definite answer by Friday.
desperate|pe|The desperate explorer searched for water.
determined|ine|She was determined to finish the race.
develop|op|Tadpoles develop into frogs.
dictionary|ion|Look the word up in the dictionary.
disastrous|str|The picnic was disastrous because of the storm.
embarrass|rr,ss|Please don't embarrass me in front of my friends.
environment|onm|We must protect the environment.
equipment|qu|The climbing equipment was kept in a shed.
especially|es,ll|I love fruit, especially strawberries.
exaggerate|gg|Don't exaggerate, it wasn't that big!
excellent|xc,ll|That was an excellent goal.
existence|ence|Do you believe in the existence of dragons?
explanation|an|The teacher gave a clear explanation.
familiar|iar|The song sounded familiar.
foreign|eign|We heard a foreign language on holiday.
forty|or|There are forty children in the choir.
frequently|qu|It frequently rains in Manchester.
government|nm|The government makes the country's laws.
guarantee|ua,ee|I guarantee you will love this book.
harass|r,ss|The seagulls harass people eating chips.
hindrance|dr|The heavy bag was a hindrance on the hike.
identity|ent|The spy kept her identity a secret.
immediately|mm,e|Come here immediately!
individual|ua|Each individual gets a turn.
interfere|ere|Please don't interfere with my experiment.
interrupt|rr|It is rude to interrupt when someone is talking.
language|ua|French is the language spoken in France.
leisure|ei|Reading is my favourite leisure activity.
lightning|tn|A flash of lightning lit up the sky.
marvellous|ll,ous|We had a marvellous time at the seaside.
mischievous|ie,ous|The mischievous monkey stole my hat.
muscle|sc|Your heart is a muscle that never rests.
necessary|c,ss|Is it necessary to bring a coat?
neighbour|eigh|Our neighbour has a very fluffy cat.
nuisance|ui|The buzzing fly was a nuisance.
occupy|cc|Puzzles occupy my little sister for hours.
occur|cc|Earthquakes rarely occur in Britain.
opportunity|pp|This is a great opportunity to learn.
parliament|ia|Laws are debated in Parliament.
persuade|ua|Can I persuade you to try the curry?
physical|phy|Football is a very physical sport.
prejudice|ice|It is wrong to judge people with prejudice.
privilege|ege|It was a privilege to meet the author.
profession|f,ss|Nursing is a caring profession.
programme|mme|We watched a programme about sharks.
pronunciation|nun|Check the pronunciation of the word.
queue|ueue|We waited in a long queue for ice cream.
recognise|g|I didn't recognise you with your new haircut.
recommend|c,mm|I recommend the chocolate cake.
relevant|ant|Only include relevant information.
restaurant|au|We had pizza at the Italian restaurant.
rhyme|hy|Can you think of a word that will rhyme with cat?
rhythm|h,th|We clapped along to the rhythm of the drums.
sacrifice|i|The knight made a brave sacrifice.
secretary|ary|The secretary answered the phone.
shoulder|ou|The parrot sat on the pirate's shoulder.
signature|gn|Please write your signature at the bottom.
sincere|ce|She gave a sincere apology.
soldier|di|The soldier stood guard at the gate.
stomach|ach|My stomach rumbled before lunch.
sufficient|ff,ci|We had sufficient food for the whole trip.
suggest|gg|I suggest we leave early to beat the traffic.
symbol|y|The heart is a symbol of love.
system|y|The solar system has eight planets.
temperature|er|The temperature dropped below freezing.
thorough|ough|Give your teeth a thorough brush.
twelfth|fth|My birthday is on the twelfth of May.
variety|ie|The shop sells a variety of sweets.
vegetable|ge|Broccoli is my favourite vegetable.
vehicle|hi|A tractor is a farm vehicle.
yacht|ac|A white yacht sailed across the bay.
`;

const Y34 = `
accidentally|cc,ally|I accidentally knocked over my drink.
actually|ua,ll|It's actually quite easy.
February|ru|My birthday is in February.
forwards|ar|Take two steps forwards.
occasionally|cc,s,ll|We occasionally have pizza on Fridays.
possession|ss,ss|The ball is in our possession.
accident|cc|It was an accident, I didn't mean to.
actual|ua|What was the actual time of the race?
address|dd,ss|Write the address on the envelope.
answer|w|Put your hand up to answer the question.
appear|pp|Stars appear when the sky gets dark.
arrive|rr|What time will the train arrive?
believe|ie|I believe you can do it.
bicycle|cy|She rode her bicycle to school.
breath|ea|Take a deep breath before you dive.
breathe|the|Fish breathe through their gills.
build|ui|Let's build a sandcastle.
business|si|Dad runs a small business.
calendar|ar|Mark the date on the calendar.
caught|augh|The goalkeeper caught the ball.
centre|re|We met in the centre of town.
century|u|The castle was built in the twelfth century.
certain|ai|Are you certain you locked the door?
circle|irc|Draw a circle with a compass.
complete|ete|Complete the puzzle before lunch.
consider|er|Please consider my idea.
continue|ue|We will continue the story tomorrow.
decide|c|You decide which film we watch.
describe|sc|Can you describe the monster?
different|ffer|Everyone has a different favourite colour.
difficult|ff|Maths can be difficult at first.
disappear|s,pp|Magicians can make rabbits disappear.
early|ea|I woke up early on my birthday.
earth|ea|The Earth goes round the Sun.
eight|eigh|An octopus has eight arms.
eighth|hth|She came eighth in the race.
enough|ough|Have you had enough to eat?
exercise|x,c|Exercise keeps you healthy.
experience|ie|Visiting the zoo was a great experience.
experiment|ime|We did an experiment with magnets.
extreme|eme|The desert has extreme heat.
famous|ous|The famous singer waved to the crowd.
favourite|our|Blue is my favourite colour.
forward|ar|Take one step forward.
fruit|ui|An apple is a healthy fruit.
grammar|ar|We practised our grammar in English.
group|ou|Get into a group of four.
guard|ua|A dragon will guard the treasure.
guide|ui|The guide showed us round the castle.
heard|ea|I heard a strange noise.
heart|ea|Your heart pumps blood round your body.
height|eigh|Measure the height of the sunflower.
history|or|We are learning about Roman history.
imagine|g|Imagine you could fly.
increase|ea|Prices increase every year.
important|ant|It is important to drink water.
interest|er|I have an interest in dinosaurs.
island|s|The pirates sailed to a desert island.
knowledge|k,dge|Her knowledge of space is amazing.
learn|ea|We learn new words every week.
length|gth|Measure the length of the table.
library|rar|I borrowed a book from the library.
material|ia|The dress was made of soft material.
medicine|ci|Take your medicine after dinner.
mention|tion|Did she mention the party?
minute|ute|Wait a minute, please.
natural|ur|Honey is a natural sweetener.
naughty|augh|The naughty puppy chewed my slipper.
notice|ice|Did you notice the new sign?
occasion|cc,s|A wedding is a special occasion.
often|t|I often walk the dog after school.
opposite|pp|The shop is opposite the park.
ordinary|ary|It was just an ordinary day.
particular|ul|Do you want a particular colour?
peculiar|iar|The soup had a peculiar smell.
perhaps|rh|Perhaps it will snow tomorrow.
popular|ar|Football is a popular sport.
position|si|What position do you play in netball?
possess|ss,ss|Do you possess a magic wand?
possible|ible|Anything is possible if you try.
potatoes|oes|We had roast potatoes for dinner.
pressure|ss|Check the pressure in your bike tyres.
probably|ably|It will probably rain later.
promise|ise|I promise to tidy my room.
purpose|ose|What is the purpose of this button?
quarter|ua|A quarter of the pizza is left.
question|tion|Can I ask a question?
recent|ce|Show me your most recent drawing.
regular|ar|Brush your teeth at regular times.
reign|eig|The queen had a long reign.
remember|mb|Remember to bring your PE kit.
sentence|ence|Write a sentence about your weekend.
separate|par|Keep the eggs separate from the flour.
special|ci|Today is a very special day.
straight|aigh|Draw a straight line with a ruler.
strange|ge|A strange light appeared in the sky.
strength|gth|The superhero showed her strength.
suppose|pp|I suppose we could try again.
surprise|r|We planned a surprise party for Gran.
therefore|fore|It was raining, therefore we stayed in.
though|ough|It was sunny, even though it was cold.
although|ough|I went outside, although it was raining.
thought|ough|I thought I heard a knock at the door.
through|ough|The train went through a long tunnel.
various|ious|There are various ways to solve the puzzle.
weight|eigh|What is the weight of the parcel?
woman|an|The woman waved from the boat.
women|en|The women sang in the choir.
`;

const Y2 = `
door|oo|Please shut the door.
floor|oo|My toys are all over the floor.
poor|oo|The poor puppy was cold and wet.
because|au|I wore my wellies because it was raining.
find|i|Can you find my teddy?
kind|i|It was kind of you to share.
mind|i|Do you mind if I sit here?
behind|i|The cat is hiding behind the sofa.
child|i|Every child gets a sticker.
children|ren|The children played in the park.
wild|i|A fox is a wild animal.
climb|mb|Can you climb to the top of the tree?
most|o|I like strawberries the most.
only|o|I only have one sock on!
both|o|We both like ice cream.
old|o|My grandad's car is very old.
cold|o|It is cold outside, wear a hat.
gold|o|The pirate found a chest of gold.
hold|o|Hold my hand when we cross the road.
told|o|Mum told me a funny story.
every|e,y|I brush my teeth every day.
everybody|ery|Everybody clapped at the end.
even|en|Even the teacher laughed.
great|ea|We had a great time at the beach.
break|ea|Be careful not to break the vase.
steak|ea|Dad cooked steak for dinner.
pretty|e,tt|What a pretty flower!
beautiful|eau|The butterfly has beautiful wings.
after|a|We can play after lunch.
fast|a|The cheetah runs very fast.
last|a|I came last in the egg and spoon race.
past|a|We walked past the bakery.
father|a|My father makes the best pancakes.
class|ss|Our class went on a trip to the zoo.
grass|ss|The grass is wet in the morning.
pass|ss|Please pass me the ketchup.
plant|a|We watered the plant every day.
path|a|Follow the path through the woods.
bath|a|I splash about in the bath.
hour|h|We waited for an hour.
move|o,e|Can you move your chair?
prove|o|Can you prove it?
improve|o|Practice will help you improve.
sure|ure|Are you sure?
sugar|s,ar|Do you take sugar in your tea?
eye|ye|I have something in my eye.
could|oul|Could you help me, please?
should|oul|You should wear a coat.
would|oul|Would you like a biscuit?
who|wh|Who ate all the pies?
whole|wh,e|I ate the whole pizza!
any|a|Have you got any sweets?
many|a|How many legs does a spider have?
clothes|th,es|Put your clothes in the basket.
busy|u|The shop was very busy on Saturday.
people|eo|Lots of people came to the party.
water|a|The fish swam in the cool water.
again|ai|Can we play that game again?
half|l|I ate half of the cake.
money|o|I saved my money in a piggy bank.
parents|en|My parents took us to the beach.
`;

const Y1 = `
said|ai|Mum said it was time for bed.
says|ay|My teacher says I am a good reader.
were|re|We were late for school.
was|a|It was a sunny day.
are|e|Where are my shoes?
you|ou|Thank you for the present.
your|ou|Is this your coat?
they|ey|They went to the park.
here|ere|Come and sit here.
there|ere|There is a spider in the bath!
where|wh|Where is my hat?
love|o|I love my big sister.
come|o|Come and see my den!
some|o|Can I have some juice?
one|o|I have one brother.
once|o|Once upon a time there lived a dragon.
friend|ie|My best friend lives next door.
school|ch|We walk to school every morning.
put|u|Put your coat on the peg.
push|u|Push the door to open it.
pull|u|Pull the rope as hard as you can.
full|ll|My tummy is full!
house|ou|Our house has a red door.
our|ou|This is our classroom.
today|ay|Today is my birthday!
of|f|A cup of hot chocolate, please.
do|o|What do you want to play?
to|o|We are going to the zoo.
`;

export type SeedWord = { word: string; list: ListId; tricky: string; sentence: string; rule?: string };

/** KS2 rule id → name, in curriculum order */
export const RULES: Record<string, string> = {};

function parse(list: ListId, text: string): SeedWord[] {
	let rule: string | undefined;
	const out: SeedWord[] = [];
	for (const line of text.trim().split('\n')) {
		if (line.startsWith('#')) {
			const [id, name] = line.slice(1).split('|').map((x) => x.trim());
			rule = id; RULES[id] = name;
			continue;
		}
		const [word, tricky, sentence] = line.split('|');
		out.push({ word: word.trim(), list, tricky: tricky.trim(), sentence: sentence.trim(), rule });
	}
	return out;
}

export const SEED_WORDS: SeedWord[] = [
	...parse('y56', Y56),
	...parse('y34', Y34),
	...parse('y2', Y2),
	...parse('y1', Y1),
	...parse('ks2', KS2)
];
