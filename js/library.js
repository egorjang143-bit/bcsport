const defaultFilters = () => ({ q: '', cat: '', zone: '', gear: '', type: '', sort: 'rank', mode: '' })
let filters = defaultFilters()
const exerciseById = (id) => db.library.find((e) => e.id === id)
const exSrc = (e, n = 1) => safePhoto(e.photo) || (e.ref ? `assets/ex/${Number(e.ref)}-${n}.webp` : '')
const imageOf = (e, n = 1, cls = 'thumb') => {
  const src = exSrc(e, n)
  if (!src) return `<div class="${cls} missing">${icon('dumbbell')}</div>`
  const wide = [
    45, 225, 230, 351, 467, 580, 551, 820, 460, 305, 192, 111, 702, 53, 277, 338, 638, 424, 682, 495,
  ].includes(e.ref)
  const kind = e.ref && !e.photo ? (wide ? 'builtin' : 'builtin portrait') : ''
  return `<img loading="${cls === 'thumb' ? 'lazy' : 'eager'}" class="${cls} ${kind}" alt="${esc(e.name)}" src="${src}">`
}
const searchKey = (s) => s.toLowerCase().replace(/ё/g, 'е').trim()
const targetName = (e) =>
  zones[e.targets?.[0]]?.[1] || (e.targets?.[0] === 'sideD' ? 'Средние дельты' : categories[e.category])
function openLibrary(options = {}) {
  filters = { ...defaultFilters(), ...options }
  go('library')
}
function matchExercises() {
  const { q, cat, zone, gear, type, mode, sort } = filters
  const list = db.library.filter(
    (e) =>
      (!q || searchKey(e.name).includes(searchKey(q))) &&
      (!cat || e.category === cat) &&
      (!zone ||
        e.targets?.includes(zone) ||
        (e.custom && !e.targets?.length && e.category === zones[zone][2])) &&
      (!gear || e.gear === gear) &&
      (!type || e.type === type) &&
      (!mode || (mode === 'fav' ? e.favorite : mode === 'mine' ? e.custom : popular.includes(e.ref))),
  )
  const rank = (e) => (popular.includes(e.ref) ? popular.indexOf(e.ref) : e.custom ? -1 : 100)
  const count = new Map()
  if (sort === 'uses')
    db.workouts.forEach((w) => w.exercises.forEach((e) => count.set(e.name, (count.get(e.name) || 0) + 1)))
  return list.sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'ru')
    if (sort === 'uses') return (count.get(b.name) || 0) - (count.get(a.name) || 0)
    return rank(a) - rank(b) || b.createdAt - a.createdAt
  })
}
const favoriteButton = (e) =>
  ib(
    'bookmark',
    e.favorite ? 'Убрать из избранного' : 'В избранное',
    'fav',
    e.id,
    'ico bookmark ' + (e.favorite ? 'saved' : ''),
  )
