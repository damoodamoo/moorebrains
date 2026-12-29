// Original synthesised soundtrack + sound effects (Web Audio, no assets needed).
// The background music is switched off (BACKGROUND_MUSIC): SATs Cats uses wacky sound effects
// instead: a random pop/squeak/boing/honk on every tap (tap()) and a swoosh + pops as a page arrives (arrive()).
// To use your own recordings instead, drop files into static/audio/ named
// maze.mp3, room.mp3 and dome.mp3 — they take priority over the synth tracks.

export type Track = 'maze' | 'room' | 'dome';

/** the looping soundtracks: off for now (pages still call play(), it just does nothing) */
const BACKGROUND_MUSIC = false;

type Note = number | null; // MIDI note, null = rest
type Song = {
	bpm: number;
	bass: Note[]; // 16th-note steps
	arp: Note[];
	lead: Note[];
	pad?: number[][]; // one chord per bar (16 steps)
	kick: string; snare: string; hat: string; // 'x' = hit, '.' = rest (16 steps, loops)
	tick?: boolean;
};

const n = (s: string): Note[] =>
	s.trim().split(/\s+/).map((t) => (t === '.' ? null : NOTE[t] ?? null));
const NOTE: Record<string, number> = {};
['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'].forEach((name, i) => {
	for (let o = 1; o <= 7; o++) NOTE[name + o] = 12 * (o + 1) + i;
});
const bar = (pattern: string, times = 1) => Array(times).fill(pattern).join(' ');

// "Into the Maze" — mysterious and adventurous, D minor: Dm – Bb – C – A
const MAZE: Song = {
	bpm: 112,
	bass: n(
		bar('D2 . D2 D3 . D2 . D2 D2 . D3 . D2 . A1 .') + ' ' +
		bar('A#1 . A#1 A#2 . A#1 . A#1 A#1 . A#2 . A#1 . F1 .') + ' ' +
		bar('C2 . C2 C3 . C2 . C2 C2 . C3 . C2 . G1 .') + ' ' +
		bar('A1 . A1 A2 . A1 . A1 A1 . A2 . C#2 . E2 .')
	),
	arp: n(
		'D4 F4 A4 D5 A4 F4 D4 F4 A4 D5 F5 D5 A4 F4 D4 A3 ' +
		'A#3 D4 F4 A#4 F4 D4 A#3 D4 F4 A#4 D5 A#4 F4 D4 A#3 F3 ' +
		'C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 E5 C5 G4 E4 C4 G3 ' +
		'A3 C#4 E4 A4 E4 C#4 A3 C#4 E4 A4 C#5 A4 E4 C#4 A3 E3'
	),
	lead: n(
		'A4 . . D5 . . F5 . E5 . D5 . . . . . ' +
		'F5 . . D5 . . A#4 . . . A4 . G4 . . . ' +
		'G4 . . C5 . . E5 . G5 . F5 . E5 . . . ' +
		'E5 . . . C#5 . . . A4 . . . . . . . ' +
		'. . . . . . . . . . . . . . . . ' +
		'D5 . F5 . A5 . . . G5 . F5 . D5 . . . ' +
		'E5 . G5 . C6 . . . A#5 . A5 . G5 . . . ' +
		'A5 . . . . . G5 . F5 . E5 . C#5 . . .'
	),
	pad: [[50, 53, 57], [46, 50, 53], [48, 52, 55], [45, 49, 52]],
	kick: 'x . . . . . . . x . x . . . . .',
	snare: '. . . . x . . . . . . . x . . .',
	hat: 'x . x . x . x . x . x . x . x x'
};

// "Against the Clock" — tense ostinato with a ticking clock, E minor
const ROOM: Song = {
	bpm: 120,
	bass: n(bar('E2 E2 E3 E2 G2 E2 E3 E2 A2 E2 E3 E2 G2 E2 F#2 E2', 2) + ' ' + bar('C2 C2 C3 C2 E2 C2 C3 C2 D2 D2 D3 D2 F#2 D2 B1 D2', 2)),
	arp: n(bar('. . B4 . . . G4 . . . B4 . . . A4 .', 2) + ' ' + bar('. . C5 . . . G4 . . . D5 . . . B4 .', 2)),
	lead: n(
		'E5 . . . . . . . G5 . . . F#5 . . . ' + bar('. . . . . . . . . . . . . . . .') + ' ' +
		'G5 . . . . . . . A5 . . . B5 . . . ' + bar('. . . . . . . . . . . . . . . .')
	),
	pad: [[52, 55, 59], [52, 55, 59], [48, 52, 55], [50, 54, 57]],
	kick: 'x . . . x . . . x . . . x . . .',
	snare: '. . . . . . . . . . . . x . x .',
	hat: '. . x . . . x . . . x . . . x .',
	tick: true
};

