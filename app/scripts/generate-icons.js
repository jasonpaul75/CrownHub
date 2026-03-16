/**
 * Generate PWA icons (icon-192.png, icon-512.png) for Crown Hub.
 * Run: node scripts/generate-icons.js
 * Uses brand colors: #1a1428 (purple-dark), #c9a227 (gold)
 */
import sharp from 'sharp'
import { writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const publicDir = join(__dirname, '..', 'public')

// Crown icon SVG - purple bg with gold crown silhouette
const svg = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#1a1428"/>
      <stop offset="100%" style="stop-color:#2d1f4e"/>
    </linearGradient>
    <linearGradient id="gold" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" style="stop-color:#e5c76b"/>
      <stop offset="100%" style="stop-color:#c9a227"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" rx="64" fill="url(#bg)"/>
  <path d="M256 140 L180 260 L100 200 L130 340 L382 340 L412 200 L332 260 Z" fill="url(#gold)" stroke="#a67c00" stroke-width="4"/>
</svg>
`

async function generate() {
  const buffer = Buffer.from(svg.trim())
  for (const size of [192, 512]) {
    const png = await sharp(buffer)
      .resize(size, size)
      .png()
      .toBuffer()
    const out = join(publicDir, `icon-${size}.png`)
    writeFileSync(out, png)
    console.log(`Wrote ${out}`)
  }
}

generate().catch((e) => {
  console.error(e)
  process.exit(1)
})
