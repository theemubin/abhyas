let selected = initial
let playing = false
let animation

function motionFrames(id) {
  switch (id) {
    case 'caring':
      return [[0, { tilt: -1, ears: [6, 39] }],
        [.58, { tilt: -9, scale: [1.008, .988] }], [.85, {}], [1, {}]]
    case 'thinking':
      return [[0, {}], [.36, { gaze: [-5, -7], ears: [4, 40], tilt: 4 }],
        [.6, { gaze: [-5, -7], ears: [4, 40], tilt: 4 }], [.86, {}], [1, {}]]
    case 'listening':
      return [[0, {}], [.3, {}], [.45, { ears: [-6, 37], scale: [1.006, .985], tilt: 3 }],
        [.62, { ears: [-3, 23], scale: [.998, 1.006] }], [.78, {}], [1, {}]]
    case 'happy':
      return [[0, {}], [.5, { hop: 9, tilt: 1.5, ears: [4, 41] }], [1, {}]]
    case 'you-can-do-it': {
      const open = { left: [22, 24], tilt: -2, ears: [4, 35] }
      return [[0, open], [.21, open], [.36, { scale: [1.006, .984] }], [.52, {}], [.72, open], [1, open]]
    }
    case 'excited': {
      const landed = { hop: 0, scale: [1, 1], tilt: 3 }
      return [[0, landed], [.14, { hop: 0, scale: [1.016, .965], ears: [-10, 50] }],
        [.35, {}], [.54, { hop: 0, scale: [1.012, .976], ears: [-8, 47], eyes: [24, 5, 15] }],
        [.7, { hop: 10, scale: [.995, 1.008] }], [.84, landed], [1, landed]]
    }
  }
}

function playerState(active) {
  playing = active
  byId('animate').querySelector('use').setAttribute('href', active ? '#stop' : '#play')
  byId('animate').querySelector('span').textContent = active ? 'Stop motion' : 'Play motion'
}

function run(frames, duration, loop) {
  cancelAnimationFrame(animation)
  const segments = frames.slice(1).map(([end, to], i) => ({
    start: frames[i][0], end, apply: transition(frames[i][1], to),
  }))
  const startTime = performance.now()
  let last = -1
  function tick(now) {
    const progress = Math.max(0, now - startTime) / duration
    const t = loop ? progress % 1 : Math.min(1, progress)
    const index = segments.findIndex(s => t <= s.end)
    // Commit skipped keyframes too, for inactive tabs or low refresh rates.
    if (index < last) {
      for (let k = last; k < segments.length; k++) segments[k].apply(1)
      last = -1
    }
    for (let k = last; k < index; k++) if (k >= 0) segments[k].apply(1)
    last = index
    const { start, end, apply } = segments[index]
    const p = (t - start) / (end - start)
    apply(.5 - .5 * Math.cos(p * Math.PI))
    if (t < 1) animation = requestAnimationFrame(tick)
    else playerState(false)
  }
  tick(startTime)
}

function show(index) {
  selected = (index + moods.length) % moods.length
  const pose = moods[selected]
  playerState(false)
  cancelAnimationFrame(animation)
  const from = snapshot(), to = snapshot(pose)
  if (reducedMotion.matches || from.every((value, i) => value === to[i])) transition(from, to)(1)
  else run([[0, from], [1, to]], 280, false)
  model.querySelector('title').textContent = 'Ella · ' + pose.name
  model.querySelector('desc').textContent = pose.motion
  byId('count').textContent = [selected + 1, moods.length].map(i => String(i).padStart(2, '0')).join(' / ')
  byId('mood').textContent = pose.name
  for (const key of ['line', 'motion', 'when']) byId(key).textContent = pose[key]
  byId('timing').textContent = pose.timing.replace('s ', 's · ')
  byId('asset').href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(draw(pose))
  byId('asset').download = 'ella-' + pose.id + '.svg'
  for (const [i, button] of [...byId('poses').children].entries()) {
    button.setAttribute('aria-pressed', String(i === selected))
  }
}

byId('animate').onclick = () => {
  if (playing) return show(selected)
  const pose = moods[selected]
  const states = motionFrames(pose.id).map(([t, delta]) => [t, snapshot({ ...pose, ...delta })])
  transition(snapshot(), states[0][1])(1)
  playerState(true)
  run(states, parseFloat(pose.timing) * 1000, pose.timing.endsWith('loop'))
}

moods.forEach((pose, i) => {
  const button = document.createElement('button')
  button.innerHTML = '<span class="thumb"><img alt="" src="moods/' + pose.id + '.svg"></span>' +
    pose.name + '<svg class="icon" aria-hidden="true"><use href="#check"/></svg>'
  button.onclick = () => {
    show(i)
    if (byId('model').getBoundingClientRect().top < 0) {
      document.querySelector('.viewer').scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth' })
    }
  }
  byId('poses').append(button)
})
byId('prev').onclick = () => show(selected - 1)
byId('next').onclick = () => show(selected + 1)
document.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey || event.target.matches('input')) return
  if (event.key === 'ArrowLeft') show(selected - 1)
  if (event.key === 'ArrowRight') show(selected + 1)
  if (event.key === 'Escape' && playing) show(selected)
})

const modes = document.querySelectorAll('[data-mode]')
for (const mode of modes) mode.onclick = () => {
  byId('poses').classList.toggle('cropped', mode.dataset.mode === 'card')
  for (const item of modes) item.setAttribute('aria-pressed', String(mode === item))
}

const slider = byId('crop')
function setCrop(height) {
  slider.value = height
  const percentage = height / SIZE * 100
  document.documentElement.style.setProperty('--crop', percentage + '%')
  byId('height').value = Math.round(percentage) + '%'
  slider.setAttribute('aria-valuetext', byId('height').value + ' of the artboard')
}
slider.oninput = () => setCrop(slider.valueAsNumber)
byId('reset-crop').onclick = () => setCrop(CROP)
setCrop(CROP)
show(initial)
