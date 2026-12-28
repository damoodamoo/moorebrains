// Every game in Moorebrains. The hub lists these; each game pays points into the shared economy
// (see earn() in server/db.ts) that the Style Studio spends.
export type GameInfo = {
	id: 'maze' | 'sats';
	name: string; tagline: string; href: string; ready: boolean;
	/** who it's mainly for (shown as a sticker) */
	for?: string;
	colour: string; ink: string;
};

export const GAMES: GameInfo[] = [
	{ id: 'maze', name: 'The Spelling Maze', tagline: 'Six rooms. Ten spellings each. Then the Dome!', href: '/maze', ready: true, colour: '#7ef9ff', ink: '#0b5f7a' },
	{ id: 'sats', name: 'SATs Dash', tagline: 'Race your ghost through real SATs-style questions!', href: '/sats', ready: true, for: 'Year 6', colour: '#ff7a3a', ink: '#7a2a0b' }
];
