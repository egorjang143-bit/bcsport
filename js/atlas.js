const resource = (name) =>
  typeof EMBEDDED !== 'undefined' && EMBEDDED[name] ? EMBEDDED[name] : 'assets/' + name
let atlasObserver,
  turning = false,
  orbit = null,
  bodyCache = null,
  angle = 0
const tau = 2 * Math.PI
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
function atlas() {
  return `<section class="atlas screen">
  <div class="arena"></div>
  <div class="atlas-top">
   <div class="intro"><h1>Карта мышц</h1><p>Коснитесь мышцы, чтобы выбрать упражнения</p></div>
   <button class="btn primary start" data-a="start">${icon('play')}${db.active ? 'К тренировке' : 'Начать тренировку'}</button>
  </div>
  <div class="stage">
    <div class="ground"></div>
    <div class="figure" tabindex="0" role="application" aria-label="Интерактивная 3D-модель. Тяните для вращения или используйте стрелки. Нажмите на мышцу для выбора." aria-busy="true"><div class="spinner"></div></div>
    <div class="orbit-controls">
      ${ib('chevron-left', 'Повернуть влево', 'nudge', '-1')}
      <button class="orbit-auto" data-a="turn" aria-label="Автовращение" aria-pressed="false">${icon('rotate-3d')}360°</button>
      ${ib('chevron-right', 'Повернуть вправо', 'nudge', '1')}
    </div>
    <div class="views">
     <button data-a="side" data-id="front" aria-label="Спереди">Спереди</button>
     <button data-a="side" data-id="back" aria-label="Сзади">Сзади</button>
    </div>
    <div class="keyboard-zones">${Object.keys(zones)
      .map((k) => `<button ${act('zone', k)}>${esc(zones[k][1])}</button>`)
      .join('')}</div>
  </div>
 </section>`
}
function getAtlas() {
  if (!bodyCache)
    bodyCache = (async () => {
      const loader = new T.TextureLoader()
      const textures = await Promise.all(
        ['front', 'back', 'side'].map((name) => loader.loadAsync(resource(name + '.webp'))),
      )
      const model = createAthlete(textures)
      const scene = new T.Scene()
      scene.add(model.group)
      const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 5000)
      camera.position.z = 2400
      const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
      renderer.setPixelRatio(Math.min(2.5, devicePixelRatio))
      renderer.domElement.addEventListener('webglcontextrestored', () => orbit?.draw())
      return { ...model, camera, renderer, scene }
    })().catch((err) => {
      bodyCache = null
      throw err
    })
  return bodyCache
}
function highlightZone(key = '') {
  orbit?.highlight(key)
}
function turnBody(id) {
  if (!orbit) return
  if (id === 'front' || id === 'back') {
    const dest = id === 'front' ? 0 : Math.PI
    orbit.rotate(Math.atan2(Math.sin(dest - angle), Math.cos(dest - angle)))
  } else if (id) orbit.rotate((Number(id) * Math.PI) / 4)
  else orbit.autoRotate()
}
async function mountAtlas() {
  const stage = $('.stage'),
    el = $('.figure')
  if (!stage) return
  let state
  try {
    state = await getAtlas()
  } catch (e) {
    if (stage.isConnected) flatAtlas(el)
    return
  }
  if (!stage.isConnected) return
  const { renderer, camera, group, scene, keys, uniforms } = state
  const canvas = renderer.domElement,
    ray = new T.Raycaster(),
    ndc = new T.Vector2()
  let moving = 0,
    spin = false,
    hold = null,
    fadeFrame = 0,
    lastPaint = 0
  const auto = $('.orbit-auto')
  el.replaceChildren(canvas)
  el.setAttribute('aria-busy', 'false')
  stage.classList.add('ready')
  const viewBtns = [...stage.querySelectorAll('.views button')]
  function draw() {
    group.rotation.y = angle
    uniforms.sideView.value = Math.abs(Math.sin(angle))
    const id = Math.cos(angle) > 0.94 ? 0 : Math.cos(angle) < -0.94 ? 1 : -1
    viewBtns.forEach((v, i) => {
      if (v.classList.contains('on') !== (i === id)) {
        v.classList.toggle('on', i === id)
        v.setAttribute('aria-pressed', String(i === id))
      }
    })
    renderer.render(scene, camera)
  }
  function fit() {
    const w = el.clientWidth,
      h = el.clientHeight
    if (!w || !h) return
    const half = Math.max(635, (304 * h) / w)
    camera.top = half
    camera.bottom = -half
    camera.left = (-half * w) / h
    camera.right = (half * w) / h
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    draw()
  }
  function highlight(key) {
    const next = keys.indexOf(key)
    if (next === uniforms.chosenZone.value && uniforms.fade.value === 1) return
    cancelAnimationFrame(fadeFrame)
    uniforms.chosenZone.value = Math.max(0, next)
    const start = performance.now()
    const pulse = (now) => {
      uniforms.fade.value = reduceMotion() || !key ? 1 : Math.min(1, Math.max(0, (now - start) / 95))
      draw()
      if (uniforms.fade.value < 1) fadeFrame = requestAnimationFrame(pulse)
    }
    pulse(start)
  }
  function hit(evt) {
    const box = canvas.getBoundingClientRect()
    ndc.set((2 * (evt.clientX - box.left)) / box.width - 1, 1 - (2 * (evt.clientY - box.top)) / box.height)
    ray.setFromCamera(ndc, camera)
    const nearest = ray.intersectObjects(group.children, false)[0]
    if (!nearest) return ''
    const attr = nearest.object.geometry.attributes.muscle
    const { a, b, c } = nearest.face
    const values = [attr.getX(a), attr.getX(b), attr.getX(c)]
    return keys[values[1] === values[2] ? values[1] : values[0]] || ''
  }
  function stop() {
    cancelAnimationFrame(moving)
    moving = 0
    turning = false
    spin = false
    auto.setAttribute('aria-pressed', 'false')
  }
  function rotate(delta) {
    stop()
    highlight('')
    const from = angle,
      start = performance.now(),
      time = reduceMotion() ? 0 : 260 + Math.abs(delta) * 95
    turning = true
    function move(now) {
      const t = time ? Math.min(1, (now - start) / time) : 1
      angle = from + delta * t * t * (3 - 2 * t)
      draw()
      if (t < 1) moving = requestAnimationFrame(move)
      else stop()
    }
    move(start)
  }
  function autoRotate() {
    const enable = !spin
    stop()
    if (!enable) return
    highlight('')
    spin = true
    auto.setAttribute('aria-pressed', 'true')
    lastPaint = performance.now()
    const step = (now) => {
      if (now - lastPaint >= 29) {
        angle = (angle + Math.min(70, now - lastPaint) * 0.00057) % tau
        draw()
        lastPaint = now
      }
      if (spin) moving = requestAnimationFrame(step)
    }
    moving = requestAnimationFrame(step)
  }
  const hover = (evt) => {
    const id = hit(evt)
    if (keys[uniforms.chosenZone.value] !== id) highlight(id)
    el.style.cursor = id ? 'pointer' : 'grab'
  }
  el.onpointerdown = (evt) => {
    if (!evt.isPrimary || evt.button !== 0) return
    stop()
    clearTimeout(zoneTimer)
    hold = { x: evt.clientX, y: evt.clientY, angle, id: evt.pointerId, moved: false }
    el.setPointerCapture(evt.pointerId)
    highlight(hit(evt))
  }
  el.onpointermove = (evt) => {
    if (!hold) {
      if (evt.pointerType === 'mouse' && !turning && !spin) hover(evt)
      return
    }
    if (evt.pointerId !== hold.id) return
    const dx = evt.clientX - hold.x,
      dy = evt.clientY - hold.y
    if (!hold.moved && Math.hypot(dx, dy) < 7) return
    if (!hold.moved) {
      hold.moved = true
      highlight('')
      el.style.cursor = 'grabbing'
    }
    angle = hold.angle + (dx * Math.PI) / Math.min(340, el.clientWidth * 0.71)
    draw()
  }
  el.onpointerup = (evt) => {
    if (!hold || evt.pointerId !== hold.id) return
    const id = !hold.moved ? hit(evt) : ''
    hold = null
    el.style.cursor = 'grab'
    if (id) selectZone(id)
    else highlight('')
  }
  el.onpointercancel = () => {
    hold = null
    highlight('')
  }
  el.onpointerleave = (evt) => {
    if (!hold && evt.pointerType === 'mouse' && uniforms.chosenZone.value) highlight('')
  }
  el.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
      e.preventDefault()
      if (e.key === ' ') autoRotate()
      else rotate(((e.key === 'ArrowLeft' ? -1 : 1) * Math.PI) / 6)
    }
  }
  const observer = new ResizeObserver(fit)
  observer.observe(el)
  orbit = { rotate, autoRotate, highlight, draw }
  atlasObserver = {
    disconnect() {
      stop()
      cancelAnimationFrame(fadeFrame)
      observer.disconnect()
      uniforms.chosenZone.value = 0
      orbit = null
    },
  }
  fit()
}
const fallbackZones = {
  front: [
    ['chest', 'M284 240 Q258 204 208 225 Q173 242 161 285 C167 317 182 352 227 343 Q284 339 285 299Z'],
    ['frontD', 'M184 222 C145 210 96 242 97 308 L103 323 Q124 301 159 307 Q170 253 215 225Z'],
    ['biceps', 'M106 314 C86 339 81 376 86 401 L110 436 Q152 403 168 324 Q146 291 106 314Z'],
    ['forearms', 'M82 385 Q48 412 32 496 L17 570 L53 583 Q65 551 96 513 L125 431 Q100 440 82 385Z'],
    ['abs', 'M284 321 C263 342 213 357 179 335 Q206 395 190 459 L222 501 L285 518Z'],
    ['quad', 'M143 729 Q141 765 162 821 Q184 860 222 851 L253 789 L270 737 Q210 746 143 729Z'],
    ['calves', 'M163 851 Q115 921 136 1004 L144 1100 L185 1100 C194 1054 188 1017 217 994 Q242 939 220 876Z'],
  ],
  back: [
    ['traps', 'M246 150 Q224 190 165 216 Q242 231 286 353 L286 152Z'],
    ['rearD', 'M170 217 Q99 225 98 296 Q122 270 152 288 Q172 245 238 250Z'],
    ['lats', 'M157 280 Q193 232 234 260 L276 334 L258 411 L194 444 Q194 409 162 357Z'],
    ['triceps', 'M104 290 C74 324 66 367 99 393 Q120 407 154 365 Q169 319 150 287Z'],
    ['lumbar', 'M280 347 L256 381 L237 425 L195 446 L188 504 L286 503Z'],
    ['glutes', 'M286 533 Q226 495 181 536 Q151 590 156 659 Q220 710 284 666Z'],
    ['hams', 'M146 711 C138 755 169 791 155 850 L214 881 Q243 856 251 802 L279 719Z'],
    ['calves', 'M155 844 C121 919 122 955 133 1023 L135 1110 L178 1111 Q190 1020 217 990 Q240 950 215 872Z'],
  ],
}

