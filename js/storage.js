// Keep the original database version and record envelopes for in-place upgrades.
const stores = ['library', 'workouts', 'settings', 'active']
let connection,
  db,
  volatile = false
const uid = () =>
  globalThis.crypto?.randomUUID?.() || 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2)
function openStore() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('bcsport_db', 1)
    req.onupgradeneeded = () =>
      stores.forEach((name) => {
        if (!req.result.objectStoreNames.contains(name)) req.result.createObjectStore(name, { keyPath: 'id' })
      })
    req.onsuccess = () => {
      connection = req.result
      connection.onversionchange = () => connection.close()
      resolve()
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(Error('Закройте другие вкладки BC SPORT и обновите страницу.'))
  })
}
function readStore(name) {
  return new Promise((resolve, reject) => {
    const req = connection.transaction(name).objectStore(name).getAll()
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}
function writeStore(changes) {
  return new Promise((resolve, reject) => {
    const tx = connection.transaction(Object.keys(changes), 'readwrite')
    tx.oncomplete = resolve
    tx.onabort = () => reject(tx.error || Error('Запись прервана'))
    try {
      for (const [name, value] of Object.entries(changes)) {
        const store = tx.objectStore(name)
        if (name === 'active' || name === 'settings') {
          const id = name === 'active' ? 'current' : 'app'
          if (value) store.put({ id, data: value })
          else store.delete(id)
        } else if (Array.isArray(value)) {
          store.clear()
          value.forEach((item) => store.put(item))
        } else if (value.remove) store.delete(value.remove)
        else store.put(value.save)
      }
    } catch (err) {
      tx.abort()
      reject(err)
    }
  })
}
function save(changes) {
  return writeStore(changes).catch((e) => {
    volatile = true
    document.body.classList.add('unsaved')
    toast('Не удалось сохранить данные. Экспортируйте копию в профиле.')
    console.error(e)
  })
}
const saveActive = () => save({ active: db.active })
const saveSettings = () => save({ settings: db.settings })
const safePhoto = (val) =>
  typeof val === 'string' && /^data:image\/(?:jpeg|jpg|webp|png|gif);base64,[a-z0-9+/=\r\n]+$/i.test(val)
    ? val
    : null
const validKey = (id) => typeof id === 'string' && id.length > 0 && id.length < 180
const validTime = (t) => Number.isFinite(t) && t >= 0 && t < 8640000000000000
function validateData(raw) {
  const fail = () => {
    throw Error('Файл повреждён или имеет неподдерживаемый формат.')
  }
  if (
    !raw ||
    ![1, 2, undefined].includes(raw.version) ||
    !Array.isArray(raw.workouts) ||
    !Array.isArray(raw.library)
  )
    fail()
  function checkArray(list, check) {
    if (!Array.isArray(list)) fail()
    const ids = new Set()
    for (const item of list) {
      if (!item || !validKey(item.id) || ids.has(item.id) || !check(item)) fail()
      ids.add(item.id)
    }
  }
  const exercise = (e) =>
    typeof e.name === 'string' &&
    typeof e.type === 'string' &&
    typeof e.category === 'string' &&
    Object.hasOwn(types, e.type) &&
    Object.hasOwn(categories, e.category) &&
    (!e.photo || safePhoto(e.photo)) &&
    (e.ref == null || catalog.some((item) => item.ref === e.ref))
  checkArray(
    raw.library,
    (e) =>
      exercise(e) &&
      ['notes', 'description', 'setup', 'move', 'errors', 'safety', 'muscles'].every(
        (k) => e[k] == null || typeof e[k] === 'string',
      ) &&
      (e.targets == null ||
        (Array.isArray(e.targets) &&
          e.targets.every((t) => Object.hasOwn(zones, t) || ['sideD', 'cardio'].includes(t)))) &&
      (!e.gear || Object.hasOwn(equipment, e.gear)),
  )
  const workout = (w) => {
    if (
      typeof w.name !== 'string' ||
      !validTime(w.startTime) ||
      !validTime(w.totalPausedMs ?? 0) ||
      (w.paused && !validTime(w.pausedAt))
    )
      return false
    checkArray(w.exercises, (e) => {
      checkArray(
        e.sets,
        (s) =>
          typeof s.done === 'boolean' &&
          [s.weight, s.reps].every(
            (v) => ['number', 'string'].includes(typeof v) && Number.isFinite(number(v)) && number(v) >= 0,
          ),
      )
      return exercise(e)
    })
    return true
  }
  checkArray(raw.workouts, (w) => workout(w) && validTime(w.duration))
  if (
    raw.active &&
    (!validKey(raw.active.id) || !workout(raw.active) || raw.workouts.some((w) => w.id === raw.active.id))
  )
    fail()
  if (raw.active?.rest && (!Number.isFinite(raw.active.rest.left) || !validTime(raw.active.rest.until)))
    fail()
  if (
    raw.settings &&
    (typeof raw.settings !== 'object' ||
      Array.isArray(raw.settings) ||
      Object.values(raw.settings).some((v) => v !== null && typeof v === 'object'))
  )
    fail()
  if (raw.settings?.registered && !validTime(raw.settings.registered)) fail()
}
function upgraded(raw = {}) {
  const workouts = raw.workouts || [],
    now = Date.now(),
    library = [],
    matched = new Set()
  const settings = {
    restDefault: 90,
    weeklyGoal: 4,
    userName: '',
    userAge: null,
    height: '',
    weight: '',
    goal: '',
    theme: 'dark',
    units: 'metric',
    sound: true,
    vibrate: true,
    autoRest: true,
    ...raw.settings,
  }
  settings.weeklyGoal = Math.max(1, Math.min(14, Math.round(Number(settings.weeklyGoal) || 4)))
  settings.userName = String(settings.userName || '')
  settings.restDefault = Math.max(1, Math.min(3600, Math.round(Number(settings.restDefault) || 90)))
  if (!settings.registered) {
    settings.registered = workouts.reduce((t, w) => Math.min(t, w.startTime), now)
    for (const entry of raw.library || [])
      if (validTime(entry.createdAt)) settings.registered = Math.min(settings.registered, entry.createdAt)
  }
  for (const x of raw.library || []) {
    const link = x.ref
      ? catalog.find((e) => e.ref === x.ref)
      : !x.custom && x.id.startsWith('ex_')
        ? catalog.find((e) => e.name === x.name && e.category === x.category && e.type === x.type)
        : null
    if (link && !matched.has(link.ref)) {
      matched.add(link.ref)
      library.push({ ...x, ...link, ref: link.ref, custom: false })
    } else
      library.push({
        gear: 'other',
        muscles: '',
        description: x.notes || '',
        targets: [],
        ...x,
        ref: null,
        custom: true,
      })
  }
  for (const ex of catalog) {
    if (matched.has(ex.ref)) continue
    let id = 'bc_' + ex.ref
    if (library.some((e) => e.id === id)) id = uid()
    library.push({ ...ex, id, favorite: false, createdAt: now, custom: false })
  }
  return { settings, workouts, library, active: raw.active || null }
}
async function loadStore() {
  await openStore()
  const [library, workouts, s, a] = await Promise.all(stores.map(readStore))
  const settings = s.find((e) => e.id === 'app')?.data || {}
  db = upgraded({ library, workouts, settings, active: a.find((e) => e.id === 'current')?.data })
  if (library.length !== db.library.length || !settings.registered)
    await writeStore({ library: db.library, settings: db.settings })
}
function exportData() {
  const blob = new Blob([JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), ...db })], {
    type: 'application/json',
  })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = 'bc-sport-' + new Date().toISOString().slice(0, 10) + '.json'
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 30000)
}
async function importData(file) {
  if (!file) return
  try {
    const raw = JSON.parse(await file.text())
    validateData(raw)
    const data = upgraded(raw)
    ask(
      'Восстановить копию?',
      `Тренировок в файле — ${raw.workouts.length}, упражнений — ${raw.library.length}. Текущие данные, включая активную тренировку, будут заменены.`,
      'Заменить',
      () => replaceData(data, 'Копия восстановлена'),
      true,
    )
  } catch {
    toast('Не удалось прочитать копию BC SPORT. Данные не изменены.')
  }
}
async function replaceData(data, message) {
  await writeStore(data)
  db = data
  filters = defaultFilters()
  selectedExercise = ''
  statsTab = 'summary'
  period = 'all'
  chartMetric = 'sessions'
  viewedMonth = new Date()
  volatile = false
  document.body.classList.remove('unsaved')
  go('profile')
  toast(message)
}
