// Shared coordinates for the artwork and card previews. Run with Node to
// export all poses. Each SVG is self-contained and has the same layer tree.
const PURPLE = '#9347DD', INK = '#262626', PINK = '#FF3181', WHITE = '#FFFFFF'
const SIZE = 420, CROP = 273
const n = value => Number(value.toFixed(3))
const numbers = (...values) => values.map(n).join(' ')

function layer(id, attributes, content) {
  return `    <g id="${id}" inkscape:groupmode="layer" inkscape:label="${id}" ${attributes}>
      ${content}
    </g>`
}

// Each pill pivots around its bottom semicircle. The right root follows
// the slope of the crown, so the two ears read as the logo's offset tuft.
function ear(side, x, y, r, length, angle) {
  return layer('ear' + side, `transform="rotate(${angle} ${x} ${y})"`,
    `<rect x="${x-r}" y="${y-length-r}" width="${2*r}" height="${length+2*r}" rx="${r}" fill="${PURPLE}"/>`)
}

function silhouette({ ears = [7, 38] }) {
  return [
    ear('L', 278, 106, 22, 38, ears[0]),
    ear('R', 311, 119, 21, 37, ears[1]),
    // The logo body measures 524 by 500. A single centred ellipse keeps
    // that proportion through a tilt, without a seam at the card edge.
    layer('body', `fill="${PURPLE}"`,
      '<ellipse cx="210" cy="220" rx="164" ry="156"/>'),
  ]
}

// Four cubics make an oval. Bring the two arcs together to close the
// eye, with a signed bend for a sleepy or laughing expression.
function eyePath(width, height, bend) {
  const x = width - 5, y = Math.max(0, height - 5)
  const t = Math.min(1, y / 8)
  const outer = x * (2 + t) / 3
  const inner = x * (.3333 + .219 * t)
  const edge = .5 * bend, mid = -.5 * bend
  const upper = edge - .5523 * y - (1 - t) * bend * 2 / 3
  const lower = edge + .5523 * y - (1 - t) * bend * 2 / 3
  return `M${numbers(-x,edge)} C${numbers(-outer,upper,-inner,mid-y,0,mid-y)} C${numbers(inner,mid-y,outer,upper,x,edge)} C${numbers(outer,lower,inner,mid+y,0,mid+y)} C${numbers(-inner,mid+y,-outer,lower,-x,edge)} Z`
}

const glint = 'M-1.25 -9.4 Q0 -12.6 1.25 -9.4 C2.75 -4.4 4.65 -2.85 8.5 -1.4 Q12 0 8.5 1.4 C4.65 2.85 2.75 4.4 1.25 9.4 Q0 12.6 -1.25 9.4 C-2.75 4.4 -4.65 2.85 -8.5 1.4 Q-12 0 -8.5 -1.4 C-4.65 -2.85 -2.75 -4.4 -1.25 -9.4 Z'

function eye(pose, i) {
  const side = i ? 'R' : 'L', sign = i ? 1 : -1
  const [w, h, bend = 0] = pose[i ? 'right' : 'left'] || pose.eyes || [21, 24]
  const [dx, dy] = pose.gaze || [0, 0]
  const [lid, curve] = pose.lid || [-36, 0]
  const [lift, angle, arch = 7] = pose.brows?.[i] || [null, 0]
  const blush = pose.cheeks ?? 14
  const x = 210 + sign * 50
  const transform = `translate(${x} 189) translate(${dx} ${dy}) rotate(${h <= 5 ? 0 : 6})`
  const light = n(Math.max(.1, Math.min(w * .042, h * .04)))
  return [
    layer('eye' + side, `transform="${transform}"`,
      `<path d="${eyePath(w,h,bend)}" fill="${INK}" stroke="${INK}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`),
    layer('glint' + side, `transform="${transform} translate(${numbers(-w*.3, -h*.19)}) scale(${light})" opacity="${h <= 5 || pose.lid ? 0 : 1}"`,
      `<path d="${glint}" fill="${WHITE}"/>`),
    layer('lid' + side, `transform="${transform}"`,
      `<path d="M-34 -40 H34 V${lid} Q0 ${lid+curve} -34 ${lid} Z" fill="${PURPLE}"/>`),
    layer('brow' + side, `transform="translate(${x} 149) translate(0 ${-lift || 0}) rotate(${angle})" opacity="${lift == null ? 0 : 1}"`,
      `<path d="M-15 2 Q0 ${-arch} 15 2" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>`),
    layer('cheek' + side, `transform="translate(${210+sign*85} 225)" opacity="${blush ? 1 : 0}"`,
      `<ellipse cx="0" cy="0" rx="${blush}" ry="${n(blush*.54)}" fill="${PINK}"/>`),
  ]
}

