// SATs Cats taglines: a fresh, punny one on every page load (the hub and the password page).
// Picked on the server, so the server-rendered page and the hydrated page agree.
export const TAGLINES = [
	// cat puns
	'Purr-fect marks, every time!',
	'Paws-itively ready for May!',
	'You’ve got to be kitten me — 100%?!',
	'Fur-get stress. Get smart.',
	'Claw your way to the top!',
	'Meow-th is fun now. Seriously.',
	'The cat’s whiskers of revision!',
	'Hiss-tory is not on the test. Phew.',
	'Feline fine about fractions!',
	'Litter-ally the best way to revise!',
	'Cat-egorically brilliant!',
	'Pawsome grammar, coming right up!',
	'Fractions? Fur real? Yes!',
	'Cats have nine lives. You have six papers. Easy.',
	'Un-fur-gettable spelling!',
	// "the cat sat"
	'The cat sat on the SATs. Now it’s your turn.',
	'The cat sat the SATs and got a greater depth.',
	'Don’t just sit there. SAT there!',
	'Sit. Stay. SAT. Good kitty.',
	// comic hero
	'Faster than a speeding hairball!',
	'Nine lives. Zero worries.',
	'Grammar crime? Not on our watch!',
	'To the Litter Box… of KNOWLEDGE!',
	'Holy apostrophes, Cat-man!',
	// a bit gross
	'Cough up the answers like a hairball!',
	'Smarter than a cat. Smellier than a dog.',
	'Warning: may cause extreme cleverness.',
	'Now with 0% dog drool!',
	// grammar & maths
	'Expanded noun phrase: the very clever, extremely fluffy cat.',
	'Long division? Purr-lease, too easy!'
];

export const randomTagline = () => TAGLINES[Math.floor(Math.random() * TAGLINES.length)];
