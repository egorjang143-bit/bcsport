const $ = (s, root = document) => root.querySelector(s)
const esc = (s) =>
  String(s ?? '').replace(
    /[<>"'&]/g,
    (c) => ({ '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '&': '&amp;' })[c],
  )
const icon = (name) =>
  `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">${glyphs[name] || glyphs.info}</svg>`
const act = (action, id = '') => `data-a="${action}" data-id="${esc(id)}"`
const ib = (name, label, action, id = '', style = 'ico') =>
  `<button type="button" class="${style}" ${act(action, id)} title="${esc(label)}" aria-label="${esc(label)}">${icon(name)}</button>`
const btn = (action, text, symbol = '', kind = 'primary', id = '') =>
  `<button type="button" class="btn ${kind}" ${act(action, id)}>${symbol ? icon(symbol) : ''}${esc(text)}</button>`
const opts = (dict, val) =>
  Object.entries(dict)
    .map(
      ([v, title]) =>
        `<option value="${esc(v)}" ${String(val) === v ? 'selected' : ''}>${esc(title)}</option>`,
    )
    .join('')
const field = (label, key, value = '', options = '') =>
  `<label>${esc(label)}<input name="${key}" value="${esc(value)}" ${options}></label>`
const select = (label, key, dict, val) =>
  `<label>${esc(label)}<select name="${key}">${opts(dict, val)}</select></label>`
const empty = (sym, title, copy, button = '') =>
  `<div class="empty panel">${icon(sym)}<h2>${esc(title)}</h2><p>${esc(copy)}</p>${button}</div>`
const heading = (title, desc = '', extra = '') =>
  `<div class="heading"><div class="fill"><h1>${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ''}</div>${extra}</div>`
const fmt = (n, d = 1) => Number(n || 0).toLocaleString('ru-RU', { maximumFractionDigits: d })
const pad = (n) => String(n).padStart(2, '0')
function clock(ms, full = false) {
  const t = Math.max(0, Math.floor(ms / 1000))
  return (
    (full || t >= 3600 ? pad(Math.floor(t / 3600)) + ':' : '') +
    pad(Math.floor(t / 60) % 60) +
    ':' +
    pad(t % 60)
  )
}
function duration(ms) {
  const m = Math.floor(ms / 60000)
  return m >= 60 ? `${Math.floor(m / 60)} ч ${m % 60} мин` : m ? `${m} мин` : `${Math.floor(ms / 1000)} с`
}
const date = (t, long = false) =>
  new Date(t).toLocaleDateString('ru-RU', { day: 'numeric', month: long ? 'long' : 'short', year: 'numeric' })
const unit = () => (db.settings.units === 'imperial' ? 'фунт' : 'кг')
const round = (n, d = 2) => Number(Number(n).toFixed(d))
const factor = (dist = false) => (db.settings.units === 'imperial' ? (dist ? 0.621371192 : 2.20462262) : 1)
const viewWeight = (n, dist = false) => (n === '' ? '' : round(Number(n) * factor(dist)))
const actualWeight = (n, dist = false) => (n === '' ? '' : round(Number(n) / factor(dist), 6))
const mass = (n) => fmt(viewWeight(n), 2) + ' ' + unit()
const distUnit = () => (db.settings.units === 'imperial' ? 'мили' : 'км')
const number = (v) =>
  Number(
    String(v || '')
      .trim()
      .replace(',', '.'),
  )
let toastTimer
function toast(message) {
  const t = $('#toast')
  t.textContent = message
  if ($('#modal').open) $('#modal').append(t)
  else document.body.append(t)
  t.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800)
}
const modal = $('#modal')
let confirmAction = null,
  dismissAction = null
function sheet(title, content, onDismiss) {
  trainingStudio.end()
  document.body.append($('#toast'))
  modal.innerHTML = `<div class="modal-head split"><h2 id="modal-title">${esc(title)}</h2>${ib('x', 'Закрыть', 'close')}</div><div class="modal-body">${content}</div>`
  dismissAction = onDismiss
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function closeSheet(cancel = false) {
  trainingStudio.end()
  document.body.append($('#toast'))
  modal.close()
  const after = dismissAction
  confirmAction = dismissAction = null
  if (cancel) after?.()
}
function ask(title, copy, ok, fn, danger = false, onDismiss) {
  sheet(
    title,
    `<p>${esc(copy)}</p><div class="two">${btn('close', 'Отмена', '', '')}${btn('confirm', ok, '', danger ? 'danger' : 'primary')}</div>`,
    onDismiss,
  )
  confirmAction = fn
}
modal.addEventListener('cancel', (e) => {
  e.preventDefault()
  closeSheet(true)
})
modal.addEventListener('click', (e) => {
  if (e.target !== modal) return
  const b = modal.getBoundingClientRect()
  if (e.clientY < b.top || e.clientX < b.left || e.clientX > b.right || e.clientY > b.bottom) closeSheet(true)
})
const tabs = [
  ['home', 'house', 'Главная'],
  ['library', 'layout-grid', 'Упражнения'],
  ['workout', 'dumbbell', 'Тренировка'],
  ['stats', 'chart-no-axes-column', 'Статистика'],
  ['profile', 'user-round', 'Профиль'],
]
let screenId = 'home'
function chromeUI() {
  const { theme, userName } = db.settings
  document.documentElement.classList.toggle('light', theme === 'light')
  $('meta[name="theme-color"]').content = theme === 'light' ? '#f4f6f7' : '#0b0d10'
  $('#head').innerHTML = `<div class="toolbar">
 <button class="brand" ${act('tab', 'home')}>${mark}BC SPORT</button>
 <div class="tools">${ib('bookmark', 'Избранное', 'favorites')}${ib('history', 'История тренировок', 'history')}
 <button class="round" ${act('tab', 'profile')} aria-label="Профиль">${userName ? esc(userName[0].toUpperCase()) : icon('user-round')}</button></div></div>`
  $('#nav').innerHTML = tabs
    .map(
      ([id, sym, label]) =>
        `<button ${act('tab', id)} class="${screenId === id ? 'selected' : ''} ${id === 'workout' && db.active ? 'live' : ''}" ${screenId === id ? 'aria-current="page"' : ''}>${icon(sym)}${label}</button>`,
    )
    .join('')
}
function render(reset = true) {
  atlasObserver?.disconnect()
  document.body.dataset.screen = screenId
  chromeUI()
  const view = {
    home: atlas,
    library: libraryPage,
    workout: workoutPage,
    stats: statsPage,
    profile: profilePage,
  }[screenId]
  $('#page').innerHTML =
    screenId === 'home' ? view() : `<section class="${reset ? 'screen ' : ''}${screenId}">${view()}</section>`
  if (screenId === 'home') mountAtlas()
  renderRest()
  if (reset) window.scrollTo(0, 0)
}
function go(next) {
  if (modal.open) closeSheet()
  screenId = next
  render()
}
