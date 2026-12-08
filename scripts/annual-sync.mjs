// 「去年の今ごろ」の控え。いま新着に載っている催しを data/annual.json に写しておく。
// 新着の項目は終わると消えるので、来年の同じ時期に「去年あった催し」を調べ直す手がかりを残すため。
// 毎朝のランチャーが呼ぶ。`--history` を付けると git の履歴にある過去の feed.json も全部たどる（初回の種まき用）。
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'

const root = new URL('../', import.meta.url)
const out = new URL('data/annual.json', root)
const MAX_SPAN = 45 // これより長い会期は年中行事として追わない
const store = existsSync(out) ? JSON.parse(readFileSync(out, 'utf8')) : { meta: { updated: '' }, items: [] }
const byKey = new Map(store.items.map((x) => [x.key, x]))
// 年・回数だけが違う同じ催しを 1 件にまとめるための鍵（数字を落とした題名＋会場）
const keyOf = (it) => `${it.title.replace(/[0-9０-９]+/g, '').replace(/\s+/g, '')}|${it.place?.name ?? ''}`

let touched = 0
function take(feed) {
  for (const it of feed.items ?? []) {
    if (it.type !== 'event' || it.when?.open) continue
    if (!it.when?.from || !it.when?.to || !it.source?.url) continue
    if ((Date.parse(it.when.to) - Date.parse(it.when.from)) / 864e5 > MAX_SPAN) continue
    const key = keyOf(it)
    const prev = byKey.get(key)
    if (prev && prev.from >= it.when.from) continue
    byKey.set(key, { key, title: it.title, place: it.place.name, area: it.place.area, minutes: it.minutes ?? null, from: it.when.from, to: it.when.to, url: it.source.url })
    touched++
  }
}

if (process.argv.includes('--history')) {
  const shas = execFileSync('git', ['log', '--format=%H', '--', 'data/feed.json'], { cwd: root, encoding: 'utf8' }).trim().split('\n').reverse()
  for (const sha of shas) {
    try { take(JSON.parse(execFileSync('git', ['show', `${sha}:data/feed.json`], { cwd: root, encoding: 'utf8', maxBuffer: 64e6 }))) } catch { /* 壊れた版は飛ばす */ }
  }
}
take(JSON.parse(readFileSync(new URL('data/feed.json', root), 'utf8')))

if (touched > 0) {
  const items = [...byKey.values()].sort((a, b) => a.from.slice(5).localeCompare(b.from.slice(5)) || a.key.localeCompare(b.key))
  const today = new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10)
  writeFileSync(out, JSON.stringify({ meta: { updated: today }, items }, null, 2) + '\n')
}
console.log(`annual-sync: 控え ${byKey.size} 件（今回の更新 ${touched} 件）`)
