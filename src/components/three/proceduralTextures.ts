import * as THREE from 'three';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function createMainViewportTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#EBF8F0';
  ctx.fillRect(0, 0, 1024, 640);

  // Browser chrome
  ctx.fillStyle = '#114932';
  ctx.fillRect(0, 0, 1024, 54);

  ['#3E6B53', '#6EE7B7', '#25D366'].forEach((c, idx) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(30 + idx * 20, 27, 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = '#186042';
  roundRectPath(ctx, 130, 14, 420, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#D1FAE5';
  ctx.font = '500 13px sans-serif';
  ctx.fillText('https://webzmedia.co.in', 148, 32);

  // Hero block inside screen
  ctx.fillStyle = '#165E40';
  roundRectPath(ctx, 36, 78, 952, 238, 14);
  ctx.fill();

  ctx.fillStyle = '#6EE7B7';
  ctx.font = '600 13px sans-serif';
  ctx.fillText('WEBZ MEDIA SOLUTION · KOLKATA', 72, 122);

  ctx.fillStyle = '#F0FDF4';
  ctx.font = '700 32px sans-serif';
  ctx.fillText('Web, Meta & WhatsApp Growth', 72, 166);
  ctx.fillText('Built for Qualified Leads', 72, 206);

  ctx.fillStyle = '#22C55E';
  roundRectPath(ctx, 72, 234, 180, 42, 8);
  ctx.fill();
  ctx.fillStyle = '#052E16';
  ctx.font = '600 15px sans-serif';
  ctx.fillText('Explore Services', 98, 260);

  // Analytics preview panel inside hero card
  ctx.fillStyle = '#1C704D';
  roundRectPath(ctx, 590, 102, 366, 190, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.strokeStyle = '#4ADE80';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(620, 250);
  ctx.bezierCurveTo(676, 240, 720, 182, 780, 190);
  ctx.bezierCurveTo(840, 198, 886, 134, 932, 124);
  ctx.stroke();

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '500 13px sans-serif';
  ctx.fillText('WhatsApp & Organic Leads', 620, 134);
  ctx.fillStyle = '#F0FDF4';
  ctx.font = '700 22px monospace';
  ctx.fillText('+142%', 620, 164);

  // Capability cards row
  const cards = [
    { title: 'Web Engineering', sub: 'Core Web Vitals · Mobile-First', metric: '99/100' },
    { title: 'WhatsApp API', sub: 'Automated Bot · CRM Sync', metric: '24/7 Live' },
    { title: 'Meta Funnels', sub: 'Click-to-WhatsApp · CAPI', metric: '3.2x ROAS' },
  ];
  cards.forEach((card, i) => {
    const cx = 36 + i * 324;
    ctx.fillStyle = '#F6FCF8';
    roundRectPath(ctx, cx, 342, 304, 258, 12);
    ctx.fill();
    ctx.strokeStyle = '#BCE3CB';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#D9F3E3';
    roundRectPath(ctx, cx + 24, 366, 46, 46, 10);
    ctx.fill();

    ctx.fillStyle = '#16A34A';
    ctx.beginPath();
    ctx.arc(cx + 47, 389, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#143B28';
    ctx.font = '700 20px sans-serif';
    ctx.fillText(card.title, cx + 24, 452);

    ctx.fillStyle = '#2F5E46';
    ctx.font = '500 14px sans-serif';
    ctx.fillText(card.sub, cx + 24, 484);

    ctx.fillStyle = '#15803D';
    ctx.font = '700 22px monospace';
    ctx.fillText(card.metric, cx + 24, 558);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createAnalyticsCardTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 340;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#145339';
  ctx.fillRect(0, 0, 512, 340);

  ctx.fillStyle = '#6EE7B7';
  ctx.font = '600 14px sans-serif';
  ctx.fillText('META & WHATSAPP CONVERSIONS', 28, 42);

  ctx.fillStyle = '#F0FDF4';
  ctx.font = '700 34px monospace';
  ctx.fillText('+142%', 28, 92);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '400 15px sans-serif';
  ctx.fillText('Qualified Inbound Enquiries', 165, 89);

  ctx.strokeStyle = 'rgba(209, 250, 229, 0.22)';
  ctx.lineWidth = 1.5;
  for (let row = 0; row < 4; row++) {
    const y = 134 + row * 44;
    ctx.beginPath();
    ctx.moveTo(28, y);
    ctx.lineTo(484, y);
    ctx.stroke();
  }

  const bars = [52, 70, 88, 82, 114, 138, 162];
  bars.forEach((h, i) => {
    const bx = 42 + i * 62;
    const by = 296 - h;
    ctx.fillStyle = i >= 5 ? '#4ADE80' : '#22C55E';
    roundRectPath(ctx, bx, by, 38, h, 5);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createMobileScreenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 640;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F6FCF8';
  ctx.fillRect(0, 0, 320, 640);

  ctx.fillStyle = '#145339';
  ctx.fillRect(0, 0, 320, 74);

  ctx.fillStyle = '#F0FDF4';
  ctx.font = '700 18px sans-serif';
  ctx.fillText('WhatsApp Funnel', 24, 46);

  ctx.fillStyle = '#D9F3E3';
  roundRectPath(ctx, 20, 96, 280, 170, 14);
  ctx.fill();

  ctx.fillStyle = '#16A34A';
  roundRectPath(ctx, 36, 120, 112, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#F0FDF4';
  ctx.font = '600 11px sans-serif';
  ctx.fillText('META CLOUD API', 48, 136);

  ctx.fillStyle = '#143B28';
  ctx.font = '700 22px sans-serif';
  ctx.fillText('Instant Chat', 36, 178);
  ctx.fillText('Lead Automation', 36, 208);

  [0, 1].forEach((idx) => {
    const y = 290 + idx * 145;
    ctx.fillStyle = '#EBF8F0';
    roundRectPath(ctx, 20, y, 280, 125, 12);
    ctx.fill();
    ctx.strokeStyle = '#BCE3CB';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = idx === 0 ? '#BBF7D0' : '#A7F3D0';
    roundRectPath(ctx, 36, y + 18, 86, 88, 10);
    ctx.fill();

    ctx.fillStyle = '#143B28';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(idx === 0 ? 'WA Commerce' : 'Meta CAPI', 138, y + 48);

    ctx.fillStyle = '#15803D';
    ctx.font = '700 18px monospace';
    ctx.fillText(idx === 0 ? 'Auto Reply' : '99% Tracked', 138, y + 84);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createStudioFloorGridTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 512, 512);

  // Subtle concentric radial rings
  const cx = 256;
  const cy = 256;
  [85, 145, 205, 245].forEach((r, idx) => {
    ctx.strokeStyle = idx === 2 ? 'rgba(52, 211, 153, 0.28)' : 'rgba(167, 243, 208, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Crosshair ticks
  ctx.strokeStyle = 'rgba(22, 163, 74, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 245, cy);
  ctx.lineTo(cx + 245, cy);
  ctx.moveTo(cx, cy - 245);
  ctx.lineTo(cx, cy + 245);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(128, 128, 16, 128, 128, 124);
  grad.addColorStop(0, 'rgba(2, 18, 10, 0.74)');
  grad.addColorStop(0.55, 'rgba(2, 18, 10, 0.32)');
  grad.addColorStop(1, 'rgba(2, 18, 10, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}
