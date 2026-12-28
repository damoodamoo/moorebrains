// The Wardrobe catalogue: every avatar item, what it costs and when it unlocks.
// Pure data, shared by the server (to validate purchases) and the client.
//
// Points: each room you play earns its score (up to 100); every game you're in also earns the
// team's Dome score. `unlockAt` is lifetime points earned; `price` is spent from your balance.

export type SlotId =
	| 'head' | 'fur' | 'skin' | 'eyes' | 'hair' | 'hairColour' | 'outfit' | 'top' | 'topColour' | 'bottom' | 'bottomColour'
	| 'shoes' | 'hat' | 'glasses' | 'face' | 'neck' | 'back' | 'pads' | 'pet' | 'ride';

export type Item = {
	id: string; slot: SlotId; name: string; icon: string;
	price: number; unlockAt: number;
	colour?: string; // swatch for colour slots
	tip?: string; // second colour (ombré hair)
};

export type Slot = { id: SlotId; name: string; icon: string; optional?: boolean; colours?: boolean; group: 'me' | 'clothes' | 'extras' | 'fun' };

export const SLOTS: Slot[] = [
	{ id: 'head', name: 'Head', icon: '🐸', group: 'me' },
	{ id: 'fur', name: 'Fur colour', icon: '🎨', colours: true, optional: true, group: 'me' }, // animal heads only; none = the animal's own colour
	{ id: 'skin', name: 'Skin', icon: '✋', colours: true, group: 'me' },
	{ id: 'eyes', name: 'Eyes', icon: '👀', colours: true, group: 'me' },
	{ id: 'hair', name: 'Hair', icon: '💇', group: 'me' },
	{ id: 'hairColour', name: 'Hair colour', icon: '🎨', colours: true, group: 'me' },
	{ id: 'face', name: 'Face paint', icon: '✨', optional: true, group: 'me' },
	{ id: 'outfit', name: 'Costumes', icon: '👑', optional: true, group: 'clothes' },
	{ id: 'top', name: 'Tops', icon: '👕', group: 'clothes' },
	{ id: 'topColour', name: 'Top colour', icon: '🎨', colours: true, group: 'clothes' },
	{ id: 'bottom', name: 'Bottoms', icon: '👖', group: 'clothes' },
	{ id: 'bottomColour', name: 'Bottoms colour', icon: '🎨', colours: true, group: 'clothes' },
	{ id: 'shoes', name: 'Shoes', icon: '👟', group: 'clothes' },
	{ id: 'hat', name: 'Hats', icon: '🎩', optional: true, group: 'extras' },
	{ id: 'glasses', name: 'Glasses', icon: '🕶️', optional: true, group: 'extras' },
	{ id: 'neck', name: 'Neck', icon: '🧣', optional: true, group: 'extras' },
	{ id: 'back', name: 'Back', icon: '🦋', optional: true, group: 'extras' },
	{ id: 'pads', name: 'Pads', icon: '🛡️', optional: true, group: 'extras' },
	{ id: 'pet', name: 'Sidekick', icon: '🐱', optional: true, group: 'fun' },
	{ id: 'ride', name: 'Rides', icon: '🛹', group: 'fun' }
];

const free = (slot: SlotId, id: string, name: string, icon: string, colour?: string, tip?: string): Item => ({ id, slot, name, icon, price: 0, unlockAt: 0, colour, tip });
const shop = (slot: SlotId, id: string, name: string, icon: string, unlockAt: number, price: number, colour?: string, tip?: string): Item => ({ id, slot, name, icon, price, unlockAt, colour, tip });

