// ============================================================
// Realistic 2D Tactical Weapon & VVIP Character SVG Art Renderer
// Detailed side-profile metallic gun silhouettes, skin gradients,
// optics, mags, engravings & stylized VVIP operator portraits!
// ============================================================
import { WEAPONS } from './constants.js';

function skinPalette(skinStyle) {
  switch (skinStyle) {
    case 'transformer_fire':
      return { body1: '#dc2626', body2: '#7f1d1d', accent: '#fb923c', glow: '#f97316', metal: '#1e293b' };
    case 'demonic':
      return { body1: '#27201e', body2: '#0f0c0b', accent: '#f59e0b', glow: '#ef4444', metal: '#44403c' };
    case 'white_tiger':
      return { body1: '#f8fafc', body2: '#cbd5e1', accent: '#facc15', glow: '#fde047', metal: '#334155' };
    case 'cyber_mirage':
      return { body1: '#312e81', body2: '#0f172a', accent: '#22d3ee', glow: '#a855f7', metal: '#1e293b' };
    case 'phoenix':
      return { body1: '#b91c1c', body2: '#450a0a', accent: '#fde047', glow: '#f59e0b', metal: '#1f2937' };
    case 'inferno':
      return { body1: '#261a18', body2: '#0c0908', accent: '#f97316', glow: '#ef4444', metal: '#3f3f46' };
    case 'beast':
      return { body1: '#3b82f6', body2: '#1e3a8a', accent: '#7dd3fc', glow: '#38bdf8', metal: '#1e293b' };
    case 'gold':
      return { body1: '#fef08a', body2: '#b45309', accent: '#f59e0b', glow: '#fde047', metal: '#451a03' };
    case 'wood':
      return { body1: '#334155', body2: '#0f172a', accent: '#9a5b32', glow: '#d97706', metal: '#1e293b' };
    case 'olive':
      return { body1: '#526348', body2: '#2d3828', accent: '#94a3b8', glow: '#4ade80', metal: '#1e293b' };
    case 'chrome':
      return { body1: '#f1f5f9', body2: '#64748b', accent: '#cbd5e1', glow: '#38bdf8', metal: '#1e293b' };
    default:
      return { body1: '#475569', body2: '#1e293b', accent: '#94a3b8', glow: '#38bdf8', metal: '#0f172a' };
  }
}

