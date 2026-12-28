// The front door: the app-password page, drawn in the Moorebrains hand-drawn comic style.
// Plain HTML (it's served before the app loads), with real 2D avatar characters drawn server-side.
import { drawAvatar } from '#lib/avatar2d/index.ts';
import { normaliseLook, type Look } from '#lib/avatar/catalog.ts';

// a gang of characters bursting out of the margins (made-up looks, not anyone's real avatar)
const CAST: { look: Partial<Look>; at: string; anim: string; say?: string; sayAt?: string }[] = [
	{ look: { head: 'head-cat', fur: 'fur-pink', outfit: 'outfit-hero', back: 'back-cape', glasses: 'glasses-heart' }, at: 'left:-1%;bottom:-2%;--r:-10deg;--s:1.75', anim: 'hop', say: 'I ATE MY HOMEWORK!', sayAt: 'left:17%;bottom:31%;--r:-6deg' },
	{ look: { head: 'head-shark', outfit: 'outfit-pirate', hat: 'hat-pirate', pet: 'pet-parrot', glasses: 'glasses-shades' }, at: 'right:-1%;bottom:-3%;--r:9deg;--s:1.7', anim: 'wobble', say: 'ARRR-ITHMETIC!', sayAt: 'right:17%;bottom:33%;--r:7deg' },
	{ look: { head: 'head-kid', hair: 'hair-wild', hairColour: 'hc-candy', top: 'top-galaxy', glasses: 'glasses-star', ride: 'board-flames' }, at: 'left:3%;top:-2%;--r:12deg;--s:1.25', anim: 'zoom' },
	{ look: { head: 'head-owl', outfit: 'outfit-wizard', hat: 'hat-wizard', pet: 'pet-unicorn' }, at: 'right:4%;top:-3%;--r:-11deg;--s:1.3', anim: 'spin', say: 'HOOT-A-LOOT?!', sayAt: 'right:16%;top:6%;--r:-5deg' },
	{ look: { head: 'head-frog', fur: 'fur-gold', outfit: 'outfit-astronaut', hat: 'hat-space', ride: 'ride-cloud' }, at: 'left:21%;bottom:-6%;--r:6deg;--s:1.05', anim: 'float' },
	{ look: { head: 'head-bunny', fur: 'fur-mint', outfit: 'outfit-ninja', pet: 'pet-dragon', glasses: 'glasses-goggles' }, at: 'right:20%;bottom:-7%;--r:-7deg;--s:1.1', anim: 'hop' }
];
const POSES = [{ l: 'up', r: 'up' }, { l: 'out', r: 'wave1' }, { l: 'hip', r: 'up' }, { l: 'wave2', r: 'out' }, { l: 'up', r: 'hip' }, { l: 'up', r: 'out' }] as const;

const cast = () => CAST.map(({ look, at, anim, say, sayAt }, i) => {
	const svg = drawAvatar(normaliseLook(look, 'friend'), { pose: POSES[i], riding: !!look.ride, t: i, uid: 'g' + i });
	return `<svg class="kid ${anim}" style="${at};animation-delay:${-i * 0.37}s" viewBox="-40 -40 280 320" aria-hidden="true">${svg}</svg>` +
		(say ? `<div class="say" style="${sayAt}">${say}</div>` : '');
}).join('');

const LETTERS = 'MOOREBRAINS'.split('');
const INK = ['#ff3b3b', '#2b6fff', '#ffcc00', '#22c55e', '#ff7ac8', '#ff8a00', '#8b5cf6', '#00c2d1', '#ff3b3b', '#2b6fff', '#ffcc00'];

