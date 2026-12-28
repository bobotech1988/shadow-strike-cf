// ============================================================
// High-Detail Procedural PBR Texture & Canvas Map Generator
// Inspired by CrossFire Legends: Global Risk containers,
// weathered brick concrete, wooden crates, engraved gold/crystal skins,
// soldier camo/tactical vest textures & daytime sky dome!
// ============================================================
import * as THREE from 'three';

const cache = new Map();

function makeCanvasTexture(key, size, drawFn, repeatX = 1, repeatY = 1) {
  const fullKey = `${key}_${repeatX}_${repeatY}`;
  if (cache.has(fullKey)) return cache.get(fullKey);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(fullKey, tex);
  return tex;
}

export function getSkyTexture(theme = 'desert-industrial') {
  return makeCanvasTexture(`sky_cod_${theme}`, 512, (ctx, s) => {
    const grad = ctx.createLinearGradient(0, 0, 0, s);
    if (theme === 'cyber-night') {
      grad.addColorStop(0, '#02050d');
      grad.addColorStop(0.45, '#0b1730');
      grad.addColorStop(0.76, '#172b4f');
      grad.addColorStop(1, '#090f1f');
    } else if (theme === 'industrial-depot') {
      // Battlefield 4 / MW Overcast Stormy Steel & Cold Amber Horizon!
      grad.addColorStop(0, '#132238');
      grad.addColorStop(0.32, '#2d4563');
      grad.addColorStop(0.62, '#698199');
      grad.addColorStop(0.84, '#b8a58e');
      grad.addColorStop(1, '#4c525c');
    } else {
      // Call of Duty Modern Warfare Golden-Hour War-Torn Sunset Sky!
      grad.addColorStop(0, '#16253b');
      grad.addColorStop(0.34, '#36506e');
      grad.addColorStop(0.62, '#8b7e72');
      grad.addColorStop(0.82, '#e39a58');
      grad.addColorStop(1, '#7a5a44');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);

    if (theme !== 'cyber-night') {
      // Dramatic volumetric storm & sunset-lit cloud bands
      for (let i = 0; i < 36; i++) {
        const cx = Math.random() * s;
        const cy = s * (0.2 + Math.random() * 0.5);
        const rx = 45 + Math.random() * 90;
        const ry = 10 + Math.random() * 22;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
        const warm = cy > s * 0.48;
        cg.addColorStop(0, warm ? 'rgba(255,212,160,0.42)' : 'rgba(200,218,236,0.34)');
        cg.addColorStop(0.55, 'rgba(70,84,104,0.22)');
        cg.addColorStop(1, 'rgba(30,40,55,0)');
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Dramatic low sun bloom glow
      const sunG = ctx.createRadialGradient(s * 0.75, s * 0.64, 5, s * 0.75, s * 0.64, 110);
      sunG.addColorStop(0, 'rgba(255,245,210,0.95)');
      sunG.addColorStop(0.3, 'rgba(255,170,85,0.48)');
      sunG.addColorStop(1, 'rgba(255,140,60,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(0, 0, s, s);
    } else {
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (let i = 0; i < 120; i++) {
        ctx.fillRect(Math.random() * s, Math.random() * s * 0.55, 2, 2);
      }
    }
  });
}

export function getFloorTexture(theme = 'desert-industrial', repX = 16, repY = 16) {
  return makeCanvasTexture(`floor_v2_${theme}`, 512, (ctx, s) => {
    if (theme === 'cyber-night') {
      ctx.fillStyle = '#182236';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#243554';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(s / 2, 0); ctx.lineTo(s / 2, s);
      ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
      ctx.stroke();
    } else if (theme === 'industrial-depot') {
      // Riveted steel cargo ship deck like CrossFire Transport Ship (Image 2 & 3!)
      ctx.fillStyle = '#5c6670';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#3b434c';
      ctx.lineWidth = 5;
      ctx.strokeRect(0, 0, s, s);
      ctx.strokeRect(0, 0, s / 2, s / 2);
      ctx.strokeRect(s / 2, s / 2, s / 2, s / 2);
      // Rivet bolts along panel edges
      ctx.fillStyle = '#2d333b';
      for (let p = 18; p < s; p += 36) {
        ctx.fillRect(p, 10, 5, 5);
        ctx.fillRect(p, s - 15, 5, 5);
        ctx.fillRect(10, p, 5, 5);
        ctx.fillRect(s - 15, p, 5, 5);
      }
      // Weathering scuffs
      for (let i = 0; i < 600; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(Math.random() * s, Math.random() * s, 6, 4);
      }
    } else {
      // Realistic asphalt / concrete military alley floor (Image 1!)
      ctx.fillStyle = '#7c7b77';
      ctx.fillRect(0, 0, s, s);
      // Subtle concrete slabs
      ctx.strokeStyle = 'rgba(40, 40, 38, 0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(2, 2, s - 4, s - 4);
      ctx.beginPath();
      ctx.moveTo(0, s / 2); ctx.lineTo(s, s / 2);
      ctx.stroke();
      // Aggregate noise & oil stains
      for (let i = 0; i < 1400; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,250,240,0.055)' : 'rgba(25,25,22,0.085)';
        ctx.fillRect(Math.random() * s, Math.random() * s, 4, 4);
      }
      // Moss/grime patches near seams
      ctx.fillStyle = 'rgba(65, 72, 48, 0.14)';
      ctx.beginPath();
      ctx.ellipse(60, 24, 42, 12, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }, repX, repY);
}

export function getWallTexture(theme = 'desert-industrial', repX = 4, repY = 2) {
  return makeCanvasTexture(`wall_v2_${theme}`, 512, (ctx, s) => {
    if (theme === 'cyber-night') {
      ctx.fillStyle = '#1b263b';
      ctx.fillRect(0, 0, s, s);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, s - 64, s, 64);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, s - 72, s, 8);
      ctx.strokeStyle = '#2e4063';
      ctx.lineWidth = 4;
      for (let x = 0; x < s; x += 128) ctx.strokeRect(x, 0, 128, s - 72);
    } else if (theme === 'industrial-depot') {
      // Light grey-steel military bulkhead with hazard stripe & red band (Image 1 & 2!)
      ctx.fillStyle = '#a3aab2';
      ctx.fillRect(0, 0, s, s);
      // Corrugated steel panels
      for (let x = 0; x < s; x += 64) {
        ctx.fillStyle = 'rgba(255,255,255,0.09)';
        ctx.fillRect(x, 0, 20, s);
        ctx.fillStyle = 'rgba(0,0,0,0.09)';
        ctx.fillRect(x + 56, 0, 8, s);
      }
      // Red industrial stripe upper third (like Image 1)
      ctx.fillStyle = '#b93b2a';
      ctx.fillRect(0, 86, s, 38);
      // Bottom concrete curb + yellow/black hazard
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, s - 68, s, 68);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, s - 88, s, 22);
      ctx.fillStyle = '#111827';
      for (let i = -s; i < s * 2; i += 44) {
        ctx.beginPath();
        ctx.moveTo(i, s - 88); ctx.lineTo(i + 22, s - 88);
        ctx.lineTo(i + 6, s - 66); ctx.lineTo(i - 16, s - 66);
        ctx.closePath(); ctx.fill();
      }
      // Dirt grime at bottom
      const grime = ctx.createLinearGradient(0, s - 130, 0, s);
      grime.addColorStop(0, 'rgba(30,35,30,0)');
      grime.addColorStop(1, 'rgba(25,28,22,0.45)');
      ctx.fillStyle = grime;
      ctx.fillRect(0, s - 130, s, 130);
    } else {
      // CrossFire concrete block wall with weathered joints (Image 1!)
      ctx.fillStyle = '#b4b1a6';
      ctx.fillRect(0, 0, s, s);
      const bh = 48;
      const bw = 96;
      ctx.strokeStyle = 'rgba(72, 70, 64, 0.55)';
      ctx.lineWidth = 3;
      for (let row = 0; row * bh < s; row++) {
        const offset = (row % 2) * (bw / 2);
        for (let col = -1; col * bw < s + bw; col++) {
          const x = col * bw + offset;
          const y = row * bh;
          ctx.fillStyle = (row + col) % 3 === 0 ? 'rgba(0,0,0,0.045)' : 'rgba(255,255,255,0.035)';
          ctx.fillRect(x, y, bw, bh);
          ctx.strokeRect(x, y, bw, bh);
        }
      }
      // Concrete base molding & grime
      const grime = ctx.createLinearGradient(0, s - 140, 0, s);
      grime.addColorStop(0, 'rgba(50,48,38,0)');
      grime.addColorStop(1, 'rgba(42,40,30,0.52)');
      ctx.fillStyle = grime;
      ctx.fillRect(0, s - 140, s, 140);
    }
  }, repX, repY);
}