export const ITEMS: Item[] = [
	// ---- me ----
	// heads: be you, or mash yourself up with an animal (hair and face paint only show on your own head)
	free('head', 'head-kid', 'Me!', '🙂'), free('head', 'head-cat', 'Cat', '🐱'), free('head', 'head-frog', 'Frog', '🐸'),
	shop('head', 'head-bunny', 'Bunny', '🐰', 150, 60), shop('head', 'head-shark', 'Shark', '🦈', 250, 90), shop('head', 'head-owl', 'Owl', '🦉', 400, 120),

	free('skin', 'skin-1', 'Porcelain', '', '#f6d8c4'), free('skin', 'skin-2', 'Peach', '', '#f0c2a0'), free('skin', 'skin-3', 'Golden', '', '#dba57c'),
	free('skin', 'skin-4', 'Honey', '', '#c58a5c'), free('skin', 'skin-5', 'Caramel', '', '#a66c45'), free('skin', 'skin-6', 'Cocoa', '', '#7c4c30'), free('skin', 'skin-7', 'Espresso', '', '#5a3523'),
	free('eyes', 'eyes-brown', 'Brown', '', '#5b3520'), free('eyes', 'eyes-hazel', 'Hazel', '', '#8a6a2e'), free('eyes', 'eyes-green', 'Green', '', '#3f8a4a'),
	free('eyes', 'eyes-blue', 'Blue', '', '#3f7fd0'), free('eyes', 'eyes-grey', 'Grey', '', '#7a8794'),
	shop('eyes', 'eyes-violet', 'Violet', '', 300, 60, '#8a4fd8'), shop('eyes', 'eyes-teal', 'Mermaid teal', '', 500, 90, '#19b3a6'),
	shop('eyes', 'eyes-gold', 'Gold', '', 900, 160, '#e0a520'), shop('eyes', 'eyes-pink', 'Candy pink', '', 1300, 220, '#f0559b'),

	free('hair', 'hair-long', 'Long', '💁'), free('hair', 'hair-bob', 'Bob', '💇'), free('hair', 'hair-ponytail', 'Ponytail', '🎀'), free('hair', 'hair-short', 'Short', '🙂'),
	shop('hair', 'hair-pigtails', 'Pigtails', '👧', 100, 60), shop('hair', 'hair-braids', 'Twin braids', '🥨', 200, 90),
	shop('hair', 'hair-buns', 'Space buns', '🪐', 300, 110), shop('hair', 'hair-highpony', 'High pony', '🦄', 400, 120),
	shop('hair', 'hair-puffs', 'Curly puffs', '☁️', 500, 140), shop('hair', 'hair-side', 'Side swept', '🌊', 650, 150),
	shop('hair', 'hair-messybun', 'Messy bun', '🍩', 800, 160), shop('hair', 'hair-mohawk', 'Mohawk', '🦔', 1000, 180),
	shop('hair', 'hair-rapunzel', 'Super long', '👸', 1300, 240), shop('hair', 'hair-wild', 'Wild & spiky', '⚡', 1700, 280),

	// fur dyes for animal heads (no fur colour = the animal's natural colour)
	free('fur', 'fur-white', 'Snow white', '', '#f4f1ec'), free('fur', 'fur-grey', 'Grey', '', '#9aa3ad'), free('fur', 'fur-black', 'Black', '', '#2a2a30'),
	free('fur', 'fur-brown', 'Brown', '', '#a0703c'), free('fur', 'fur-ginger', 'Ginger', '', '#ff9a3c'),
	shop('fur', 'fur-pink', 'Candyfloss', '', 150, 50, '#ff9ad0'), shop('fur', 'fur-blue', 'Sky blue', '', 200, 60, '#6fb6ff'),
	shop('fur', 'fur-purple', 'Purple', '', 300, 70, '#a57cff'), shop('fur', 'fur-mint', 'Mint', '', 400, 80, '#6fe0b8'), shop('fur', 'fur-gold', 'Gold', '', 700, 120, '#ffcc33'),
	shop('fur', 'fur-sunset', 'Sunset ombré', '', 1000, 150, '#ff6f9a', '#ffc04d'), shop('fur', 'fur-galaxy', 'Galaxy ombré', '', 1400, 200, '#5a3ac8', '#4fd8e0'),
	free('hairColour', 'hc-black', 'Black', '', '#1f1714'), free('hairColour', 'hc-dark', 'Dark brown', '', '#3d2416'),
	free('hairColour', 'hc-brown', 'Brown', '', '#6b4024'), free('hairColour', 'hc-auburn', 'Auburn', '', '#8a3a1e'),
	free('hairColour', 'hc-ginger', 'Ginger', '', '#c4622a'), free('hairColour', 'hc-blonde', 'Blonde', '', '#e0b86a'),
	shop('hairColour', 'hc-pink', 'Bubblegum', '', 250, 50, '#f07ab5'), shop('hairColour', 'hc-blue', 'Ocean blue', '', 300, 60, '#3d7fe0'),
	shop('hairColour', 'hc-purple', 'Purple', '', 350, 70, '#8a4fd8'), shop('hairColour', 'hc-mint', 'Mint', '', 450, 80, '#5fd8b0'),
	shop('hairColour', 'hc-silver', 'Silver', '', 600, 90, '#d4d8e0'),
	shop('hairColour', 'hc-sunset', 'Sunset ombré', '', 1000, 150, '#e0507a', '#ffb347'),
	shop('hairColour', 'hc-galaxy', 'Galaxy ombré', '', 1400, 200, '#3a2a8a', '#4fd8e0'),
	shop('hairColour', 'hc-candy', 'Candy ombré', '', 1800, 260, '#ff6fb5', '#7ef9ff'),

	free('face', 'face-freckles', 'Freckles', '🟤'), free('face', 'face-rosy', 'Rosy cheeks', '🌸'),
	shop('face', 'face-hearts', 'Heart cheeks', '💗', 150, 50), shop('face', 'face-stars', 'Star stickers', '⭐', 300, 80),
	shop('face', 'face-whiskers', 'Kitty whiskers', '🐱', 450, 90), shop('face', 'face-rainbow', 'Rainbow paint', '🌈', 700, 140),
	shop('face', 'face-glitter', 'Glitter', '✨', 1000, 180),

	// ---- clothes ----
	shop('outfit', 'outfit-ballerina', 'Ballerina', '🩰', 600, 200), shop('outfit', 'outfit-princess', 'Princess gown', '👸', 800, 250),
	shop('outfit', 'outfit-pirate', 'Pirate', '🏴‍☠️', 900, 260), shop('outfit', 'outfit-wizard', 'Wizard robe', '🧙', 1000, 280),
	shop('outfit', 'outfit-astronaut', 'Astronaut', '👩‍🚀', 1200, 300), shop('outfit', 'outfit-knight', 'Knight armour', '🛡️', 1500, 350),
	shop('outfit', 'outfit-hero', 'Superhero', '🦸', 1800, 400),
	shop('outfit', 'outfit-chef', 'Chef', '👨‍🍳', 350, 150), shop('outfit', 'outfit-ninja', 'Ninja', '🥷', 700, 220),
	shop('outfit', 'outfit-robot', 'Robot suit', '🤖', 1400, 320),

	free('top', 'top-tee', 'T-shirt', '👕'), free('top', 'top-tank', 'Vest top', '🎽'),
	shop('top', 'top-stripe', 'Stripy tee', '〰️', 80, 50), shop('top', 'top-hoodie', 'Hoodie', '🧥', 150, 100),
	shop('top', 'top-sweater', 'Cosy jumper', '🧶', 250, 110), shop('top', 'top-flame', 'Flame tee', '🔥', 300, 130),
	shop('top', 'top-jersey', 'Sports jersey', '⚽', 350, 120), shop('top', 'top-flannel', 'Check shirt', '🟥', 450, 150),
	shop('top', 'top-bomber', 'Bomber jacket', '🛩️', 700, 200), shop('top', 'top-denim', 'Denim jacket', '🧥', 1000, 230),
	shop('top', 'top-galaxy', 'Galaxy hoodie', '🌌', 1600, 350),
	...([['red', 'Red', '#e0483a'], ['orange', 'Orange', '#f08a2a'], ['yellow', 'Sunshine', '#f2c93a'], ['green', 'Green', '#3fae5a'], ['teal', 'Teal', '#21a8a0'],
		['blue', 'Blue', '#3a7fd8'], ['navy', 'Navy', '#25305e'], ['purple', 'Purple', '#8a4fd8'], ['pink', 'Pink', '#f07ab5'], ['white', 'White', '#f2f0ea'], ['black', 'Black', '#26262b'], ['mint', 'Mint', '#8ee0c0']] as const)
		.map(([id, name, c], i) => (i < 9 ? free('topColour', 'tc-' + id, name, '', c) : shop('topColour', 'tc-' + id, name, '', 100 + i * 50, 40, c))),

	free('bottom', 'bottom-jeans', 'Jeans', '👖'), free('bottom', 'bottom-shorts', 'Shorts', '🩳'),
	shop('bottom', 'bottom-skirt', 'Twirly skirt', '👗', 100, 60), shop('bottom', 'bottom-joggers', 'Joggers', '🏃', 120, 60),
	shop('bottom', 'bottom-leggings', 'Leggings', '🦵', 150, 70), shop('bottom', 'bottom-cargo', 'Cargo shorts', '🎒', 300, 100),
	shop('bottom', 'bottom-tutu', 'Tutu', '🩰', 400, 120), shop('bottom', 'bottom-dungarees', 'Dungarees', '🧑‍🌾', 500, 140),
	shop('bottom', 'bottom-ripped', 'Ripped jeans', '🤘', 600, 150), shop('bottom', 'bottom-checker', 'Checker trousers', '🏁', 800, 180),
	shop('bottom', 'bottom-sparkle', 'Sparkly skirt', '💫', 1100, 220),
	...([['denim', 'Denim', '#4a6fa5'], ['black', 'Black', '#26262b'], ['khaki', 'Khaki', '#9a8a5a'], ['grey', 'Grey', '#8a8f98'], ['red', 'Red', '#c93a3a'],
		['pink', 'Pink', '#f07ab5'], ['purple', 'Purple', '#8a4fd8'], ['white', 'White', '#efece4'], ['teal', 'Teal', '#21a8a0'], ['gold', 'Gold', '#e0b040']] as const)
		.map(([id, name, c], i) => (i < 7 ? free('bottomColour', 'bc-' + id, name, '', c) : shop('bottomColour', 'bc-' + id, name, '', 200 + i * 60, 50, c))),

	free('shoes', 'shoes-sneakers', 'Trainers', '👟'), shop('shoes', 'shoes-hightops', 'High-tops', '👟', 100, 60),
	shop('shoes', 'shoes-flats', 'Ballet flats', '🩰', 200, 80), shop('shoes', 'shoes-wellies', 'Wellies', '🌧️', 250, 80),
	shop('shoes', 'shoes-boots', 'Boots', '🥾', 300, 100), shop('shoes', 'shoes-lightup', 'Light-up trainers', '🚨', 900, 200),
	shop('shoes', 'shoes-glitter', 'Glitter shoes', '✨', 1200, 250), shop('shoes', 'shoes-gold', 'Golden trainers', '🏆', 2500, 500),

	// ---- extras ----
	shop('hat', 'hat-beanie', 'Beanie', '🧶', 50, 40), shop('hat', 'hat-bow', 'Big bow', '🎀', 120, 60),
	shop('hat', 'hat-cap', 'Backwards cap', '🧢', 150, 80), shop('hat', 'hat-bucket', 'Bucket hat', '👒', 300, 90),
	shop('hat', 'hat-cat', 'Cat ears', '🐱', 400, 110), shop('hat', 'hat-helmet', 'Skate helmet', '⛑️', 450, 120),
	shop('hat', 'hat-bunny', 'Bunny ears', '🐰', 500, 130), shop('hat', 'hat-flowers', 'Flower crown', '🌼', 600, 140),
	shop('hat', 'hat-tiara', 'Tiara', '💎', 900, 200), shop('hat', 'hat-wizard', 'Wizard hat', '🧙', 1100, 230),
	shop('hat', 'hat-pirate', 'Pirate hat', '🏴‍☠️', 1300, 250), shop('hat', 'hat-space', 'Space helmet', '🪐', 1600, 300),
	shop('hat', 'hat-crown', 'Crown', '👑', 3000, 600),

	shop('glasses', 'glasses-round', 'Round specs', '👓', 100, 50), shop('glasses', 'glasses-shades', 'Shades', '🕶️', 200, 70),
	shop('glasses', 'glasses-heart', 'Heart glasses', '💖', 400, 100), shop('glasses', 'glasses-star', 'Star glasses', '🌟', 600, 120),
	shop('glasses', 'glasses-goggles', 'Goggles', '🥽', 800, 150), shop('glasses', 'glasses-visor', 'Cyber visor', '🤖', 1000, 180),

	shop('neck', 'neck-bandana', 'Bandana', '🔺', 80, 50), shop('neck', 'neck-bowtie', 'Bow tie', '🎀', 200, 70),
	shop('neck', 'neck-scarf', 'Long scarf', '🧣', 300, 100), shop('neck', 'neck-headphones', 'Headphones', '🎧', 450, 130),
	shop('neck', 'neck-chain', 'Gold chain', '⛓️', 500, 140), shop('neck', 'neck-pearls', 'Pearls', '🦪', 600, 140),
	shop('neck', 'neck-medal', 'Gold medal', '🥇', 1000, 200),

	shop('back', 'back-backpack', 'Backpack', '🎒', 200, 100), shop('back', 'back-cape', 'Cape', '🦸', 600, 160),
	shop('back', 'back-guitar', 'Guitar', '🎸', 700, 180), shop('back', 'back-fairy', 'Fairy wings', '🧚', 900, 220),
	shop('back', 'back-butterfly', 'Butterfly wings', '🦋', 1200, 260), shop('back', 'back-angel', 'Angel wings', '😇', 1500, 300),
	shop('back', 'back-dragon', 'Dragon wings', '🐉', 1800, 350), shop('back', 'back-jetpack', 'Jetpack', '🚀', 2000, 400),

	shop('pads', 'pads-knee', 'Knee pads', '🦵', 150, 60), shop('pads', 'pads-full', 'Full pads', '🛡️', 400, 120),

	// ---- fun ----
	shop('pet', 'pet-hamster', 'Hamster', '🐹', 400, 120), shop('pet', 'pet-kitten', 'Kitten', '🐱', 500, 150),
	shop('pet', 'pet-owl', 'Owl', '🦉', 900, 220), shop('pet', 'pet-parrot', 'Parrot', '🦜', 1200, 300),
	shop('pet', 'pet-robot', 'Robot drone', '🤖', 1500, 320), shop('pet', 'pet-dragon', 'Baby dragon', '🐲', 2500, 500),
	shop('pet', 'pet-unicorn', 'Tiny unicorn', '🦄', 3000, 600),

	free('ride', 'board-plain', 'Skateboard', '🛹'), shop('ride', 'board-flames', 'Flame board', '🔥', 150, 80),
	shop('ride', 'board-checker', 'Checker board', '🏁', 250, 100), shop('ride', 'ride-scooter', 'Scooter', '🛴', 300, 120),
	shop('ride', 'ride-skates', 'Roller skates', '⛸️', 500, 150), shop('ride', 'board-galaxy', 'Galaxy board', '🌌', 600, 180),
	shop('ride', 'board-rainbow', 'Rainbow board', '🌈', 1000, 250), shop('ride', 'ride-hover', 'Hoverboard', '🛸', 1200, 300),
	shop('ride', 'ride-broom', 'Broomstick', '🧹', 1600, 350), shop('ride', 'ride-carpet', 'Magic carpet', '🧞', 2200, 450),
	shop('ride', 'ride-cloud', 'Cloud', '☁️', 3000, 600), shop('ride', 'board-gold', 'Solid gold board', '🏆', 4000, 700)
];

