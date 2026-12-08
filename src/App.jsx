import { useEffect, useMemo, useState } from 'react'
import feedData from '../data/feed.json'
import staplesData from '../data/staples.json'
import {
  TYPE, CATEGORY, WD, md, mdw, ymd, parseYmd, addDays, daysBetween,
  seasonOf, minutesOf, wmo, groupFeed,
} from './lib.js'
import { setupFromHash, applySetup, feedbackReady, feedbackWho, voteOf, saveVote, flush } from './feedback.js'

const ICONS = {
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4" /></>,
  suncloud: <><circle cx="8" cy="9" r="3.2" /><path d="M8 3v1.5M3 9h1.5M4.5 5.5l1 1" /><path d="M10 19H7.5a3.5 3.5 0 0 1-.6-6.95A5 5 0 0 1 16.5 11 3.5 3.5 0 0 1 16 19h-6z" /></>,
  cloud: <path d="M7 17a4 4 0 1 1 1-7.9A5 5 0 0 1 17.5 11 3 3 0 0 1 17 17H7z" />,
  rain: <><path d="M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 17.5 9 3.5 3.5 0 0 1 17 16H7z" /><path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2" /></>,
  snow: <><path d="M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 17.5 9 3.5 3.5 0 0 1 17 16H7z" /><path d="M9 19h.01M13 19h.01M17 19h.01M11 21h.01M15 21h.01" /></>,
  list: <path d="M4 6h16M4 12h10M4 18h7" />,
  pin: <><path d="M12 21s-7-5.2-7-11a7 7 0 0 1 14 0c0 5.8-7 11-7 11z" /><circle cx="12" cy="10" r="2.5" /></>,
  ext: <path d="M14 5h5v5M19 5l-8 8M17 13v5a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V8a1 1 0 0 1 1-1h5" />,
  chev: <path d="M6 9l6 6 6-6" />,
  x: <path d="M6 6l12 12M18 6L6 18" />,
}
const Icon = ({ k, className = '' }) => (
  <svg className={`ic ${className}`} viewBox="0 0 24 24" aria-hidden="true">{ICONS[k]}</svg>
)

const SCOOP = { openday: '一般公開', local: '地元の催し', staple: '定番のお知らせ', wadai: '話題の新スポット', sora: '空と季節の暦' }

