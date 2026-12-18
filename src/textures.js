function configureTexture(tex, THREE, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  if (srgb && 'SRGBColorSpace' in THREE) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export function createToonGradientMap(THREE) {
  const data = new Uint8Array([
    92, 92, 92, 255,
    148, 148, 148, 255,
    205, 205, 205, 255,
    255, 255, 255, 255
  ]);
  const tex = new THREE.DataTexture(data, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  if ('NoColorSpace' in THREE) {
    tex.colorSpace = THREE.NoColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createParquetTexture(THREE) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#8b5a34';
  ctx.fillRect(0, 0, size, size);

  const cols = 4;
  const rows = 8;
  const pw = size / cols;
  const ph = size / rows;
  const tones = ['#9a653c', '#8e5b34', '#a46e44', '#84532e', '#946139'];

  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (pw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * pw + offset;
      const y = r * ph;
      const tone = tones[(r * 3 + c + 4) % tones.length];
      ctx.fillStyle = tone;
      ctx.fillRect(x, y, pw, ph);

      // Wood grain lines
      ctx.strokeStyle = 'rgba(58, 32, 16, 0.22)';
      ctx.lineWidth = 2;
      for (let g = 1; g <= 3; g++) {
        const gy = y + (ph * g) / 4;
        ctx.beginPath();
        ctx.moveTo(x + 6, gy);
        ctx.bezierCurveTo(x + pw * 0.35, gy - 2, x + pw * 0.65, gy + 2, x + pw - 6, gy);
        ctx.stroke();
      }

      // Ink seam
      ctx.strokeStyle = '#3c2110';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
    }
  }

  return configureTexture(new THREE.CanvasTexture(canvas), THREE, {
    srgb: true,
    repeatX: 7,
    repeatY: 6
  });
}

export function createGalleryWallTexture(THREE) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm cream plaster upper wall
  ctx.fillStyle = '#efe7d6';
  ctx.fillRect(0, 0, size, size);

  // Subtle hand-drawn vertical wallpaper stripes
  ctx.strokeStyle = 'rgba(180, 162, 134, 0.28)';
  ctx.lineWidth = 3;
  for (let x = 24; x < size; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, size * 0.72);
    ctx.stroke();
  }

  // Top crown molding
  ctx.fillStyle = '#d6c6ac';
  ctx.fillRect(0, 0, size, 26);
  ctx.strokeStyle = '#2d241c';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 26);
  ctx.lineTo(size, 26);
  ctx.stroke();

  // Lower wood wainscoting (zócalo)
  const wainY = Math.floor(size * 0.72);
  ctx.fillStyle = '#4e3322';
  ctx.fillRect(0, wainY, size, size - wainY);

  // Wainscot panels
  for (let i = 0; i < 4; i++) {
    const px = i * (size / 4) + 12;
    const py = wainY + 18;
    const pw = size / 4 - 24;
    const ph = size - wainY - 34;
    ctx.fillStyle = '#5f3f2b';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#24160e';
    ctx.lineWidth = 3;
    ctx.strokeRect(px, py, pw, ph);
  }

  // Ink rail line
  ctx.fillStyle = '#744e36';
  ctx.fillRect(0, wainY - 10, size, 12);
  ctx.strokeStyle = '#24160e';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, wainY - 10, size, 12);

  return configureTexture(new THREE.CanvasTexture(canvas), THREE, {
    srgb: true,
    repeatX: 4,
    repeatY: 1
  });
}

