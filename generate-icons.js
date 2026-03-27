/**
 * Run with Node.js to generate PNG icons from the SVG source.
 * Requires: npm install canvas
 *
 * Usage: node generate-icons.js
 */
const { createCanvas } = require('canvas');
const fs = require('fs');
const path = require('path');

const SIZES = [16, 48, 128];
const OUT_DIR = path.join(__dirname, 'icons');

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR);

for (const size of SIZES) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  // Background circle
  ctx.fillStyle = '#cc0000';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // Shield shape (white)
  ctx.fillStyle = '#ffffff';
  const s = size * 0.6;
  const ox = (size - s) / 2;
  const oy = (size - s) / 2;

  ctx.beginPath();
  ctx.moveTo(ox + s / 2, oy);
  ctx.lineTo(ox + s, oy + s * 0.3);
  ctx.lineTo(ox + s, oy + s * 0.55);
  ctx.quadraticCurveTo(ox + s, oy + s, ox + s / 2, oy + s);
  ctx.quadraticCurveTo(ox, oy + s, ox, oy + s * 0.55);
  ctx.lineTo(ox, oy + s * 0.3);
  ctx.closePath();
  ctx.fill();

  // "No ad" stripe (red diagonal)
  if (size >= 48) {
    ctx.strokeStyle = '#cc0000';
    ctx.lineWidth = size * 0.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ox + s * 0.25, oy + s * 0.35);
    ctx.lineTo(ox + s * 0.75, oy + s * 0.75);
    ctx.stroke();
  }

  const buffer = canvas.toBuffer('image/png');
  const outPath = path.join(OUT_DIR, `icon${size}.png`);
  fs.writeFileSync(outPath, buffer);
  console.log(`Created ${outPath}`);
}
