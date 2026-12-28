// Shared three.js toolkit: renderer, photo-scanned PBR materials, models, flames, particles, bloom.
import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export { THREE };
const A = '/assets';

export function makeRenderer(canvas: HTMLCanvasElement, exposure = 1) {
	const r = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
	r.setPixelRatio(Math.min(devicePixelRatio, 1.75));
	r.setSize(innerWidth, innerHeight, false);
	r.outputColorSpace = THREE.SRGBColorSpace;
	r.toneMapping = THREE.ACESFilmicToneMapping;
	r.toneMappingExposure = exposure;
	r.shadowMap.enabled = true;
	r.shadowMap.type = THREE.PCFShadowMap;
	return r;
}

const Vignette = {
	uniforms: { tDiffuse: { value: null }, amount: { value: 0.9 } },
	vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
	fragmentShader: `uniform sampler2D tDiffuse; uniform float amount; varying vec2 vUv;
		void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; float v=smoothstep(.85,.25,length(d)*amount*1.2);
		// a little film grain hides banding in the dark
		float n=fract(sin(dot(vUv*1000.,vec2(12.9898,78.233)))*43758.5453)-.5;
		gl_FragColor=vec4(c.rgb*mix(.35,1.,v)+n*.012,c.a); }`
};

/** Bloom + vignette post-processing, MSAA on the main target. */
export function makeComposer(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.Camera, bloom = { strength: 0.55, radius: 0.5, threshold: 0.82 }) {
	const size = r.getDrawingBufferSize(new THREE.Vector2());
	const target = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: 4 });
	const c = new EffectComposer(r, target);
	c.addPass(new RenderPass(scene, cam));
	const b = new UnrealBloomPass(new THREE.Vector2(size.x, size.y), bloom.strength, bloom.radius, bloom.threshold);
	c.addPass(b);
	c.addPass(new OutputPass());
	const v = new ShaderPass(Vignette);
	c.addPass(v);
	return { composer: c, bloom: b, vignette: v };
}

export function onResize(r: THREE.WebGLRenderer, cam: THREE.PerspectiveCamera, composer?: EffectComposer) {
	const fn = () => {
		cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
		r.setSize(innerWidth, innerHeight, false);
		composer?.setSize(innerWidth, innerHeight);
	};
	addEventListener('resize', fn);
	return () => removeEventListener('resize', fn);
}

// ---------- textures & PBR materials ----------
const texLoader = new THREE.TextureLoader();
const texCache = new Map<string, Promise<THREE.Texture>>();
function tex(url: string, srgb: boolean) {
	if (!texCache.has(url)) texCache.set(url, texLoader.loadAsync(url).then((t) => {
		t.wrapS = t.wrapT = THREE.RepeatWrapping;
		t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
		t.anisotropy = 8;
		return t;
	}).catch(() => new THREE.Texture()));
	return texCache.get(url)!;
}
const ROUGH_ONLY = new Set<string>(); // filled lazily when arm.jpg is missing

/**
 * A photo-scanned PBR material from static/assets/tex/<id>.
 * `repeat` = how many times the texture tiles across the surface.
 */
export function pbr(id: string, repeat: [number, number] = [1, 1], extra: THREE.MeshStandardMaterialParameters = {}) {
	const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...extra });
	const set = (t: THREE.Texture) => {
		const c = t.clone(); c.repeat.set(repeat[0], repeat[1]); c.needsUpdate = true; return c;
	};
	tex(`${A}/tex/${id}/diff.jpg`, true).then((t) => { m.map = set(t); m.needsUpdate = true; });
	tex(`${A}/tex/${id}/nor.jpg`, false).then((t) => { m.normalMap = set(t); m.needsUpdate = true; });
	if (!ROUGH_ONLY.has(id)) {
		tex(`${A}/tex/${id}/arm.jpg`, false).then((t) => {
			if (!t.image) {
				ROUGH_ONLY.add(id);
				tex(`${A}/tex/${id}/rough.jpg`, false).then((r) => { if (r.image) { m.roughnessMap = set(r); m.needsUpdate = true; } });
				return;
			}
			const a = set(t);
			m.aoMap = a; m.roughnessMap = a; m.metalnessMap = a; m.aoMapIntensity = 0.9;
			if (extra.metalness === undefined) m.metalness = 1; // the metal channel decides
			m.needsUpdate = true;
		});
	}
	return m;
}

