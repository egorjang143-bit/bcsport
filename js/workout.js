const doneSets = (e) => e.sets.filter((s) => s.done)
const doneExercises = (w) => w.exercises.filter((e) => doneSets(e).length)
const setCount = (w) => w.exercises.reduce((n, e) => n + doneSets(e).length, 0)
const volume = (w) =>
  w.exercises.reduce(
    (n, e) =>
      n +
      (e.type === 'weighted' ? doneSets(e).reduce((a, s) => a + number(s.weight) * number(s.reps), 0) : 0),
    0,
  )
const elapsed = (w) =>
  Math.max(0, (w.paused ? w.pausedAt : Date.now()) - w.startTime - (w.totalPausedMs || 0))
const orderedHistory = () => [...db.workouts].sort((a, b) => b.startTime - a.startTime)
const priorSets = (e) =>
  orderedHistory().flatMap((w) =>
    w.exercises
      .filter((x) => x.type === e.type && (x.libraryId === (e.libraryId || e.id) || x.name === e.name))
      .flatMap(doneSets),
  )
const setLabel = (e, s) =>
  e.type === 'weighted'
    ? `${mass(s.weight)} × ${s.reps}`
    : e.type === 'timed'
      ? `${s.weight} с`
      : e.type === 'cardio'
        ? `${fmt(viewWeight(s.weight, true), 2)} ${distUnit()} · ${s.reps} мин`
        : `${s.reps} повт.`
