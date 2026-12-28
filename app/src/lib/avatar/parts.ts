// The contract between the Avatar (model.ts) and the modules that dress it:
// hair.ts, clothes.ts, extras.ts and rides.ts each export a build function taking a Ctx.
import type * as THREE from 'three';
import type { Look } from './catalog.ts';
import type { Rig, Expr } from './body.ts';
import type { Sim, Collider } from './kit.ts';

export type Anim = 'idle' | 'ride' | 'wave' | 'cheer' | 'dance';

export type State = {
	anim: Anim; /** seconds into the current animation */ k: number; t: number; dt: number;
	/** 0..1 how much the avatar is riding (blends in/out) */ riding: boolean;
};

export type Ctx = {
	look: Look;
	rig: Rig;
	sim: Sim;
	/** the avatar's root group (y = 0 is the floor, faces +z). Rides add their group here. */
	root: THREE.Group;
	/** body colliders for physics chains */
	col: { head: Collider; chest: Collider; hips: Collider; thigh: Collider[]; shin: Collider[]; arm: Collider[] };
	/** run something every frame (wing flaps, flames, blinking lights…) */
	tick(fn: (s: State) => void): void;
	/** set by earlier builders, read by later ones */
	flags: {
		hat?: string | null; // hair builders flatten/hide the crown under hats
		hood?: boolean;
		outfit?: string | null;
		longSkirt?: boolean;
		bulkyTop?: number; // how much the top grows the torso (for neckwear/back items to sit on)
	};
};

/** Pose controls given to animations and rides. Rotations are relative to the bind (A-) pose. */
export type Pose = {
	rot(b: THREE.Bone, x: number, y: number, z: number): void;
	/** hips offset from the bind position, root space */
	hips: THREE.Vector3;
	/** whole-body offset & rotation (jumps, leaning on a ride) */
	body: THREE.Vector3; bodyRot: THREE.Euler;
	/** two-bone IK: place ankle (i = 0 left, 1 right) at a root-space point; knee bends toward `pole` (root space dir). Foot keeps root orientation + `footRot`. */
	foot(i: number, at: THREE.Vector3, pole?: THREE.Vector3, footRot?: THREE.Euler): void;
	/** two-bone IK for wrists */
	hand(i: number, at: THREE.Vector3, pole?: THREE.Vector3): void;
	grip(i: number, k: number): void;
	face: { expr: Expr; squint: number; brow: number; look: THREE.Vector2 };
};

export type RideDef = {
	group: THREE.Object3D;
	/** pose the body while riding; called every frame */
	pose(p: Pose, s: State): void;
	/** place the ride when not riding (leaning beside them, hovering…); hide it if absent */
	park?(s: State): void;
	/** wind speed on hair/cloth while riding (m/s, blowing toward −x of the root) */
	wind: number;
	/** where the travel goes, root space (for wind) */
	forward?: THREE.Vector3;
};
