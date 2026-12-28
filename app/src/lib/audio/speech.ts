import { music } from './music.ts';

let voice: SpeechSynthesisVoice | null = null;
let rate = 1;
const hasTTS = () => typeof window !== 'undefined' && 'speechSynthesis' in window;
const isGB = (v: SpeechSynthesisVoice) => /en[-_]GB/i.test(v.lang);

/** Rank voices: neural/premium first, then good known British voices, then anything British. */
function rank(v: SpeechSynthesisVoice): number {
	let s = 0;
	if (isGB(v)) s += 100; else if (/^en/i.test(v.lang)) s += 40;
	if (/premium|enhanced|neural|natural/i.test(v.name)) s += 60;
	if (/google uk english/i.test(v.name)) s += 45;
	if (/serena|jamie|stephanie|arthur|martha|kate|oliver/i.test(v.name)) s += 30;
	if (/daniel/i.test(v.name)) s += 20;
	if (/eddy|flo|reed|rocko|sandy|shelley|grandma|grandpa|albert|bad news|bells|boing|bubbles|cellos|jester|organ|trinoids|whisper|zarvox|superstar|wobble/i.test(v.name)) s -= 60;
	return s;
}

/** Voices worth offering to grown-ups, best first. */
export function englishVoices(): SpeechSynthesisVoice[] {
	if (!hasTTS()) return [];
	return speechSynthesis.getVoices().filter((v) => /^en/i.test(v.lang)).sort((a, b) => rank(b) - rank(a));
}

function pickVoice() {
	const vs = englishVoices();
	const saved = localStorage.getItem('voiceName');
	voice = vs.find((v) => v.name === saved) ?? vs[0] ?? null;
	rate = Number(localStorage.getItem('voiceRate') ?? 1) || 1;
}
if (hasTTS()) {
	pickVoice();
	speechSynthesis.addEventListener?.('voiceschanged', pickVoice);
}

export function currentVoice() { return { name: voice?.name ?? '', rate }; }
export function setVoice(name: string, r = rate) {
	localStorage.setItem('voiceName', name);
	localStorage.setItem('voiceRate', String(r));
	pickVoice();
}

/** Speak one or more phrases in order (a short pause between each). */
export function say(text: string | string[], speed = 0.9) {
	if (!hasTTS()) return;
	speechSynthesis.cancel();
	const parts = Array.isArray(text) ? text : [text];
	parts.forEach((p, i) => {
		const u = new SpeechSynthesisUtterance(p);
		u.lang = voice?.lang ?? 'en-GB'; u.rate = speed * rate;
		if (voice) u.voice = voice;
		if (i === 0) u.onstart = () => music.duck(true);
		if (i === parts.length - 1) u.onend = u.onerror = () => music.duck(false);
		speechSynthesis.speak(u);
	});
}

export function stopSpeaking() {
	if (hasTTS()) speechSynthesis.cancel();
	music.duck(false);
}