export default function App() {
  const feed = feedData, staples = staplesData
  const isStaplesUrl = () => location.hash === '#staples' || new URLSearchParams(location.search).get('tab') === 'staples'
  const [tab, setTab] = useState(() => (isStaplesUrl() ? 'staples' : 'feed'))
  const today = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d }, [])
  const season = seasonOf(today)

  useEffect(() => {
    document.documentElement.style.setProperty('--season', season.hex)
  }, [])
  const [fbSet, setFbSet] = useState(false)
  useEffect(() => { if (setupFromHash()) setFbSet(true); flush() }, [])
  useEffect(() => {
    const onHash = () => setTab(isStaplesUrl() ? 'staples' : 'feed')
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  const go = (t) => { location.hash = t === 'staples' ? '#staples' : ''; setTab(t); window.scrollTo({ top: 0 }) }

  return (
    <div className="app">
      {fbSet && <p className="fb-set" role="status">この端末からフィードバックを送れるようになりました</p>}
      {tab === 'feed'
        ? <Feed feed={feed} today={today} season={season} />
        : <Staples staples={staples} today={today} />}
      <nav className="tabbar" aria-label="ページ切替">
        <button className={tab === 'feed' ? 'on' : ''} onClick={() => go('feed')}><Icon k="list" />新着</button>
        <button className={tab === 'staples' ? 'on' : ''} onClick={() => go('staples')}><Icon k="pin" />定番</button>
      </nav>
    </div>
  )
}

/* ---------------- 新着 ---------------- */

const isFree = (it) => /^(入場|入館|観覧|参加|見学)?無料/.test(it.price || '')
// 一覧に出す短い日付。くわしい日時（when.text）は開いた先で見せる
function dateLabel(it, today) {
  const f = parseYmd(it.when.from), t = parseYmd(it.when.to)
  if (it.when.open) return f <= today ? '発売中' : `${md(f)}発売`
  if (ymd(f) === ymd(t)) return `${mdw(f)}だけ`
  if (f <= today) { const left = daysBetween(today, t); return left === 0 ? '今日まで' : left === 1 ? '明日まで' : `${mdw(t)}まで` }
  return `${mdw(f)}〜${mdw(t)}`
}
const colorOf = (it) => (it.type === 'event' ? 'var(--season)' : TYPE[it.type].hex)
const labelOf = (it) => (it.scoop ? SCOOP[it.scoop] : it.tags?.includes('やりたいこと') ? 'やりたいこと' : it.reacted ? '反応から' : it.usual ? 'いつもの街' : '')

function Feed({ feed, today, season }) {
  const [filter, setFilter] = useState('all')
  const [seg, setSeg] = useState('weekend')
  const [openItem, setOpenItem] = useState(null)
  const all = feed?.items ?? []
  const items = useMemo(() => all.filter((it) => filter === 'all' || it.type === filter), [all, filter])
  const g = useMemo(() => groupFeed(items, today), [items, today])
  // イチ押しはデータの pick: true（長い会期のものも含む）。今週末の先頭に大きく出す
  const picks = useMemo(() => items
    .filter((it) => it.pick && parseYmd(it.when.to) >= today && parseYmd(it.when.from) <= g.sun)
    .sort((a, b) => a.when.to.localeCompare(b.when.to)), [items, today, g])
  const SEGS = [
    ['weekend', '今週末', g.weekend], ['next', '来週末', g.nextWeekend], ['later', 'その先', g.later],
    ['ongoing', '開催中', g.ongoing], ['weekday', '平日に', g.weekdayOnly],
  ].filter(([k, , list]) => k !== 'weekday' || list.length > 0)
  const cur = SEGS.find(([k]) => k === seg) ?? SEGS[0]
  const list = cur[0] === 'weekend' ? cur[2].filter((it) => !picks.includes(it)) : cur[2]
  const HEAD = {
    weekend: [`${mdw(g.sat)}・${mdw(g.sun)} に行ける`, ''], next: [`${mdw(g.sat2)}・${mdw(g.sun2)} に行ける`, ''],
    later: [`${mdw(addDays(g.sun2, 1))} 以降に始まる`, ''], ongoing: ['会期の長いもの', '終わりの近い順'], weekday: ['週末より前に終わる', ''],
  }[cur[0]]
  const updated = feed?.meta?.updated ? new Date(feed.meta.updated) : null
  const newToday = all.filter((it) => it.foundAt === ymd(today)).length
  const staleHours = updated ? (Date.now() - updated.getTime()) / 36e5 : 0
  const nWeekend = groupFeed(all, today).weekend.length

  return (
    <main className="feed">
      <header className="top">
        <div className="brand"><i /> 旬レーダー</div>
        <div className="base">{updated && `${mdw(updated)} ${updated.getHours()}:${String(updated.getMinutes()).padStart(2, '0')} 更新 ・ `}橋本駅から</div>
      </header>
      <section className="wk">
        <h1>{nWeekend > 0 ? <>今週末は <b className="num">{nWeekend}</b> 件</> : '今週末の予定はまだありません'}</h1>
        {newToday > 0 && <p className="lede">今朝 <b className="num">{newToday}</b> 件を追加しました</p>}
        <Weather today={today} days={cur[0] === 'next' ? [g.sat2, g.sun2] : [g.sat, g.sun]} />
      </section>
      {staleHours > 36 && (
        <div className="stale">自動更新が止まっているかもしれません。最終更新は {md(updated)} です（ログ: scripts/daily-feed.log）。</div>
      )}

      <div className="seg" role="tablist" aria-label="時期で切り替える">
        {SEGS.map(([k, l, a]) => (
          <button key={k} role="tab" aria-selected={cur[0] === k} className={cur[0] === k ? 'on' : ''} onClick={() => setSeg(k)}>{l}{cur[0] !== k && <span className="num">{a.length}</span>}</button>
        ))}
      </div>
      <div className="types" aria-label="種類で絞る">
        {[['all', 'すべて'], ['event', '行く'], ['food', '食べる'], ['shop', '買う']].map(([k, l]) => (
          <button key={k} aria-pressed={filter === k} className={filter === k ? 'on' : ''} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>

      {cur[0] === 'weekend' && picks.length > 0 && (
        <div className={`rail ${picks.length === 1 ? 'one' : ''}`}>
          {picks.map((it) => <Big key={it.id} item={it} today={today} onOpen={setOpenItem} />)}
        </div>
      )}

      <section className="list">
        <div className="sec"><h2>{HEAD[0]}</h2><span>{HEAD[1] || (list.length > 0 ? `${list.length} 件` : '')}</span></div>
        {list.length === 0 && <p className="empty">{picks.length > 0 && cur[0] === 'weekend' ? 'ほかには、まだありません。' : 'この条件では、まだありません。'}</p>}
        {list.map((it, i) => <Row key={it.id} item={it} today={today} i={i} onOpen={setOpenItem} />)}
      </section>

      {feed?.meta?.reactions?.length > 0 && (
        <section className="rx">
          <div className="sec"><h2>反応で変えたこと</h2></div>
          <ul>
            {feed.meta.reactions.map((r, i) => <li key={i}><time className="num">{md(parseYmd(r.date))}</time><span>{r.text}</span></li>)}
          </ul>
          <p>「気になる」「いまいち」「行った」のボタンを受けて、調べ方や選び方を変えたときにここへ書きます。</p>
        </section>
      )}
      <footer className="foot">
        <p>載せているのは、公式ページなどで開催日・提供期間を確認できたものだけです。価格や時間は確認日時点のもので、変わることがあります。各項目の「公式を開く」で最新をご確認ください。</p>
        <p>天気は Open-Meteo の予報です。毎朝 7 時ごろに自動更新。{season.name}の色で表示しています。</p>
        <FeedbackSetup />
      </footer>
      {openItem && <Sheet item={openItem} onClose={() => setOpenItem(null)} />}
    </main>
  )
}

function Weather({ today, days }) {
  const [wx, setWx] = useState(null)
  useEffect(() => {
    const url = 'https://api.open-meteo.com/v1/forecast?latitude=35.5946&longitude=139.3450&daily=weather_code,temperature_2m_max,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=14'
    fetch(url).then((r) => r.json()).then((j) => {
      const map = {}
      j.daily.time.forEach((t, i) => { map[t] = { code: j.daily.weather_code[i], tmax: j.daily.temperature_2m_max[i], pop: j.daily.precipitation_probability_max[i] } })
      setWx(map)
    }).catch(() => setWx(null))
  }, [])
  if (!wx) return null
  const shown = days.filter((d) => d >= today && wx[ymd(d)])
  if (shown.length === 0) return null
  return (
    <div className="wx" aria-label="天気予報">
      {shown.map((d) => {
        const w = wx[ymd(d)]
        const { text, icon } = wmo(w.code)
        return (
          <span key={ymd(d)} title={text}>
            {ymd(d) === ymd(today) ? '今日' : `${md(d)}(${WD[d.getDay()]})`} <Icon k={icon} /> <b className="num">{Math.round(w.tmax)}°</b>
            {w.pop != null && <em className={w.pop >= 50 ? 'wet' : ''}>雨 {w.pop}%</em>}
          </span>
        )
      })}
      <small>予報</small>
    </div>
  )
}

function Photo({ item, className }) {
  const [broken, setBroken] = useState(false)
  if (item.image && !broken) return <img className={className} src={item.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
  const d = parseYmd(item.when.from)
  return (
    <div className={`${className} tile`} style={{ '--c': colorOf(item) }} aria-hidden="true">
      <span className="m num">{d.getMonth() + 1}月</span>
      <span className="d num">{d.getDate()}</span>
    </div>
  )
}

function Big({ item, today, onOpen }) {
  const mins = minutesOf(item)
  return (
    <button className="big" onClick={() => onOpen(item)}>
      <Photo item={item} className="ph" />
      <span className="sh" />
      <span className="tag">イチ押し</span>
      {mins && <span className="mins"><b className="num">{mins}</b>分</span>}
      <span className="tx">
        <span className="d">{dateLabel(item, today)}</span>
        <h3>{item.title}</h3>
        <span className="p">{item.place.area}{isFree(item) ? ' ・ 無料' : ''}</span>
      </span>
    </button>
  )
}

function Row({ item, today, i, onOpen }) {
  const mins = minutesOf(item)
  const label = labelOf(item)
  return (
    <article className="row" style={{ '--i': Math.min(i, 8) }}>
      <button className="row-main" onClick={() => onOpen(item)}>
        <Photo item={item} className="th" />
        <div className="body">
          <div className="d" style={{ color: colorOf(item) }}>{item.foundAt === ymd(today) && <i className="new">新着</i>}{dateLabel(item, today)}</div>
          <h4>{item.title}</h4>
          <div className="m2"><b>{item.place.area}</b>{label ? ` ・ ${label}` : ''}{isFree(item) ? ' ・ 無料' : ''}</div>
        </div>
        <div className="rm">{mins ? <><b className="num">{mins}</b><span>分</span></> : null}</div>
      </button>
    </article>
  )
}

// 項目を押すと下から出るシート。くわしい日時・説明・行き方・料金・出典はここにまとめる
function Sheet({ item, onClose }) {
  const mins = minutesOf(item)
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = prev }
  }, [onClose])
  return (
    <div className="dim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={item.title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-ph">
          <Photo item={item} className="ph" />
          {mins && <span className="mins"><b className="num">{mins}</b>分</span>}
          <button className="close" onClick={onClose} aria-label="閉じる"><Icon k="x" /></button>
        </div>
        <div className="in">
          <div className="d" style={{ color: colorOf(item) }}>{TYPE[item.type].label} ・ {item.when.text}</div>
          <h3>{item.title}</h3>
          <p className="sum">{item.summary}</p>
          <p className="why">{item.why}</p>
          <dl className="facts">
            <div><dt>場所</dt><dd>{item.place.name}{item.place.station ? `（${item.place.station}）` : ''}</dd></div>
            <div><dt>{item.when.open ? '買える店' : item.scoop === 'sora' ? '見かた' : '行き方'}</dt><dd>{item.access}</dd></div>
            {item.price && <div><dt>料金</dt><dd>{item.price}</dd></div>}
            {item.caveats && <div><dt>注意</dt><dd>{item.caveats}</dd></div>}
          </dl>
          <a className="cta" href={item.source.url} target="_blank" rel="noopener noreferrer">公式を開く <Icon k="ext" /></a>
          <p className="srcn">{item.source.checkedAt.slice(5).replace('-', '/')} に確認 ・ {item.source.name}</p>
          {feedbackReady() && <Feedback item={item} />}
        </div>
      </div>
    </div>
  )
}

function FeedbackSetup() {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  const ready = feedbackReady()
  const save = () => {
    if (applySetup(text)) { setMsg('設定しました。項目を開くとボタンが出ます'); setText(''); flush() }
    else setMsg('リンクを読み取れませんでした。全体をコピーして貼り付けてください')
  }
  return (
    <div className="fb-setup">
      <button className="fb-toggle" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        フィードバックの設定{ready ? `（設定済み${feedbackWho() ? `・${feedbackWho()}` : ''}）` : ''}
      </button>
      {open && (
        <div className="fb-form">
          <label htmlFor="fb-link">受け取った設定リンクを貼り付けてください</label>
          <div><input id="fb-link" value={text} onChange={(e) => setText(e.target.value)} placeholder="https://…#fb=…" autoCapitalize="off" autoCorrect="off" spellCheck={false} /><button onClick={save}>保存</button></div>
          {msg && <p role="status">{msg}</p>}
        </div>
      )}
    </div>
  )
}

const REASONS = ['遠い', '興味がない', 'もう知っている', '高い']

function Feedback({ item }) {
  const [v, setV] = useState(() => voteOf(item.id))
  const set = (next) => { setV(next); saveVote(item, next) }
  const rate = (r) => set({ ...v, rate: v.rate === r ? null : r, reason: null })
  return (
    <div className="fb">
      <div className="fb-row">
        <button className={v.rate === 'like' ? 'on' : ''} aria-pressed={v.rate === 'like'} onClick={() => rate('like')}>気になる</button>
        <button className={v.rate === 'meh' ? 'on' : ''} aria-pressed={v.rate === 'meh'} onClick={() => rate('meh')}>いまいち</button>
        <button className={v.went ? 'on' : ''} aria-pressed={v.went} onClick={() => set({ ...v, went: !v.went })}>行った</button>
      </div>
      {v.rate === 'meh' && (
        <div className="fb-row why-not">
          <span>理由（選ばなくても送れます）</span>
          {REASONS.map((r) => (
            <button key={r} className={v.reason === r ? 'on' : ''} aria-pressed={v.reason === r} onClick={() => set({ ...v, reason: v.reason === r ? null : r })}>{r}</button>
          ))}
        </div>
      )}
    </div>
  )
}

/* ---------------- 定番 ---------------- */

function Staples({ staples, today }) {
  const [cat, setCat] = useState('all')
  const [q, setQ] = useState('')
  const items = useMemo(() => {
    let a = staples?.items ?? []
    if (cat !== 'all') a = a.filter((s) => s.category === cat)
    if (q.trim()) a = a.filter((s) => (s.name + s.area + s.summary + (s.best || '')).includes(q.trim()))
    return [...a].sort((x, y) => (minutesOf(x) ?? 999) - (minutesOf(y) ?? 999))
  }, [staples, cat, q])
  const cats = useMemo(() => {
    const c = {}
    for (const s of staples?.items ?? []) c[s.category] = (c[s.category] || 0) + 1
    return Object.entries(c).sort((a, b) => b[1] - a[1])
  }, [staples])
  const month = today.getMonth() + 1
  const seasonal = (staples?.items ?? []).filter((s) => s.best && s.best.includes(`${month}月`))

  return (
    <main className="staples">
      <header className="top">
        <div className="brand"><i /> 旬レーダー</div>
        <div className="base">定番 · いつでも行けるところ</div>
      </header>
      <section className="today">
        <div className="date num">{staples ? staples.items.length : '—'}<small>件</small></div>
        <div className="lede">これまでに提案して、いつでも行ける場所。<br />橋本から近い順。</div>
      </section>
      <div className="search"><input type="search" placeholder="名前・エリアで探す" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <div className="chips" aria-label="種類で絞る">
        <button className={`chip ${cat === 'all' ? 'on' : ''}`} onClick={() => setCat('all')}>すべて</button>
        {cats.map(([k, n]) => <button key={k} className={`chip ${cat === k ? 'on' : ''}`} onClick={() => setCat(k)}>{CATEGORY[k]} <span className="num cnt-in">{n}</span></button>)}
      </div>
      {seasonal.length > 0 && cat === 'all' && !q && (
        <section className="group">
          <div className="day"><b>{month}月が見ごろ</b><span>定番のうち、いまの季節に</span></div>
          {seasonal.map((s, i) => <StapleRow key={s.id} s={s} i={i} />)}
        </section>
      )}
      <section className="group">
        <div className="day"><b>{cat === 'all' ? 'すべて' : CATEGORY[cat]}</b><span>橋本から近い順</span><span className="cnt num">{items.length}</span></div>
        {items.length === 0 && <p className="empty">見つかりませんでした。</p>}
        {items.map((s, i) => <StapleRow key={s.id} s={s} i={i} />)}
      </section>
      <footer className="foot"><p>過去の提案やフィードから「期限のないもの」を蓄積しています。営業状況は変わることがあるので、行く前に公式をご確認ください。</p></footer>
    </main>
  )
}

function StapleRow({ s, i }) {
  const [open, setOpen] = useState(false)
  const mins = minutesOf(s)
  return (
    <article className={`row ${open ? 'open' : ''}`} style={{ '--i': i }}>
      <button className="row-main" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        <div className="left">
          {mins ? <><span className="n num">{mins}</span><span className="u">分</span></> : <span className="n num">—</span>}
          <span className="dt">{s.area}</span>
        </div>
        <div className="body">
          <div className="eyebrow mute">{CATEGORY[s.category]}{s.best ? ` · ${s.best}` : ''}</div>
          <h4>{s.name}</h4>
          <div className="sum">{s.summary}</div>
        </div>
        <Icon k="chev" className="chev" />
      </button>
      {open && (
        <div className="detail">
          <dl>
            <dt>行き方</dt><dd>{s.access}</dd>
            {s.station && <><dt>最寄り</dt><dd>{s.station}</dd></>}
            {s.note && <><dt>メモ</dt><dd>{s.note}</dd></>}
          </dl>
          <div className="src">
            <span>初出 {s.firstSeen.slice(0, 7).replace('-', '/')} · 確認 {s.checkedAt.slice(5).replace('-', '/')}</span>
            {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer">公式を開く <Icon k="ext" /></a> : <span>公式URLなし</span>}
          </div>
        </div>
      )}
    </article>
  )
}