/** Copy uv → uv1 so aoMap works on our own geometry. */
export function withAO<T extends THREE.BufferGeometry>(g: T): T {
	if (g.attributes.uv && !g.attributes.uv1) g.setAttribute('uv1', g.attributes.uv);
	return g;
}

export async function environment(r: THREE.WebGLRenderer, id: string) {
	const hdr = await new HDRLoader().loadAsync(`${A}/hdri/${id}.hdr`);
	hdr.mapping = THREE.EquirectangularReflectionMapping;
	const pm = new THREE.PMREMGenerator(r);
	const env = pm.fromEquirectangular(hdr).texture;
	pm.dispose();
	return { env, hdr };
}

// ---------- models ----------
const gltfLoader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const modelCache = new Map<string, Promise<GLTF | null>>();
export function preload(id: string) {
	if (!modelCache.has(id)) modelCache.set(id, gltfLoader.loadAsync(`${A}/models/${id}.glb`).catch((e) => { console.warn('model', id, e); return null; }));
	return modelCache.get(id)!;
}

/**
 * A fresh copy of a model, scaled so its largest side is `size` metres,
 * centred on x/z with its base at y=0. Materials are cloned so they can glow independently.
 */
export async function model(id: string, size: number, opts: { shadows?: boolean; byHeight?: boolean } = {}) {
	const g = await preload(id);
	const root = new THREE.Group();
	if (!g) {
		const fb = new THREE.Mesh(new THREE.IcosahedronGeometry(size / 2, 1), new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.8, roughness: 0.3 }));
		fb.position.y = size / 2; root.add(fb); return root;
	}
	const o = g.scene.clone(true);
	o.traverse((c) => {
		const m = c as THREE.Mesh;
		if (m.isMesh) {
			m.material = Array.isArray(m.material) ? m.material.map((x) => x.clone()) : m.material.clone();
			m.castShadow = opts.shadows ?? true; m.receiveShadow = true;
		}
	});
	const box = new THREE.Box3().setFromObject(o), s = box.getSize(new THREE.Vector3());
	const k = size / (opts.byHeight ? s.y : Math.max(s.x, s.y, s.z));
	o.scale.multiplyScalar(k);
	const c = box.getCenter(new THREE.Vector3());
	o.position.set(-c.x * k, -box.min.y * k, -c.z * k);
	root.add(o);
	return root;
}

export function materialsOf(o: THREE.Object3D) {
	const out: THREE.MeshStandardMaterial[] = [];
	o.traverse((c) => {
		const m = (c as THREE.Mesh).material;
		if (m) (Array.isArray(m) ? m : [m]).forEach((x) => (x as THREE.MeshStandardMaterial).isMeshStandardMaterial && out.push(x as THREE.MeshStandardMaterial));
	});
	return out;
}