function newWorkout(from) {
  const now = new Date()
  db.active = {
    id: uid(),
    name: from?.name || `Тренировка ${pad(now.getDate())}.${pad(now.getMonth() + 1)}`,
    startTime: +now,
    totalPausedMs: 0,
    paused: false,
    pausedAt: null,
    exercises: from
      ? from.exercises.map((e) => ({
          ...e,
          id: uid(),
          completed: false,
          sets: e.sets.map((s) => ({ ...s, id: uid(), done: false })),
        }))
      : [],
  }
}
function startWorkout() {
  if (!db.active) {
    newWorkout()
    saveActive()
  }
  go('workout')
}
function repeatWorkout(w) {
  const repeat = () => {
    newWorkout(w)
    saveActive()
    go('workout')
  }
  if (db.active)
    ask(
      'Заменить тренировку?',
      'Текущая тренировка будет удалена и начнётся новая.',
      'Заменить',
      repeat,
      true,
    )
  else repeat()
}
function pauseWorkout() {
  const w = db.active
  if (w.paused) w.totalPausedMs = (w.totalPausedMs || 0) + Date.now() - w.pausedAt
  w.paused = !w.paused
  w.pausedAt = w.paused ? Date.now() : null
  saveActive()
  render(false)
}
function config(e) {
  const last = priorSets(e)[0]
  const t = e.type,
    timed = t === 'timed',
    cardio = t === 'cardio'
  const w = timed ? last?.weight || 30 : viewWeight(last?.weight ?? '', cardio)
  const int = 'required type="number" step="1" min="1" inputmode="numeric"'
  sheet(
    'Добавить в тренировку',
    `<div class="row">${imageOf(e)}<div><h3>${esc(e.name)}</h3><small>${categories[e.category]} · ${types[t]}</small></div></div>
 ${last ? `<p>В прошлый раз — ${esc(setLabel(e, last))}</p>` : ''}
 <form class="stack" id="config" data-id="${esc(e.id)}">
 ${field('Подходов', 'count', cardio ? 1 : 3, int + ' max="100"')}
 ${t !== 'bodyweight' ? field(timed ? 'Время, с' : cardio ? 'Дистанция, ' + distUnit() : 'Вес, ' + unit(), 'weight', w, timed ? int : `inputmode="decimal" placeholder="0" maxlength="10"`) : ''}
 ${!timed ? field(cardio ? 'Время, мин' : 'Повторений', 'reps', last?.reps || 10, int) : ''}
 <button class="btn primary">${icon('plus')}${db.active ? 'Добавить в тренировку' : 'Добавить и начать'}</button>
 </form>`,
  )
}
function addToWorkout(form, data) {
  const e = exerciseById(form.dataset.id)
  const n = number(data.count),
    v = number(data.weight)
  if (n < 1 || n > 100 || !Number.isInteger(n) || v < 0 || !Number.isFinite(v))
    return toast('Проверьте значения')
  if (!db.active) newWorkout()
  const weight = e.type === 'timed' ? v : actualWeight(v, e.type === 'cardio')
  db.active.exercises.push({
    id: uid(),
    libraryId: e.id,
    category: e.category,
    name: e.name,
    type: e.type,
    ref: e.ref,
    photo: e.photo,
    completed: false,
    sets: Array.from({ length: n }, () => ({ id: uid(), weight, reps: number(data.reps), done: false })),
  })
  saveActive()
  go('workout')
  const last = $('.exercise:last-child')
  if (last && db.active.exercises.length > 1) last.scrollIntoView({ block: 'start' })
}
function setRow(e, s, i, j) {
  const key = i + '-' + j,
    cardio = e.type === 'cardio'
  function cell(k, value, label, decimal = false) {
    return `<input aria-label="${esc(label)} · подход ${j + 1}" ${s.done ? 'readonly' : ''} data-set="${key}" data-field="${k}" value="${esc(value)}" placeholder="0" maxlength="9" inputmode="${decimal ? 'decimal' : 'numeric'}">`
  }
  return `<div class="set-row ${s.done ? 'done' : ''}">
 <b>${j + 1}</b>
 ${e.type !== 'bodyweight' ? cell('weight', e.type === 'timed' ? s.weight : viewWeight(s.weight, cardio), e.type === 'timed' ? 'Секунды' : cardio ? 'Расстояние' : 'Вес', e.type !== 'timed') : ''}
 ${e.type !== 'timed' ? cell('reps', s.reps, cardio ? 'Минуты' : 'Повторения') : ''}
 ${ib('check', s.done ? 'Снять отметку' : 'Выполнить подход', 'done', key, 'ico tick')}
 ${ib('x', 'Удалить подход', 'remove-set', key, 'ico muted')}</div>`
}
function exerciseCard(e, i) {
  const t = e.type,
    prev = priorSets(e)
  const record = prev.reduce((best, s) => (number(s.weight) > number(best?.weight) ? s : best), null)
  const source = exerciseById(e.libraryId)
  return `<article class="exercise panel stack ${e.completed ? 'completed' : ''}" data-index="${i}">
 <div class="row">${imageOf(source || e)}
 <div class="fill"><h3>${esc(e.name)}</h3><small>${types[t]} · ${doneSets(e).length} из ${e.sets.length}</small></div>
 ${ib('ellipsis', 'Действия с упражнением', 'ex-options', i)}</div>
 ${prev.length ? `<div class="small">Последний результат — ${esc(setLabel(e, prev[0]))}${record && t === 'weighted' ? `<br><span class="green">Рекорд — ${esc(setLabel(e, record))}</span>` : ''}</div>` : ''}
 <div class="sets ${t}"><div class="set-row small"><span>№</span>${t === 'bodyweight' ? '' : `<span>${t === 'timed' ? 'Секунды' : t === 'cardio' ? distUnit() : 'Вес, ' + unit()}</span>`}${t === 'timed' ? '' : '<span>' + (t === 'cardio' ? 'Минуты' : 'Повторы') + '</span>'}</div>
 ${e.sets.map((s, j) => setRow(e, s, i, j)).join('')}</div>
 <div class="row">${btn('add-set', 'Подход', 'plus', 'fill', i)}${ib('copy', 'Копировать последний подход', 'copy-set', i, 'round')}${ib('circle-check-big', e.completed ? 'Открыть упражнение' : 'Завершить упражнение', 'complete-ex', i, 'round ' + (e.completed ? 'green' : ''))}</div>
 </article>`
}
function workoutPage() {
  const w = db.active
  if (!w)
    return (
      heading('Тренировка') +
      empty(
        'dumbbell',
        'Новая тренировка',
        'Начните с чистого листа или выберите упражнение в каталоге.',
        btn('start', 'Начать тренировку', 'play'),
      ) +
      recentHistory()
    )
  return `${heading('Тренировка', '', ib('trash-2', 'Отменить тренировку', 'discard', '', 'round danger'))}
 <div class="panel session stack">
 <input aria-label="Название тренировки" maxlength="80" id="workout-name" value="${esc(w.name)}" placeholder="Название тренировки">
 <div class="split"><div><small>${w.paused ? 'На паузе' : 'Время тренировки'}</small><div class="clock" id="elapsed">${clock(elapsed(w), true)}</div></div>
 <div class="row">${ib('timer', 'Таймер отдыха', 'rest-open', '', 'round')}${ib(w.paused ? 'play' : 'pause', w.paused ? 'Продолжить' : 'Пауза', 'pause', '', 'round toggle-pause')}</div></div>
 <div class="split"><small>Подходов — ${setCount(w)} · ${mass(volume(w))}</small>${btn('finish', 'Завершить', 'check', 'soft')}</div></div>
 <div class="work-grid">${w.exercises.map(exerciseCard).join('')}</div>
 <div class="stack session-actions">${btn('pick', 'Добавить упражнение', 'plus', 'primary')}${btn('tab', 'Выбрать на карте мышц', 'person-standing', '', 'home')}</div>`
}
function setInput(el) {
  const [i, j] = el.dataset.set.split('-').map(Number)
  const ex = db.active.exercises[i],
    s = ex.sets[j],
    key = el.dataset.field
  const decimal = key === 'weight' && ex.type !== 'timed'
  const txt = el.value.trim()
  if (!(decimal ? /^\d*(?:[.,]\d{0,3})?$/ : /^\d*$/).test(txt) || !Number.isFinite(number(txt))) {
    el.setAttribute('aria-invalid', 'true')
    return
  }
  el.removeAttribute('aria-invalid')
  s[key] = txt === '' ? '' : decimal ? actualWeight(number(txt), ex.type === 'cardio') : number(txt)
  saveActive()
}
function modifySet(action, key) {
  const [i, j] = key.split('-').map(Number),
    e = db.active.exercises[i],
    s = e.sets[j]
  if (action === 'done') {
    const row = document.querySelectorAll('.exercise')[i].querySelectorAll('.set-row')[j + 1]
    if ($('[aria-invalid]', row)) return toast('Проверьте числа в подходе')
    if (!s.done && !(number(e.type === 'timed' ? s.weight : s.reps) > 0))
      return toast(e.type === 'timed' || e.type === 'cardio' ? 'Введите время' : 'Введите повторения')
    s.done = !s.done
    if (s.done) {
      vibrate(18)
      if (db.settings.autoRest) beginRest(db.settings.restDefault)
    } else db.active.rest = null
    e.completed = e.sets.every((item) => item.done)
  } else if (action === 'remove-set') {
    const remove = () => {
      e.sets.splice(j, 1)
      e.completed = e.sets.length > 0 && e.sets.every((item) => item.done)
      saveActive()
      render(false)
    }
    if (s.done || e.sets.length === 1)
      return ask('Удалить подход?', 'Значения этого подхода будут потеряны.', 'Удалить', remove, true)
    return remove()
  } else {
    const prev = e.sets.at(-1)
    if (e.sets.length >= 100) return toast('В упражнении уже 100 подходов')
    if (action === 'copy-set' && !prev) return toast('Сначала добавьте подход')
    e.sets.push({
      id: uid(),
      weight: action === 'copy-set' ? prev.weight : '',
      reps: action === 'copy-set' ? prev.reps : '',
      done: false,
    })
    e.completed = false
  }
  saveActive()
  render(false)
}
function exerciseOptions(i) {
  const list = db.active.exercises,
    ex = list[i]
  sheet(
    ex.name,
    `${exerciseById(ex.libraryId) ? btn('detail', 'Техника', 'book-open', '', ex.libraryId) : ''}
 ${i > 0 ? btn('move-up', 'Выше', 'arrow-up', '', i) : ''}${i < list.length - 1 ? btn('move-down', 'Ниже', 'arrow-down', '', i) : ''}
 ${btn('remove-ex', 'Убрать из тренировки', 'trash-2', 'danger', i)}`,
  )
}
function changeExercise(action, i) {
  const list = db.active.exercises,
    ex = list[i]
  const apply = () => {
    saveActive()
    render(false)
  }
  if (action === 'remove-ex')
    return ask(
      'Убрать упражнение?',
      `Все подходы «${ex.name}» в этой тренировке будут удалены.`,
      'Убрать',
      () => {
        list.splice(i, 1)
        apply()
      },
      true,
    )
  if (action === 'complete-ex') {
    const complete = () => {
      ex.completed = !ex.completed
      apply()
    }
    if (!ex.completed && ex.sets.some((s) => !s.done))
      return ask('Закрыть упражнение?', 'В итогах будут только отмеченные подходы.', 'Закрыть', complete)
    return complete()
  }
  const to = i + (action === 'move-up' ? -1 : 1)
  if (to >= 0 && to < list.length) [list[to], list[i]] = [ex, list[to]]
  closeSheet()
  apply()
}
function discardWorkout() {
  ask(
    'Отменить тренировку?',
    'Текущие результаты будут удалены без сохранения в истории.',
    'Удалить',
    async () => {
      await writeStore({ active: null })
      db.active = null
      go('workout')
    },
    true,
  )
}
function finishWorkout() {
  const w = db.active
  if (!setCount(w)) return toast('Отметьте хотя бы один выполненный подход')
  ask(
    'Завершить тренировку?',
    `В историю попадут только выполненные подходы. Отмечено — ${setCount(w)}.`,
    'Сохранить',
    async () => {
      const entry = {
        id: w.id,
        name: w.name.trim() || 'Тренировка',
        startTime: w.startTime,
        endTime: Date.now(),
        duration: elapsed(w),
        totalPausedMs: w.totalPausedMs,
        exercises: doneExercises(w).map((e) => ({ ...e, sets: doneSets(e) })),
      }
      await writeStore({ workouts: { save: entry }, active: null })
      db.active = null
      db.workouts.push(entry)
      vibrate([30, 50, 30])
      viewedMonth = new Date(entry.startTime)
      go('stats')
      historyDetail(entry, true)
    },
  )
}
// Rest is persisted as an absolute deadline. Throttling while backgrounded does not add time.
let audioContext
function enableSound() {
  if (!db.settings.sound) return
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)()
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {})
  } catch {}
}
function vibrate(pattern) {
  if (db.settings.vibrate) navigator.vibrate?.(pattern)
}
function notifyRest() {
  vibrate([70, 80, 70])
  if (db.settings.sound && audioContext) {
    const tone = audioContext.createOscillator(),
      gain = audioContext.createGain(),
      now = audioContext.currentTime
    tone.frequency.value = 880
    gain.gain.setValueAtTime(0.14, now)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42)
    tone.connect(gain).connect(audioContext.destination)
    tone.start()
    tone.stop(now + 0.45)
  }
  toast('Отдых завершён')
}
const restLeft = (r) => (r.paused ? r.left : r.until - Date.now())
function beginRest(seconds) {
  if (!db.active) return
  db.active.rest = { until: Date.now() + seconds * 1000, left: seconds * 1000, paused: false }
  saveActive()
  renderRest()
}
function restOptions() {
  sheet(
    'Таймер отдыха',
    `<div class="flex">${[30, 60, 90, 120, 180].map((n) => btn('rest-time', n + ' с', '', '', n)).join('')}</div>
 <form id="rest-form" class="stack">${field('Длительность, с', 'seconds', db.settings.restDefault, 'type="number" inputmode="numeric" required min="1" max="3600"')}<button class="btn primary">Запустить</button></form>`,
  )
}
function controlRest(action) {
  const r = db.active?.rest
  if (!r) return
  if (action === 'rest-stop') db.active.rest = null
  else {
    if (r.paused) r.until = Date.now() + r.left
    else r.left = Math.max(0, r.until - Date.now())
    r.paused = !r.paused
  }
  saveActive()
  renderRest()
}
function renderRest() {
  const rest = db.active?.rest
  document.body.classList.toggle('resting', !!rest)
  $('#rest').innerHTML = rest
    ? `<button class="row fill" data-a="rest-open">${icon('timer')}<span>Отдых</span><strong id="remaining">${clock(restLeft(rest) + 999)}</strong></button>
 ${ib(rest.paused ? 'play' : 'pause', rest.paused ? 'Продолжить отдых' : 'Приостановить отдых', 'rest-pause')}${ib('skip-forward', 'Пропустить отдых', 'rest-stop')}`
    : ''
}
function tick() {
  if (!db?.active) return
  const w = db.active,
    el = $('#elapsed')
  if (el && !w.paused) el.textContent = clock(elapsed(w), true)
  if (!w.rest) return
  const left = restLeft(w.rest)
  if (left <= 0) {
    controlRest('rest-stop')
    notifyRest()
  } else if ($('#remaining')) $('#remaining').textContent = clock(left + 999)
}
