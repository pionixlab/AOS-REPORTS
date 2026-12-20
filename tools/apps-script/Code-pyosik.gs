/**
 * APEX of SPORTS 월간 리포트 - 유튜브 분석 데이터 자동 수집
 * 채널을 소유한 Google 계정에서 실행합니다. 채널마다 프로젝트를 하나씩 만듭니다.
 * 이 파일은 Code.gs 의 표식용 사본입니다 (CONFIG 만 다름). Code.gs 를 고치면 이 파일도 같이 고칩니다.
 * 매월 11일: 지난달 데이터를 모아 GitHub 저장소 raw/<slug>/<YYYY-MM>.json 에 올립니다.
 * 리포트 링크 메일은 richlee@pionixlab.com 계정의 별도 스크립트(Mailer.gs)가 보냅니다.
 * 채널이 브랜드 계정에 있으면(예: 표식 다표너TV) 아래 "브랜드 계정 채널용 승인"을 함께 씁니다.
 */
const CONFIG = {
  slug: 'pyosik',
  player: '표식', playerEn: 'PYOSIK', team: '농심레드포스',
  channel: '다표너TV', handle: '@pyosik-e8j', url: 'https://www.youtube.com/@pyosik-e8j',
  repo: 'pionixlab/AOS-REPORTS',
  site: 'https://pionixlab.github.io/AOS-REPORTS',
  shortsMaxSec: 180,                     // 이 길이 이하는 쇼츠로 보고 롱폼에서 뺍니다.
  oauthClientId: '409088444664-n7cokeapv9jrhhd866q39eisu094ld7c.apps.googleusercontent.com',                     // 채널이 브랜드 계정일 때만: Google Cloud OAuth 클라이언트 ID (비밀 아님)
  tz: 'Asia/Seoul'
};

/* ---------- 처음 한 번 실행 (브랜드 계정 채널): 예약 + 승인 주소 안내. 승인을 마치면 첫 수집까지 자동 ---------- */
function start() {
  setup();
  const p = PropertiesService.getScriptProperties();
  if (brandMode() && !p.getProperty('OAUTH_REFRESH_TOKEN')) {
    const code = (p.getProperty('OAUTH_CODE') || '').trim();
    if (!code) { authorizeBrand(); return; }
    p.deleteProperty('OAUTH_CODE');                       // 승인 코드는 한 번만 쓰이므로 바로 지움
    const r = exchangeBrandCode(code);
    if (!r.ok) throw new Error(r.message);
    Logger.log('승인 완료: ' + r.name);
  }
  collectLastMonth();
}

/* ---------- 처음 한 번 실행: 매월 자동 실행 예약 ---------- */
function setup() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('collectLastMonth').timeBased().onMonthDay(11).atHour(9).inTimezone(CONFIG.tz).create();
  Logger.log('예약 완료: 매월 11일 09시 지난달 데이터 수집');
}

/* ---------- 지난달 데이터 수집 (매월 11일 자동, 또는 직접 실행해 테스트) ---------- */
function collectLastMonth() {
  const now = new Date();
  const y = Number(fmt(now, 'yyyy')), m = Number(fmt(now, 'M'));
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
  collectMonth(py, pm);
}