export function renderWeaponSVG(weaponId) {
  const w = WEAPONS[weaponId] || WEAPONS.m4a1;
  const p = skinPalette(w.skinStyle);
  const gid = `g_${weaponId}_${Math.random().toString(36).slice(2, 6)}`;

  let shape = '';

  if (w.type === 'sniper') {
    const isBarrett = weaponId === 'barrett_m82a1';
    shape = `
      <!-- Stock -->
      <path d="M16 58 L62 52 L66 67 L22 76 L14 74 Z" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <!-- Receiver -->
      <rect x="62" y="48" width="76" height="20" rx="3" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <!-- Heavy Scope -->
      <rect x="76" y="33" width="52" height="10" rx="4" fill="${p.metal}" stroke="${p.accent}" stroke-width="1.2"/>
      <rect x="124" y="31" width="12" height="14" rx="2" fill="${p.accent}"/>
      <rect x="88" y="43" width="5" height="6" fill="${p.metal}"/>
      <rect x="112" y="43" width="5" height="6" fill="${p.metal}"/>
      <!-- Long Precision Barrel -->
      <rect x="138" y="52" width="${isBarrett ? 86 : 80}" height="${isBarrett ? 9 : 6}" fill="${p.metal}"/>
      <!-- Muzzle Brake / Silencer -->
      ${w.silenced
        ? `<rect x="206" y="49" width="28" height="12" rx="2" fill="${p.body2}" stroke="${p.accent}" stroke-width="1"/>`
        : `<path d="M218 49 L236 47 L236 63 L218 61 Z" fill="${p.accent}" stroke="#090d16" stroke-width="1.2"/>`}
      <!-- Magazine & Grip -->
      <rect x="98" y="68" width="${isBarrett ? 22 : 14}" height="${isBarrett ? 22 : 18}" rx="2" fill="${p.accent}" stroke="#090d16"/>
      <path d="M70 68 L64 88 L74 88 L80 68 Z" fill="${p.metal}"/>
      <!-- Bipod -->
      <line x1="168" y1="62" x2="184" y2="86" stroke="${p.accent}" stroke-width="3" stroke-linecap="round"/>
    `;
  } else if (w.type === 'shotgun') {
    const isAA12 = weaponId === 'aa12_buster';
    shape = `
      <path d="M22 54 L66 50 L68 68 L22 76 Z" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <rect x="66" y="48" width="96" height="22" rx="3" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <rect x="162" y="50" width="58" height="8" fill="${p.metal}"/>
      <rect x="150" y="60" width="52" height="8" rx="2" fill="${p.accent}"/>
      ${isAA12
        ? `<circle cx="122" cy="80" r="15" fill="${p.accent}" stroke="#090d16" stroke-width="2"/><circle cx="122" cy="80" r="6" fill="${p.metal}"/>`
        : `<rect x="130" y="62" width="44" height="9" rx="2" fill="${p.accent}" stroke="#090d16"/>`}
      <path d="M78 70 L72 90 L82 90 L88 70 Z" fill="${p.metal}"/>
      <rect x="86" y="42" width="38" height="6" rx="2" fill="${p.accent}"/>
    `;
  } else if (w.type === 'mg') {
    const isGatling = weaponId === 'gatling_inferno';
    shape = isGatling
      ? `
        <!-- Gatling 6-Barrel Rotary Minigun -->
        <rect x="44" y="44" width="66" height="32" rx="6" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.6"/>
        <path d="M56 44 L56 30 L96 30 L102 44" fill="none" stroke="${p.accent}" stroke-width="4" stroke-linecap="round"/>
        <rect x="110" y="46" width="114" height="4" fill="${p.metal}"/>
        <rect x="110" y="53" width="114" height="4" fill="${p.accent}"/>
        <rect x="110" y="60" width="114" height="4" fill="${p.metal}"/>
        <rect x="110" y="67" width="114" height="4" fill="${p.accent}"/>
        <rect x="148" y="43" width="9" height="31" rx="2" fill="${p.accent}" stroke="#090d16"/>
        <rect x="198" y="43" width="9" height="31" rx="2" fill="${p.accent}" stroke="#090d16"/>
        <rect x="64" y="76" width="38" height="20" rx="3" fill="${p.accent}" stroke="#090d16" stroke-width="1.5"/>
      `
      : `
        <!-- M249 Heavy Squad Automatic Weapon -->
        <path d="M18 52 L58 50 L62 68 L22 76 Z" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
        <rect x="58" y="46" width="94" height="24" rx="3" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
        <rect x="152" y="51" width="64" height="8" fill="${p.metal}"/>
        <rect x="92" y="70" width="36" height="24" rx="3" fill="${p.accent}" stroke="#090d16" stroke-width="1.5"/>
        <path d="M70 70 L64 90 L74 90 L80 70 Z" fill="${p.metal}"/>
        <rect x="78" y="38" width="46" height="8" rx="2" fill="${p.accent}"/>
      `;
  } else if (w.type === 'smg') {
    const isDrum = weaponId === 'thompson';
    shape = `
      <path d="M36 52 L74 50 L76 66 L36 74 Z" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <rect x="74" y="48" width="84" height="20" rx="3" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <rect x="158" y="52" width="${w.silenced ? 46 : 30}" height="${w.silenced ? 10 : 6}" rx="2" fill="${p.metal}"/>
      ${isDrum
        ? `<circle cx="126" cy="78" r="15" fill="${p.accent}" stroke="#090d16" stroke-width="2"/><circle cx="126" cy="78" r="5" fill="${p.metal}"/>`
        : `<path d="M124 68 L134 94 L144 92 L134 68 Z" fill="${p.accent}" stroke="#090d16"/>`}
      <path d="M84 68 L78 88 L88 88 L94 68 Z" fill="${p.metal}"/>
      <rect x="98" y="41" width="24" height="7" rx="2" fill="${p.accent}"/>
    `;
  } else if (w.type === 'pistol') {
    const isCop = weaponId === 'cop357_dragon';
    shape = `
      <rect x="76" y="36" width="${isCop ? 78 : 96}" height="${isCop ? 24 : 18}" rx="3" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.6"/>
      ${w.silenced ? `<rect x="172" y="39" width="38" height="10" rx="2" fill="${p.metal}" stroke="${p.accent}"/>` : ''}
      <rect x="82" y="54" width="66" height="8" fill="${p.accent}"/>
      <path d="M82 60 L68 94 L92 94 L104 60 Z" fill="${p.metal}" stroke="${p.accent}" stroke-width="1.2"/>
      <path d="M104 62 Q114 72 122 62" fill="none" stroke="${p.accent}" stroke-width="2.5"/>
    `;
  } else if (w.type === 'melee') {
    if (weaponId === 'katana_gold') {
      shape = `
        <path d="M24 72 L76 64 L82 70 L28 78 Z" fill="${p.metal}" stroke="${p.accent}" stroke-width="1.4"/>
        <rect x="76" y="54" width="7" height="26" rx="2" fill="${p.accent}"/>
        <path d="M83 62 Q162 56 226 36 Q216 54 162 66 L83 70 Z" fill="url(#${gid}_b)" stroke="${p.glow}" stroke-width="1.4"/>
      `;
    } else if (weaponId === 'bc_axe_beast') {
      shape = `
        <rect x="44" y="56" width="144" height="10" rx="4" fill="${p.metal}" stroke="${p.accent}"/>
        <path d="M158 56 Q178 24 206 32 Q212 58 202 88 Q174 90 158 66 Z" fill="url(#${gid}_b)" stroke="${p.glow}" stroke-width="1.8"/>
      `;
    } else {
      shape = `
        <path d="M40 70 L84 62 L88 72 L44 80 Z" fill="${p.metal}" stroke="${p.accent}" stroke-width="1.4"/>
        <path d="M84 62 Q140 44 208 42 Q196 74 142 74 Q112 72 88 72 Z" fill="url(#${gid}_b)" stroke="${p.glow}" stroke-width="1.6"/>
      `;
    }
  } else if (w.type === 'grenade') {
    const isSmoke = w.grenadeKind === 'smoke';
    shape = isSmoke
      ? `
        <rect x="104" y="34" width="42" height="58" rx="8" fill="url(#${gid}_b)" stroke="${p.accent}" stroke-width="1.8"/>
        <rect x="104" y="54" width="42" height="12" fill="#38bdf8"/>
        <rect x="116" y="22" width="18" height="12" rx="2" fill="${p.metal}"/>
        <circle cx="144" cy="28" r="7" fill="none" stroke="#facc15" stroke-width="2.5"/>
      `
      : `
        <ellipse cx="125" cy="64" rx="26" ry="30" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.8"/>
        <line x1="101" y1="54" x2="149" y2="54" stroke="rgba(0,0,0,0.45)" stroke-width="2"/>
        <line x1="101" y1="74" x2="149" y2="74" stroke="rgba(0,0,0,0.45)" stroke-width="2"/>
        <rect x="116" y="24" width="18" height="12" rx="2" fill="${p.metal}"/>
        <circle cx="144" cy="30" r="7" fill="none" stroke="#facc15" stroke-width="2.5"/>
      `;
  } else {
    // Detailed Assault Rifle (M4A1 / AK47 / QBZ / SCAR / G36C / HK417)
    const isM4 = weaponId.startsWith('m4a1') || weaponId.startsWith('scar');
    shape = `
      <!-- Tactical Stock -->
      <path d="M18 52 L58 49 L62 66 L22 74 L16 70 Z" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <!-- Upper & Lower Receiver -->
      <rect x="58" y="46" width="84" height="22" rx="3" fill="url(#${gid}_b)" stroke="#090d16" stroke-width="1.5"/>
      <!-- Carry Handle / Holo Sight -->
      ${isM4
        ? `<path d="M74 46 L78 35 L118 35 L122 46" fill="none" stroke="${p.accent}" stroke-width="4.5" stroke-linejoin="round"/>`
        : `<rect x="84" y="36" width="32" height="10" rx="2" fill="${p.metal}" stroke="${p.accent}" stroke-width="1.3"/>`}
      <!-- Ribbed Handguard -->
      <rect x="142" y="48" width="44" height="14" rx="2" fill="${p.accent}" stroke="#090d16" stroke-width="1.3"/>
      <line x1="152" y1="48" x2="152" y2="62" stroke="rgba(0,0,0,0.4)" stroke-width="2"/>
      <line x1="162" y1="48" x2="162" y2="62" stroke="rgba(0,0,0,0.4)" stroke-width="2"/>
      <line x1="172" y1="48" x2="172" y2="62" stroke="rgba(0,0,0,0.4)" stroke-width="2"/>
      <!-- Barrel + Silencer / Muzzle -->
      <rect x="186" y="51" width="${w.silenced ? 46 : 36}" height="${w.silenced ? 10 : 6}" rx="2" fill="${p.metal}" stroke="${p.accent}" stroke-width="0.9"/>
      <!-- Curved Magazine -->
      <path d="M116 68 L128 96 L142 92 L130 68 Z" fill="${p.accent}" stroke="#090d16" stroke-width="1.4"/>
      <!-- Pistol Grip -->
      <path d="M72 68 L64 90 L76 90 L84 68 Z" fill="${p.metal}" stroke="#090d16"/>
      ${w.vip ? `<line x1="68" y1="56" x2="176" y2="56" stroke="${p.glow}" stroke-width="2.5" opacity="0.9"/>` : ''}
    `;
  }

  return `
    <svg viewBox="0 0 250 112" class="weapon-svg" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${gid}_b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${p.body1}"/>
          <stop offset="100%" stop-color="${p.body2}"/>
        </linearGradient>
        <radialGradient id="${gid}_bg" cx="50%" cy="55%" r="55%">
          <stop offset="0%" stop-color="${p.glow}" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#090d18" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="250" height="112" fill="url(#${gid}_bg)"/>
      <ellipse cx="125" cy="96" rx="86" ry="7" fill="rgba(0,0,0,0.45)"/>
      ${shape}
    </svg>
  `;
}