export function getCrateTexture(color = '#b89462') {
  return makeCanvasTexture(`crate_v2_${color}`, 512, (ctx, s) => {
    // Authentic CrossFire weathered pine shipping crate (Image 2!)
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    // Horizontal wood planks + grain
    for (let y = 0; y < s; y += 52) {
      ctx.fillStyle = y % 104 === 0 ? 'rgba(0,0,0,0.06)' : 'rgba(255,245,220,0.05)';
      ctx.fillRect(0, y, s, 50);
      ctx.fillStyle = 'rgba(40,25,10,0.38)';
      ctx.fillRect(0, y, s, 3);
    }
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = 'rgba(55,35,15,0.08)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 28 + Math.random() * 50, 2);
    }
    // Reinforced wooden frame borders
    ctx.lineWidth = 34;
    ctx.strokeStyle = '#9c7a4c';
    ctx.strokeRect(17, 17, s - 34, s - 34);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(35,22,10,0.55)';
    ctx.strokeRect(34, 34, s - 68, s - 68);
    ctx.strokeRect(2, 2, s - 4, s - 4);
    // Corner iron brackets & nails
    ctx.fillStyle = '#334155';
    [[24, 24], [s - 24, 24], [24, s - 24], [s - 24, s - 24]].forEach(([nx, ny]) => {
      ctx.beginPath(); ctx.arc(nx, ny, 7, 0, Math.PI * 2); ctx.fill();
    });
    // Military stencil code like Image 2 ("LENSVELD 184")
    ctx.fillStyle = 'rgba(25, 22, 18, 0.68)';
    ctx.font = 'bold 34px monospace';
    ctx.fillText('CF-GR 184', 155, 118);
    ctx.fillRect(155, 130, 195, 4);
  });
}