export function createSkyDomeTexture(THREE) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#0c152e');
  grad.addColorStop(0.55, '#1d2d58');
  grad.addColorStop(0.85, '#413d6c');
  grad.addColorStop(1, '#221c33');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Stars
  for (let i = 0; i < 110; i++) {
    const sx = ((i * 197) % w);
    const sy = ((i * 89) % (h * 0.62));
    const r = (i % 4 === 0) ? 2.4 : 1.3;
    ctx.fillStyle = i % 5 === 0 ? '#fde68a' : '#e2e8f0';
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crescent moon
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(760, 125, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#18264c';
  ctx.beginPath();
  ctx.arc(774, 118, 29, 0, Math.PI * 2);
  ctx.fill();

  // Illustrated city skyline silhouette
  ctx.fillStyle = '#12182b';
  ctx.strokeStyle = '#090d18';
  ctx.lineWidth = 3;
  let bx = 0;
  let idx = 0;
  while (bx < w) {
    const bw = 34 + ((idx * 23) % 44);
    const bh = 60 + ((idx * 47) % 110);
    const by = h - bh;
    ctx.fillRect(bx, by, bw, bh);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.fillStyle = '#facc15';
    for (let wy = by + 12; wy < h - 22; wy += 18) {
      for (let wx = bx + 7; wx < bx + bw - 10; wx += 12) {
        if ((wx + wy + idx) % 3 !== 0) {
          ctx.fillRect(wx, wy, 5, 8);
        }
      }
    }
    ctx.fillStyle = '#12182b';
    bx += bw - 2;
    idx++;
  }

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createArtworkTexture(THREE, index = 0, sabotaged = false) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const palettes = [
    ['#f5ecd7', '#d9483b', '#1e3a5f', '#eab308'],
    ['#132238', '#364f6b', '#fc5185', '#f0f0f0'],
    ['#fef3c7', '#059669', '#1f2937', '#f97316'],
    ['#fae8ff', '#7c3aed', '#f59e0b', '#1e1b4b'],
    ['#ecfeff', '#0284c7', '#ef4444', '#172554'],
    ['#fff7ed', '#9a3412', '#15803d', '#facc15']
  ];
  const pal = palettes[index % palettes.length];

  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, size, size);

  ctx.lineWidth = 7;
  ctx.strokeStyle = '#18181b';

  if (index % 6 === 0) {
    // Retrato cubista de gala (cuadro principal)
    ctx.fillStyle = pal[2];
    ctx.fillRect(46, 46, 420, 420);
    ctx.fillStyle = pal[3];
    ctx.beginPath();
    ctx.arc(256, 220, 115, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cubist split face
    ctx.fillStyle = pal[1];
    ctx.beginPath();
    ctx.moveTo(256, 105);
    ctx.lineTo(371, 220);
    ctx.lineTo(256, 335);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(210, 200, 24, 0, Math.PI * 2);
    ctx.arc(305, 215, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.arc(214, 200, 9, 0, Math.PI * 2);
    ctx.arc(301, 215, 8, 0, Math.PI * 2);
    ctx.fill();

    // Suit collar
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.moveTo(140, 466);
    ctx.lineTo(256, 335);
    ctx.lineTo(372, 466);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (index % 6 === 1) {
    // Puerto nocturno
    ctx.fillStyle = pal[1];
    ctx.fillRect(0, 280, size, 232);
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(360, 120, 48, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal[2];
    ctx.beginPath();
    ctx.moveTo(110, 310);
    ctx.lineTo(340, 310);
    ctx.lineTo(300, 370);
    ctx.lineTo(140, 370);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal[3];
    ctx.beginPath();
    ctx.moveTo(220, 110);
    ctx.lineTo(220, 305);
    ctx.lineTo(315, 280);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (index % 6 === 2) {
    // Gato modernista
    ctx.fillStyle = pal[1];
    ctx.beginPath();
    ctx.arc(256, 340, 120, Math.PI, 0);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal[2];
    ctx.beginPath();
    ctx.moveTo(165, 230);
    ctx.lineTo(185, 115);
    ctx.lineTo(240, 185);
    ctx.lineTo(272, 185);
    ctx.lineTo(327, 115);
    ctx.lineTo(347, 230);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(225, 225, 16, 0, Math.PI * 2);
    ctx.arc(287, 225, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (index % 6 === 3) {
    // Sol geométrico
    ctx.fillStyle = pal[2];
    ctx.beginPath();
    ctx.arc(256, 256, 125, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal[1];
    ctx.fillRect(90, 320, 332, 120);
    ctx.strokeRect(90, 320, 332, 120);
  } else if (index % 6 === 4) {
    // Ondas marinas
    ctx.fillStyle = pal[1];
    ctx.fillRect(0, 260, size, 252);
    ctx.fillStyle = pal[2];
    ctx.beginPath();
    ctx.arc(170, 160, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    for (let y = 310; y < 470; y += 50) {
      ctx.beginPath();
      ctx.moveTo(40, y);
      ctx.bezierCurveTo(170, y - 35, 340, y + 35, 472, y);
      ctx.stroke();
    }
  } else {
    // Naturaleza muerta
    ctx.fillStyle = pal[1];
    ctx.fillRect(70, 340, 372, 120);
    ctx.strokeRect(70, 340, 372, 120);
    ctx.fillStyle = pal[3];
    ctx.beginPath();
    ctx.arc(220, 270, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = pal[2];
    ctx.fillRect(285, 165, 85, 175);
    ctx.strokeRect(285, 165, 85, 175);
  }

  if (sabotaged) {
    // Bigote gigante + patito doodle + sello "INTERVENIDO"
    ctx.fillStyle = '#18181b';
    ctx.beginPath();
    ctx.moveTo(256, 268);
    ctx.bezierCurveTo(210, 232, 145, 295, 175, 312);
    ctx.bezierCurveTo(215, 320, 240, 292, 256, 286);
    ctx.bezierCurveTo(272, 292, 297, 320, 337, 312);
    ctx.bezierCurveTo(367, 295, 302, 232, 256, 268);
    ctx.fill();

    // Rubber duck sticker in corner
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(395, 395, 44, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.moveTo(432, 390);
    ctx.lineTo(465, 400);
    ctx.lineTo(432, 410);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Red stamp
    ctx.save();
    ctx.translate(155, 120);
    ctx.rotate(-0.22);
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 8;
    ctx.strokeRect(-110, -28, 220, 56);
    ctx.fillStyle = '#ef4444';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SABOTEADO', 0, 2);
    ctx.restore();
  }

  // Inner passe-partout border
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, size - 24, size - 24);

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAlertSpriteTexture(THREE, symbol = '!', bgColor = '#ef4444') {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = bgColor;
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  if ('SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