export function renderCharacterSVG(charId) {
  if (charId === 'hera') {
    return `<svg viewBox="0 0 120 120" class="char-svg"><defs><linearGradient id="ch_h" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4c0519"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="120" height="120" fill="url(#ch_h)"/><path d="M22 120 Q30 82 60 82 Q90 82 98 120 Z" fill="#1e293b"/><path d="M40 86 L60 98 L80 86" fill="none" stroke="#f43f5e" stroke-width="4"/><ellipse cx="60" cy="52" rx="22" ry="25" fill="#f3c6a5"/><path d="M35 52 Q36 20 60 18 Q84 20 85 52 Q76 34 60 36 Q44 34 35 52 Z" fill="#9f1239"/><path d="M40 24 L80 24 L74 12 L46 12 Z" fill="#f8fafc" stroke="#f43f5e" stroke-width="2"/><circle cx="51" cy="52" r="2.8" fill="#1e293b"/><circle cx="69" cy="52" r="2.8" fill="#1e293b"/><path d="M54 65 Q60 69 66 65" fill="none" stroke="#be123c" stroke-width="2.2"/></svg>`;
  }
  if (charId === 'wildwest') {
    return `<svg viewBox="0 0 120 120" class="char-svg"><defs><linearGradient id="ch_w" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#451a03"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="120" height="120" fill="url(#ch_w)"/><path d="M20 120 Q28 82 60 82 Q92 82 100 120 Z" fill="#78350f"/><polygon points="44,84 60,104 76,84" fill="#b91c1c"/><ellipse cx="60" cy="56" rx="22" ry="24" fill="#d9a074"/><ellipse cx="60" cy="34" rx="44" ry="8" fill="#451a03" stroke="#f59e0b" stroke-width="2"/><path d="M38 33 Q42 12 60 14 Q78 12 82 33 Z" fill="#5c2d16"/><rect x="40" y="48" width="18" height="8" rx="2" fill="#090d16"/><rect x="62" y="48" width="18" height="8" rx="2" fill="#090d16"/><path d="M48 68 Q60 72 72 68" fill="none" stroke="#3b2314" stroke-width="4"/></svg>`;
  }
  if (charId === 'ciripunk') {
    return `<svg viewBox="0 0 120 120" class="char-svg"><defs><linearGradient id="ch_c" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#3b0764"/><stop offset="100%" stop-color="#090d16"/></linearGradient></defs><rect width="120" height="120" fill="url(#ch_c)"/><path d="M22 120 Q30 82 60 82 Q90 82 98 120 Z" fill="#1e1b4b" stroke="#c084fc" stroke-width="2"/><ellipse cx="60" cy="54" rx="23" ry="25" fill="#1e293b" stroke="#22d3ee" stroke-width="2"/><path d="M36 44 L84 44 L78 58 L42 58 Z" fill="#0f172a" stroke="#4ade80" stroke-width="2"/><circle cx="60" cy="51" r="6" fill="#4ade80"/><polygon points="34,36 42,16 50,34" fill="#c084fc"/><polygon points="86,36 78,16 70,34" fill="#c084fc"/></svg>`;
  }
  if (charId === 'aeromancer') {
    return `<svg viewBox="0 0 120 120" class="char-svg"><defs><linearGradient id="ch_a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#083344"/><stop offset="100%" stop-color="#0f172a"/></linearGradient></defs><rect width="120" height="120" fill="url(#ch_a)"/><path d="M22 120 Q30 82 60 82 Q90 82 98 120 Z" fill="#164e63"/><ellipse cx="60" cy="54" rx="21" ry="24" fill="#f1c7a6"/><path d="M34 56 Q34 18 60 16 Q86 18 86 56 Q74 36 60 36 Q46 36 34 56 Z" fill="#6366f1"/><circle cx="51" cy="53" r="3" fill="#22d3ee"/><circle cx="69" cy="53" r="3" fill="#22d3ee"/><path d="M38 88 L60 98 L82 88" fill="none" stroke="#22d3ee" stroke-width="3"/></svg>`;
  }
  return `<svg viewBox="0 0 120 120" class="char-svg"><rect width="120" height="120" fill="#0f1d33"/><path d="M20 120 Q28 80 60 80 Q92 80 100 120 Z" fill="#1e3a5f"/><ellipse cx="60" cy="54" rx="23" ry="25" fill="#162133"/><path d="M34 48 Q36 16 60 16 Q84 16 86 48 Z" fill="#284066"/><rect x="38" y="42" width="44" height="14" rx="4" fill="#0ea5e9" stroke="#0f172a" stroke-width="2.5"/><path d="M44 62 L76 62 L70 76 L50 76 Z" fill="#0f172a"/></svg>`;
}