export function getContainerTexture(color = '#3b5875', brand = 'GLOBAL RISK') {
  return makeCanvasTexture(`cont_v2_${color}_${brand}`, 512, (ctx, s) => {
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, s, s);
    // Deep corrugated steel vertical ribs
    for (let x = 0; x < s; x += 28) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, 0, 10, s);
      ctx.fillStyle = 'rgba(0,0,0,0.26)';
      ctx.fillRect(x + 14, 0, 10, s);
    }
    // Top & bottom steel structural rails
    ctx.fillStyle = 'rgba(15, 23, 35, 0.55)';
    ctx.fillRect(0, 0, s, 26);
    ctx.fillRect(0, s - 28, s, 28);
    // Rust & weather streaks
    for (let i = 0; i < 50; i++) {
      ctx.fillStyle = 'rgba(80, 42, 18, 0.14)';
      ctx.fillRect(Math.random() * s, Math.random() * s, 8, 45 + Math.random() * 80);
    }
    // Iconic GLOBAL RISK / BLACK LIST Emblem & Typography (Image 2 & 3!)
    ctx.save();
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
    ctx.fillStyle = 'rgba(241, 245, 249, 0.88)';
    ctx.lineWidth = 10;
    // Shield / diamond tactical logo
    ctx.beginPath();
    ctx.moveTo(s / 2, 128);
    ctx.lineTo(s / 2 + 54, 168);
    ctx.lineTo(s / 2 + 34, 234);
    ctx.lineTo(s / 2, 210);
    ctx.lineTo(s / 2 - 34, 234);
    ctx.lineTo(s / 2 - 54, 168);
    ctx.closePath();
    ctx.stroke();

    ctx.font = '900 44px Chakra Petch, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(brand, s / 2, 312);
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = 'rgba(241, 245, 249, 0.55)';
    ctx.fillText('UNIT-00128 // CARGO BAY', s / 2, 352);
    ctx.restore();
  });
}

