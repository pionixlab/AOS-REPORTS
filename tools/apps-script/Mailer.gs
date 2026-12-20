/**
 * APEX of SPORTS 월간 리포트 - 링크 메일 발송 (richlee@pionixlab.com 계정에서 실행)
 * 매월 12일 13시: 지난달 보고서가 완성됐는지 확인하고, 담당자(alertTo)에게 "발송 확인 요청" 메일을 보냅니다.
 * 담당자가 메일 속 버튼으로 연 확인 페이지에서 "고객에게 발송"을 누르면 그때 고객 메일이 나갑니다.
 * 버튼을 누르지 않으면 아무것도 발송되지 않고, 같은 달 보고서는 한 번만 발송됩니다.
 * 확인 페이지는 이 프로젝트를 웹 앱(실행: 나, 액세스: 나만)으로 배포해야 열립니다.
 */
const MAIL = {
  site: 'https://pionixlab.github.io/AOS-REPORTS',
  // active: false 인 선수는 확인·발송에서 뺍니다.
  players: [
    { slug: 'zeka', team: '한화생명e스포츠', name: '제카(ZEKA)', channel: '제카77', active: true },
    { slug: 'pyosik', team: '농심레드포스', name: '표식(PYOSIK)', channel: '다표너TV', active: true }
  ],
  to: ['richlee@pionixlab.com', 'tpasportsagency@gmail.com', 'shadowcorporation@naver.com', 'shadowcorp@naver.com'],
  bcc: ['seojiyoon@pionixlab.com', 'jun_sir@pionixlab.com'],
  alertTo: 'richlee@pionixlab.com',      // 발송 확인 요청·확인 필요 메일을 받는 담당자
  testTo: 'ujin8727@naver.com',          // 테스트 발송은 이 주소에만 갑니다.
  subject: '[ 파이오닉스랩 ] AOS COMPANY 롤 유튜브 대행 월간 보고서',
  senderName: '파이오닉스랩',
  approvalHour: 13,                      // 12일 이 시각(13~14시)에 발송 확인 요청 메일
  tz: 'Asia/Seoul'
};

/* ---------- 처음 한 번 실행: 매월 12일 발송 확인 요청 예약 ---------- */
function setupMailer() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('requestApproval').timeBased().onMonthDay(12).atHour(MAIL.approvalHour).inTimezone(MAIL.tz).create();
  Logger.log(`예약 완료: 매월 12일 ${MAIL.approvalHour}시(${MAIL.approvalHour}~${MAIL.approvalHour + 1}시 사이) 발송 확인 요청 메일. 고객 발송은 확인 페이지에서 버튼을 눌러야 진행됩니다.`);
}

/* ---------- 매월 12일 자동 실행: 담당자에게 발송 확인 요청 ---------- */
function requestApproval() { sendApprovalRequest(lastMonthKey(), false); }

/* ---------- 테스트: 확인 요청 메일을 보내고, 그 버튼으로는 testTo 에만 발송 ---------- */
function testApproval() { sendApprovalRequest(lastMonthKey(), true); }

/* ---------- 직접 실행: 확인 없이 지난달 보고서를 고객에게 바로 발송 ---------- */
function sendMonthlyReport() { Logger.log(sendReport(lastMonthKey(), false)); }

/* ---------- 테스트: 지난달 메일을 testTo 주소에만 실제와 똑같이 보냅니다 ---------- */
function testSend() { Logger.log(sendReport(lastMonthKey(), true)); }

function sendApprovalRequest(key, test) {
  const label = keyLabel(key), items = checkReports(key);
  if (items.some(i => !i.ok)) { alertNotReady(label, items); return; }
  const sent = sentAt(key);
  const url = ScriptApp.getService().getUrl();
  if (!url) throw new Error('웹 앱 배포가 필요합니다. 배포 → 새 배포 → 웹 앱(실행: 나, 액세스: 나만)으로 배포해 주세요.');
  const link = `${url}?m=${key}${test ? '&test=1' : ''}`;
  MailApp.sendEmail({
    to: MAIL.alertTo, name: MAIL.senderName,
    subject: `${test ? '[테스트] ' : ''}[발송 확인 요청] ${label} AOS 월간 보고서`,
    htmlBody: `<div style="font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-size:14px;line-height:1.7;color:#18181b;max-width:640px;">
<p>${label} 보고서가 준비되었습니다. 아래 보고서를 확인하신 뒤 버튼을 눌러 발송해 주세요.</p>
<ul>${items.map(i => `<li>${i.team} ${i.name}: <a href="${i.url}">${i.url}</a></li>`).join('')}</ul>
${sent ? `<p style="color:#e11d48;"><b>이 보고서는 이미 ${sent}에 발송되었습니다.</b></p>` : ''}
<p><a href="${link}" style="display:inline-block;background:#e11d48;color:#fff;text-decoration:none;font-weight:bold;padding:12px 22px;border-radius:8px;">최종 확인 후 발송하기</a></p>
<p style="color:#71717a;font-size:13px;">버튼을 누르면 확인 페이지가 열리고, 그 페이지에서 한 번 더 "고객에게 발송"을 눌러야 발송됩니다.<br>
${test ? `테스트이므로 ${MAIL.testTo} 에만 발송됩니다.` : `받는 사람: ${MAIL.to.join(', ')} / 숨은 참조: ${MAIL.bcc.join(', ')}`}<br>
richlee@pionixlab.com Google 계정으로 로그인된 브라우저에서 열어 주세요.</p></div>`
  });
  Logger.log(`발송 확인 요청 메일 보냄: ${MAIL.alertTo} (${key}${test ? ', 테스트' : ''})`);
}

