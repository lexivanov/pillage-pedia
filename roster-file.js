const rosterHeader = 'Pillagepedia · Ростер v1';
const priestLine = 'По сценарию: 3 × Священник · ББ, импровизированное оружие · 0 зм';

function rosterText(s) {
  const a = assess(s);
  const lines = [
    rosterHeader,
    'Фракция: ' + armyNames[s.f],
    'Сценарий: ' + scenarios[s.scenario],
    'Сторона: ' + (s.scenario >= 2 ? sidesFor(s)[s.role] : '—'),
    `Бюджет: ${s.budget} зм`,
    ''
  ];
  for (const r of s.rows) {
    const name = units[r.u] + (r.f === s.f ? '' : ` [${armyNames[r.f]}]`);
    lines.push(`${r.qty} × ${name} | ${description(r) || '—'} | ${cost(r, a.handlers) * r.qty} зм`);
  }
  if (priests(s)) lines.push(priestLine);
  for(const line of missionExtras(s,a))lines.push('По сценарию: '+line);
  lines.push('', `Итого: ${a.total} зм`, '');
  return lines.join('\r\n');
}

function parseRoster(text) {
  const lines = text.trim().split(/\r\n?|\n/).map(line => line.trim()).filter(Boolean);
  let pos = 0;
  function requireField(ok, message) {
    if (!ok) throw new Error(message);
  }
  function field(key) {
    const prefix = key + ':';
    const line = lines[pos++];
    requireField(line?.startsWith(prefix), `Не найдено поле «${key}».`);
    return line.slice(prefix.length).trim();
  }
  const same = (a, b) => a.toLowerCase() === b.toLowerCase();
  const lookup = (dict, name) => Object.keys(dict).find(k => same(dict[k], name));
  requireField(lines[pos++] === rosterHeader, 'Выберите текстовый ростер, экспортированный из Pillagepedia.');
  const f = lookup(armyNames, field('Фракция'));
  requireField(f, 'Неизвестная фракция.');
  const scenario = scenarios.indexOf(field('Сценарий'));
  requireField(scenario >= 0, 'Неизвестный сценарий.');
  const side = field('Сторона');
  const role = scenario < 2 && side === '—' ? 0 : sidesFor({scenario}).indexOf(side);
  requireField(role >= 0 && (scenario >= 2 || side === '—'), 'Неверная сторона сценария.');
  requireField(scenario !== 3 || f === ['sax','vik'][role], 'Фракция не соответствует стороне сценария.');
  const budget = Number(field('Бюджет').match(/^(\d+)\s*зм$/)?.[1]);
  requireField(Number.isSafeInteger(budget) && budget > 0, 'Проверьте бюджет ростера.');
  const s = {f, scenario, role, budget, rows: []};
  requireField(factionOptions(s)[f], 'Эта фракция недоступна для выбранной стороны.');

  // Цены служат для чтения. После ручных правок рассчитываем их по базе правил.
  requireField(/^Итого:\s*\d+\s*зм$/.test(lines.pop()), 'Нет итоговой строки. Проверьте, что файл записан целиком.');
  if (priests(s) && lines.at(-1) === priestLine) lines.pop();
  // Дополнительные фигуры и предметы пересчитываются по составу отряда.
  if (scenarioBook[scenario]) while (lines.at(-1)?.startsWith('По сценарию: ')) lines.pop();
  for (const line of lines.slice(pos)) {
    const number = s.rows.length + 1;
    const check = (ok, reason) => requireField(ok, `Боец №${number}. ${reason}`);
    const parts = line.split('|').map(x => x.trim());
    const m = parts[0].match(/^(\d+)\s*[×xх]\s*([^\[\]]+?)(?:\s*\[([^\]]+)\])?$/i);
    check(m && parts.length === 3 && /^\d+\s*зм$/.test(parts[2]), 'Проверьте формат строки.');
    const qty = Number(m[1]);
    check(Number.isSafeInteger(qty) && qty > 0, 'Неверное количество.');
    const u = lookup(units, m[2].trim());
    const origin = m[3] ? lookup(armyNames, m[3].trim()) : f;
    check(origin && u && armyProfile(origin)[u], 'Нет такого профиля во фракции.');
    check(origin === f || (f === 'byz' && origin !== 'free' && !['chief','cart'].includes(u)), 'Недоступный наёмник.');
    const r = {f: origin, u, qty, gear: [], skills: []};
    const price = listPrices(s, origin, u);
    const items = parts[1] === '—' ? [] : parts[1].split(',').map(x => x.trim());
    let knife = false;
    for (const item of items) {
      const key = Object.keys(equipment).find(k => k in price && same(gearName(origin, k), item));
      if (key === 'knife') {
        check(!knife, 'Оружие повторяется.');
        knife = true;
      } else if (key) {
        check(!r.gear.includes(key), 'Снаряжение повторяется.');
        r.gear.push(key);
      } else {
        const i = talents.findIndex(t => same(t.name, item));
        check(u === 'chief' && availableTalents(origin).includes(i), 'Неизвестное или недоступное снаряжение либо талант.');
        r.skills.push(i);
      }
    }
    check(r.skills.length <= 2, 'Допустимо не более двух талантов.');
    check((mandatory[u] || []).every(k => r.gear.includes(k)), 'Отсутствует обязательное снаряжение.');
    const melee = r.gear.filter(k => meleeKeys.includes(k)).length;
    check(!knife || !melee, 'Указано лишнее импровизированное оружие.');
    check(melee <= 1 || mandatory[u] || specialBow(r), 'Несколько видов оружия ближнего боя.');
    check(r.gear.filter(k => rangedKeys.includes(k)).length <= 1, 'Несколько видов оружия дальнего боя.');
    check(!aboard(s) || !r.gear.includes('horse'), 'На борт нельзя взять коня.');
    s.rows.push(r);
  }
  const a = assess(s);
  requireField(Number.isSafeInteger(a.total), 'Слишком большая стоимость отряда.');
  // Бюджет в черновике можно понизить вручную, поэтому сохраняем и такие ростеры.
  const problems = assess({...s, budget: Math.max(s.budget, a.total)}).errors;
  requireField(!problems.length, problems[0]);
  return s;
}

function downloadRoster(s) {
  const file = new Blob(['\uFEFF', rosterText(s)], {type:'text/plain;charset=utf-8'});
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = `Pillagepedia — ${armyNames[s.f]} — ${s.budget} зм.txt`;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

async function importRoster(file) {
  if (!file) return;
  try {
    const incoming = parseRoster(await file.text());
    if (current() !== 'builder') return;
    const target = draftKey(incoming);
    const previous = state;
    const priorRows = storage.get(target, []);
    undo = () => {
      storage.set(target, priorRows);
      state = previous;
      origin = state.f;
    };
    state = incoming;
    origin = state.f;
    preview = true;
    renderBuilder();
    notify('Ростер импортирован');
  } catch (err) {
    notify('Импорт не выполнен. ' + err.message);
  }
}
