// 作り直しの見本（mock-c: 明るい写真カード／mock-d: 暗い没入カード）を、実データから静的 HTML にする
import { readFileSync, writeFileSync } from 'node:fs'
const root = new URL('../../', import.meta.url)
const feed = JSON.parse(readFileSync(new URL('data/feed.json', root), 'utf8'))

const shared = `
const TODAY = new Date(2026, 11, 8)
const WD = ['日','月','火','水','木','金','土']
const P = (s) => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d) }
const md = (d) => (d.getMonth()+1) + '/' + d.getDate()
const mdw = (d) => md(d) + '(' + WD[d.getDay()] + ')'
const SAT = new Date(2026, 11, 12), SUN = new Date(2026, 11, 13)
const TYPE = { event: '行く', food: '食べる', shop: '買う' }
const SCOOP = { openday: '一般公開', local: '地元の催し', staple: '定番のお知らせ', wadai: '話題の新スポット', sora: '空と季節の暦' }
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
function dateLabel(it) {
  const f = P(it.when.from), t = P(it.when.to)
  if (it.when.open) return f <= TODAY ? '発売中' : md(f) + '発売'
  if (+f === +t) return mdw(f) + 'だけ'
  if (f <= TODAY) return mdw(t) + 'まで'
  return mdw(f) + '〜' + mdw(t)
}
const free = (it) => /^(入場|観覧|参加|見学)?無料/.test(it.price || '')
const all = FEED.items.filter((it) => P(it.when.to) >= TODAY)
const weekend = all.filter((it) => !it.when.ongoing && P(it.when.from) <= SUN && P(it.when.to) >= SAT)
  .sort((a, b) => (b.pick - a.pick) || a.when.to.localeCompare(b.when.to))
const picks = all.filter((it) => it.pick && P(it.when.from) <= SUN).sort((a, b) => a.when.to.localeCompare(b.when.to))
const rest = weekend.filter((it) => !it.pick)
const label = (it) => it.scoop ? SCOOP[it.scoop] : it.usual ? 'いつもの街' : ''
`

const page = (title, css, body, js) => `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title>
<link href="https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@500;700;900&family=Barlow+Condensed:wght@500;600;700&display=swap" rel="stylesheet">
<style>*{box-sizing:border-box;margin:0;padding:0}button{font:inherit;color:inherit;background:none;border:0}
body{font-family:"Zen Kaku Gothic New","Hiragino Sans",Meiryo,sans-serif;letter-spacing:.02em;-webkit-font-smoothing:antialiased;overflow-wrap:anywhere}
.num{font-family:"Barlow Condensed",sans-serif;letter-spacing:0;font-variant-numeric:tabular-nums}
h3,h4{word-break:auto-phrase}
${css}</style></head><body>${body}
<script>const FEED=${JSON.stringify({ items: feed.items })};${shared}${js}</script></body></html>`