function exerciseList() {
  const matches = matchExercises()
  if (!matches.length)
    return empty(
      'search',
      'Ничего не найдено',
      'Попробуйте другой запрос или измените фильтры.',
      btn('reset-filter', 'Сбросить фильтры', '', 'soft'),
    )
  return `<div class="split results"><small>Найдено упражнений — ${matches.length}</small>${filters.q || filters.cat || filters.mode || filters.type || filters.gear || filters.zone || filters.sort !== 'rank' ? '<button class="green" data-a="reset-filter">Сбросить</button>' : ''}</div>
 <div class="ex-list">${matches
   .map(
     (e) => `<div class="ex-card">
 <button class="ex-main" ${act('detail', e.id)}>${imageOf(e)}
 <span class="ex-copy"><b>${esc(e.name)}</b><small>${esc(categories[e.category])} · ${esc(equipment[e.gear])}</small><small>${esc(types[e.type])}</small></span></button>
 <div class="ex-actions">${favoriteButton(e)}${ib('plus', 'Добавить в тренировку', 'config', e.id, 'ico green')}</div></div>`,
   )
   .join('')}</div>`
}
function libraryPage() {
  const { q, cat, zone, mode, gear, type, sort } = filters
  return `${heading(zone ? zones[zone][1] : 'Упражнения', zone ? 'Подборка по карте мышц' : '', ib('plus', 'Создать упражнение', 'edit', '', 'round primary'))}
 <div class="row"><div class="search fill">${icon('search')}<input type="search" id="query" aria-label="Поиск упражнений" placeholder="Поиск упражнений" value="${esc(q)}"></div>
 ${ib('sliders-horizontal', 'Фильтры', 'filter', '', `round filters ${gear || type || sort !== 'rank' ? 'green' : ''}`)}</div>
 <div class="scroll chips">${[
   ['', 'Все'],
   ['fav', 'Избранное'],
   ['mine', 'Мои'],
   ['pop', 'Популярные'],
 ]
   .map(
     ([key, title]) =>
       `<button class="chip ${mode === key && !cat && !zone ? 'on' : ''}" ${act('mode', key)}>${title}</button>`,
   )
   .join('')}
 ${Object.entries(categories)
   .map(
     ([key, title]) => `<button class="chip ${cat === key ? 'on' : ''}" ${act('cat', key)}>${title}</button>`,
   )
   .join('')}</div>
 ${db.active ? `<button class="back-workout" data-a="start">${icon('arrow-left')} Вернуться к тренировке</button>` : ''}
 <div id="matches">${exerciseList()}</div>`
}
function filterSheet() {
  const f = filters
  sheet(
    'Фильтры',
    `<form id="filters" class="stack">
 ${select('Мышечная группа', 'cat', { '': 'Все группы', ...categories }, f.cat)}
 ${select('Оборудование', 'gear', { '': 'Любое', ...equipment }, f.gear)}
 ${select('Тип', 'type', { '': 'Любой', ...types }, f.type)}
 ${select('Подборка', 'mode', { '': 'Все упражнения', fav: 'Избранное', mine: 'Мои упражнения', pop: 'Популярные' }, f.mode)}
 ${select('Сортировка', 'sort', { rank: 'Сначала популярные', uses: 'Чаще в моих тренировках', name: 'По алфавиту' }, f.sort)}
 <small>Популярные — подборка базовых упражнений BC SPORT. Личная частота считается по вашей истории.</small>
 <button class="btn primary">Показать упражнения</button>${btn('reset-filter', 'Сбросить', '', '')}</form>`,
  )
}
function toggleFav(e) {
  e.favorite = !e.favorite
  save({ library: { save: e } })
  if (screenId === 'library') $('#matches').innerHTML = exerciseList()
  if (modal.open && $('.bookmark', modal)) $('.bookmark', modal).outerHTML = favoriteButton(e)
}
function detail(e) {
  const block = (title, text) =>
    text ? `<section class="textblock"><h3>${title}</h3><p>${esc(text)}</p></section>` : ''
  const demo = e.ref && !e.photo
  sheet(
    e.name,
    `<div class="demo">${imageOf(e, 0, 'photo')}${demo ? imageOf(e, 1, 'photo frame2') : ''}</div>
 ${
   demo
     ? `<div class="playback row">
 <button class="play-pose ico" aria-label="Воспроизвести">${icon('play')}</button>
 <input class="seek" min="0" max="1000" value="0" type="range" aria-label="Фаза движения">
 <button class="tempo" aria-label="Скорость показа">1×</button></div>`
     : ''
 }
 <div class="row">${btn('config', 'В тренировку', 'plus', 'primary fill', e.id)}${favoriteButton(e)}${e.custom ? ib('pencil', 'Изменить', 'edit', e.id) : ''}</div>
 <div class="flex"><span class="badge">${esc(equipment[e.gear])}</span><span class="badge">${types[e.type]}</span></div>
 ${block('Описание', e.description)}${block('Основная группа', targetName(e))}${block('Дополнительно', e.muscles)}
 ${e.setup ? `<div class="textblock"><h3>Техника выполнения</h3><ol><li>${esc(e.setup)}</li><li>${esc(e.move)}</li></ol></div>` : ''}
 ${block('Частые ошибки', e.errors)}${block('Безопасность', e.safety)}${block('Заметка', e.notes && e.notes !== e.description ? e.notes : '')}
 ${e.ref ? '<small>Дышите свободно. Если возникла боль, остановитесь. Новые движения осваивайте с тренером.</small>' : ''}
 ${btn('config', 'Добавить в тренировку', 'plus', 'primary', e.id)}`,
  )
  if (demo) trainingStudio.start(e)
}
function chooseFrame(id) {
  $('.demo').classList.toggle('second', id === '1')
  document.querySelectorAll('.frames button').forEach((b) => b.classList.toggle('on', b.dataset.id === id))
}
function targetChoices(category, picked) {
  return select(
    'Зона на карте',
    'target',
    {
      '': 'Вся группа',
      ...Object.fromEntries(
        Object.entries(zones)
          .filter(([, v]) => v[2] === category)
          .map(([k, v]) => [k, v[1]]),
      ),
    },
    picked,
  )
}
function editExercise(e) {
  const cat = e?.category || filters.cat || zones[filters.zone]?.[2] || 'chest'
  sheet(
    e ? 'Изменить упражнение' : 'Своё упражнение',
    `<form class="stack" id="editor" data-id="${esc(e?.id)}">
 <div class="row"><div id="preview">${imageOf(e || {})}</div><input hidden type="file" id="photo" accept="image/*">${btn('upload', 'Добавить фото', 'image-plus', 'fill')}${ib('x', 'Убрать фото', 'unphoto')}</div>
 ${field('Название', 'name', e?.name, 'required maxlength="100" placeholder="Название упражнения"')}
 ${select('Мышечная группа', 'category', categories, cat)}
 <div id="targetChoices">${targetChoices(cat, e?.targets?.[0] || filters.zone)}</div>
 ${field('Дополнительные мышцы', 'muscles', e?.muscles, 'maxlength="140"')}
 ${select('Оборудование', 'gear', equipment, e?.gear || 'body')}${select('Тип упражнения', 'type', types, e?.type || 'bodyweight')}
 <label>Описание и техника<textarea name="description" rows="3" maxlength="2500">${esc(e?.description || e?.notes)}</textarea></label>
 <button class="btn primary">Сохранить</button>
 ${e ? btn('delete-ex', 'Удалить упражнение', 'trash-2', 'danger', e.id) : ''}</form>`,
  )
  $('#editor').photoData = safePhoto(e?.photo)
}
async function setPhoto(file) {
  const form = $('#editor')
  if (!file || !form) return
  const url = URL.createObjectURL(file)
  const submit = $('button.primary', form)
  submit.disabled = true
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const ratio = Math.min(1, 1000 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.naturalWidth * ratio))
    canvas.height = Math.max(1, Math.round(img.naturalHeight * ratio))
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
    form.photoData = canvas.toDataURL('image/jpeg', 0.84)
    $('#preview', form).innerHTML = imageOf({ photo: form.photoData })
  } catch {
    toast('Не удалось прочитать изображение. Выберите JPEG или PNG.')
  } finally {
    submit.disabled = false
    URL.revokeObjectURL(url)
  }
}
async function submitExercise(form, data) {
  if (!data.name.trim()) return toast('Введите название упражнения')
  const prev = exerciseById(form.dataset.id)
  const ex = {
    id: uid(),
    favorite: false,
    createdAt: Date.now(),
    ...prev,
    ...data,
    name: data.name.trim(),
    targets: data.target ? [data.target] : [],
    notes: '',
    custom: true,
    photo: form.photoData,
  }
  await writeStore({ library: { save: ex } })
  if (prev) Object.assign(prev, ex)
  else db.library.unshift(ex)
  openLibrary({ mode: 'mine' })
  toast('Упражнение сохранено')
}
function deleteExercise(e) {
  if (!e?.custom) return
  ask(
    'Удалить упражнение?',
    `«${e.name}» исчезнет из каталога. История сохранится.`,
    'Удалить',
    async () => {
      await writeStore({ library: { remove: e.id } })
      db.library = db.library.filter((x) => x !== e)
      openLibrary({ mode: 'mine' })
    },
    true,
    () => editExercise(e),
  )
}