// "Into the Dome" — fast and bright, D major: D – G – A – D
const DOME: Song = {
	bpm: 148,
	bass: n(bar('D2 D3 D2 D3 D2 D3 D2 D3', 2) + ' ' + bar('G1 G2 G1 G2 G1 G2 G1 G2', 2) + ' ' + bar('A1 A2 A1 A2 A1 A2 A1 A2', 2) + ' ' + bar('D2 D3 D2 D3 F#2 F#3 A2 A3', 2)),
	arp: n(
		bar('D5 A4 F#4 A4', 4) + ' ' + bar('D5 B4 G4 B4', 4) + ' ' + bar('E5 C#5 A4 C#5', 4) + ' ' + bar('F#5 D5 A4 D5', 4)
	),
	lead: n(
		'F#5 . A5 . D6 . . . A5 . F#5 . A5 . . . ' +
		'G5 . B5 . D6 . . . B5 . G5 . B5 . . . ' +
		'A5 . C#6 . E6 . . . C#6 . A5 . E5 . . . ' +
		'F#5 . . . A5 . . . D6 . . . . . . .'
	),
	pad: [[50, 54, 57], [43, 47, 50], [45, 49, 52], [50, 54, 57]],
	kick: 'x . . . x . . . x . . . x . x .',
	snare: '. . . . x . . . . . . . x . . .',
	hat: 'x x x x x x x x x x x x x x x x'
};

const SONGS: Record<Track, Song> = { maze: MAZE, room: ROOM, dome: DOME };
const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
const steps = (s: string) => s.trim().split(/\s+/).map((c) => c === 'x');

class Music {
	ctx: AudioContext | null = null;
	master!: GainNode;
	musicBus!: GainNode;
	noise!: AudioBuffer;
	muted = typeof localStorage !== 'undefined' && localStorage.getItem('muted') === '1';
	track: Track | null = null;
	tempo = 1;
	private step = 0;
	private nextTime = 0;
	private timer: ReturnType<typeof setInterval> | null = null;
	private file: HTMLAudioElement | null = null;
	private fileCache = new Map<Track, boolean>();

	/** Must be called from a user gesture at least once (browser autoplay rules). */
	unlock() {
		if (typeof window === 'undefined') return;
		if (!this.ctx) {
			this.ctx = new AudioContext();
			this.master = this.ctx.createGain();
			this.master.gain.value = this.muted ? 0 : 0.8;
			this.master.connect(this.ctx.destination);
			this.musicBus = this.ctx.createGain();
			this.musicBus.gain.value = 0.55;
			this.musicBus.connect(this.master);
			const len = this.ctx.sampleRate;
			this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
			const d = this.noise.getChannelData(0);
			for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
			if (this.track) this.play(this.track, true);
		}
		if (this.ctx.state === 'suspended') this.ctx.resume();
	}