/* ---------- C: 明るい写真カード（Eventbrite 2025 の大写真カード × Luma 2025 の日付見出し） ---------- */
const cssC = `
:root{--ink:#111;--mute:#6b6b6b;--line:#ececea;--soft:#f4f4f2;--season:#2B4C8C}
body{background:#fff;color:var(--ink);max-width:430px;margin:0 auto;padding-bottom:100px}
.top{display:flex;justify-content:space-between;align-items:center;padding:14px 16px 0}
.brand{font-weight:900;font-size:15px;display:flex;gap:7px;align-items:center}.brand i{width:9px;height:9px;border-radius:50%;background:var(--season)}
.upd{font-size:11px;color:var(--mute)}
.wk{padding:14px 16px 0}.wk h1{font-size:26px;font-weight:900;line-height:1.25}.wk h1 span{color:var(--season)}
.wx{display:flex;gap:14px;margin-top:6px;font-size:12.5px;color:#333;font-weight:700}.wx b{font-size:15px}.wx small{font-weight:500;color:var(--mute);margin-left:8px}
.seg{display:flex;gap:6px;padding:14px 16px 4px;overflow:auto}.seg button{flex:none;padding:8px 14px;border-radius:999px;font-size:13px;font-weight:700;background:var(--soft)}
.seg button.on{background:var(--ink);color:#fff}.seg button .num{opacity:.6;margin-left:4px;font-size:13px}
.rail{display:flex;gap:10px;overflow:auto;padding:10px 16px 4px;scroll-snap-type:x mandatory}
.big{flex:none;width:82%;scroll-snap-align:start;border-radius:20px;overflow:hidden;position:relative;aspect-ratio:4/5;background:#1a2440;color:#fff}
.big img{width:100%;height:100%;object-fit:cover;display:block}
.big .sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.0) 40%,rgba(0,0,0,.82))}
.big .tag{position:absolute;left:12px;top:12px;background:#fff;color:var(--ink);font-size:11px;font-weight:900;padding:4px 10px;border-radius:999px;letter-spacing:.06em}
.mins{position:absolute;right:12px;top:10px;text-align:right;line-height:1;text-shadow:0 1px 8px rgba(0,0,0,.5)}.mins b{font-size:40px;font-weight:700}.mins span{font-size:11px;font-weight:700;margin-left:2px}
.big .tx{position:absolute;left:14px;right:14px;bottom:14px}
.big .d{font-size:12.5px;font-weight:700;color:#ffd9a8}
.big h3{font-size:19px;font-weight:900;line-height:1.35;margin-top:3px;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.big p{font-size:12px;opacity:.9;margin-top:4px}
.sec{display:flex;justify-content:space-between;align-items:baseline;padding:20px 16px 4px}.sec h2{font-size:15px;font-weight:900}.sec span{font-size:11.5px;color:var(--mute)}
.row{display:grid;grid-template-columns:92px 1fr auto;gap:12px;padding:12px 16px;align-items:center}
.row+.row{border-top:1px solid var(--line)}
.th{width:92px;height:92px;border-radius:16px;object-fit:cover;background:var(--soft);display:block}
.tile{display:flex;flex-direction:column;justify-content:center;align-items:center;color:#fff;line-height:1}
.tile .m{font-size:13px;font-weight:600;opacity:.85}.tile .dd{font-size:38px;font-weight:700}
.row .d{font-size:12px;font-weight:700;color:var(--season)}
.row h4{font-size:15px;font-weight:700;line-height:1.4;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.row .m2{font-size:12px;color:var(--mute);margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.row .m2 b{color:var(--ink);font-weight:700}
.rm{text-align:center;line-height:1;min-width:38px}.rm b{font-size:28px;font-weight:700;display:block}.rm span{font-size:10px;color:var(--mute);font-weight:700}
.tabbar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;width:min(calc(100% - 32px),400px);height:56px;border-radius:28px;background:rgba(255,255,255,.78);backdrop-filter:blur(16px);border:1px solid rgba(0,0,0,.08);box-shadow:0 10px 30px rgba(0,0,0,.14);display:flex;justify-content:space-around;align-items:center;font-size:12px;font-weight:700;color:var(--mute)}
.tabbar b{color:var(--ink)}
/* 詳細シート */
.dim{position:fixed;inset:0;background:rgba(0,0,0,.45)}
.sheet{position:fixed;left:50%;transform:translateX(-50%);bottom:0;width:min(100%,430px);height:86%;background:#fff;border-radius:24px 24px 0 0;overflow:hidden}
.sheet .ph{height:220px;position:relative;background:#1a2440}.sheet .ph img{width:100%;height:100%;object-fit:cover}
.sheet .grab{position:absolute;top:8px;left:50%;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:rgba(255,255,255,.8)}
.sheet .in{padding:16px 18px}
.sheet .d{font-size:13px;font-weight:700;color:var(--season)}
.sheet h3{font-size:20px;font-weight:900;line-height:1.4;margin-top:4px}
.sheet .sum{font-size:13.5px;line-height:1.8;color:#333;margin-top:8px}
.facts{margin-top:12px;border-top:1px solid var(--line)}
.fact{display:grid;grid-template-columns:56px 1fr;gap:10px;padding:10px 0;border-bottom:1px solid var(--line);font-size:13px;line-height:1.7}
.fact dt{font-size:11.5px;font-weight:700;color:var(--mute);padding-top:2px}
.cta{display:flex;gap:8px;margin-top:14px}.cta a{flex:1;text-align:center;padding:12px;border-radius:14px;background:var(--ink);color:#fff;font-weight:700;font-size:14px;text-decoration:none}
.cta button{padding:12px 16px;border-radius:14px;background:var(--soft);font-weight:700;font-size:13px}
.srcn{font-size:11px;color:var(--mute);margin-top:8px}
`
const jsC = `
const tileOf = (it) => { const d = P(it.when.from); const c = { event: '#2B4C8C', food: '#B07A12', shop: '#2E6B8A' }[it.type]
  return '<div class="th tile" style="background:linear-gradient(160deg,' + c + ',#101a33)"><span class="m num">' + (d.getMonth()+1) + '月</span><span class="dd num">' + d.getDate() + '</span></div>' }
const big = (it) => '<article class="big">' + (it.image ? '<img src="' + esc(it.image) + '" referrerpolicy="no-referrer">' : '') + '<div class="sh"></div><span class="tag">イチ押し</span>'
  + (it.minutes ? '<div class="mins"><b class="num">' + it.minutes + '</b><span>分</span></div>' : '')
  + '<div class="tx"><div class="d">' + dateLabel(it) + '</div><h3>' + esc(it.title) + '</h3><p>' + esc(it.place.area) + (free(it) ? ' ・ 無料' : '') + '</p></div></article>'
const row = (it) => '<article class="row">' + (it.image ? '<img class="th" src="' + esc(it.image) + '" referrerpolicy="no-referrer">' : tileOf(it))
  + '<div><div class="d">' + dateLabel(it) + '</div><h4>' + esc(it.title) + '</h4><div class="m2"><b>' + esc(it.place.area) + '</b>' + (label(it) ? ' ・ ' + label(it) : '') + (free(it) ? ' ・ 無料' : '') + '</div></div>'
  + '<div class="rm">' + (it.minutes ? '<b class="num">' + it.minutes + '</b><span>分</span>' : '') + '</div></article>'
document.getElementById('n').textContent = weekend.length
document.getElementById('rail').innerHTML = picks.map(big).join('')
document.getElementById('list').innerHTML = rest.slice(0, 7).map(row).join('')
document.getElementById('cnt').textContent = 'ほか ' + rest.length + ' 件'
if (location.hash === '#detail') {
  const it = rest.find((x) => x.image && x.minutes) || rest[0]
  document.body.insertAdjacentHTML('beforeend', '<div class="dim"></div><div class="sheet"><div class="ph">' + (it.image ? '<img src="' + esc(it.image) + '" referrerpolicy="no-referrer">' : '') + '<i class="grab"></i>'
   + (it.minutes ? '<div class="mins" style="color:#fff"><b class="num">' + it.minutes + '</b><span>分</span></div>' : '') + '</div><div class="in"><div class="d">' + esc(it.when.text) + '</div><h3>' + esc(it.title) + '</h3><p class="sum">' + esc(it.summary) + '</p>'
   + '<dl class="facts"><div class="fact"><dt>場所</dt><dd>' + esc(it.place.name) + '</dd></div><div class="fact"><dt>行き方</dt><dd>' + esc(it.access) + '</dd></div><div class="fact"><dt>料金</dt><dd>' + esc(it.price || '公式でご確認ください') + '</dd></div>' + (it.caveats ? '<div class="fact"><dt>注意</dt><dd>' + esc(it.caveats) + '</dd></div>' : '') + '</dl>'
   + '<div class="cta"><a>公式を開く</a><button>気になる</button><button>いまいち</button></div><p class="srcn">' + esc(it.source.checkedAt.slice(5).replace('-', '/')) + ' に確認 ・ ' + esc(it.source.name) + '</p></div></div>')
}
`
const bodyC = `
<header class="top"><div class="brand"><i></i>旬レーダー</div><div class="upd">12/8(火) 7:00 更新 ・ 橋本駅から</div></header>
<section class="wk"><h1>今週末は <span class="num" id="n"></span> 件</h1>
<div class="wx"><span>土 <b class="num">12°</b> 雨 47%</span><span>日 <b class="num">11°</b> 雨 35%</span><small>予報</small></div></section>
<div class="seg"><button class="on">今週末</button><button>来週末<span class="num">3</span></button><button>その先<span class="num">6</span></button><button>開催中<span class="num">37</span></button><button>平日に<span class="num">1</span></button></div>
<div class="rail" id="rail"></div>
<div class="sec"><h2>12/12(土)・13(日) に行ける</h2><span id="cnt"></span></div>
<div id="list"></div>
<nav class="tabbar"><b>新着</b><span>定番</span></nav>`