export const itemById = (id: string) => ITEMS.find((i) => i.id === id);

/** What the avatar is wearing: one item id (or null for optional slots) per slot. */
export type Look = Record<SlotId, string | null>;

const none = { fur: null, outfit: null, hat: null, glasses: null, neck: null, back: null, pads: null, pet: null };
export const DEFAULT_LOOKS: Record<string, Look> = {
	pip: { head: 'head-kid', skin: 'skin-2', eyes: 'eyes-hazel', hair: 'hair-long', hairColour: 'hc-brown', face: 'face-freckles', top: 'top-tee', topColour: 'tc-blue', bottom: 'bottom-jeans', bottomColour: 'bc-denim', shoes: 'shoes-sneakers', ride: 'board-plain', ...none },
	friend: { head: 'head-kid', skin: 'skin-3', eyes: 'eyes-brown', hair: 'hair-short', hairColour: 'hc-dark', face: null, top: 'top-tee', topColour: 'tc-green', bottom: 'bottom-jeans', bottomColour: 'bc-denim', shoes: 'shoes-sneakers', ride: 'board-plain', ...none },
	elodie: { head: 'head-kid', skin: 'skin-1', eyes: 'eyes-blue', hair: 'hair-ponytail', hairColour: 'hc-blonde', face: 'face-rosy', top: 'top-tee', topColour: 'tc-pink', bottom: 'bottom-shorts', bottomColour: 'bc-purple', shoes: 'shoes-sneakers', ride: 'board-plain', ...none }
};

export function normaliseLook(look: Partial<Look> | null | undefined, playerId: string): Look {
	const base = DEFAULT_LOOKS[playerId] ?? DEFAULT_LOOKS.friend;
	const out = { ...base };
	const src = { ...(look ?? {}) } as Partial<Look> & { board?: string };
	if (src.board && !src.ride) src.ride = src.board; // older saves called it "board"
	for (const s of SLOTS) {
		const v = src[s.id];
		if (v === null && s.optional) out[s.id] = null;
		else if (typeof v === 'string' && itemById(v)?.slot === s.id) out[s.id] = v;
	}
	return out;
}

export const colourOf = (id: string | null, fallback = '#888') => (id && itemById(id)?.colour) || fallback;
export const tipOf = (id: string | null) => (id && itemById(id)?.tip) || null;
