{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = n => n >= 1e8 ? +(n/1e8).toFixed(1) + '억' : n >= 1e4 ? +(n/1e4).toFixed(1) + '만' : Math.round(n).toLocaleString('ko-KR');
const full = n => Math.round(n).toLocaleString('ko-KR');
const pct = n => +n.toFixed(1) + '%';
const dur = s => Math.floor(s/60) + ':' + String(Math.round(s%60)).padStart(2,'0');
const md = d => `${+d.slice(5,7)}월 ${+d.slice(8,10)}일`;
const signed = n => (n >= 0 ? '+' : '−') + full(Math.abs(n));
const F = {num, full, pct, signed, hours: n => num(n) + '시간', dur};
const change = (c, p) => { if (p == null || !p) return ''; const r = (c - p) / Math.abs(p) * 100;
  return `<span class="chg ${r >= 0 ? 'up' : 'dn'}">${r >= 0 ? '▲' : '▼'} ${Math.abs(r).toFixed(1)}% <span>전월 대비</span></span>`; };
const bars = (rows, f = pct) => { const max = Math.max(...rows.map(r => r.v)); return rows.map(r =>
  `<div class="bar"><span title="${esc(r.label)}">${esc(r.label)}</span><div class="t"><i style="width:${(r.v/max*100).toFixed(1)}%"></i></div><b>${f(r.v)}</b></div>`).join(''); };
const cols = (rows, f, on) => { const max = Math.max(...rows.map(r => Math.abs(r.v))) || 1; return rows.map((r,i) =>
  `<div class="${on(i) ? 'on' : ''}"><b>${f(r.v)}</b><i style="height:${Math.max(2, Math.abs(r.v)/max*130).toFixed(0)}px"></i>${esc(r.label)}</div>`).join(''); };
const spark = a => { const mx = Math.max(...a), mn = Math.min(...a), r = mx - mn || 1;
  const p = a.map((v,i) => `${(i/(a.length-1)*80+2).toFixed(1)},${(32 - (v-mn)/r*28).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 84 36" aria-hidden="true"><polyline points="${p}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/></svg>`; };

const draws = [];
const css = getComputedStyle(document.body);

fetch('data.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
  const m = d.meta, base = new URL('../../assets/', location.href).href;
  document.body.classList.add(m.slug);
  document.title = `${m.player} ${m.periodLabel} REPORT | APEX of SPORTS`;
  if (m.sample) $('#sample').hidden = false;
  const bg = `url("${base}players/${m.slug}/bg.webp"), url("${base}brand/kv-gradient.webp")`;
  document.documentElement.style.setProperty('--bgimg', bg);
  const av = $('#avatar'); av.textContent = m.playerEn[0];
  const img = new Image(); img.onload = () => { av.textContent = ''; av.style.backgroundImage = `url("${img.src}")`; }; img.src = `${base}players/${m.slug}/profile.webp`;
  $('#sent').textContent = `${m.periodLabel} 사후결과보고서` + (m.sent ? ` · 발행 ${m.sent.replaceAll('-','.')}` : '');
  $('#who').textContent = `${m.team} ${m.player} 선수 공식 유튜브`;
  $('#month').textContent = m.periodLabel;
  $('#chname').textContent = `${m.channel} · ${m.handle}`;
  $('#chlink').href = m.url;

  $('#lead').innerHTML = esc(d.summary.headline).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  $('#kpis').innerHTML = d.kpis.map(k => `<div class="kpi"><p>${esc(k.label)}</p><strong>${F[k.fmt](k.value)}</strong>${spark(k.trend)}${change(k.value, k.prev)}</div>`).join('');
  $('#take').innerHTML = d.summary.takeaways.map(t => `<li>${esc(t)}</li>`).join('');

  // videos
  const V = d.videos;
  // 공개 직후라 분석 수치가 아직 없는 영상 (YouTube 분석은 1~3일 늦게 반영)
  const pending = v => !v.views && !!m.collected && (new Date(m.collected) - new Date(v.published)) / 864e5 <= 4;
  const inPeriod = V.every(v => v.published >= m.periodStart && v.published <= m.periodEnd);
  const span = V.length ? (V[0].published === V[V.length-1].published ? md(V[0].published) : `${md(V[0].published)}~${md(V[V.length-1].published)}`) : '';
  $('#vsub').textContent = (inPeriod ? `${m.periodLabel}에 업로드한 롱폼 ${V.length}편입니다.`
    : `이번 보고서에 담은 롱폼 ${V.length}편입니다(${span} 공개). 영상별 수치는 공개일부터 ${m.collected ? md(m.collected) : '집계일'}까지 기준입니다.`)
    + ' 썸네일을 누르면 이 페이지에서 바로 재생됩니다. 아래 곡선은 영상 구간별로 시청자가 얼마나 남아 있는지 보여 줍니다.';
  $('#vids').innerHTML = V.map((v,i) => `
    <article class="vid">
      <button class="player" type="button" data-id="${esc(v.id||'')}" aria-label="${esc(v.title)} 재생">
        ${v.id ? `<img loading="lazy" alt="" src="https://i.ytimg.com/vi/${esc(v.id)}/hqdefault.jpg">` : ''}
        <span class="rank">${i+1}편</span><span class="play"></span><span class="no">${dur(v.durSec)}</span>
      </button>
      <div class="vbody">
        <time>${md(v.published)} 업로드</time>
        <h3>${esc(v.title)}</h3>
        ${pending(v) ? `<p class="note">공개 직후라 YouTube 분석 수치가 아직 반영되지 않았습니다. 보통 공개 후 1~3일 뒤부터 집계됩니다.</p>` : `<dl class="stats">
          <div><dt>조회수</dt><dd>${num(v.views)}</dd></div>
          <div><dt>첫 7일 조회수</dt><dd>${num(v.views7d)}</dd></div>
          <div><dt>시청 시간</dt><dd>${num(v.watchHours)}시간</dd></div>
          <div><dt>평균 시청 지속률</dt><dd>${pct(v.avgViewPct)}</dd></div>
          <div><dt>참여율</dt><dd>${v.views ? pct((v.likes+v.comments+v.shares)/v.views*100) : '–'}</dd></div>
          <div><dt>구독 유입</dt><dd>+${full(v.subsGained)}</dd></div>
        </dl>
        <div class="ret"><p>시청 지속 곡선 · 평균 ${dur(v.avgViewSec)} 시청</p><svg data-ret="${i}" role="img" aria-label="${i+1}편 시청 지속 곡선"></svg></div>`}
      </div>
    </article>`).join('');
  const cl = [['조회수', v => v.views, num], ['첫 7일', v => v.views7d, num], ['시청 시간', v => v.watchHours, n => num(n)+'h'], ['평균 지속률', v => v.avgViewPct, pct],
    ['좋아요', v => v.likes, num], ['댓글', v => v.comments, num], ['공유', v => v.shares, num], ['구독 유입', v => v.subsGained, n => '+'+full(n)]];
  if (V.every(v => v.ctr != null)) cl.splice(2, 0, ['썸네일 클릭률', v => v.ctr, pct]);
  $('#vtable').innerHTML = `<thead><tr><th>영상</th>${cl.map(c => `<th>${c[0]}</th>`).join('')}</tr></thead><tbody>` +
    V.map((v,i) => `<tr><td>${i+1}편 · ${esc(v.title)}</td>${pending(v) ? `<td colspan="${cl.length}" class="muted">집계 중 (공개 직후)</td>` : cl.map(c => { const best = Math.max(...V.filter(x => !pending(x)).map(c[1])) === c[1](v);
      return `<td class="${best ? 'best' : ''}">${c[2](c[1](v))}</td>`; }).join('')}</tr>`).join('') + '</tbody>';
  document.querySelectorAll('[data-ret]').forEach(svg => draws.push(() => {
    const r = V[svg.dataset.ret].retention || [], W = svg.clientWidth, H = 96, n = r.length;
    if (n < 2) { svg.closest('.ret').hidden = true; return; }
    const x = i => i/(n-1)*W, y = v => 6 + (1 - Math.min(v,1.2)/1.2) * (H-22);
    const pts = r.map((v,i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = `<line x1="0" x2="${W}" y1="${y(.5)}" y2="${y(.5)}" stroke="#25252b"/><text x="2" y="${y(.5)-4}" fill="#a1a1aa" font-size="11">50%</text>
      <polygon points="0,${H-16} ${pts} ${W},${H-16}" fill="var(--acc)" opacity=".18"/><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="2"/>
      <text x="0" y="${H-2}" fill="#a1a1aa" font-size="11">시작</text><text x="${W/2}" y="${H-2}" fill="#a1a1aa" font-size="11" text-anchor="middle">중간</text><text x="${W}" y="${H-2}" fill="#a1a1aa" font-size="11" text-anchor="end">끝</text>`;
  }));

  // trend
  $('#chead').textContent = d.channelHeadline;
  const up = new Set(V.map(v => v.published)), svg = $('#daily');
  if (!d.daily.some(x => up.has(x.d))) $('#dnote').textContent = `${m.periodLabel} 하루하루의 채널 조회수입니다.`;
  draws.push(() => {
    const W = svg.clientWidth, H = 260, pb = 26, pt = 22, n = d.daily.length, max = Math.max(...d.daily.map(x => x.views)) * 1.1, bw = W / n;
    let s = '';
    for (const t of [.5, 1]) { const yy = pt + (H-pb-pt)*(1 - t/1.1); s += `<line x1="0" x2="${W}" y1="${yy}" y2="${yy}" stroke="#25252b"/><text x="0" y="${yy-5}" fill="#a1a1aa" font-size="12">${num(max/1.1*t)}</text>`; }
    d.daily.forEach((x,i) => { const h = (H-pb-pt) * x.views / max, u = up.has(x.d);
      s += `<rect x="${i*bw+bw*.16}" y="${H-pb-h}" width="${bw*.68}" height="${h}" rx="2" fill="${u ? 'var(--acc)' : 'var(--dim)'}"><title>${md(x.d)} 조회수 ${full(x.views)}</title></rect>`;
      if (u) s += `<text x="${i*bw+bw/2}" y="${H-pb-h-6}" fill="#fff" font-size="12" font-weight="700" text-anchor="middle">${V.findIndex(v => v.published === x.d)+1}편</text>`;
      if (i === 0 || (i+1) % 5 === 0) s += `<text x="${i*bw+bw/2}" y="${H-6}" fill="#a1a1aa" font-size="12" text-anchor="middle">${+x.d.slice(8)}일</text>`; });
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = s;
  });
  const last = i => i === d.monthly.length - 1;
  $('#m-views').innerHTML = cols(d.monthly.map(x => ({label:x.m, v:x.views})), num, last);
  $('#m-hours').innerHTML = cols(d.monthly.map(x => ({label:x.m, v:x.watchHours})), num, last);
  $('#m-subs').innerHTML = cols(d.monthly.map(x => ({label:x.m, v:x.subsNet})), signed, last);
  const ct = d.contentType, tv = ct.reduce((a,c) => a + c.views, 0), th = ct.reduce((a,c) => a + c.watchHours, 0);
  const stack = (k, t) => `<div class="stack">${ct.map(c => `<i style="width:${(c[k]/t*100).toFixed(1)}%" title="${esc(c.label)} ${pct(c[k]/t*100)}">${c[k]/t > .12 ? pct(c[k]/t*100) : ''}</i>`).join('')}</div>`;
  $('#ctype').innerHTML = `<p class="slabel">조회수 ${num(tv)}</p>${stack('views', tv)}<p class="slabel">시청 시간 ${num(th)}시간</p>${stack('watchHours', th)}
    <div class="legend">${ct.map((c,i) => `<span><i style="background:${['var(--acc)','var(--acc2)','#71717a'][i]}"></i>${esc(c.label)}</span>`).join('')}</div>`;
  const wd = ['일','월','화','수','목','금','토'], sum = Array(7).fill(0), cnt = Array(7).fill(0);
  d.daily.forEach(x => { const k = new Date(x.d + 'T12:00').getDay(); sum[k] += x.views; cnt[k]++; });
  const wrows = [1,2,3,4,5,6,0].map(k => ({label:wd[k], v:sum[k]/cnt[k]})), wmax = Math.max(...wrows.map(r => r.v));
  $('#weekday').innerHTML = cols(wrows, num, i => wrows[i].v === wmax);
  $('#topv').innerHTML = d.topVideos.map(t => `<li><span>${t.isNew ? '<em>이달 업로드</em>' : ''}${esc(t.title)}</span><b>${full(t.views)}</b></li>`).join('');

  $('#traffic').innerHTML = bars(d.traffic);
  $('#search').innerHTML = bars(d.searchTerms, full);
  $('#age').innerHTML = bars(d.age);
  $('#gender').innerHTML = `<div class="stack"><i style="width:${d.gender.male}%">남성 ${pct(d.gender.male)}</i><i style="width:${d.gender.female}%">${pct(d.gender.female)}</i></div><div class="legend"><span><i style="background:var(--acc)"></i>남성</span><span><i style="background:var(--acc2)"></i>여성</span></div>`;
  $('#device').innerHTML = bars(d.devices);
  $('#country').innerHTML = bars(d.countries);

  const s = d.subs;
  $('#shead').textContent = d.subsHeadline;
  $('#subnums').innerHTML = `<div><strong class="up">+${full(s.gained)}</strong><span>신규 구독</span></div><div><strong class="dn">−${full(s.lost)}</strong><span>구독 취소</span></div><div><strong>${num(s.total)}</strong><span>월말 총 구독자</span></div>`;
  const a = s.subscribedViewPct / 100 * 2 * Math.PI, R = 48;
  $('#subview').innerHTML = `<div class="ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="${R}" fill="none" stroke="#3f3f46" stroke-width="16"/>
    <circle cx="60" cy="60" r="${R}" fill="none" stroke="var(--acc)" stroke-width="16" stroke-dasharray="${(a*R).toFixed(1)} 999" transform="rotate(-90 60 60)"/></svg>
    <div><p><b style="color:var(--acc)">구독자 ${pct(s.subscribedViewPct)}</b></p><p>비구독자 ${pct(100 - s.subscribedViewPct)}</p><p class="note">비구독자 비율이 높으면 새 시청자에게 잘 노출되고 있다는 뜻입니다.</p></div></div>`;
  $('#subvid').innerHTML = bars(d.subsByVideo, n => '+' + full(n));

  for (const k of ['good','improve']) $('#' + k).innerHTML = (d.insights[k] || []).map(t => `<li>${esc(t)}</li>`).join('');
  if (!(d.insights.improve || []).length) $('#improveCard').hidden = true;
  $('#period').textContent = `집계 기간 ${m.periodStart.replaceAll('-','.')} – ${m.periodEnd.replaceAll('-','.')} · 출처 YouTube Analytics`;

  const ro = new ResizeObserver(() => draws.forEach(f => f()));
  ro.observe($('main'));
}).catch(e => { $('#lead').textContent = '데이터를 불러오지 못했습니다.'; console.error(e); });

document.addEventListener('click', e => {
  const b = e.target.closest('button.player'); if (!b || !b.dataset.id) return;
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.id)}?autoplay=1&rel=0`;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin'; f.title = b.getAttribute('aria-label');
  const box = document.createElement('div'); box.className = 'player'; box.append(f); b.replaceWith(box);
});
}