/* ---------- D: 暗い没入カード（Apple Invites 2025 の写真から色をとる全面カード × Posh 2025 のポスター 2 列） ---------- */
const cssD = `
:root{--bg:#0b0d14;--ink:#f4f2ee;--mute:#9a9cab;--go:#ff7a3d;--eat:#ffd23f;--buy:#4fd1ff;--glass:rgba(255,255,255,.1)}
body{background:radial-gradient(120% 60% at 50% 0%,#1c2450 0%,var(--bg) 60%) fixed,var(--bg);color:var(--ink);max-width:430px;margin:0 auto;padding-bottom:100px}
.top{display:flex;justify-content:space-between;align-items:center;padding:14px 16px 0}
.brand{font-weight:900;font-size:15px}.upd{font-size:11px;color:var(--mute)}
.wk{padding:12px 16px 0;display:flex;justify-content:space-between;align-items:flex-end}
.wk h1{font-size:15px;font-weight:700;color:var(--mute);line-height:1.2}.wk h1 b{display:block;font-size:44px;color:var(--ink);font-weight:700;line-height:1}
.wx{display:flex;gap:6px}.wx div{background:var(--glass);border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:7px 10px;font-size:11px;font-weight:700;line-height:1.3;text-align:center;backdrop-filter:blur(10px)}.wx b{display:block;font-size:20px}
.rail{display:flex;gap:12px;overflow:auto;padding:14px 16px 6px;scroll-snap-type:x mandatory}
.big{flex:none;width:86%;scroll-snap-align:start;border-radius:28px;overflow:hidden;position:relative;aspect-ratio:3/4;background:#151a30;box-shadow:0 20px 50px rgba(0,0,0,.5)}
.big img{width:100%;height:100%;object-fit:cover;display:block}
.big .gl{position:absolute;left:10px;right:10px;bottom:10px;border-radius:20px;padding:12px 14px;background:rgba(20,22,34,.55);backdrop-filter:blur(18px) saturate(1.5);border:1px solid rgba(255,255,255,.16)}
.big .d{font-size:12px;font-weight:700;color:var(--eat)}
.big h3{font-size:18px;font-weight:900;line-height:1.35;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.big p{font-size:12px;color:#d6d7e0;margin-top:3px}
.pill{position:absolute;top:12px;left:12px;font-size:11px;font-weight:900;letter-spacing:.06em;padding:5px 11px;border-radius:999px;background:var(--go);color:#111}
.mn{position:absolute;top:10px;right:12px;background:rgba(20,22,34,.55);backdrop-filter:blur(14px);border:1px solid rgba(255,255,255,.16);border-radius:14px;padding:6px 10px 4px;line-height:1;text-align:center}.mn b{font-size:26px;font-weight:700;display:block}.mn span{font-size:9.5px;font-weight:700}
.seg{display:flex;gap:6px;padding:12px 16px 2px;overflow:auto}.seg button{flex:none;padding:8px 14px;border-radius:999px;font-size:13px;font-weight:700;background:var(--glass);border:1px solid rgba(255,255,255,.1)}
.seg button.on{background:var(--ink);color:#111}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px 12px;padding:14px 16px 0}
.po .ph{position:relative;aspect-ratio:3/4;border-radius:18px;overflow:hidden;background:#151a30}
.po img{width:100%;height:100%;object-fit:cover;display:block}
.po .ty{position:absolute;inset:0;overflow:hidden;display:flex;flex-direction:column;justify-content:space-between;padding:12px;color:#111}
.po .ty .dd{font-size:74px;font-weight:700;line-height:.85}.po .ty .mm{font-size:16px;font-weight:700}
.po .ty em{font-style:normal;font-size:15px;font-weight:900;line-height:1.3;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.po{min-width:0}
.po .mn{top:8px;right:8px;padding:5px 8px 3px}.po .mn b{font-size:20px}
.po .d{font-size:11.5px;font-weight:700;margin-top:7px}
.po h4{font-size:13.5px;font-weight:700;line-height:1.4;margin-top:1px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.po .m2{font-size:11.5px;color:var(--mute);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tabbar{position:fixed;left:50%;transform:translateX(-50%);bottom:14px;width:min(calc(100% - 32px),400px);height:56px;border-radius:28px;background:rgba(30,33,50,.6);backdrop-filter:blur(18px) saturate(1.5);border:1px solid rgba(255,255,255,.14);display:flex;justify-content:space-around;align-items:center;font-size:12px;font-weight:700;color:var(--mute)}
.tabbar b{color:var(--ink)}
.dim{position:fixed;inset:0;background:rgba(0,0,0,.5)}
.full{position:fixed;left:50%;transform:translateX(-50%);top:0;bottom:0;width:min(100%,430px);overflow:hidden;background:#0b0d14}
.full .bgi{position:absolute;inset:-40px;background-size:cover;background-position:center;filter:blur(40px) saturate(1.4) brightness(.55)}
.full .c{position:relative;padding:16px}
.full .ph{border-radius:24px;overflow:hidden;aspect-ratio:4/3;background:#151a30}.full .ph img{width:100%;height:100%;object-fit:cover}
.full h3{font-size:22px;font-weight:900;line-height:1.4;margin-top:14px;text-align:center}
.full .d{text-align:center;font-size:13px;font-weight:700;color:var(--eat);margin-top:6px}
.full .act{display:flex;gap:8px;margin-top:14px}.full .act button{flex:1;padding:11px 0;border-radius:16px;background:var(--glass);border:1px solid rgba(255,255,255,.14);font-size:13px;font-weight:700;text-align:center}
.full .act button.on{background:var(--ink);color:#111}
.box{margin-top:12px;border-radius:20px;background:rgba(20,22,34,.5);backdrop-filter:blur(18px);border:1px solid rgba(255,255,255,.12);padding:14px;font-size:13px;line-height:1.8}
.box dt{font-size:11px;font-weight:700;color:var(--mute);margin-top:8px}.box dt:first-child{margin-top:0}
`
const jsD = `
const C = { event: 'var(--go)', food: 'var(--eat)', shop: 'var(--buy)' }
const mn = (it) => it.minutes ? '<div class="mn"><b class="num">' + it.minutes + '</b><span>分</span></div>' : ''
const big = (it) => '<article class="big">' + (it.image ? '<img src="' + esc(it.image) + '" referrerpolicy="no-referrer">' : '') + '<span class="pill">イチ押し</span>' + mn(it)
  + '<div class="gl"><div class="d">' + dateLabel(it) + '</div><h3>' + esc(it.title) + '</h3><p>' + esc(it.place.area) + (free(it) ? ' ・ 無料' : '') + '</p></div></article>'
const po = (it) => { const d = P(it.when.from)
  return '<article class="po"><div class="ph"' + (it.image ? '' : ' style="background:' + C[it.type] + '"') + '>' + (it.image ? '<img src="' + esc(it.image) + '" referrerpolicy="no-referrer">'
  : '<div class="ty"><div><span class="mm num">' + (d.getMonth()+1) + '月</span><div class="dd num">' + d.getDate() + '</div></div><em>' + esc(it.title) + '</em></div>') + mn(it) + '</div>'
  + '<div class="d" style="color:' + C[it.type] + '">' + dateLabel(it) + '</div><h4>' + esc(it.title) + '</h4><div class="m2">' + esc(it.place.area) + (label(it) ? ' ・ ' + label(it) : '') + (free(it) ? ' ・ 無料' : '') + '</div></article>' }
document.getElementById('n').textContent = weekend.length
document.getElementById('rail').innerHTML = picks.map(big).join('')
document.getElementById('grid').innerHTML = rest.slice(0, 6).map(po).join('')
if (location.hash === '#detail') {
  const it = rest.find((x) => x.image && x.minutes) || rest[0]
  document.body.insertAdjacentHTML('beforeend', '<div class="full"><div class="bgi" style="background-image:url(' + esc(it.image) + ')"></div><div class="c"><div class="ph"><img src="' + esc(it.image) + '" referrerpolicy="no-referrer"></div>'
   + '<h3>' + esc(it.title) + '</h3><div class="d">' + esc(it.when.text) + '</div>'
   + '<div class="act"><button class="on">気になる</button><button>いまいち</button><button>行った</button></div>'
   + '<div class="box">' + esc(it.summary) + '</div>'
   + '<dl class="box"><dt>場所</dt><dd>' + esc(it.place.name) + '</dd><dt>行き方（橋本から ' + it.minutes + ' 分）</dt><dd>' + esc(it.access) + '</dd><dt>料金</dt><dd>' + esc(it.price || '公式でご確認ください') + '</dd></dl></div></div>')
}
`
const bodyD = `
<header class="top"><div class="brand">旬レーダー</div><div class="upd">12/8(火) 7:00 更新 ・ 橋本駅から</div></header>
<section class="wk"><h1>今週末に行ける<b class="num"><span id="n"></span> 件</b></h1>
<div class="wx"><div>土<b class="num">12°</b>雨 47%</div><div>日<b class="num">11°</b>雨 35%</div></div></section>
<div class="rail" id="rail"></div>
<div class="seg"><button class="on">今週末</button><button>来週末</button><button>その先</button><button>開催中</button><button>行く</button><button>食べる</button><button>買う</button></div>
<div class="grid" id="grid"></div>
<nav class="tabbar"><b>新着</b><span>定番</span></nav>`

writeFileSync(new URL('research/mock-c.html', root), page('旬レーダー 見本 C', cssC, bodyC, jsC))
writeFileSync(new URL('research/mock-d.html', root), page('旬レーダー 見本 D', cssD, bodyD, jsD))
console.log('ok')
