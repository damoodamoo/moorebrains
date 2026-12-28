// Zones, rooms and the shared 3D room layout. Pure data, used by server and client.

export type ZoneId = 'temple' | 'foundry' | 'starbase' | 'castle';

export type Zone = {
	id: ZoneId;
	name: string;
	blurb: string;
	colour: string; // label colour
	light: string; // torch / lamp glow colour
};

export const ZONES: Record<ZoneId, Zone> = {
	temple: {
		id: 'temple', name: 'Jungle Temple', blurb: 'sandstone, vines and flickering torches',
		colour: '#ffd89a', light: '#ffb347',
	},
	foundry: {
		id: 'foundry', name: 'Steam Foundry', blurb: 'rivets, pipes and hissing steam',
		colour: '#e6ecf5', light: '#ff8a3d',
	},
	starbase: {
		id: 'starbase', name: 'Star Base', blurb: 'neon panels, robots and the stars outside',
		colour: '#7ef9ff', light: '#7ef9ff',
	},
	castle: {
		id: 'castle', name: 'Dragon Castle', blurb: 'stone halls, banners and candlelight',
		colour: '#f5ddb0', light: '#ffd58a',
	}
};

export type Room = { id: string; zone: ZoneId; name: string; seed: number };

export const ROOMS: Room[] = [
	{ id: 'sun-temple', zone: 'temple', name: 'The Sun Temple', seed: 11 },
	{ id: 'snake-pit', zone: 'temple', name: 'The Snake Pit', seed: 12 },
	{ id: 'jaguar-gate', zone: 'temple', name: 'Jaguar Gate', seed: 13 },
	{ id: 'boiler-room', zone: 'foundry', name: 'The Boiler Room', seed: 21 },
	{ id: 'furnace', zone: 'foundry', name: 'The Furnace', seed: 22 },
	{ id: 'cog-works', zone: 'foundry', name: 'Cog Works', seed: 23 },
	{ id: 'airlock', zone: 'starbase', name: 'The Airlock', seed: 31 },
	{ id: 'star-bridge', zone: 'starbase', name: 'Star Bridge', seed: 32 },
	{ id: 'robot-lab', zone: 'starbase', name: 'Robot Lab', seed: 33 },
	{ id: 'dragons-library', zone: 'castle', name: "The Dragon's Library", seed: 41 },
	{ id: 'armoury', zone: 'castle', name: 'The Armoury', seed: 42 },
	{ id: 'great-hall', zone: 'castle', name: 'The Great Hall', seed: 43 }
];

export const roomById = (id: string) => ROOMS.find((r) => r.id === id);

// ---- 3D layout: an octagonal room (metres). Wall 0 is in front, wall 4 (the exit) behind. ----

/** Where a challenge can hide. `off` = metres sideways along the wall (right is +). */
export type SlotKind = 'pedestal' | 'shelf' | 'high' | 'niche' | 'corner' | 'table' | 'crate' | 'floor' | 'hang';
export type Slot = { kind: SlotKind; wall: number; off: number; faint?: boolean };

export const SLOTS: Slot[] = [
	{ kind: 'pedestal', wall: 0, off: 0 },
	{ kind: 'shelf', wall: 1, off: -0.6 },
	{ kind: 'high', wall: 1, off: 0.9, faint: true },
	{ kind: 'niche', wall: 2, off: 0 },
	{ kind: 'shelf', wall: 3, off: -0.7 },
	{ kind: 'corner', wall: 3, off: 1.2, faint: true },
	{ kind: 'pedestal', wall: 4, off: -1.38 },
	{ kind: 'pedestal', wall: 4, off: 1.38 },
	{ kind: 'table', wall: 5, off: 0 },
	{ kind: 'shelf', wall: 6, off: -0.5 },
	{ kind: 'high', wall: 6, off: 0.9, faint: true },
	{ kind: 'crate', wall: 7, off: 0 },
	{ kind: 'floor', wall: 7.5, off: 0 },
	{ kind: 'hang', wall: 2.5, off: 0 }
];

export const ROOM_SECONDS = 5 * 60;
export const WORDS_PER_ROOM = 10;
export const ROOMS_PER_GAME = 6;
export const DOME_SECONDS_PER_CRYSTAL = 5;
export const DOME_MIN_SECONDS = 10;
