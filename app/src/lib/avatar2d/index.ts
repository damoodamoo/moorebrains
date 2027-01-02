// The 2D comic avatar: stacks every layer for a Look into one SVG string.
// Layer order: back things → hair behind → legs → arms → torso → neck → head → glasses → hat → pet.
import type { Look } from '#lib/avatar/catalog.ts';
import { BOIL_DEFS } from './ink.ts';
import { drawHead } from './head.ts';
import { dress, shoes, arm, type Pose } from './body.ts';
import { hat, glasses, neck, back, pads, pet } from './extras.ts';
import { ride, RIDE_LIFT } from './rides.ts';

export type { Pose, ArmPose } from './body.ts';
export { HEAD_IDS } from './head.ts';

/** the whole drawing lives in this box (wings, bunny ears, pets and rides included) */
export const VIEW = { x: -40, y: -40, w: 280, h: 320 };

export type Anim = 'idle' | 'ride' | 'wave' | 'cheer' | 'dance';

export type DrawOpts = { pose?: Pose; riding?: boolean; t?: number; uid?: string };

export function drawAvatar(look: Look, o: DrawOpts = {}): string {
	const pose = o.pose ?? { l: 'down', r: 'down' }, t = o.t ?? 0, u = o.uid ?? 'av';
	const H = drawHead(look, u);
	const skin = H.fur; // animals have furry arms and legs
	const D = dress(look, skin, u);
	const B = back(look.back);
	const hand = D.hand ?? skin;
	const skates = o.riding && look.ride === 'ride-skates';
	const hatSvg = hat(look.hat) || (look.hat ? '' : D.hat ?? '');
	const body = [
		B.behind, D.back, H.back,
		D.legs, skates ? '' : shoes(look.shoes),
		arm(-1, pose.l, skin, D.sleeve, D.longSleeves, hand), arm(1, pose.r, skin, D.sleeve, D.longSleeves, hand),
		D.torso, D.over, B.front, pads(look.pads, pose), neck(look.neck),
		H.front, glasses(look.glasses, H.eyeY),
		hatSvg ? `<g transform="translate(0 ${H.hatDy})">${hatSvg}</g>` : ''
	].join('');
	const lift = o.riding ? RIDE_LIFT : 0;
	return `<defs>${BOIL_DEFS}${H.defs}${D.defs}</defs>` +
		`<ellipse cx="100" cy="${o.riding ? 266 : 246}" rx="${o.riding ? 74 : 58}" ry="7" fill="#0000001f"/>` +
		`<g class="ink">` +
		(o.riding ? `<g transform="translate(0 ${lift * 0.3})">${ride(look.ride, t)}</g>` : '') +
		`<g class="body" transform="translate(0 ${-lift})">${body}</g>` +
		pet(look.pet, t) +
		`</g>`;
}

/** a standalone SVG document (for portraits / thumbnails) */
/** just the head (hats and ears included): for little round profile pictures like the leaderboard's */
export const HEAD_BOX = { x: 18, y: -14, w: 164, h: 164 };
/** a player's head as an <img>-ready data URL, drawn fresh from their look */
export function headPic(look: Look, size = 96): string {
	return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvgDoc(look, HEAD_BOX, size));
}
export function avatarSvgDoc(look: Look, box = VIEW, size = 160): string {
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}">${drawAvatar(look, { uid: 'snap' }).replace('<g class="ink">', '<g filter="url(#mb-boil0)">')}</svg>`;
}
