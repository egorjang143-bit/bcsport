let offlineMessage = 'Для офлайн-режима нужен первый запуск по HTTPS.'
let zoneTimer
function selectZone(key) {
  clearTimeout(zoneTimer)
  highlightZone(key)
  const map = $('.stage')
  zoneTimer = setTimeout(() => {
    if (map?.isConnected && !modal.open && !turning) openLibrary({ zone: key })
  }, 155)
}
function updateFilter(values) {
  filters = { ...filters, ...values }
  const pos = $('.chips')?.scrollLeft || 0
  if (modal.open) closeSheet()
  render(false)
  $('.chips').scrollLeft = pos
  window.scrollTo(0, 0)
}
function action(button) {
  const { a, id } = button.dataset
  const record = () => db.workouts.find((w) => w.id === id)
  switch (a) {
    case 'tab':
      return id === 'library' ? openLibrary() : go(id)
    case 'close':
      return closeSheet(true)
    case 'confirm': {
      const fn = confirmAction
      closeSheet()
      return fn?.()
    }
    case 'zone':
      return selectZone(id)
    case 'nudge':
    case 'turn':
    case 'side':
      return turnBody(id)
    case 'favorites':
      return openLibrary({ mode: 'fav' })
    case 'history':
      statsTab = 'history'
      return go('stats')
    case 'mode':
      return updateFilter({ mode: id, cat: '', zone: '' })
    case 'cat':
      return updateFilter({ cat: id, mode: '', zone: '' })
    case 'filter':
      return filterSheet()
    case 'reset-filter':
      return openLibrary()
    case 'fav':
      return toggleFav(exerciseById(id))
    case 'detail':
      return detail(exerciseById(id))
    case 'frame':
      return chooseFrame(id)
    case 'edit':
      return editExercise(exerciseById(id))
    case 'delete-ex':
      return deleteExercise(exerciseById(id))
    case 'upload':
      return $('#photo').click()
    case 'unphoto':
      $('#editor').photoData = null
      $('#photo').value = ''
      $('#preview').innerHTML = imageOf({})
      return
    case 'config':
      return config(exerciseById(id))
    case 'pick':
      return openLibrary()
    case 'start':
      return startWorkout()
    case 'pause':
      return pauseWorkout()
    case 'done':
    case 'remove-set':
    case 'add-set':
    case 'copy-set':
      return modifySet(a, id)
    case 'move-up':
    case 'move-down':
    case 'complete-ex':
    case 'remove-ex':
      return changeExercise(a, +id)
    case 'ex-options':
      return exerciseOptions(+id)
    case 'rest-open':
      return restOptions()
    case 'rest-time':
      closeSheet()
      return beginRest(+id)
    case 'rest-pause':
    case 'rest-stop':
      return controlRest(a)
    case 'discard':
      return discardWorkout()
    case 'finish':
      return finishWorkout()
    case 'stat-tab':
      statsTab = id
      return render()
    case 'period':
      period = id
      return render(false)
    case 'metric':
      chartMetric = chartMetric === 'sessions' ? 'volume' : 'sessions'
      return render(false)
    case 'month':
      viewedMonth = new Date(viewedMonth.getFullYear(), viewedMonth.getMonth() + Number(id), 1)
      $('#calendar').innerHTML = calendar()
      return
    case 'day':
      return openDay(+id)
    case 'record':
      return historyDetail(record())
    case 'repeat':
      return repeatWorkout(record())
    case 'delete-record':
      return removeHistory(record())
    case 'edit-profile':
      return editProfile()
    case 'setting':
      return setting(id)
  }
}
function submitForm(form) {
  const data = Object.fromEntries(new FormData(form))
  switch (form.id) {
    case 'filters':
      return updateFilter({ ...data, zone: data.cat ? '' : filters.zone })
    case 'editor':
      return submitExercise(form, data)
    case 'config':
      return addToWorkout(form, data)
    case 'rest-form':
      closeSheet()
      return beginRest(+data.seconds)
    case 'rest-settings':
      db.settings.restDefault = +data.seconds
      saveSettings()
      closeSheet()
      return render(false)
    case 'personal':
      return submitProfile(data)
  }
}
function onInput(el) {
  if (el.id === 'query') {
    filters.q = el.value
    $('#matches').innerHTML = exerciseList()
  } else if (el.id === 'workout-name') {
    db.active.name = el.value
    saveActive()
  } else if (el.dataset.set) setInput(el)
}
function onChange(el) {
  if (el.id === 'photo') return setPhoto(el.files[0])
  if (el.id === 'import-file') {
    const file = el.files[0]
    el.value = ''
    return importData(file)
  }
  if (el.name === 'category' && $('#targetChoices'))
    $('#targetChoices').innerHTML = targetChoices(el.value, '')
  if (el.id === 'progress-select') {
    selectedExercise = el.value
    render(false)
  }
}
async function run(fn) {
  try {
    await fn()
  } catch (e) {
    console.error(e)
    toast('Не удалось выполнить действие. Проверьте данные и свободное место.')
  }
}
function listen() {
  document.addEventListener('click', (e) => {
    const button = e.target.closest('[data-a]')
    if (!button) return
    if (['done', 'rest-open', 'rest-time', 'start', 'rest-pause'].includes(button.dataset.a)) enableSound()
    run(() => action(button))
  })
  document.addEventListener('input', (e) => run(() => onInput(e.target)))
  document.addEventListener('change', (e) => run(() => onChange(e.target)))
  document.addEventListener('submit', (e) => {
    e.preventDefault()
    enableSound()
    run(() => submitForm(e.target))
  })
  for (const event of ['pointerover', 'focusin', 'pointerdown']) {
    document.addEventListener(event, (e) => {
      const zone = e.target.closest('[data-a="zone"]')
      if (zone) highlightZone(zone.dataset.id)
    })
  }
  for (const event of ['pointerout', 'focusout', 'pointercancel']) {
    document.addEventListener(event, (e) => {
      if (e.target.closest('[data-a="zone"]') && e.pointerType !== 'touch') highlightZone()
    })
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) tick()
  })
  setInterval(() => {
    if (!document.hidden) tick()
  }, 500)
}
function stateOffline(value) {
  offlineMessage = value
  if ($('#offline-state')) $('#offline-state').textContent = value
}
async function offline() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return
  try {
    stateOffline('Подготовка офлайн-копии…')
    const reg = await navigator.serviceWorker.register('./sw.js')
    const worker = reg.installing
    worker?.addEventListener('statechange', () => {
      if (worker.state === 'redundant' && !reg.active)
        stateOffline('Не все файлы загрузились. Повторите запуск с интернетом.')
    })
    await navigator.serviceWorker.ready
    stateOffline('Офлайн-копия готова')
  } catch {
    stateOffline('Офлайн-копия недоступна. Проверьте подключение и разрешения браузера.')
  }
}
async function init() {
  try {
    await loadStore()
    listen()
    render()
    tick()
    offline()
  } catch (e) {
    console.error(e)
    $('#page').innerHTML = empty(
      'circle-alert',
      'Не удалось открыть BC SPORT',
      'Проверьте доступ браузера к IndexedDB, закройте другие вкладки BC SPORT и попробуйте ещё раз.',
      '<button id="retry" class="btn primary">Обновить</button>',
    )
    $('#retry').onclick = () => location.reload()
  }
}
init()