// Hardware without WebGL2 still supports selecting the anatomical areas.
function flatAtlas(el) {
  const stage = el.closest('.stage')
  let front = Math.cos(angle) >= 0
  stage.classList.add('limited')
  function highlight(key) {
    el.querySelectorAll('g').forEach((g) => g.classList.toggle('lit', g.dataset.id === key))
  }
  function draw() {
    const view = front ? 'front' : 'back'
    angle = front ? 0 : Math.PI
    el.innerHTML = `<img alt="Атлет" src="${resource(view + '.webp')}"><svg viewBox="0 0 572 1254">${fallbackZones[view].map(([key, path]) => `<g ${act('zone', key)}><path d="${path}"/><path transform="translate(572 0) scale(-1 1)" d="${path}"/></g>`).join('')}</svg>`
    stage.querySelectorAll('.views button').forEach((b) => b.classList.toggle('on', b.dataset.id === view))
  }
  const flip = () => {
    front = !front
    draw()
  }
  orbit = {
    draw,
    highlight,
    autoRotate: flip,
    rotate(d) {
      if (Math.abs(d) > 0.1) flip()
    },
  }
  atlasObserver = {
    disconnect() {
      orbit = null
    },
  }
  el.setAttribute('aria-busy', 'false')
  draw()
}