/* ---------- 확인 페이지 (웹 앱) ---------- */
function doGet(e) {
  const p = (e && e.parameter) || {};
  const key = /^\d{4}-\d{2}$/.test(p.m || '') ? p.m : lastMonthKey();
  const test = p.test === '1', label = keyLabel(key), items = checkReports(key), sent = sentAt(key);
  const ready = items.every(i => i.ok);
  const who = test ? `${MAIL.testTo} (테스트)` : `${MAIL.to.join(', ')}<br><span class="m">숨은 참조: ${MAIL.bcc.join(', ')}</span>`;
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1">
<style>body{font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;max-width:560px;margin:32px auto;padding:0 18px;color:#18181b;line-height:1.6}
h1{font-size:20px}.box{border:1px solid #e4e4e7;border-radius:12px;padding:14px 16px;margin:14px 0}.m{color:#71717a;font-size:13px}
a{color:#e11d48}button{background:#e11d48;color:#fff;border:0;border-radius:10px;padding:14px 22px;font-size:16px;font-weight:bold;cursor:pointer;width:100%}
button:disabled{background:#a1a1aa}#msg{margin-top:16px;font-weight:bold}</style></head><body>
<h1>${test ? '[테스트] ' : ''}${label} AOS 월간 보고서 발송 확인</h1>
<div class="box">${items.map(i => `<div>${i.team} ${i.name} – ${i.ok ? `<a href="${i.url}" target="_blank">보고서 열기</a>` : `<b>${i.why}</b>`}</div>`).join('')}</div>
<div class="box"><div class="m">제목</div>${MAIL.subject}<div class="m" style="margin-top:8px">받는 사람</div>${who}</div>
${!test && sent ? `<p id="msg">이 보고서는 이미 ${sent}에 발송되었습니다.</p>` : !ready ? `<p id="msg">준비되지 않은 보고서가 있어 발송할 수 없습니다.</p>` :
`<button id="go" onclick="go()">고객에게 발송</button><p id="msg"></p>
<script>function go(){const b=document.getElementById('go');b.disabled=true;b.textContent='발송 중...';
google.script.run.withSuccessHandler(t=>{document.getElementById('msg').textContent=t;b.textContent='완료';})
.withFailureHandler(e=>{document.getElementById('msg').textContent='오류: '+e.message;b.disabled=false;b.textContent='다시 시도';})
.approveAndSend('${key}',${test});}</script>`}
</body></html>`;
  return HtmlService.createHtmlOutput(html).setTitle('AOS 월간 보고서 발송 확인');
}

/* 확인 페이지의 "고객에게 발송" 버튼이 부르는 함수 */
function approveAndSend(key, test) {
  if (!/^\d{4}-\d{2}$/.test(key)) throw new Error('잘못된 월');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return sendReport(key, !!test); } finally { lock.releaseLock(); }
}

/* 실제 발송. 고객 발송은 같은 달에 한 번만. 결과 문장을 돌려줍니다. */
function sendReport(key, test) {
  const label = keyLabel(key), items = checkReports(key);
  if (items.some(i => !i.ok)) { alertNotReady(label, items); return '준비되지 않은 보고서가 있어 발송하지 않았습니다.'; }
  if (!test && sentAt(key)) return `이미 ${sentAt(key)}에 발송된 보고서라 다시 보내지 않았습니다.`;

  const links = items.map(i =>
    `<tr><td style="padding:10px 14px;border:1px solid #e4e4e7;">${i.team} <b>${i.name}</b><br><span style="color:#71717a;font-size:13px;">${i.channel} 채널</span></td>` +
    `<td style="padding:10px 14px;border:1px solid #e4e4e7;"><a href="${i.url}" style="color:#e11d48;font-weight:bold;">보고서 보기</a><br><span style="color:#71717a;font-size:12px;">${i.url}</span></td></tr>`).join('');
  const html = `<div style="font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-size:14px;line-height:1.7;color:#18181b;max-width:640px;">
<p>안녕하세요, 파이오닉스랩입니다.</p>
<p>AOS COMPANY 소속 리그 오브 레전드 선수 공식 유튜브 채널의 <b>${label} 대행 운영 월간 보고서</b>를 보내 드립니다.<br>
아래 링크를 누르시면 보고서를 바로 확인하실 수 있으며, 보고서 안에서 이번에 업로드한 롱폼 영상을 직접 재생해 보실 수 있습니다.</p>
<table style="border-collapse:collapse;margin:16px 0;">${links}</table>
<p style="color:#52525b;">보고서 구성: 이달의 요약 · 롱폼 영상별 성과 · 채널 추이 · 유입 경로와 검색어 · 시청자 분석 · 구독자 변화 · 이달의 정리</p>
<p>보고서 내용과 관련해 궁금하신 점이나 요청 사항이 있으시면 이 메일로 회신해 주시기 바랍니다.<br>늘 함께해 주셔서 감사합니다.</p>
<p>파이오닉스랩 드림</p>
</div>`;
  const plain = `안녕하세요, 파이오닉스랩입니다.\n\nAOS COMPANY 소속 리그 오브 레전드 선수 공식 유튜브 채널의 ${label} 대행 운영 월간 보고서를 보내 드립니다.\n\n` +
    items.map(i => `- ${i.team} ${i.name} (${i.channel}): ${i.url}`).join('\n') +
    `\n\n궁금하신 점은 이 메일로 회신해 주시기 바랍니다. 감사합니다.\n\n파이오닉스랩 드림`;

  if (test) {
    MailApp.sendEmail({ to: MAIL.testTo, name: MAIL.senderName, subject: MAIL.subject, body: plain, htmlBody: html });
    return `테스트 발송 완료: ${MAIL.testTo}`;
  }
  MailApp.sendEmail({ to: MAIL.to.join(','), bcc: MAIL.bcc.join(','), name: MAIL.senderName, subject: MAIL.subject, body: plain, htmlBody: html });
  const at = fmtM(new Date(), 'yyyy-MM-dd HH:mm');
  PropertiesService.getScriptProperties().setProperty('SENT_' + key, at);
  return `발송 완료 (${at}): ${MAIL.to.join(', ')} / 숨은 참조 ${MAIL.bcc.join(', ')}`;
}

/* ---------- 도구 ---------- */
function checkReports(key) {
  return MAIL.players.filter(p => p.active).map(p => {
    const url = `${MAIL.site}/${p.slug}/${key}/`;
    const res = UrlFetchApp.fetch(url + 'data.json', { muteHttpExceptions: true, followRedirects: true });
    let ok = false, why = '페이지 없음 (HTTP ' + res.getResponseCode() + ')';
    if (res.getResponseCode() === 200) {
      try {
        const d = JSON.parse(res.getContentText('UTF-8'));
        if (d.meta.sample) why = '시안 데이터 상태';
        else if (!d.summary || !d.summary.headline) why = '요약 문구가 비어 있음';
        else ok = true;
      } catch (e) { why = '데이터를 읽을 수 없음'; }
    }
    return Object.assign({ url, ok, why }, p);
  });
}
function alertNotReady(label, items) {
  MailApp.sendEmail({
    to: MAIL.alertTo, name: MAIL.senderName,
    subject: `[확인 필요] ${label} AOS 월간 보고서가 아직 준비되지 않았습니다`,
    htmlBody: `<p>${label} 보고서 중 준비되지 않은 항목이 있어 고객 메일을 보내지 않았습니다.</p><ul>` +
      items.map(i => `<li>${i.team} ${i.name}: ${i.ok ? '준비됨' : '<b>' + i.why + '</b>'} – <a href="${i.url}">${i.url}</a></li>`).join('') +
      `</ul><p>보고서를 올린 뒤 Apps Script 에서 <code>requestApproval</code> 을 실행하면 발송 확인 요청 메일이 다시 옵니다.</p>`
  });
  Logger.log('미완성 항목이 있어 담당자에게만 알림: ' + items.filter(i => !i.ok).map(i => i.slug + '(' + i.why + ')').join(', '));
}
function sentAt(key) { return PropertiesService.getScriptProperties().getProperty('SENT_' + key); }
function lastMonthKey() {
  const now = new Date(), y = Number(fmtM(now, 'yyyy')), m = Number(fmtM(now, 'M'));
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`;
}
function keyLabel(key) { return `${key.slice(0, 4)}년 ${Number(key.slice(5))}월`; }
function fmtM(d, p) { return Utilities.formatDate(d, MAIL.tz, p); }

/* ---------- 직접 실행: 이미 보낸 지난달 보고서를 다시 보내야 할 때 ----------
 * 발송 기록(SENT_<YYYY-MM>)을 지우고 담당자에게 발송 확인 요청 메일을 다시 보냅니다.
 * 고객 발송은 여전히 확인 페이지에서 "고객에게 발송"을 눌러야 진행됩니다. */
function resendLastMonth() {
  const key = lastMonthKey();
  PropertiesService.getScriptProperties().deleteProperty('SENT_' + key);
  sendApprovalRequest(key, false);
}