function collectMonth(year, month) {
  const start = ymd(year, month, 1), end = ymd(year, month, daysIn(year, month));
  const pStart = shiftMonth(year, month, -1), sixStart = shiftMonth(year, month, -5);
  const today = fmt(new Date(), 'yyyy-MM-dd');
  const label = `${year}년 ${month}월`, key = `${year}-${String(month).padStart(2, '0')}`;

  // 실행 계정의 채널이 CONFIG 와 같은지 먼저 확인 (다른 채널 데이터가 올라가는 것을 막음)
  const ch = (ytList('channels', 'snippet,contentDetails,statistics', { mine: true }).items || [])[0];
  if (!ch) throw new Error('이 Google 계정에 연결된 유튜브 채널이 없습니다. 채널을 소유한 계정으로 실행해 주세요.');
  const myHandle = (ch.snippet.customUrl || '').toLowerCase();
  if (myHandle && myHandle !== CONFIG.handle.toLowerCase())
    throw new Error(`이 계정의 채널(${ch.snippet.title}, ${ch.snippet.customUrl})이 설정(${CONFIG.handle})과 다릅니다. 맞는 계정으로 실행하거나 CONFIG 를 확인해 주세요.`);
  Logger.log(`채널 확인: ${ch.snippet.title} (${ch.snippet.customUrl || ch.id})`);

  // 채널 합계: 최근 6개월 (이달 포함). month 차원은 시작·끝 날짜 모두 그달 1일이어야 함
  const monthly = q({ startDate: sixStart.first, endDate: start, dimensions: 'month', sort: 'month',
    metrics: 'views,estimatedMinutesWatched,subscribersGained,subscribersLost,averageViewPercentage,likes,comments' });
  const mrow = mk => monthly.find(r => r.month === mk) || {};
  const cur = mrow(key), prev = mrow(pStart.key);
  const trend = f => monthly.map(f);
  const hours = r => Math.round((r.estimatedMinutesWatched || 0) / 60);
  const net = r => (r.subscribersGained || 0) - (r.subscribersLost || 0);

  // 이달 업로드 (참고용) 과 보고서에 넣을 롱폼
  const playlistId = ch.contentDetails.relatedPlaylists.uploads;
  const details = videoDetails(listUploads(playlistId, start, end));
  const longs = pickReportVideos(playlistId, key, pStart.key, start, end, today);
  Logger.log('보고서 롱폼: ' + (longs.map(v => `${v.published} ${v.title}`).join(' / ') || '없음'));
  const videos = longs.map(v => {
    const t = q({ startDate: v.published, endDate: today, filters: `video==${v.id}`,
      metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,likes,comments,shares,subscribersGained' })[0] || {};
    const d7 = q({ startDate: v.published, endDate: [addDays(v.published, 6), today].sort()[0], filters: `video==${v.id}`, metrics: 'views' })[0] || {};
    let ret = [];
    try {
      ret = q({ startDate: v.published, endDate: today, filters: `video==${v.id}`,
        dimensions: 'elapsedVideoTimeRatio', metrics: 'audienceWatchRatio' }).map(r => r.audienceWatchRatio);
    } catch (e) { Logger.log('시청 지속 곡선 없음: ' + v.id); }
    const step = ret.length > 21 ? (ret.length - 1) / 20 : 1;
    return { id: v.id, title: v.title, published: v.published, durSec: v.durSec,
      views: t.views || 0, views7d: d7.views || 0, watchHours: hours(t),
      avgViewPct: round1(t.averageViewPercentage || 0), avgViewSec: t.averageViewDuration || 0,
      likes: t.likes || 0, comments: t.comments || 0, shares: t.shares || 0, subsGained: t.subscribersGained || 0,
      ctr: null,
      retention: ret.length > 21 ? Array.from({ length: 21 }, (_, i) => round3(ret[Math.round(i * step)])) : ret.map(round3) };
  });

  // 일별, 유형, 유입, 검색어, 시청자, 구독
  const daily = q({ startDate: start, endDate: end, dimensions: 'day', sort: 'day', metrics: 'views' })
    .map(r => ({ d: r.day, views: r.views }));
  const ctype = q({ startDate: start, endDate: end, dimensions: 'creatorContentType', metrics: 'views,estimatedMinutesWatched' });
  // API 값이 VIDEO_ON_DEMAND 또는 videoOnDemand 형태로 올 수 있어 대소문자·밑줄을 무시하고 비교
  const typeName = { videoondemand: '롱폼', shorts: '쇼츠', livestream: '라이브', story: '스토리' };
  const ctMap = {};
  Logger.log('콘텐츠 유형 원본: ' + ctype.map(r => `${r.creatorContentType}=${r.views}`).join(', '));
  ctype.forEach(r => { const n = typeName[String(r.creatorContentType).replace(/_/g, '').toLowerCase()] || '기타';
    ctMap[n] = ctMap[n] || { label: n, views: 0, watchHours: 0 }; ctMap[n].views += r.views; ctMap[n].watchHours += hours(r); });
  const contentType = Object.values(ctMap).sort((a, b) => b.views - a.views).slice(0, 3);

  const tr = q({ startDate: start, endDate: end, dimensions: 'insightTrafficSourceType', metrics: 'views', sort: '-views' });
  const trTotal = tr.reduce((a, r) => a + r.views, 0) || 1;
  const traffic = tr.slice(0, 7).map(r => ({ label: TRAFFIC[r.insightTrafficSourceType] || r.insightTrafficSourceType, v: round1(r.views / trTotal * 100) }));

  let searchTerms = [];
  try {
    searchTerms = q({ startDate: start, endDate: end, dimensions: 'insightTrafficSourceDetail', filters: 'insightTrafficSourceType==YT_SEARCH',
      metrics: 'views', sort: '-views', maxResults: 10 }).map(r => ({ label: r.insightTrafficSourceDetail, v: r.views }));
  } catch (e) { Logger.log('검색어 없음'); }

  const ag = q({ startDate: start, endDate: end, dimensions: 'ageGroup,gender', metrics: 'viewerPercentage' });
  const ages = {}, gender = { male: 0, female: 0 };
  ag.forEach(r => { ages[r.ageGroup] = (ages[r.ageGroup] || 0) + r.viewerPercentage;
    if (r.gender === 'male' || r.gender === 'female') gender[r.gender] += r.viewerPercentage; });
  const age = Object.keys(ages).sort().map(k => ({ label: k.replace('age', '').replace('-', '–') + '세', v: round1(ages[k]) }));
  gender.male = round1(gender.male); gender.female = round1(gender.female);

  const dv = q({ startDate: start, endDate: end, dimensions: 'deviceType', metrics: 'views', sort: '-views' });
  const dvTotal = dv.reduce((a, r) => a + r.views, 0) || 1;
  const devices = dv.map(r => ({ label: DEVICE[r.deviceType] || r.deviceType, v: round1(r.views / dvTotal * 100) }));

  const co = q({ startDate: start, endDate: end, dimensions: 'country', metrics: 'views', sort: '-views', maxResults: 25 });
  const coTotal = co.reduce((a, r) => a + r.views, 0) || 1;
  const countries = co.slice(0, 4).map(r => ({ label: COUNTRY[r.country] || r.country, v: round1(r.views / coTotal * 100) }));
  const rest = co.slice(4).reduce((a, r) => a + r.views, 0);
  if (rest) countries.push({ label: '기타', v: round1(rest / coTotal * 100) });

  const ss = q({ startDate: start, endDate: end, dimensions: 'subscribedStatus', metrics: 'views' });
  const ssTotal = ss.reduce((a, r) => a + r.views, 0) || 1;
  const subscribedViewPct = round1(((ss.find(r => r.subscribedStatus === 'SUBSCRIBED') || {}).views || 0) / ssTotal * 100);

  const top = q({ startDate: start, endDate: end, dimensions: 'video', metrics: 'views', sort: '-views', maxResults: 10 });
  const sbv = q({ startDate: start, endDate: end, dimensions: 'video', metrics: 'subscribersGained', sort: '-subscribersGained', maxResults: 5 });
  const titles = titleMap(top.map(r => r.video).concat(sbv.map(r => r.video)));
  const newIds = new Set(details.map(v => v.id));

  const data = {
    meta: { sample: false, slug: CONFIG.slug, player: CONFIG.player, playerEn: CONFIG.playerEn, team: CONFIG.team,
      channel: CONFIG.channel, handle: CONFIG.handle, url: CONFIG.url,
      periodLabel: label, periodStart: start, periodEnd: end, collected: today, sent: '' },
    summary: { headline: '', takeaways: [] },
    kpis: [
      { label: '채널 조회수', fmt: 'num', value: cur.views || 0, prev: prev.views || 0, trend: trend(r => r.views || 0) },
      { label: '시청 시간', fmt: 'hours', value: hours(cur), prev: hours(prev), trend: trend(hours) },
      { label: '구독자 순증', fmt: 'signed', value: net(cur), prev: net(prev), trend: trend(net) },
      { label: '평균 시청 지속률', fmt: 'pct', value: round1(cur.averageViewPercentage || 0), prev: round1(prev.averageViewPercentage || 0), trend: trend(r => round1(r.averageViewPercentage || 0)) },
      { label: '좋아요', fmt: 'num', value: cur.likes || 0, prev: prev.likes || 0, trend: trend(r => r.likes || 0) },
      { label: '댓글', fmt: 'num', value: cur.comments || 0, prev: prev.comments || 0, trend: trend(r => r.comments || 0) }
    ],
    videos, channelHeadline: '', daily,
    monthly: monthly.map(r => ({ m: Number(r.month.slice(5)) + '월', views: r.views || 0, watchHours: hours(r), subsNet: net(r) })),
    contentType,
    topVideos: top.map(r => ({ title: titles[r.video] || r.video, views: r.views, isNew: newIds.has(r.video) })),
    traffic, searchTerms, age, gender, devices, countries,
    subsHeadline: '',
    subs: { gained: cur.subscribersGained || 0, lost: cur.subscribersLost || 0, total: Number(ch.statistics.subscriberCount), subscribedViewPct },
    subsByVideo: sbv.filter(r => r.subscribersGained > 0).map(r => ({ label: titles[r.video] || r.video, v: r.subscribersGained })),
    insights: { good: [], improve: [] },
    allUploads: details.map(v => ({ id: v.id, title: v.title, published: v.published, durSec: v.durSec, privacy: v.privacy }))
  };

  const path = `raw/${CONFIG.slug}/${key}.json`;
  putGithub(path, JSON.stringify(data, null, 1), `${CONFIG.playerEn} ${key} analytics data`);
  Logger.log(`완료: ${path} (공개 롱폼 ${videos.length}편 / 이달 업로드 ${details.length}편, 조회수 ${data.kpis[0].value})`);
}

/* ---------- 보고서에 넣을 롱폼 고르기 ----------
 * 1) 스크립트 속성 VIDEOS_<YYYY-MM> 에 영상 ID(쉼표 구분)를 넣어 두면 그 영상들을 씁니다. (직접 지정)
 * 2) 없으면: 지난달 raw 에 넣은 영상 이후(영상이 없었으면 그달 1일부터) 수집일까지 공개된 롱폼을 씁니다.
 *    업로드가 다음 달 초로 밀려도 빠지거나 두 번 들어가지 않습니다.
 * 3) 지난달 raw 자체가 없으면(그 채널의 첫 수집) 그달 1일~말일에 공개된 롱폼만 씁니다.
 * 롱폼 = 공개 상태이고 CONFIG.shortsMaxSec 보다 긴 영상. 오래된 순으로 정렬합니다. */
function pickReportVideos(playlistId, key, prevKey, monthStart, monthEnd, today) {
  const byDate = (a, b) => a.published < b.published ? -1 : a.published > b.published ? 1 : 0;
  const manual = PropertiesService.getScriptProperties().getProperty('VIDEOS_' + key);
  if (manual) {
    const ids = manual.split(/[\s,]+/).filter(Boolean);
    Logger.log('직접 지정한 영상 사용 (VIDEOS_' + key + '): ' + ids.join(', '));
    return videoDetails(ids).sort(byDate);
  }
  const prev = getGithubJson(`raw/${CONFIG.slug}/${prevKey}.json`);
  const prevVideos = (prev && prev.videos) || [];
  const prevIds = new Set(prevVideos.map(v => v.id));
  const from = prevVideos.length ? prevVideos.map(v => v.published).sort().pop() : monthStart;
  const to = prev ? today : monthEnd;
  Logger.log(`롱폼 찾는 기간: ${from} ~ ${to}` + (prev ? '' : ' (첫 수집이라 해당 월만)'));
  return videoDetails(listUploads(playlistId, from, to))
    .filter(v => v.durSec > CONFIG.shortsMaxSec && v.privacy === 'public' && !prevIds.has(v.id))  // 비공개·일부공개는 임베드 재생이 안 되므로 제외
    .sort(byDate);
}

/* ---------- 브랜드 계정 채널용 승인 ----------
 * Apps Script 기본 YouTube 서비스는 브랜드 계정으로 실행할 수 없어서, 브랜드 계정 명의의 승인을 따로 받아 저장합니다.
 * 스크립트 속성 OAUTH_CLIENT_ID, OAUTH_CLIENT_SECRET 이 있으면 이 방식으로 동작하고, 없으면 기본 서비스를 씁니다.
 * 1) authorizeBrand 실행 → 실행 로그의 주소를 같은 브라우저에서 열기 → Google 계정 → 브랜드 계정(채널) 선택 → 허용
 * 2) "승인 완료" 화면이 나오면 끝. 이후 매달 자동 수집도 이 승인으로 동작합니다. */
const OAUTH_REDIRECT = CONFIG.site + '/oauth/';
const YT_SCOPES = 'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/yt-analytics.readonly';

function oauthClientId() { return (CONFIG.oauthClientId || PropertiesService.getScriptProperties().getProperty('OAUTH_CLIENT_ID') || '').trim(); }
function brandMode() { return !!oauthClientId(); }

function authorizeBrand() {
  const p = PropertiesService.getScriptProperties();
  const id = oauthClientId();
  if (!id || !p.getProperty('OAUTH_CLIENT_SECRET')) throw new Error('스크립트 속성에 OAUTH_CLIENT_SECRET 을 먼저 넣어 주세요.');
  const state = ScriptApp.getScriptId() + '~' + ScriptApp.newStateToken().withMethod('authCallback').withTimeout(3600).createToken();
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + qs({ client_id: id, redirect_uri: OAUTH_REDIRECT, response_type: 'code',
    scope: YT_SCOPES, access_type: 'offline', prompt: 'consent select_account', state });
  Logger.log('아래 주소를 새 탭에서 열고 채널(브랜드 계정)을 선택해 허용하세요. 마지막 화면의 승인 코드를 복사해 스크립트 속성 OAUTH_CODE 에 넣고 start 를 다시 실행하면 끝납니다.');
  Logger.log(url);
}

/* 승인 코드를 장기 승인(refresh token)으로 바꿔 저장하고, 채널이 맞는지 확인합니다. */
function exchangeBrandCode(code) {
  const p = PropertiesService.getScriptProperties();
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true, payload: {
    code, client_id: oauthClientId(), client_secret: (p.getProperty('OAUTH_CLIENT_SECRET') || '').trim(),
    redirect_uri: OAUTH_REDIRECT, grant_type: 'authorization_code' } });
  const tok = JSON.parse(res.getContentText());
  if (!tok.refresh_token) return { ok: false, message: '승인 코드가 만료되었거나 잘못되었습니다 (' + (tok.error_description || tok.error || res.getResponseCode()) + '). start 를 다시 실행해 새 주소로 승인해 주세요.' };
  p.setProperty('OAUTH_REFRESH_TOKEN', tok.refresh_token);
  CacheService.getScriptCache().put('yt_access', tok.access_token, 3000);
  const ch = (ytList('channels', 'snippet', { mine: true }).items || [])[0];
  const name = ch ? `${ch.snippet.title} (${ch.snippet.customUrl || ch.id})` : '채널 없음';
  if (!ch || (ch.snippet.customUrl || '').toLowerCase() !== CONFIG.handle.toLowerCase()) {
    p.deleteProperty('OAUTH_REFRESH_TOKEN'); CacheService.getScriptCache().remove('yt_access');
    return { ok: false, name, message: `승인한 채널이 다릅니다: ${name} (설정: ${CONFIG.handle}). start 를 다시 실행해 ${CONFIG.channel} 채널을 선택해 주세요.` };
  }
  return { ok: true, name };
}

