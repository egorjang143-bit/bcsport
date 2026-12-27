const imperial = () => db.settings.units === 'imperial'
const heightShown = () => (db.settings.height ? round(db.settings.height / (imperial() ? 2.54 : 1), 2) : '')
const heightUnit = () => (imperial() ? 'дюйм.' : 'см')
function editProfile() {
  const s = db.settings
  sheet(
    'Личные данные',
    `<form id="personal" class="stack">
 ${field('Имя', 'userName', s.userName, 'maxlength="55" autocomplete="given-name" placeholder="Как к вам обращаться?"')}
 ${field('Возраст', 'userAge', s.userAge, 'type="number" inputmode="numeric" min="1" max="125"')}
 <div class="two">
 ${field('Рост, ' + heightUnit(), 'height', heightShown(), 'inputmode="decimal" maxlength="7"')}
 ${field('Вес, ' + unit(), 'weight', s.weight ? viewWeight(s.weight) : '', 'inputmode="decimal" maxlength="7"')}</div>
 ${field('Цель тренировок', 'goal', s.goal, 'placeholder="Например, развить выносливость" maxlength="140"')}
 ${field('Тренировок в неделю', 'weeklyGoal', s.weeklyGoal, 'type="number" inputmode="numeric" min="1" max="14" required')}
 <button class="btn primary">Сохранить</button></form>`,
  )
}
function submitProfile(data) {
  const s = db.settings,
    h = number(data.height),
    w = number(data.weight)
  if (![w, h].every(Number.isFinite) || w < 0 || h < 0) return toast('Проверьте рост и вес')
  const usePrevious = (v, old, shown) => (v === shown ? old : null)
  Object.assign(s, {
    userName: data.userName.trim(),
    userAge: number(data.userAge) || null,
    goal: data.goal.trim(),
    weeklyGoal: number(data.weeklyGoal),
    weight: w ? (usePrevious(w, s.weight, viewWeight(s.weight)) ?? actualWeight(w)) : '',
    height: h ? (usePrevious(h, s.height, heightShown()) ?? round(h * (imperial() ? 2.54 : 1), 5)) : '',
  })
  saveSettings()
  closeSheet()
  render(false)
  toast('Профиль обновлён')
}
function settingsRow(sym, label, key, tail = '', style = '') {
  return `<button class="setting ${style}" ${act('setting', key)}>${icon(sym)}<span class="fill">${esc(label)}</span>${tail || icon('chevron-right')}</button>`
}
function profilePage() {
  const s = db.settings
  const toggle = (sym, name, key, on) =>
    settingsRow(
      sym,
      name,
      key,
      `<span aria-label="${on ? 'Включено' : 'Выключено'}" class="toggle ${on ? 'on' : ''}"></span>`,
    )
  return `${heading('Профиль')}
 <div class="dashboard profile-grid">
 <div class="panel stack bio">
 <div class="row"><div class="avatar">${s.userName ? esc(s.userName[0].toUpperCase()) : icon('user-round')}</div>
 <div class="fill"><h2>${esc(s.userName || 'Ваш профиль')}</h2><small>В BC SPORT с ${date(s.registered, true)}</small></div>
 ${ib('pencil', 'Изменить профиль', 'edit-profile', '', 'round')}</div>
 <div class="three">${[
   ['Возраст', s.userAge || '—'],
   ['Рост', s.height ? fmt(heightShown(), 2) + ' ' + heightUnit() : '—'],
   ['Вес', s.weight ? mass(s.weight) : '—'],
 ]
   .map(([label, value]) => `<div><small>${label}</small><h3>${esc(value)}</h3></div>`)
   .join('')}</div>
 <div><small>Цель тренировок</small><p class="objective">${esc(s.goal || 'Пока не указана')}</p></div>
 ${btn('edit-profile', 'Изменить данные', '', 'soft')}</div>
 <div class="panel"><h2>Настройки</h2>
 ${toggle('moon', 'Тёмная тема', 'theme', s.theme !== 'light')}
 ${settingsRow('ruler', 'Единицы измерения', 'units', `<small>${unit()} · ${heightUnit()}</small>`)}
 ${toggle('volume-2', 'Звук таймера', 'sound', s.sound)}
 ${toggle('vibration', 'Вибрация', 'vibrate', s.vibrate)}
 ${!navigator.vibrate ? '<small>Вибрация недоступна в этом браузере.</small>' : ''}
 ${toggle('timer', 'Автоотдых', 'autoRest', s.autoRest)}
 ${settingsRow('clock', 'Отдых между подходами', 'duration', `<small>${clock(s.restDefault * 1000)}</small>`)}</div>
 <div class="panel"><h2>Упражнения</h2>
 ${settingsRow('bookmark', 'Избранное', 'favorites')}${settingsRow('layout-grid', 'Мои упражнения', 'mine')}${settingsRow('plus', 'Создать упражнение', 'create')}
 </div>
 <div class="panel"><h2>Данные</h2>
 ${settingsRow('download', 'Экспорт JSON', 'export')}${settingsRow('upload', 'Импорт JSON', 'import')}<input hidden id="import-file" type="file" accept=".json,application/json">
 ${settingsRow('square-plus', 'Установка на iPhone', 'install')}
 ${settingsRow('trash-2', 'Сбросить данные', 'reset', null, 'danger')}
 <small>Данные хранятся только в этом браузере. Для переноса на другое устройство сохраните копию JSON.</small></div>
 </div>`
}
function setting(key) {
  const s = db.settings
  switch (key) {
    case 'favorites':
      return openLibrary({ mode: 'fav' })
    case 'mine':
      return openLibrary({ mode: 'mine' })
    case 'create':
      return editExercise()
    case 'export':
      return exportData()
    case 'import':
      return $('#import-file').click()
    case 'install':
      return sheet(
        'Установка на iPhone',
        `<ol class="steps"><li>Откройте приложение по HTTPS в Safari.</li><li>В меню «Поделиться» выберите «На экран Домой» и нажмите «Добавить».</li><li>Откройте BC SPORT с домашнего экрана с подключением к сети и дождитесь загрузки офлайн-копии.</li></ol><p>Если в установленном приложении нет прежних данных, экспортируйте JSON из Safari и импортируйте его в приложении.</p><div class="small" id="offline-state">${offlineMessage}</div>`,
      )
    case 'reset':
      return ask(
        'Сбросить данные?',
        'Будут удалены профиль, история, активная тренировка и свои упражнения. Сначала сохраните копию, если они вам нужны.',
        'Сбросить',
        () => replaceData(upgraded(), 'Данные сброшены'),
        true,
      )
    case 'duration':
      return sheet(
        'Отдых между подходами',
        `<form class="stack" id="rest-settings">${field('Секунды', 'seconds', s.restDefault, 'type="number" inputmode="numeric" required min="1" max="3600"')}<button class="btn primary">Сохранить</button></form>`,
      )
    case 'theme':
      s.theme = s.theme === 'light' ? 'dark' : 'light'
      break
    case 'units':
      s.units = imperial() ? 'metric' : 'imperial'
      break
    case 'vibrate':
    case 'sound':
    case 'autoRest':
      s[key] = !s[key]
      break
    default:
      return
  }
  saveSettings()
  render(false)
  if (key === 'vibrate' && s.vibrate) vibrate(50)
}