export function getSignTexture(type = 'chevron') {
  return makeCanvasTexture(`sign_${type}`, 256, (ctx, s) => {
    if (type === 'caution') {
      ctx.fillStyle = '#eab308';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#111827';
      ctx.lineWidth = 12;
      ctx.strokeRect(10, 10, s - 20, s - 20);
      ctx.fillStyle = '#111827';
      ctx.fillRect(10, 10, s - 20, 62);
      ctx.fillStyle = '#eab308';
      ctx.font = '900 38px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('CAUTION', s / 2, 54);
      ctx.fillStyle = '#111827';
      ctx.font = '800 24px sans-serif';
      ctx.fillText('RESTRICTED', s / 2, 128);
      ctx.fillText('COMBAT ZONE', s / 2, 166);
      ctx.fillText('SECTOR 09', s / 2, 208);
    } else {
      // Blue white directional chevron sign like Image 1!
      ctx.fillStyle = '#1e3a8a';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, s - 16, s - 16);
      ctx.lineWidth = 22;
      for (const ox of [95, 165]) {
        ctx.beginPath();
        ctx.moveTo(ox + 34, 52);
        ctx.lineTo(ox - 24, s / 2);
        ctx.lineTo(ox + 34, s - 52);
        ctx.stroke();
      }
    }
  });
}

export function getWeaponSkinTexture(style = 'tactical') {
  return makeCanvasTexture(`wskin_${style}`, 256, (ctx, s) => {
    if (style === 'gold') {
      // Ornate Engraved Gold & Silver like Image 2 & 4!
      const g = ctx.createLinearGradient(0, 0, s, s);
      g.addColorStop(0, '#f59e0b');
      g.addColorStop(0.5, '#fef08a');
      g.addColorStop(1, '#b45309');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
      ctx.lineWidth = 3;
      for (let i = 0; i < s; i += 24) {
        ctx.beginPath();
        ctx.arc(i, (i * 1.7) % s, 14, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (style === 'beast') {
      // Crystal Sapphire Blue / Born Beast like Image 1!
      const g = ctx.createLinearGradient(0, 0, s, s);
      g.addColorStop(0, '#1d4ed8');
      g.addColorStop(0.5, '#60a5fa');
      g.addColorStop(1, '#1e3a8a');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
      // Crystalline facets
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(191, 219, 254, 0.25)' : 'rgba(15, 23, 42, 0.22)';
        ctx.beginPath();
        const x = Math.random() * s;
        const y = Math.random() * s;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 48, y + 18);
        ctx.lineTo(x + 14, y + 54);
        ctx.closePath();
        ctx.fill();
      }
    } else if (style === 'inferno') {
      ctx.fillStyle = '#181212';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 5;
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * s, Math.random() * s);
        ctx.lineTo(Math.random() * s, Math.random() * s);
        ctx.stroke();
      }
    } else {
      // Gritty COD Modern Warfare dark weathered gunmetal + carbon weave!
      ctx.fillStyle = '#1b1f26';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 6) {
        for (let x = 0; x < s; x += 6) {
          ctx.fillStyle = ((x + y) / 6) % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.14)';
          ctx.fillRect(x, y, 5, 5);
        }
      }
      // Subtle metallic wear scratches
      ctx.strokeStyle = 'rgba(200,215,230,0.07)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 30; i++) {
        const sx = Math.random() * s;
        const sy = Math.random() * s;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(sx + 18 + Math.random() * 25, sy + (Math.random() - 0.5) * 4);
        ctx.stroke();
      }
    }
  });
}

