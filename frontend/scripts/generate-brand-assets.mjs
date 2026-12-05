// Regenerates the favicons, app icons and the social preview image in public/ from the logo (white lifebuoy on the brand emerald).
// Not part of the build; run it only when the logo or the preview text changes:
//   cd frontend && npm i --no-save sharp opentype.js @fontsource/geist && node scripts/generate-brand-assets.mjs public
//   (the first argument is the output folder)
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'
import opentype from 'opentype.js'

const OUT = process.argv[2]
const FONTS = './node_modules/@fontsource/geist/files'
fs.mkdirSync(OUT, { recursive: true })

const EMERALD = '#0b7a5c'
const INK = '#0b0a1d'
const PAPER = '#f4efe6'

// Lucide "life-buoy" on a 24 grid.
const BUOY = (stroke) => `
  <circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/>
  <path d="m4.93 4.93 4.24 4.24"/><path d="m14.83 9.17 4.24-4.24"/><path d="m14.83 14.83 4.24 4.24"/><path d="m9.17 14.83-4.24 4.24"/>
  `.replace(/\s+/g, ' ').replace(/<(circle|path)/g, `<$1`)

/** The logo as an SVG string. `radius` = corner radius in a 100 grid (0 = full bleed square), `scale` = icon size as a share of the tile. */
function logoSvg({ size = 512, radius = 22, scale = 0.58, stroke = 2, bg = EMERALD, fg = '#fff' } = {}) {
  const icon = 100 * scale
  const off = (100 - icon) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">
  <rect width="100" height="100" rx="${radius}" fill="${bg}"/>
  <g transform="translate(${off} ${off}) scale(${icon / 24})" fill="none" stroke="${fg}" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round">${BUOY(stroke)}</g>
</svg>`
}

const png = (svg, size) => sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toBuffer()
const write = (name, buf) => {
  fs.writeFileSync(path.join(OUT, name), buf)
  console.log(name, buf.length)
}

// --- icons ---
write('favicon.svg', Buffer.from(logoSvg({ size: 64, radius: 22, scale: 0.62, stroke: 2.2 })))
const small = (n) => png(logoSvg({ radius: 20, scale: n <= 32 ? 0.74 : 0.62, stroke: n <= 32 ? 2.6 : 2.2 }), n)
const p16 = await small(16)
const p32 = await small(32)
const p48 = await small(48)
write('favicon-16x16.png', p16)
write('favicon-32x32.png', p32)
// Apple rounds the corners itself and dislikes transparency: full-bleed square.
write('apple-touch-icon.png', await png(logoSvg({ radius: 0, scale: 0.6, stroke: 2.1 }), 180))
write('icon-192.png', await png(logoSvg({ radius: 22, scale: 0.6, stroke: 2.1 }), 192))
write('icon-512.png', await png(logoSvg({ radius: 22, scale: 0.6, stroke: 2.1 }), 512))
// Maskable: the system crops to its own shape, so keep the mark inside the central 80%.
write('icon-maskable-512.png', await png(logoSvg({ radius: 0, scale: 0.46, stroke: 2.1 }), 512))

// favicon.ico with 16, 32 and 48 px PNGs inside.
{
  const imgs = [
    [16, p16],
    [32, p32],
    [48, p48],
  ]
  const head = Buffer.alloc(6)
  head.writeUInt16LE(0, 0)
  head.writeUInt16LE(1, 2)
  head.writeUInt16LE(imgs.length, 4)
  let offset = 6 + 16 * imgs.length
  const entries = imgs.map(([s, buf]) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(s, 0)
    e.writeUInt8(s, 1)
    e.writeUInt16LE(1, 4)
    e.writeUInt16LE(32, 6)
    e.writeUInt32LE(buf.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += buf.length
    return e
  })
  write('favicon.ico', Buffer.concat([head, ...entries, ...imgs.map((i) => i[1])]))
}

// --- social image (1200 x 630) ---
const load = (w) => {
  const b = fs.readFileSync(`${FONTS}/geist-latin-${w}-normal.woff`)
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
}
const f = { 500: load(500), 600: load(600), 700: load(700), 800: load(800) }
// Own layout, glyph by glyph (opentype.js's shaper drops letters with this font's substitution tables).
const layout = (font, str, size, spacing) => {
  const scale = size / font.unitsPerEm
  const glyphs = [...str].map((ch) => font.charToGlyph(ch))
  let x = 0
  const placed = glyphs.map((g, i) => {
    const at = x
    x += g.advanceWidth * scale + spacing
    if (i < glyphs.length - 1) {
      const k = font.getKerningValue(g, glyphs[i + 1])
      if (Number.isFinite(k)) x += k * scale // some pairs come back NaN, which silently ends the whole path
    }
    return { g, at }
  })
  return { placed, width: x - spacing }
}
const text = (str, { x, y, size, weight = 600, fill = INK, anchor = 'start', spacing = 0 }) => {
  const font = f[weight]
  const { placed, width } = layout(font, str, size, spacing)
  const sx = anchor === 'middle' ? x - width / 2 : anchor === 'end' ? x - width : x
  const r = (n) => Math.round(n * 100) / 100
  // Commands are read at the origin and shifted by hand: translating inside opentype.js produced NaN control points for some repeated glyphs.
  const d = placed
    .map(({ g, at }) =>
      g
        .path.commands.map((c) => {
          const k = size / font.unitsPerEm
          const X = (v) => r(v * k + sx + at)
          const Y = (v) => r(y - v * k)
          if (c.type === 'M' || c.type === 'L') return `${c.type}${X(c.x)} ${Y(c.y)}`
          if (c.type === 'Q') return `Q${X(c.x1)} ${Y(c.y1)} ${X(c.x)} ${Y(c.y)}`
          if (c.type === 'C') return `C${X(c.x1)} ${Y(c.y1)} ${X(c.x2)} ${Y(c.y2)} ${X(c.x)} ${Y(c.y)}`
          return 'Z'
        })
        .join(''),
    )
    .join('')
  if (d.includes('NaN')) throw new Error(`NaN in path for "${str}"`)
  return { svg: `<path d="${d}" fill="${fill}"/>`, width, x: sx }
}
const T = (str, o) => text(str, o).svg
const W = (str, { size, weight = 600, spacing = 0 }) => layout(f[weight], str, size, spacing).width

const VIOLET = '#6a4df4'
const LIME = '#c8f560'
const CORAL = '#ff6a4d'
const PINK = '#ff9eb8'
const BUTTER = '#ffc14d'
const MUTED = '#4b4f6e'

const shadow = (x, y, w, h, r, d = 6) => `<rect x="${x + d}" y="${y + d}" width="${w}" height="${h}" rx="${r}" fill="${INK}"/>`
const card = ({ x, y, w, h, rot, chip, chipFill, chipInk = INK, title, sub, ai = false }) => {
  const chipW = W(chip, { size: 19, weight: 700 }) + 30
  return `<g transform="rotate(${rot} ${x + w / 2} ${y + h / 2})">
    ${shadow(x, y, w, h, 24)}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="24" fill="#fff" stroke="${INK}" stroke-width="4"/>
    <rect x="${x + 24}" y="${y + 24}" width="${chipW}" height="36" rx="18" fill="${chipFill}" stroke="${INK}" stroke-width="3"/>
    ${T(chip, { x: x + 24 + chipW / 2, y: y + 49, size: 19, weight: 700, fill: chipInk, anchor: 'middle' })}
    ${T(title, { x: x + 24, y: y + 100, size: 26, weight: 700 })}
    ${T(sub, { x: x + 24, y: y + 134, size: 20, weight: 500, fill: MUTED })}
    ${ai ? `<rect x="${x + w - 100}" y="${y + 24}" width="76" height="36" rx="18" fill="${EMERALD}"/>${T('AI draft', { x: x + w - 62, y: y + 49, size: 18, weight: 700, fill: '#fff', anchor: 'middle' })}` : ''}
  </g>`
}

const logo = logoSvg({ radius: 22, scale: 0.58 }).replace(/<svg[^>]*>/, '<g>').replace('</svg>', '</g>')
const headA = text('Answer customers', { x: 72, y: 300, size: 84, weight: 700, spacing: -3 })
const fasterW = W('faster.', { size: 84, weight: 800, spacing: -3 })

const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${PAPER}"/>
  <g opacity="0.9">
    <rect x="930" y="-90" width="300" height="300" rx="56" transform="rotate(14 1080 60)" fill="${VIOLET}" opacity="0.28" stroke="${INK}" stroke-opacity="0.35" stroke-width="3"/>
    <circle cx="1130" cy="590" r="120" fill="${LIME}" opacity="0.55" stroke="${INK}" stroke-opacity="0.35" stroke-width="3"/>
    <rect x="-70" y="520" width="190" height="190" rx="40" transform="rotate(-10 25 615)" fill="${BUTTER}" opacity="0.45" stroke="${INK}" stroke-opacity="0.3" stroke-width="3"/>
  </g>

  <!-- brand row -->
  <g transform="translate(72 60) scale(0.72)">
    <rect x="4" y="4" width="100" height="100" rx="22" fill="${INK}" transform="translate(4 4)"/>
    <rect x="0" y="0" width="100" height="100" rx="22" fill="${EMERALD}" stroke="${INK}" stroke-width="4"/>
    <g transform="translate(21 21) scale(${58 / 24})" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${BUOY(2)}</g>
  </g>
  ${T('Helpdesk AI', { x: 164, y: 112, size: 38, weight: 700, spacing: -1 })}

  <!-- headline -->
  ${headA.svg}
  <g transform="rotate(-1.5 200 380)">
    <rect x="72" y="316" width="${fasterW + 52}" height="104" rx="14" fill="${VIOLET}" stroke="${INK}" stroke-width="4"/>
    ${T('faster.', { x: 98, y: 394, size: 84, weight: 800, fill: '#fff', spacing: -3 })}
  </g>

  ${T('AI triages every ticket and drafts replies', { x: 72, y: 478, size: 29, weight: 500, fill: MUTED })}
  ${T('grounded in your knowledge base, with citations.', { x: 72, y: 516, size: 29, weight: 500, fill: MUTED })}

  ${(() => {
    let x = 72
    return ['AI triage', 'Cited drafts', 'Live demo']
      .map((label, i) => {
        const w = W(label, { size: 22, weight: 700 }) + 40
        const out = `<rect x="${x}" y="552" width="${w}" height="46" rx="23" fill="${[LIME, '#fff', BUTTER][i]}" stroke="${INK}" stroke-width="3"/>${T(label, { x: x + w / 2, y: 583, size: 22, weight: 700, anchor: 'middle' })}`
        x += w + 14
        return out
      })
      .join('')
  })()}

  <!-- ticket cards -->
  ${card({ x: 840, y: 92, w: 300, h: 168, rot: 5, chip: 'Billing', chipFill: VIOLET, chipInk: '#fff', title: 'Charged twice', sub: 'Refund for order #4821' })}
  ${card({ x: 816, y: 268, w: 300, h: 168, rot: -4, chip: 'Access', chipFill: CORAL, title: 'SSO login fails', sub: 'Reset the SAML mapping' })}
  ${card({ x: 856, y: 448, w: 290, h: 168, rot: 3, chip: 'Refund', chipFill: PINK, title: 'Reply ready', sub: 'Cites 2 help articles', ai: true })}
</svg>`

write('og-image.png', await sharp(Buffer.from(og), { density: 144 }).resize(1200, 630).png({ compressionLevel: 9 }).toBuffer())
