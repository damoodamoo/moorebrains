// The SATs Cats hero: a caped, masked ginger cat with a lightning-bolt chest badge.
// Plain SVG markup so both the hub (Svelte {@html}) and the password page (a server-built HTML
// string) can draw it. The favicon (static/favicon.svg) is a head-only version of the same cat.
export const CAT_HERO = `<svg class="cat-hero" viewBox="0 0 200 200" aria-hidden="true">
<g stroke="#111" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
	<path class="cape" d="M64 128 C 26 140, 8 178, 18 198 L 182 198 C 192 178, 174 140, 136 128 Z" fill="#ff3b3b"/>
	<path d="M70 130 Q 100 118 130 130 L 140 198 L 60 198 Z" fill="#ff9a3c"/>
	<circle cx="100" cy="166" r="18" fill="#ffcc00"/>
	<path d="M104 150 L 92 168 L 101 168 L 96 182 L 110 162 L 101 162 Z" fill="#ff3b3b" stroke-width="3"/>
	<path d="M50 74 L 40 16 L 90 46 Z M150 74 L 160 16 L 110 46 Z" fill="#ff9a3c"/>
	<path d="M54 56 L 50 32 L 72 46 Z M146 56 L 150 32 L 128 46 Z" fill="#ff9fcf" stroke-width="3"/>
	<ellipse cx="100" cy="86" rx="64" ry="54" fill="#ff9a3c"/>
	<path d="M100 34 V 50 M84 37 L 88 50 M116 37 L 112 50" fill="none" stroke="#c45a00" stroke-width="5"/>
	<path class="tails" d="M40 78 L 10 62 L 18 80 L 6 92 L 40 88 Z" fill="#2b6fff"/>
	<path d="M38 74 Q 100 54 162 74 Q 166 100 142 104 Q 118 108 100 96 Q 82 108 58 104 Q 34 100 38 74 Z" fill="#2b6fff"/>
	<ellipse cx="78" cy="84" rx="14" ry="12" fill="#fff"/><ellipse cx="122" cy="84" rx="14" ry="12" fill="#fff"/>
	<path d="M92 108 L 108 108 L 100 117 Z" fill="#ff7ac8" stroke-width="4"/>
	<path d="M80 120 Q 100 142 120 120 Q 100 128 80 120 Z" fill="#c2185b" stroke-width="5"/>
	<path d="M66 112 L 26 104 M66 120 L 28 124 M134 112 L 174 104 M134 120 L 172 124" stroke-width="4"/>
</g>
<g class="pupils" fill="#111"><circle cx="81" cy="85" r="6"/><circle cx="125" cy="85" r="6"/></g>
<circle cx="78" cy="81" r="2.2" fill="#fff"/><circle cx="122" cy="81" r="2.2" fill="#fff"/>
</svg>`;