// ---------- canvas-made sprites ----------
function canvasTex(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void) {
	const cv = document.createElement('canvas'); cv.width = cv.height = size;
	draw(cv.getContext('2d')!, size);
	const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const softDot = () => canvasTex(64, (g, s) => {
	const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
	gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
	g.fillStyle = gr; g.fillRect(0, 0, s, s);
});
export const puff = () => canvasTex(128, (g, s) => {
	for (let i = 0; i < 14; i++) {
		const x = s / 2 + (Math.random() - 0.5) * s * 0.35, y = s / 2 + (Math.random() - 0.5) * s * 0.35, r = s * (0.18 + Math.random() * 0.18);
		const gr = g.createRadialGradient(x, y, 0, x, y, r);
		gr.addColorStop(0, 'rgba(255,255,255,.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
		g.fillStyle = gr; g.fillRect(0, 0, s, s);
	}
});
export function emojiSprite(e: string, px = 128) {
	const t = canvasTex(px, (g, s) => { g.font = `${s * 0.78}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, s / 2, s / 2 + s * 0.05); });
	return new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
}

// ---------- flames ----------
const flameVert = `varying vec2 vUv; void main(){ vUv=uv;
	vec4 mv = modelViewMatrix * vec4(0.,0.,0.,1.);
	vec2 sc = vec2(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz));
	mv.xy += position.xy * sc; gl_Position = projectionMatrix * mv; }`;
const flameFrag = `uniform float t; uniform vec3 tint; varying vec2 vUv;
	float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
	float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
		return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
	void main(){
		vec2 p = vUv - vec2(.5,.08);
		float q = n(vec2(p.x*6., p.y*4. - t*3.2)) * .5 + n(vec2(p.x*13., p.y*9. - t*5.)) * .25;
		float w = .26 * (1. - p.y*1.05) + q*.12*p.y;
		float d = abs(p.x + (q-.4)*.12*p.y) / max(w, .001);
		float a = smoothstep(1., .15, d) * smoothstep(.95, .2, p.y + q*.25) * smoothstep(-.08, .05, p.y);
		vec3 col = mix(tint*1.2, vec3(1.,.95,.75)*2.6, smoothstep(.6,0.,d) * smoothstep(.55,0.,p.y));
		col = mix(col, vec3(1.,.25,.02)*1.3, smoothstep(.25,.75,p.y));
		gl_FragColor = vec4(col*a*1.7, a); }`;
export function flame(size = 0.35, tint = '#ff8a2a') {
	const m = new THREE.ShaderMaterial({
		vertexShader: flameVert, fragmentShader: flameFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
		uniforms: { t: { value: Math.random() * 10 }, tint: { value: new THREE.Color(tint) } }
	});
	const f = new THREE.Mesh(new THREE.PlaneGeometry(1, 1.6), m);
	f.scale.setScalar(size); f.renderOrder = 10;
	f.geometry.translate(0, 0.65, 0);
	return f;
}

// ---------- particles ----------
/** Slowly drifting motes in a box (dust in torchlight, bubbles, stars…). */
export function motes(n: number, box: THREE.Box3, color = '#ffd9a0', size = 0.03, opacity = 0.5) {
	const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = new Float32Array(n * 3);
	const s = box.getSize(new THREE.Vector3());
	for (let i = 0; i < n; i++) {
		p.set([box.min.x + Math.random() * s.x, box.min.y + Math.random() * s.y, box.min.z + Math.random() * s.z], i * 3);
		v.set([(Math.random() - 0.5) * 0.04, (Math.random() - 0.3) * 0.03, (Math.random() - 0.5) * 0.04], i * 3);
	}
	g.setAttribute('position', new THREE.BufferAttribute(p, 3));
	const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: softDot(), size, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
	const update = (dt: number) => {
		for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) {
			const k = i * 3 + a, lo = box.min.getComponent(a), hi = box.max.getComponent(a);
			p[k] += v[k] * dt;
			if (p[k] < lo) p[k] = hi; else if (p[k] > hi) p[k] = lo;
		}
		g.attributes.position.needsUpdate = true;
	};
	return { points: pts, update };
}

/** Rising soft puffs (steam, smoke, mist). */
export function plume(origin: THREE.Vector3, opts: { n?: number; color?: string; rise?: number; spread?: number; size?: number; opacity?: number; life?: number } = {}) {
	const { n = 14, color = '#ffffff', rise = 0.6, spread = 0.25, size = 0.8, opacity = 0.35, life = 4 } = opts;
	const map = puff();
	const group = new THREE.Group();
	const parts = Array.from({ length: n }, (_, i) => {
		const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, color, transparent: true, depthWrite: false, opacity: 0 }));
		group.add(s);
		return { s, age: (i / n) * life, vx: (Math.random() - 0.5) * spread, vz: (Math.random() - 0.5) * spread, rot: Math.random() };
	});
	let burst = 1;
	const update = (dt: number) => {
		for (const q of parts) {
			q.age += dt;
			if (q.age > life) { q.age = 0; q.vx = (Math.random() - 0.5) * spread; q.vz = (Math.random() - 0.5) * spread; }
			const f = q.age / life;
			q.s.position.set(origin.x + q.vx * q.age, origin.y + rise * q.age, origin.z + q.vz * q.age);
			q.s.scale.setScalar(size * (0.3 + f * 1.4));
			q.s.material.opacity = opacity * burst * Math.sin(Math.PI * f);
			q.s.material.rotation = q.rot + f;
		}
		burst += (1 - burst) * dt * 0.8;
	};
	return { group, update, puff: (k = 3) => (burst = k) };
}

/** A one-shot burst of sparkles. Call update(dt) until it returns false. */
export function sparkle(at: THREE.Vector3, color = '#ffd76a', n = 40, speed = 1.6) {
	const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v: THREE.Vector3[] = [];
	for (let i = 0; i < n; i++) {
		p.set([at.x, at.y, at.z], i * 3);
		v.push(new THREE.Vector3().randomDirection().multiplyScalar(speed * (0.4 + Math.random())).add(new THREE.Vector3(0, 0.8, 0)));
	}
	g.setAttribute('position', new THREE.BufferAttribute(p, 3));
	const mat = new THREE.PointsMaterial({ map: softDot(), size: 0.09, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
	const points = new THREE.Points(g, mat);
	let age = 0;
	const update = (dt: number) => {
		age += dt;
		for (let i = 0; i < n; i++) {
			v[i].y -= 2.2 * dt; v[i].multiplyScalar(1 - dt * 1.5);
			p[i * 3] += v[i].x * dt; p[i * 3 + 1] += v[i].y * dt; p[i * 3 + 2] += v[i].z * dt;
		}
		g.attributes.position.needsUpdate = true;
		mat.opacity = Math.max(0, 1 - age / 1.2);
		if (age > 1.2) { points.removeFromParent(); g.dispose(); mat.dispose(); return false; }
		return true;
	};
	return { points, update };
}

// ---------- small geometry helpers ----------
/** A cog wheel, extruded. */
export function gearGeometry(r: number, teeth: number, depth: number, hole = r * 0.25) {
	const s = new THREE.Shape(), inner = r * 0.82;
	for (let i = 0; i < teeth * 2; i++) {
		const a0 = (i / (teeth * 2)) * Math.PI * 2, a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2, rr = i % 2 ? inner : r;
		const pt = (a: number, rad: number) => [Math.cos(a) * rad, Math.sin(a) * rad] as const;
		const [x0, y0] = pt(a0 + 0.04, rr), [x1, y1] = pt(a1 - 0.04, rr);
		if (i === 0) s.moveTo(x0, y0); else s.lineTo(x0, y0);
		s.lineTo(x1, y1);
	}
	s.closePath();
	const h = new THREE.Path(); h.absarc(0, 0, hole, 0, Math.PI * 2, true); s.holes.push(h);
	for (let k = 0; k < 5; k++) {
		const a = (k / 5) * Math.PI * 2, c = new THREE.Path();
		c.absarc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.14, 0, Math.PI * 2, true); s.holes.push(c);
	}
	return withAO(new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: depth * 0.15, bevelThickness: depth * 0.15, bevelSegments: 2, curveSegments: 6 }));
}

/** Gentle wave for banners/flags: call with time each frame. */
export function waveCloth(mesh: THREE.Mesh, t: number, amp = 0.05, pinTop = true) {
	const g = mesh.geometry as THREE.PlaneGeometry, p = g.attributes.position as THREE.BufferAttribute;
	const base = (g.userData.base ??= Float32Array.from(p.array as Float32Array));
	const h = g.parameters.height;
	for (let i = 0; i < p.count; i++) {
		const x = base[i * 3], y = base[i * 3 + 1];
		const f = pinTop ? (h / 2 - y) / h : (x + g.parameters.width / 2) / g.parameters.width;
		p.setZ(i, Math.sin(x * 3 + t * 1.6) * Math.cos(y * 2 + t) * amp * f);
	}
	p.needsUpdate = true; g.computeVertexNormals();
}

export const ease = {
	outBack: (x: number) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2),
	inOut: (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)
};