export const gatePage = (error = false) => `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Moorebrains</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Luckiest+Guy&family=Gochi+Hand&family=Permanent+Marker&display=swap">
<style>
*{box-sizing:border-box}
body{margin:0;min-height:100vh;overflow:hidden;font-family:'Gochi Hand',cursive;color:#111;display:grid;place-items:center;
 background:linear-gradient(90deg,transparent 78px,#ff6b6b66 78px,#ff6b6b66 81px,transparent 81px),repeating-linear-gradient(180deg,transparent 0 33px,#7aa7ff40 33px 35px),radial-gradient(ellipse at 50% 40%,#fffdf3,#fff3d1)}
.kid{position:absolute;width:calc(190px*var(--s));height:calc(220px*var(--s));rotate:var(--r);filter:drop-shadow(6px 7px 0 #0003)}
.hop{animation:hop 1.1s cubic-bezier(.3,1.6,.5,1) infinite}
.wobble{animation:wobble 1.4s ease-in-out infinite}
.zoom{animation:zoom 2.6s ease-in-out infinite}
.spin{animation:spinny 3.2s ease-in-out infinite}
.float{animation:float 2.4s ease-in-out infinite}
.say{position:absolute;z-index:1;font-family:'Luckiest Guy';font-size:24px;background:#fff;border:4px solid #111;border-radius:26px;padding:6px 16px 2px;box-shadow:4px 4px 0 #111;rotate:var(--r);animation:pop 2.8s ease-in-out infinite;white-space:nowrap}
.say::after{content:'';position:absolute;bottom:-16px;left:30%;border:9px solid transparent;border-top:12px solid #111}
.sfx{position:absolute;font-family:'Luckiest Guy';font-size:40px;color:#fff;-webkit-text-stroke:2.5px #111;paint-order:stroke fill;text-shadow:4px 4px 0 #111;transform:rotate(var(--r))}
.burst{position:absolute;width:140px;height:140px;display:grid;place-items:center;transform:rotate(var(--r))}
.burst svg{position:absolute;inset:0}
.burst b{position:relative;font-family:'Luckiest Guy';font-weight:400;font-size:26px;color:#fff;-webkit-text-stroke:1.5px #111;paint-order:stroke fill}
.doodle{position:absolute;filter:url(#wob)}
main{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center}
.brain{width:130px;margin-bottom:-18px;animation:jig 1.6s ease-in-out infinite}
h1{margin:0;font-family:'Luckiest Guy';font-weight:400;font-size:clamp(56px,9vw,118px);line-height:1;display:flex}
h1 span{display:inline-block;-webkit-text-stroke:5px #111;paint-order:stroke fill;text-shadow:6px 7px 0 #111;animation:boing 2.2s ease-in-out infinite}
.tag{font-size:28px;background:#fff;border:4px solid #111;border-radius:40px 34px 44px 30px;padding:2px 24px;box-shadow:5px 5px 0 #111;transform:rotate(-1.5deg)}
form{position:relative;margin-top:14px;display:flex;flex-direction:column;gap:14px;align-items:center;background:#fff;padding:26px 34px 30px;border-radius:14px 10px 16px 12px;transform:rotate(.8deg)}
form::before{content:'';position:absolute;inset:0;border:5px solid #111;border-radius:inherit;box-shadow:8px 9px 0 #111;filter:url(#wob);pointer-events:none}
.cap{position:absolute;top:-18px;left:18px;font-family:'Permanent Marker';font-size:18px;background:#ffcc00;border:3px solid #111;padding:0 12px;transform:rotate(-4deg)}
label{font-size:26px}
input{font-family:'Luckiest Guy';font-size:30px;width:300px;padding:10px 14px 4px;border:4px solid #111;border-radius:14px;text-align:center;background:#fffdf3;outline:none}
input:focus{box-shadow:0 0 0 5px #ffcc0099}
button{font-family:'Luckiest Guy';font-size:36px;color:#fff;background:#ff3b3b;border:4px solid #111;border-radius:16px;box-shadow:5px 6px 0 #111;padding:8px 34px 2px;cursor:pointer;transform:rotate(-1deg)}
button:hover{transform:rotate(1deg) scale(1.05)}button:active{transform:translate(4px,5px);box-shadow:1px 1px 0 #111}
.err{margin:0;font-size:24px;color:#d11;background:#ffe3e3;border:3px solid #111;border-radius:99px;padding:2px 16px;animation:shake .4s}
@keyframes hop{0%,100%{translate:0 0;scale:1 1}40%{translate:0 -38px;scale:.95 1.07}60%{translate:0 -38px}85%{translate:0 0;scale:1.08 .92}}
@keyframes wobble{0%,100%{transform:rotate(-7deg) scale(1)}50%{transform:rotate(7deg) scale(1.06)}}
@keyframes zoom{0%,100%{translate:0 0;transform:rotate(-4deg)}30%{translate:40px 12px;transform:rotate(9deg)}60%{translate:-24px -10px;transform:rotate(-12deg)}}
@keyframes spinny{0%,70%,100%{transform:rotate(0)}85%{transform:rotate(360deg) scale(1.1)}}
@keyframes float{0%,100%{translate:0 0}50%{translate:0 -24px}}
@keyframes pop{0%,100%{scale:1}10%{scale:1.15}20%{scale:1}}
@keyframes boing{0%,100%{translate:0 0}50%{translate:0 -8px}}
@keyframes jig{0%,100%{rotate:-6deg}50%{rotate:6deg}}
@keyframes shake{25%{translate:-8px 0}75%{translate:8px 0}}
@media (max-width:1100px){.kid{opacity:.4}.say{display:none}}
</style></head><body>
<svg width="0" height="0" style="position:absolute"><filter id="wob"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="5"/></filter></svg>
${cast()}
<svg class="doodle" style="left:21%;top:50%;width:56px" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ffcc00" stroke="#111" stroke-width="5" stroke-linejoin="round"/></svg>
<svg class="doodle" style="right:21%;top:49%;width:50px" viewBox="0 0 100 100"><path d="M58 4 L22 56 L48 56 L36 96 L80 38 L52 38 Z" fill="#ff8a00" stroke="#111" stroke-width="5" stroke-linejoin="round"/></svg>
<svg class="doodle" style="left:30%;top:8%;width:110px" viewBox="0 0 100 60"><path d="M5 30 Q 20 5 35 30 T 65 30 T 95 30" fill="none" stroke="#22c55e" stroke-width="7" stroke-linecap="round"/></svg>
<svg class="doodle" style="right:30%;top:10%;width:50px" viewBox="0 0 100 100"><path d="M50 5 L61 38 L96 38 L68 59 L79 93 L50 72 L21 93 L32 59 L4 38 L39 38 Z" fill="#ff7ac8" stroke="#111" stroke-width="5" stroke-linejoin="round"/></svg>
<div class="burst" style="left:2%;top:40%;--r:-12deg"><svg viewBox="0 0 100 100"><path d="M50 2 L60 30 L92 18 L72 44 L98 58 L66 64 L74 96 L50 74 L26 96 L34 64 L2 58 L28 44 L8 18 L40 30Z" fill="#ff3b3b" stroke="#111" stroke-width="4" stroke-linejoin="round"/></svg><b>POW!</b></div>
<div class="burst" style="right:2%;top:38%;--r:10deg"><svg viewBox="0 0 100 100"><path d="M50 2 L60 30 L92 18 L72 44 L98 58 L66 64 L74 96 L50 74 L26 96 L34 64 L2 58 L28 44 L8 18 L40 30Z" fill="#2b6fff" stroke="#111" stroke-width="4" stroke-linejoin="round"/></svg><b>ZAP!</b></div>
<span class="sfx" style="left:4%;top:28%;--r:-14deg;color:#22c55e">BRAINS!</span>
<span class="sfx" style="right:4%;top:22%;--r:12deg;color:#ffcc00">KA-BOOM!</span>
<main>
<svg class="brain" viewBox="0 0 200 170" aria-hidden="true"><g stroke="#111" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"><path d="M40 120 C 5 115, 5 70, 30 60 C 20 25, 65 10, 85 30 C 100 5, 150 10, 150 40 C 190 40, 200 90, 170 105 C 180 140, 130 155, 115 135 C 95 160, 50 150, 40 120 Z" fill="#ff9fcf"/><path d="M60 60 C 70 70, 60 85, 75 92 M110 40 C 100 55, 120 62, 108 78 M140 70 C 128 80, 150 92, 138 105" fill="none" stroke-width="5"/></g><circle cx="78" cy="78" r="17" fill="#fff" stroke="#111" stroke-width="5"/><circle cx="124" cy="74" r="20" fill="#fff" stroke="#111" stroke-width="5"/><circle cx="82" cy="80" r="7"/><circle cx="129" cy="77" r="8"/><path d="M85 112 Q 105 132 128 108" fill="#c2185b" stroke="#111" stroke-width="5" stroke-linecap="round"/></svg>
<h1 aria-label="Moorebrains">${LETTERS.map((l, i) => `<span style="color:${INK[i]};transform:rotate(${((i * 37) % 11) - 5}deg) translateY(${((i * 53) % 7) - 3}px);animation-delay:${i * 0.09}s">${l}</span>`).join('')}</h1>
<div class="tag">Brain-busting games for super-smart kids!</div>
<form method="post" action="/__login">
<span class="cap">Top secret!</span>
<label for="pw">What's the secret password?</label>
<input id="pw" type="password" name="password" autofocus required autocomplete="current-password">
${error ? '<p class="err">Not quite! Try again.</p>' : ''}
<button>LET ME IN! ➜</button>
</form>
</main>
</body></html>`;