	setMuted(m: boolean) {
		this.muted = m;
		localStorage.setItem('muted', m ? '1' : '0');
		if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.05);
		if (this.file) this.file.muted = m;
	}

	/** Lower the music while the voice is speaking. */
	duck(on: boolean) {
		if (this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0.12 : 0.55, this.ctx.currentTime, 0.08);
		if (this.file) this.file.volume = on ? 0.2 : 0.8;
	}

	setTempo(mult: number) { this.tempo = mult; }

	async play(track: Track, force = false) {
		if (!BACKGROUND_MUSIC) return;
		if (this.track === track && !force) return;
		this.stop();
		this.track = track;
		this.tempo = 1;
		if (await this.hasFile(track)) {
			if (this.track !== track) return;
			this.file = new Audio(`/audio/${track}.mp3`);
			this.file.loop = true; this.file.volume = 0.8; this.file.muted = this.muted;
			this.file.play().catch(() => {});
			return;
		}
		if (!this.ctx) return; // will start on unlock()
		this.step = 0;
		this.nextTime = this.ctx.currentTime + 0.1;
		this.timer = setInterval(() => this.schedule(), 25);
	}

	stop() {
		if (this.timer) clearInterval(this.timer);
		this.timer = null;
		if (this.file) { this.file.pause(); this.file = null; }
		this.track = null;
	}

	private async hasFile(t: Track) {
		if (!this.fileCache.has(t)) {
			try {
				const r = await fetch(`/audio/${t}.mp3`, { method: 'HEAD' });
				this.fileCache.set(t, r.ok && (r.headers.get('content-type') ?? '').includes('audio'));
			} catch { this.fileCache.set(t, false); }
		}
		return this.fileCache.get(t)!;
	}

	private schedule() {
		const ctx = this.ctx!, song = SONGS[this.track!];
		if (!song) return;
		const dt = 60 / (song.bpm * this.tempo) / 4;
		const K = steps(song.kick), S = steps(song.snare), H = steps(song.hat);
		while (this.nextTime < ctx.currentTime + 0.12) {
			const s = this.step, t = this.nextTime;
			const b = song.bass[s % song.bass.length];
			if (b !== null) this.voice(t, hz(b), dt * 0.9, 'sawtooth', 0.22, 700);
			const a = song.arp[s % song.arp.length];
			if (a !== null) this.voice(t, hz(a), dt * 0.7, 'square', 0.05, 2600);
			const l = song.lead[s % song.lead.length];
			if (l !== null) this.voice(t, hz(l), dt * 3.2, 'triangle', 0.16, 5000, true);
			if (song.pad && s % 16 === 0) {
				const chord = song.pad[Math.floor(s / 16) % song.pad.length];
				chord.forEach((m) => this.voice(t, hz(m), dt * 15.5, 'sawtooth', 0.025, 900, false, 0.4));
			}
			if (K[s % 16]) this.kick(t);
			if (S[s % 16]) this.hit(t, 0.18, 1800, 0.14, 'bandpass');
			if (H[s % 16]) this.hit(t, 0.05, 8000, 0.03, 'highpass');
			if (song.tick && s % 4 === 0) this.voice(t, s % 16 === 0 ? 2100 : 1600, 0.025, 'square', 0.05, 8000);
			this.step++;
			this.nextTime += dt;
		}
	}

	private voice(t: number, f: number, len: number, type: OscillatorType, vol: number, cutoff: number, vibrato = false, attack = 0.005, out?: AudioNode) {
		const ctx = this.ctx!;
		const o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
		o.type = type; o.frequency.value = f;
		flt.type = 'lowpass'; flt.frequency.value = cutoff;
		if (vibrato) {
			const lfo = ctx.createOscillator(), lg = ctx.createGain();
			lfo.frequency.value = 5.5; lg.gain.value = f * 0.006;
			lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + len + 0.1);
		}
		g.gain.setValueAtTime(0, t);
		g.gain.linearRampToValueAtTime(vol, t + attack);
		g.gain.exponentialRampToValueAtTime(0.0001, t + len);
		o.connect(flt).connect(g).connect(out ?? this.musicBus);
		o.start(t); o.stop(t + len + 0.05);
	}

	private kick(t: number) {
		const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
		o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.15);
		g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
		o.connect(g).connect(this.musicBus); o.start(t); o.stop(t + 0.3);
	}

	private hit(t: number, len: number, f: number, vol: number, type: BiquadFilterType, out?: AudioNode) {
		const ctx = this.ctx!, src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
		src.buffer = this.noise; flt.type = type; flt.frequency.value = f;
		g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
		src.connect(flt).connect(g).connect(out ?? this.musicBus); src.start(t, Math.random() * 0.5); src.stop(t + len + 0.02);
	}

	// ---- sound effects (go straight to master, unaffected by ducking) ----
	private sfx(fn: (t: number) => void) {
		this.unlock();
		if (this.ctx) fn(this.ctx.currentTime + 0.01);
	}
	correct() { this.sfx((t) => [76, 83].forEach((m, i) => this.voice(t + i * 0.09, hz(m), 0.35, 'triangle', 0.25, 6000, false, 0.005, this.master))); }
	wrong() { this.sfx((t) => [52, 48].forEach((m, i) => this.voice(t + i * 0.13, hz(m), 0.25, 'square', 0.12, 900, false, 0.005, this.master))); }
	click() { if (performance.now() - this.lastTap < 150) return; this.sfx((t) => this.voice(t, 1200, 0.05, 'triangle', 0.15, 6000, false, 0.002, this.master)); }
	tile() { this.sfx((t) => this.voice(t, hz(72 + Math.floor(Math.random() * 7)), 0.12, 'triangle', 0.15, 6000, false, 0.002, this.master)); }
	whoosh() { this.swoosh(); }
	crystal() {
		this.sfx((t) => {
			[62, 66, 69, 74, 78, 81, 86].forEach((m, i) => this.voice(t + i * 0.08, hz(m), 0.9, 'triangle', 0.22, 9000, false, 0.005, this.master));
			[74, 78, 81].forEach((m) => this.voice(t + 0.6, hz(m), 1.6, 'sawtooth', 0.06, 3000, true, 0.05, this.master));
		});
	}
	lockedIn() {
		this.sfx((t) => {
			[50, 49, 48, 47].forEach((m, i) => this.voice(t + i * 0.32, hz(m), 0.5, 'sawtooth', 0.2, 800, false, 0.01, this.master));
			this.hit(t + 1.3, 0.6, 200, 0.6, 'lowpass', this.master);
		});
	}
	doorOpen() { this.sfx((t) => { this.hit(t, 1.2, 300, 0.4, 'lowpass', this.master); [62, 69, 74].forEach((m, i) => this.voice(t + 0.3 + i * 0.12, hz(m), 0.8, 'triangle', 0.18, 6000, false, 0.005, this.master)); }); }
	gong() { this.sfx((t) => [38, 50, 57].forEach((m) => this.voice(t, hz(m), 2.5, 'sine', 0.25, 4000, true, 0.01, this.master))); }
	// ---- wacky sound effects ----
	private lastTap = 0;
	/** a random silly noise for a tap on a button or link (mostly pops and squeaks, the odd honk or trump) */
	tap() {
		this.lastTap = performance.now();
		const r = Math.random();
		if (r < 0.3) this.pop();
		else if (r < 0.47) this.squeak();
		else if (r < 0.63) this.boing();
		else if (r < 0.74) this.honk();
		else if (r < 0.92) this.fart();
		else this.slideWhistle();
	}
	/** a page arriving: a swoosh, then a quick rising pop for each panel that slides in */
	arrive(panels: number) {
		if (!this.ctx || this.ctx.state !== 'running') return; // no sounds before the first tap
		this.swoosh();
		for (let k = 0; k < Math.min(panels, 6); k++) setTimeout(() => this.pop(1 + k * 0.12), 140 + k * 90);
	}
	pop(pitch = 1) {
		this.sfx((t) => {
			const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain();
			o.type = 'sine'; o.frequency.setValueAtTime(900 * pitch, t); o.frequency.exponentialRampToValueAtTime(180 * pitch, t + 0.07);
			g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
			o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.1);
		});
	}
	squeak() { this.glide([1300, 2100, 1700], 0.13, 'triangle', 0.16, 6000); }
	/** a cartoon spring: a wobbling tone that settles */
	boing() {
		this.sfx((t) => {
			const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain();
			o.type = 'sine'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(420, t + 0.35);
			lfo.frequency.setValueAtTime(18, t); lg.gain.setValueAtTime(60, t); lg.gain.exponentialRampToValueAtTime(2, t + 0.45);
			lfo.connect(lg).connect(o.frequency);
			g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
			o.connect(g).connect(this.master); o.start(t); lfo.start(t); o.stop(t + 0.52); lfo.stop(t + 0.52);
		});
	}
	/** a clown-car bicycle horn: two buzzy reeds through a nasal filter */
	honk() {
		this.sfx((t) => {
			const ctx = this.ctx!, g = ctx.createGain(), flt = ctx.createBiquadFilter();
			flt.type = 'bandpass'; flt.frequency.value = 1100; flt.Q.value = 2.5;
			g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.setValueAtTime(0.5, t + 0.16); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
			for (const f of [370, 466]) {
				const o = ctx.createOscillator(); o.type = 'sawtooth';
				o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 0.94, t + 0.24);
				o.connect(flt); o.start(t); o.stop(t + 0.28);
			}
			flt.connect(g).connect(this.master);
		});
	}
	/** a comic trump: a short 'pfft', a long rumbling 'brrrap' or a high squeaker, never quite the same twice */
	fart(kind?: 'pfft' | 'brrap' | 'squeaker') {
		const k = kind ?? (['pfft', 'brrap', 'brrap', 'squeaker'] as const)[Math.floor(Math.random() * 4)];
		this.sfx((t) => {
			const ctx = this.ctx!, j = 0.85 + Math.random() * 0.3;
			const [f0, f1, len, cut, vol] = k === 'pfft' ? [130, 90, 0.18, 900, 0.45] : k === 'squeaker' ? [260, 340, 0.45, 1800, 0.3] : [85, 62, 0.75, 650, 0.55];
			const o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
			o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * j, t); o.frequency.linearRampToValueAtTime(f1 * j, t + len);
			// the flutter: a fast wobble on pitch and loudness gives the 'brrrr'
			const lfo = ctx.createOscillator(), lp = ctx.createGain(), la = ctx.createGain();
			lfo.type = 'square'; lfo.frequency.setValueAtTime((k === 'squeaker' ? 34 : 22) * j, t); lfo.frequency.linearRampToValueAtTime(12, t + len);
			lp.gain.value = f0 * 0.25; la.gain.value = vol * 0.45;
			lfo.connect(lp).connect(o.frequency); lfo.connect(la).connect(g.gain);
			flt.type = 'lowpass'; flt.frequency.value = cut; flt.Q.value = 4;
			g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setValueAtTime(vol, t + len * 0.75); g.gain.linearRampToValueAtTime(0, t + len);
			o.connect(flt).connect(g).connect(this.master);
			// a puff of air on top
			const n = ctx.createBufferSource(), nf = ctx.createBiquadFilter(), ng = ctx.createGain();
			n.buffer = this.noise; nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = 0.8;
			ng.gain.setValueAtTime(0.25, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + Math.min(len, 0.3));
			n.connect(nf).connect(ng).connect(this.master);
			o.start(t); lfo.start(t); n.start(t, Math.random() * 0.4);
			o.stop(t + len + 0.05); lfo.stop(t + len + 0.05); n.stop(t + 0.32);
		});
	}
	slideWhistle() { this.glide([500, 1600, 1200, 1900], 0.4, 'sine', 0.22, 8000); }
	/** air rushing past: filtered noise sweeping up then down */
	swoosh() {
		this.sfx((t) => {
			const ctx = this.ctx!, src = ctx.createBufferSource(), flt = ctx.createBiquadFilter(), g = ctx.createGain();
			src.buffer = this.noise; flt.type = 'bandpass'; flt.Q.value = 1.4;
			flt.frequency.setValueAtTime(300, t); flt.frequency.exponentialRampToValueAtTime(3200, t + 0.22); flt.frequency.exponentialRampToValueAtTime(700, t + 0.45);
			g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.4, t + 0.15); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.48);
			src.connect(flt).connect(g).connect(this.master); src.start(t, Math.random() * 0.4); src.stop(t + 0.5);
		});
	}

	/** Captain Kitty-Cat's sound effects */
	burp() { this.glide([95, 120, 80, 105, 70, 60], 0.7, 'sawtooth', 0.35, 700); }
	meow() { this.glide([520, 820, 760, 480], 0.55, 'triangle', 0.25, 4000); }
	private glide(fs: number[], len: number, type: OscillatorType, vol: number, cutoff: number) {
		this.sfx((t) => {
			const ctx = this.ctx!, o = ctx.createOscillator(), g = ctx.createGain(), flt = ctx.createBiquadFilter();
			o.type = type; o.frequency.setValueCurveAtTime(new Float32Array(fs), t, len);
			flt.type = 'lowpass'; flt.frequency.value = cutoff;
			g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.04); g.gain.setValueAtTime(vol, t + len * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
			o.connect(flt).connect(g).connect(this.master); o.start(t); o.stop(t + len + 0.05);
		});
	}
}

export const music = new Music();
