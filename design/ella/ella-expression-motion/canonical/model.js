const byId = id => document.getElementById(id)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const model = byId('model')
const initial = moods.findIndex(m => m.id === 'happy')
// Both previews interpolate the same layers as the exported artwork.
model.innerHTML = draw(moods[initial])
const live = model.querySelector('g')
live.id = 'live'
const nodes = root => [root, ...root.querySelectorAll('*')]
const art = nodes(live)
const attrs = art.flatMap((el, i) => el.getAttributeNames()
  .filter(name => ['transform', 'opacity', 'd', 'rx', 'ry', 'stroke-width', 'x', 'y', 'cy', 'width', 'height'].includes(name))
  .map(name => ({ el, i, name })))

function snapshot(pose) {
  let elements = art
  if (pose) {
    const template = document.createElement('template')
    template.innerHTML = draw(pose)
    elements = nodes(template.content.querySelector('g'))
  }
  return attrs.map(({ i, name }) => elements[i].getAttribute(name))
}

// All poses share path commands and transform order, including the smile.
// Interpolate their numbers, leaving the common body and invisible parts alone.
function transition(from, to) {
  const digits = /-?(?:\d*\.)?\d+/g
  const changes = []
  attrs.forEach(({ el, name }, i) => {
    if (from[i] === to[i]) return
    const a = from[i].match(digits).map(Number)
    const b = to[i].match(digits).map(Number)
    changes.push(t => {
      let j = 0
      const value = to[i].replace(digits, () => {
        const k = j++
        return n(a[k] + (b[k] - a[k]) * t)
      })
      el.setAttribute(name, value)
    })
  })
  return t => changes.forEach(apply => apply(t))
}
