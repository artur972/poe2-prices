// Раз в час: один запрос к poe2scout.com, из ответа остаются только названия и цены. Личных данных здесь нет.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const LEAGUE = 'Conquerors of Wraeclast'; // в новой лиге поменять здесь и в программе (prices.mjs)
const out = process.argv[2] ?? 'out', here = import.meta.dirname, put = (f, x) => writeFileSync(path.join(out, f), JSON.stringify(x));

async function ask() {
  for (let i = 0; ; i++) try {
    const r = await fetch(`https://api.poe2scout.com/poe2/Leagues/${encodeURIComponent(LEAGUE)}/Items`, { headers: { 'user-agent': 'poe2-helper-prices' }, signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw Object.assign(new Error(`ответ ${r.status}`), { refused: r.status < 500 });
    return await r.json();
  } catch (e) { if (e.refused || i === 2) throw e; await new Promise(r => setTimeout(r, 10000)); }
}
const list = (await ask()).filter(x => x.CurrentPrice > 0).map(({ Name, Type, Text, CurrentPrice }) => Name ? { Name, Type, CurrentPrice: +CurrentPrice.toFixed(2) } : { Text, CurrentPrice: +CurrentPrice.toFixed(2) });
if (list.filter(x => x.Name).length < 100 || !list.some(x => x.Text === 'Divine Orb')) throw new Error('список неполный, прежний остаётся');
mkdirSync(out, { recursive: true });
put('prices.json', { вид: 'цены PoE2 помощника', время: new Date().toISOString(), лига: LEAGUE, источник: 'https://poe2scout.com', список: list });
const update = path.join(here, 'update.json');
if (existsSync(update)) { const text = readFileSync(update, 'utf8'); writeFileSync(path.join(out, 'update.json'), text); put('number.json', { номер: JSON.parse(JSON.parse(text).пакет).номер }); }
console.log(`Цен: ${list.length}`);
