let viewedMonth = new Date(),
  selectedExercise = '',
  period = 'all',
  statsTab = 'summary',
  chartMetric = 'sessions'
const dayKey = (t) => new Date(t).toDateString()
const shortDate = (t) => new Date(t).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
const dayStart = (d, offset = 0) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + offset)
const sumBy = (rows, fn) => rows.reduce((n, row) => n + fn(row), 0)
const historyRow = (w) => `<button class="history-row" ${act('record', w.id)}>
 <span class="history-icon">${icon('dumbbell')}</span><span class="fill"><b>${esc(w.name)}</b><small>${date(w.startTime)} · ${duration(w.duration)} · ${mass(volume(w))}</small></span>${icon('chevron-right')}</button>`
function recentHistory() {
  const list = orderedHistory().slice(0, 3)
  return list.length
    ? `<div class="recent"><div class="split"><h2>Последние тренировки</h2><button class="green" data-a="history">Все</button></div>${list.map(historyRow).join('')}</div>`
    : ''
}
function metrics(items) {
  return `<div class="metrics">${items.map(([sym, label, val]) => `<div><div class="row small">${icon(sym)}${label}</div><b>${esc(val)}</b></div>`).join('')}</div>`
}
function historyDetail(w, finished = false) {
  sheet(
    finished ? 'Тренировка завершена' : w.name,
    `
 ${finished ? `<div class="finish center">${icon('circle-check-big')}<h2>${esc(w.name)}</h2><p>Сохранено в истории</p></div>` : `<p>${date(w.startTime, true)} · ${new Date(w.startTime).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' })}</p>`}
 ${metrics([
   ['clock', 'Время', clock(w.duration, true)],
   ['dumbbell', 'Упражнения', doneExercises(w).length],
   ['layers-3', 'Подходы', setCount(w)],
   ['weight', 'Объём', mass(volume(w))],
 ])}
 ${doneExercises(w)
   .map(
     (e) =>
       `<div class="textblock"><h3>${esc(e.name)}</h3><div class="flex">${doneSets(e)
         .map((s) => `<span class="badge">${esc(setLabel(e, s))}</span>`)
         .join('')}</div></div>`,
   )
   .join('')}
 ${finished ? btn('close', 'Готово', 'check') : ''}${btn('repeat', 'Повторить тренировку', 'repeat-2', finished ? '' : 'primary', w.id)}
 ${btn('delete-record', 'Удалить запись', 'trash-2', 'danger', w.id)}`,
  )
}
function removeHistory(w) {
  ask(
    'Удалить запись?',
    `«${w.name}» удалится из истории и статистики.`,
    'Удалить',
    async () => {
      await writeStore({ workouts: { remove: w.id } })
      db.workouts = db.workouts.filter((e) => e.id !== w.id)
      render(false)
    },
    true,
    () => historyDetail(w),
  )
}
function calendar() {
  const y = viewedMonth.getFullYear(),
    m = viewedMonth.getMonth()
  const start = new Date(y, m, 1),
    days = new Date(y, m + 1, 0).getDate()
  const title = start.toLocaleDateString('ru', { month: 'long', year: 'numeric' })
  const active = new Map()
  for (const w of db.workouts) {
    const key = dayKey(w.startTime)
    active.set(key, (active.get(key) || 0) + 1)
  }
  const prev = ib('chevron-left', 'Предыдущий месяц', 'month', '-1')
  const next = ib('chevron-right', 'Следующий месяц', 'month', '1')
  return `<div class="split">${prev}<h3 class="month">${title}</h3>${next}</div>
 <div class="calendar">${['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map((d) => `<small>${d}</small>`).join('')}
 ${'<span></span>'.repeat((start.getDay() + 6) % 7)}
 ${Array.from({ length: days }, (_, i) => {
   const t = +new Date(y, m, i + 1),
     key = dayKey(t),
     today = key === dayKey(Date.now()) ? 'today' : ''
   return active.has(key)
     ? `<button class="trained ${today}" aria-label="${date(t)}, тренировок ${active.get(key)}" ${act('day', t)}>${i + 1}</button>`
     : `<span class="${today}">${i + 1}</span>`
 }).join('')}</div>`
}
function openDay(t) {
  const list = orderedHistory().filter((w) => dayKey(w.startTime) === dayKey(t))
  if (list.length === 1) return historyDetail(list[0])
  sheet(date(+t, true), list.map(historyRow).join(''))
}
function weeklyChart(list) {
  const current = new Date(),
    mon = dayStart(current, -((current.getDay() + 6) % 7))
  const weekly = db.workouts.filter((w) => w.startTime >= +mon && w.startTime <= Date.now()).length
  const goal = db.settings.weeklyGoal
  const daily = period === '7',
    count = daily ? 7 : period === '30' ? 5 : period === '90' ? 13 : 8
  const group = Array.from({ length: count }, (_, i) => {
    const start = dayStart(daily ? current : mon, (i - count + 1) * (daily ? 1 : 7))
    const end = dayStart(start, daily ? 1 : 7)
    const included = list.filter((w) => w.startTime >= +start && w.startTime < +end)
    return { t: start, n: chartMetric === 'sessions' ? included.length : viewWeight(sumBy(included, volume)) }
  })
  const max = Math.max(...group.map((g) => g.n), 1)
  return `<div class="split"><h2>Активность</h2><button class="chip" data-a="metric">${chartMetric === 'sessions' ? 'Тренировки' : 'Объём, ' + unit()} ${icon('repeat-2')}</button></div>
 <div class="bars">${group
   .map(
     ({ t, n }, i) => `<div class="column" title="${shortDate(t)} · ${fmt(n)}">
 <div class="bar" style="height:${Math.max(3, (78 * n) / max)}%;opacity:${n ? 1 : 0.18}"><small>${n ? fmt(n) : ''}</small></div>
 <small>${daily ? ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][t.getDay()] : i % 2 === 0 || count <= 5 ? shortDate(t) : ''}</small></div>`,
   )
   .join('')}</div>
 <small>${daily ? 'За последние семь дней' : period === 'all' ? 'Последние восемь недель, с понедельника' : 'По неделям, с понедельника'}</small>
 <div class="split"><small>Цель на эту неделю</small><b class="green">${weekly} из ${goal}</b></div>
 <div class="goal-track"><div style="width:${Math.min(100, (weekly / goal) * 100)}%"></div></div>`
}
function progressChart(list) {
  const names = [...new Set(list.flatMap((w) => doneExercises(w).map((e) => e.name)))].sort((a, b) =>
    a.localeCompare(b, 'ru'),
  )
  if (!names.length) return `<h2>Прогресс</h2><p>За этот период пока нет выполненных упражнений.</p>`
  if (!names.includes(selectedExercise)) selectedExercise = names[0]
  const name = selectedExercise
  const t = list.flatMap((w) => doneExercises(w)).find((x) => x.name === name).type
  const label = {
    weighted: `Рабочий вес, ${unit()}`,
    bodyweight: 'Повторения',
    timed: 'Время, с',
    cardio: 'Дистанция, ' + distUnit(),
  }[t]
  const points = list
    .flatMap((w) => {
      const sets = w.exercises.filter((e) => e.name === name && e.type === t).flatMap(doneSets)
      const value = (s) =>
        t === 'bodyweight'
          ? number(s.reps)
          : t === 'timed'
            ? number(s.weight)
            : viewWeight(number(s.weight), t === 'cardio')
      return sets.length ? [{ x: w.startTime, y: Math.max(...sets.map(value)) }] : []
    })
    .reverse()
  const ys = points.map((p) => p.y),
    min = Math.min(...ys),
    max = Math.max(...ys),
    last = ys.at(-1),
    delta = round(last - ys[0])
  const coords = points.map((p, i) => [
    points.length > 1 ? 12 + (i / (points.length - 1)) * 276 : 150,
    max === min ? 60 : 106 - (88 * (p.y - min)) / (max - min),
  ])
  return `<h2>Прогресс</h2><select id="progress-select" aria-label="Упражнение для графика">${opts(Object.fromEntries(names.map((v) => [v, v])), name)}</select>
 <div class="split"><div><p>${label}</p><strong class="big">${fmt(last, 2)}</strong></div><div class="center"><small>Изменение</small><h3 class="green">${ys.length === 1 ? '—' : (delta > 0 ? '+' : '') + fmt(delta, 2)}</h3></div></div>
 <svg class="line-chart" viewBox="0 0 300 120" role="img" aria-label="${esc(label)}. ${ys.map((n) => fmt(n)).join(', ')}">
 <path d="M0 16H300M0 61H300M0 106H300" stroke="currentColor" opacity=".14" stroke-dasharray="3 4"/>
 <polyline points="${coords.map((c) => c.join(',')).join(' ')}" fill="none" stroke="var(--green)" stroke-width="2.6" stroke-linejoin="round" pathLength="100"/>
 ${coords.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${points.length > 35 ? 2 : 4}" fill="var(--green)"><title>${shortDate(points[i].x)} · ${fmt(ys[i], 2)}</title></circle>`).join('')}</svg>
 <div class="split"><small>${shortDate(points[0].x)}</small><small>Максимум — ${fmt(max, 2)}</small><small>${shortDate(points.at(-1).x)}</small></div>
 <small>Лучший подход каждой тренировки${points.length === 1 ? '. Для сравнения нужна ещё одна тренировка.' : ''}</small>`
}
function statsPage() {
  const history = orderedHistory(),
    isHistory = statsTab === 'history'
  const rows =
    period === 'all'
      ? history
      : history.filter((w) => w.startTime >= dayStart(new Date(), 1 - Number(period)))
  return `${heading('Статистика')}
 <div class="seg stat-tabs">${[
   ['summary', 'Обзор'],
   ['history', 'История'],
 ]
   .map(
     ([key, title]) =>
       `<button ${act('stat-tab', key)} class="${key === statsTab ? 'on' : ''}">${title}</button>`,
   )
   .join('')}</div>
 ${
   isHistory
     ? history.length
       ? `<div class="panel">${history.map(historyRow).join('')}</div>`
       : empty(
           'history',
           'История пока пуста',
           'Сохраните первую тренировку, и она появится здесь.',
           btn('start', 'К тренировке', 'dumbbell'),
         )
     : `
 <div class="seg periods">${[
   ['7', 'Неделя'],
   ['30', 'Месяц'],
   ['90', '3 мес.'],
   ['all', 'Всё время'],
 ]
   .map(
     ([key, title]) =>
       `<button ${act('period', key)} class="${period === key ? 'on' : ''}">${title}</button>`,
   )
   .join('')}</div>
 ${metrics([
   ['dumbbell', 'Тренировки', rows.length],
   ['clock', 'Время', duration(sumBy(rows, (w) => w.duration))],
   ['circle-check', 'Упражнения', sumBy(rows, (w) => doneExercises(w).length)],
   ['weight', 'Объём', mass(sumBy(rows, volume))],
 ])}
 <div class="dashboard"><div class="panel stack" id="weekly">${weeklyChart(rows)}</div><div class="panel" id="calendar">${calendar()}</div>
 <div class="panel stack" id="progress">${progressChart(rows)}</div>
 <div class="panel"><div class="split"><h2>История</h2><button data-a="history" class="green">Все записи</button></div>${history.slice(0, 4).map(historyRow).join('') || '<p class="note">Здесь появятся сохранённые тренировки.</p>'}</div></div>`
 }`
}