export function getCamoTexture(team = 'GR') {
  return makeCanvasTexture(`camo_${team}`, 256, (ctx, s) => {
    if (team === 'BL') {
      // Desert tan & olive tactical camo pants/shirt (Image 1 & 3!)
      ctx.fillStyle = '#9c8b6e';
      ctx.fillRect(0, 0, s, s);
      const colors = ['#74644b', '#524b3a', '#b8a88a', '#3d392e'];
      for (let i = 0; i < 45; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.beginPath();
        ctx.ellipse(Math.random() * s, Math.random() * s, 14 + Math.random() * 26, 8 + Math.random() * 14, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (team === 'MUTANT') {
      ctx.fillStyle = '#3b0764';
      ctx.fillRect(0, 0, s, s);
      ctx.strokeStyle = '#f43f5e';
      ctx.lineWidth = 4;
      for (let i = 0; i < 24; i++) {
        ctx.beginPath();
        ctx.moveTo(Math.random() * s, Math.random() * s);
        ctx.lineTo(Math.random() * s, Math.random() * s);
        ctx.stroke();
      }
    } else {
      // Global Risk Navy SWAT urban digital camo (Image 5!)
      ctx.fillStyle = '#1e2c42';
      ctx.fillRect(0, 0, s, s);
      const colors = ['#152033', '#2d4161', '#384c6b', '#0f172a'];
      for (let i = 0; i < 55; i++) {
        ctx.fillStyle = colors[i % colors.length];
        ctx.fillRect(Math.random() * s, Math.random() * s, 18 + Math.random() * 26, 12 + Math.random() * 18);
      }
    }
  });
}

export function createRealisticEnvMap(renderer) {
  // Generates a procedural daylight studio/sky reflection cubemap via PMREM
  // so metallic guns, gold skins, chrome pistols & containers have real specular reflections!
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x5da9e9);

  const skySphere = new THREE.Mesh(
    new THREE.SphereGeometry(20, 16, 12),
    new THREE.MeshBasicMaterial({ map: getSkyTexture('industrial-depot'), side: THREE.BackSide })
  );
  envScene.add(skySphere);

  // Bright overhead studio key strips for crisp metallic gun highlights
  const stripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const s1 = new THREE.Mesh(new THREE.PlaneGeometry(14, 4), stripMat);
  s1.position.set(0, 12, 6); s1.lookAt(0, 0, 0);
  const s2 = new THREE.Mesh(new THREE.PlaneGeometry(10, 3), new THREE.MeshBasicMaterial({ color: 0xffe4b5 }));
  s2.position.set(10, 8, -8); s2.lookAt(0, 0, 0);
  envScene.add(s1, s2);

  const target = pmrem.fromScene(envScene, 0.04);
  pmrem.dispose();
  return target.texture;
}

export function getBumpTexture(key = 'metal') {
  return makeCanvasTexture(`bump_${key}`, 256, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    if (key === 'metal') {
      for (let y = 0; y < s; y += 2) {
        const v = 115 + Math.floor(Math.random() * 28);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y, s, 2);
      }
    } else {
      for (let i = 0; i < 900; i++) {
        const v = 90 + Math.floor(Math.random() * 80);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(Math.random() * s, Math.random() * s, 5, 5);
      }
    }
  });
}

export function getSiteDecalTexture(label = 'A', accent = '#ef4444') {
  return makeCanvasTexture(`site_${label}_${accent}`, 256, (ctx, s) => {
    ctx.clearRect(0, 0, s, s);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 12;
    ctx.setLineDash([22, 12]);
    ctx.strokeRect(14, 14, s - 28, s - 28);
    ctx.setLineDash([]);
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.16;
    ctx.fillRect(20, 20, s - 40, s - 40);
    ctx.globalAlpha = 1;
    ctx.font = '900 130px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, s / 2, s / 2 + 8);
  });
}
