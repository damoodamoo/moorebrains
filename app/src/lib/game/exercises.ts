// Between-room challenges, read out by the Maze Master as you travel to the next room.

export type Exercise = { emoji: string; say: string; seconds: number };

export const EXERCISES: Exercise[] = [
	{ emoji: '⭐', say: 'Do five star jumps!', seconds: 10 },
	{ emoji: '🪑', say: 'Duck under the table and count to five!', seconds: 12 },
	{ emoji: '🌀', say: 'Close your eyes and spin round three times. Carefully!', seconds: 12 },
	{ emoji: '🦩', say: 'Stand on one leg like a flamingo for ten seconds!', seconds: 12 },
	{ emoji: '🐸', say: 'Do three big frog jumps!', seconds: 10 },
	{ emoji: '🦀', say: 'Walk like a crab to the door and back!', seconds: 20 },
	{ emoji: '🗿', say: 'Freeze like a statue. Don\'t move a muscle for ten seconds!', seconds: 12 },
	{ emoji: '🙆', say: 'Touch your toes five times!', seconds: 10 },
	{ emoji: '🤖', say: 'Walk like a robot to the nearest wall and back!', seconds: 15 },
	{ emoji: '🐉', say: 'Do your loudest dragon roar!', seconds: 6 },
	{ emoji: '🥁', say: 'March on the spot and count to twenty!', seconds: 15 },
	{ emoji: '🧘', say: 'Take three deep breaths. In through your nose, out through your mouth.', seconds: 15 },
	{ emoji: '🦘', say: 'Jump as high as you can, three times!', seconds: 8 },
	{ emoji: '🐢', say: 'Crawl like a tortoise across the room!', seconds: 15 },
	{ emoji: '🤸', say: 'Do ten big arm circles!', seconds: 10 },
	{ emoji: '✋', say: 'High five everyone in the room!', seconds: 8 }
];

export function pickExercise(avoid?: string): Exercise {
	const pool = EXERCISES.filter((e) => e.say !== avoid);
	return pool[Math.floor(Math.random() * pool.length)];
}