// Endpoints of paintMouth in app/lib/widgets/mascot/expression_painter.dart.
// A closed smile retraces the same curve in reverse. The open expression
// uses the same four cubics, with the teeth and tongue clipped to that lip.
function mouth({ width = 1, smile = 0, skew = 0, height = 0, round = .35, teeth = 0, tongue = 0 }) {
  const unit = 48, x = width * unit / 2, y = height * unit / 2
  const bend = y ? 0 : smile * unit
  const corner = -.14 * bend - .85 * smile * y
  const top = .2875 * bend - y, bottom = .2875 * bend + y
  const side = y ? x : x * .95
  const upper = y ? -y * (.55 + .45 * round) : corner + .285 * bend
  const lower = y ? 1.1 * y : upper
  const a = x * (y ? .5 : .475), b = x * (y ? .45 : .475)
  const d = `M${numbers(-x,corner)} C${numbers(-side,upper,-a,top,0,top)} C${numbers(a,top,side,upper,x,corner)} C${numbers(side,lower,b,bottom,0,bottom)} C${numbers(-b,bottom,-side,lower,-x,corner)} Z`
  return layer('mouth', `transform="translate(210 231) rotate(${n(skew*180/Math.PI)})"`,
    `<path id="lip" d="${d}" fill="${INK}" stroke="${INK}" stroke-width="${y ? 0 : 8.5}" stroke-linecap="round" stroke-linejoin="round"/>
      <clipPath id="opening"><use xlink:href="#lip"/></clipPath>
      <g clip-path="url(#opening)">
        <ellipse cx="0" cy="${n(bottom+height*unit*(.475-tongue))}" rx="${n(x*.58)}" ry="${n(height*unit*.475)}" fill="${PINK}"/>
        <rect x="${n(-x*.86)}" y="${n(top-1)}" width="${n(x*1.72)}" height="${n(height*unit*teeth+1)}" rx="1.92" fill="${WHITE}" opacity="${teeth ? 1 : 0}"/>
      </g>`)
}

function draw(pose) {
  const { tilt = 0, scale = [1, 1], hop = 0 } = pose
  const layers = [...silhouette(pose), ...eye(pose, 0), ...eye(pose, 1), mouth(pose.mouth)]
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" width="${SIZE}" height="${SIZE}" viewBox="0 0 ${SIZE} ${SIZE}" role="img">
  <title>Ella · ${pose.name}</title>
  <desc>${pose.motion} ${pose.timing}.</desc>
  <g transform="translate(210 ${376-hop}) scale(${scale.join(' ')}) translate(0 -156) rotate(${tilt}) translate(-210 -220)">
${layers.join('\n')}
  </g>
</svg>\n`
}

function exportPoses() {
  const fs = require('node:fs')
  const path = require('node:path')
  const { moods } = require('./moods.js')
  const dir = path.join(__dirname, 'moods')
  fs.mkdirSync(dir, { recursive: true })
  for (const pose of moods) fs.writeFileSync(path.join(dir, pose.id + '.svg'), draw(pose))
}

if (typeof module !== 'undefined') {
  if (require.main === module) exportPoses()
  module.exports = { SIZE, CROP, draw, exportPoses }
}