function authCallback(request) {
  const prm = (request && request.parameter) || {};
  const out = msg => HtmlService.createHtmlOutput(`<div style="font-family:sans-serif;font-size:16px;padding:24px;line-height:1.7">${msg}</div>`).setTitle('브랜드 계정 승인');
  if (prm.error || !prm.code) return out('승인이 취소되었거나 실패했습니다 (' + (prm.error || '코드 없음') + ').<br>Apps Script 에서 start 를 다시 실행해 주세요.');
  const r = exchangeBrandCode(prm.code);
  if (!r.ok) return out(r.message);
  const name = r.name;
  Logger.log('브랜드 계정 승인: ' + name);
  let result;
  try { collectLastMonth(); result = '지난달 데이터 첫 수집까지 끝났습니다. 매월 11일 09시에 자동으로 수집됩니다.'; }
  catch (e) { result = '첫 수집 중 오류가 났습니다: ' + e.message + '<br>Apps Script 에서 collectLastMonth 를 실행해 다시 확인해 주세요.'; }
  return out(`<b>승인 완료: ${name}</b><br>${result}<br>이 창은 닫으셔도 됩니다.`);
}

function brandAccessToken() {
  const cache = CacheService.getScriptCache(), hit = cache.get('yt_access');
  if (hit) return hit;
  const p = PropertiesService.getScriptProperties(), refresh = p.getProperty('OAUTH_REFRESH_TOKEN');
  if (!refresh) throw new Error('브랜드 계정 승인이 아직 없습니다. authorizeBrand 를 실행해 승인해 주세요.');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true, payload: {
    client_id: oauthClientId(), client_secret: (p.getProperty('OAUTH_CLIENT_SECRET') || '').trim(),
    refresh_token: refresh, grant_type: 'refresh_token' } });
  const tok = JSON.parse(res.getContentText());
  if (!tok.access_token) throw new Error('브랜드 계정 승인이 만료되었거나 취소되었습니다. authorizeBrand 를 다시 실행해 주세요. (' + (tok.error_description || tok.error) + ')');
  cache.put('yt_access', tok.access_token, Math.max(60, Math.min(3000, (tok.expires_in || 3600) - 300)));
  return tok.access_token;
}
function brandGet(url) {
  const res = UrlFetchApp.fetch(url, { headers: { Authorization: 'Bearer ' + brandAccessToken() }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) throw new Error('YouTube API 오류 ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 300));
  return JSON.parse(res.getContentText());
}
function ytList(resource, part, params) {
  if (!brandMode()) return { channels: YouTube.Channels, playlistItems: YouTube.PlaylistItems, videos: YouTube.Videos }[resource].list(part, params);
  return brandGet(`https://www.googleapis.com/youtube/v3/${resource}?` + qs(Object.assign({ part }, params)));
}
function qs(o) { return Object.keys(o).filter(k => o[k] !== undefined && o[k] !== null).map(k => encodeURIComponent(k) + '=' + encodeURIComponent(o[k])).join('&'); }

/* ---------- 도구 ---------- */
function q(opt) {
  const params = Object.assign({}, opt); delete params.startDate; delete params.endDate; delete params.metrics;
  params.ids = 'channel==MINE'; params.startDate = opt.startDate; params.endDate = opt.endDate; params.metrics = opt.metrics;
  const res = brandMode() ? brandGet('https://youtubeanalytics.googleapis.com/v2/reports?' + qs(params)) : YouTubeAnalytics.Reports.query(params);
  const h = (res.columnHeaders || []).map(c => c.name);
  return (res.rows || []).map(row => Object.fromEntries(row.map((v, i) => [h[i], v])));
}
function listUploads(playlistId, start, end) {
  const out = []; let token;
  do {
    const r = ytList('playlistItems', 'contentDetails', { playlistId, maxResults: 50, pageToken: token });
    let older = false;
    (r.items || []).forEach(it => { if (!it.contentDetails.videoPublishedAt) return;  // 예약·비공개 등 게시일 없는 항목 건너뜀
      const d = fmt(new Date(it.contentDetails.videoPublishedAt), 'yyyy-MM-dd');
      if (d >= start && d <= end) out.push(it.contentDetails.videoId); if (d < start) older = true; });
    token = older ? null : r.nextPageToken;
  } while (token);
  return out;
}
function videoDetails(ids) {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    (ytList('videos', 'snippet,contentDetails,status', { id: ids.slice(i, i + 50).join(',') }).items || []).forEach(v => out.push({
      id: v.id, title: v.snippet.title, published: fmt(new Date(v.snippet.publishedAt), 'yyyy-MM-dd'), durSec: isoSec(v.contentDetails.duration),
      privacy: v.status.privacyStatus }));
  }
  return out;
}
function titleMap(ids) {
  const m = {}, u = [...new Set(ids)];
  for (let i = 0; i < u.length; i += 50) (ytList('videos', 'snippet', { id: u.slice(i, i + 50).join(',') }).items || []).forEach(v => m[v.id] = v.snippet.title);
  return m;
}
function putGithub(path, text, message) {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  if (!token) throw new Error('스크립트 속성에 GITHUB_TOKEN 이 없습니다.');
  const api = `https://api.github.com/repos/${CONFIG.repo}/contents/${path}`;
  const headers = { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json' };
  const got = UrlFetchApp.fetch(api, { headers, muteHttpExceptions: true });
  const body = { message, content: Utilities.base64Encode(text, Utilities.Charset.UTF_8) };
  if (got.getResponseCode() === 200) body.sha = JSON.parse(got.getContentText()).sha;
  const res = UrlFetchApp.fetch(api, { method: 'put', headers, contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true });
  if (res.getResponseCode() >= 300) throw new Error('GitHub 업로드 실패: ' + res.getResponseCode() + ' ' + res.getContentText());
}
function getGithubJson(path) {
  const token = PropertiesService.getScriptProperties().getProperty('GITHUB_TOKEN');
  const res = UrlFetchApp.fetch(`https://api.github.com/repos/${CONFIG.repo}/contents/${path}`,
    { headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github.raw+json' }, muteHttpExceptions: true });
  if (res.getResponseCode() !== 200) return null;
  try { return JSON.parse(res.getContentText('UTF-8')); } catch (e) { return null; }
}
function fmt(d, p) { return Utilities.formatDate(d, CONFIG.tz, p); }
function ymd(y, m, d) { return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; }
function daysIn(y, m) { return new Date(y, m, 0).getDate(); }
function shiftMonth(y, m, k) { const t = new Date(y, m - 1 + k, 1); const yy = t.getFullYear(), mm = t.getMonth() + 1;
  return { key: `${yy}-${String(mm).padStart(2, '0')}`, first: ymd(yy, mm, 1) }; }
function addDays(s, n) { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function isoSec(s) { const m = s.match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/) || []; return (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0); }
function round1(n) { return Math.round(n * 10) / 10; }
function round3(n) { return Math.round(n * 1000) / 1000; }

const TRAFFIC = { SUBSCRIBER: '탐색 기능', RELATED_VIDEO: '추천 동영상', YT_SEARCH: 'YouTube 검색', YT_CHANNEL: '채널 페이지',
  SHORTS: '쇼츠 피드', EXT_URL: '외부', NO_LINK_OTHER: '직접 입력·알 수 없음', PLAYLIST: '재생목록', YT_PLAYLIST_PAGE: '재생목록 페이지',
  NOTIFICATION: '알림', END_SCREEN: '최종 화면', YT_OTHER_PAGE: '기타 YouTube 기능', HASHTAGS: '해시태그', ADVERTISING: '광고',
  NO_LINK_EMBEDDED: '퍼가기', CAMPAIGN_CARD: '캠페인 카드', ANNOTATION: '카드·특수효과', SOUND_PAGE: '사운드 페이지', LIVE_REDIRECT: '라이브 리디렉션', VIDEO_REMIXES: '리믹스' };
const DEVICE = { MOBILE: '휴대폰', DESKTOP: '컴퓨터', TV: 'TV', TABLET: '태블릿', GAME_CONSOLE: '게임 콘솔', UNKNOWN_PLATFORM: '기타' };
const COUNTRY = { KR: '대한민국', US: '미국', JP: '일본', VN: '베트남', CN: '중국', TW: '대만', TH: '태국', PH: '필리핀', ID: '인도네시아',
  CA: '캐나다', AU: '호주', DE: '독일', GB: '영국', FR: '프랑스', BR: '브라질', SG: '싱가포르', MY: '말레이시아', HK: '홍콩' };
