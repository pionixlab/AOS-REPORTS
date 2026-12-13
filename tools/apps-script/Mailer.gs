/**
 * APEX of SPORTS 월간 리포트 - 링크 메일 발송 (richlee@pionixlab.com 계정에서 실행)
 * 매월 12일 18시: 지난달 제카·표식 리포트가 모두 완성되어 올라왔는지 확인하고,
 * 공식 안내 메일 한 통에 두 링크를 담아 보냅니다.
 * 하나라도 없거나 미완성이면 고객에게는 보내지 않고 담당자(alertTo)에게만 확인 요청 메일을 보냅니다.
 */
const MAIL = {
  site: 'https://pionixlab.github.io/AOS-REPORTS',
  // active: false 인 선수는 확인·발송에서 뺍니다. 표식 수집이 준비되면 true 로 바꿉니다.
  players: [
    { slug: 'zeka', team: '한화생명e스포츠', name: '제카(ZEKA)', channel: '제카77', active: true },
    { slug: 'pyosik', team: '농심레드포스', name: '표식(PYOSIK)', channel: '다표너TV', active: false }
  ],
  to: ['richlee@pionixlab.com', 'tpasportsagency@gmail.com', 'shadowcorporation@naver.com'],
  bcc: ['seojiyoon@pionixlab.com', 'jun_sir@pionixlab.com'],
  alertTo: 'richlee@pionixlab.com',
  testTo: 'ujin8727@naver.com',          // testSend 로 실제와 같은 메일을 이 주소에만 보냅니다.
  subject: '[ 파이오닉스랩 ] AOS COMPANY 롤 유튜브 대행 월간 보고서',
  senderName: '파이오닉스랩',
  tz: 'Asia/Seoul'
};

/* ---------- 처음 한 번 실행: 매월 12일 18시 발송 예약 ---------- */
function setupMailer() {
  ScriptApp.getProjectTriggers().forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sendMonthlyReport').timeBased().onMonthDay(12).atHour(18).inTimezone(MAIL.tz).create();
  Logger.log('예약 완료: 매월 12일 18시(18~19시 사이) 지난달 리포트 메일 발송');
}

/* ---------- 매월 12일 18시 자동 실행 ---------- */
function sendMonthlyReport() {
  const now = new Date();
  const y = Number(fmtM(now, 'yyyy')), m = Number(fmtM(now, 'M'));
  const py = m === 1 ? y - 1 : y, pm = m === 1 ? 12 : m - 1;
  sendFor(py, pm, false);
}

/* ---------- 테스트: 지난달 메일을 testTo 주소에만 실제와 똑같이 보냅니다 ---------- */
function testSend() {
  const now = new Date();
  const y = Number(fmtM(now, 'yyyy')), m = Number(fmtM(now, 'M'));
  sendFor(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1, MAIL.testTo);
}

function sendFor(year, month, testTo) {
  const key = `${year}-${String(month).padStart(2, '0')}`, label = `${year}년 ${month}월`;
  const items = MAIL.players.filter(p => p.active).map(p => {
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

  if (items.some(i => !i.ok)) {
    MailApp.sendEmail({
      to: MAIL.alertTo, name: MAIL.senderName,
      subject: `[확인 필요] ${label} AOS 월간 보고서가 아직 준비되지 않아 발송하지 않았습니다`,
      htmlBody: `<p>${label} 보고서 중 준비되지 않은 항목이 있어 고객 메일을 보내지 않았습니다.</p><ul>` +
        items.map(i => `<li>${i.team} ${i.name}: ${i.ok ? '준비됨' : '<b>' + i.why + '</b>'} – <a href="${i.url}">${i.url}</a></li>`).join('') +
        `</ul><p>보고서를 올린 뒤 Apps Script 에서 <code>sendMonthlyReport</code> 를 직접 실행하면 바로 발송됩니다.</p>`
    });
    Logger.log('미완성 항목이 있어 담당자에게만 알림: ' + items.filter(i => !i.ok).map(i => i.slug + '(' + i.why + ')').join(', '));
    return;
  }

  const links = items.map(i =>
    `<tr><td style="padding:10px 14px;border:1px solid #e4e4e7;">${i.team} <b>${i.name}</b><br><span style="color:#71717a;font-size:13px;">${i.channel} 채널</span></td>` +
    `<td style="padding:10px 14px;border:1px solid #e4e4e7;"><a href="${i.url}" style="color:#e11d48;font-weight:bold;">보고서 보기</a><br><span style="color:#71717a;font-size:12px;">${i.url}</span></td></tr>`).join('');
  const html = `<div style="font-family:'Apple SD Gothic Neo','Malgun Gothic',sans-serif;font-size:14px;line-height:1.7;color:#18181b;max-width:640px;">
<p>안녕하세요, 파이오닉스랩입니다.</p>
<p>AOS COMPANY 소속 리그 오브 레전드 선수 공식 유튜브 채널의 <b>${label} 대행 운영 월간 보고서</b>를 보내 드립니다.<br>
아래 링크를 누르시면 보고서를 바로 확인하실 수 있으며, 보고서 안에서 이번에 업로드한 롱폼 영상을 직접 재생해 보실 수 있습니다.</p>
<table style="border-collapse:collapse;margin:16px 0;">${links}</table>
<p style="color:#52525b;">보고서 구성: 이달의 요약 · 롱폼 영상별 성과 · 채널 추이 · 유입 경로와 검색어 · 시청자 분석 · 구독자 변화 · 인사이트와 다음 달 계획</p>
<p>보고서 내용과 관련해 궁금하신 점이나 요청 사항이 있으시면 이 메일로 회신해 주시기 바랍니다.<br>늘 함께해 주셔서 감사합니다.</p>
<p>파이오닉스랩 드림</p>
</div>`;
  const plain = `안녕하세요, 파이오닉스랩입니다.\n\nAOS COMPANY 소속 리그 오브 레전드 선수 공식 유튜브 채널의 ${label} 대행 운영 월간 보고서를 보내 드립니다.\n\n` +
    items.map(i => `- ${i.team} ${i.name} (${i.channel}): ${i.url}`).join('\n') +
    `\n\n궁금하신 점은 이 메일로 회신해 주시기 바랍니다. 감사합니다.\n\n파이오닉스랩 드림`;

  if (testTo) {
    MailApp.sendEmail({ to: testTo, name: MAIL.senderName, subject: MAIL.subject, body: plain, htmlBody: html });
    Logger.log('테스트 발송 완료: ' + testTo);
  } else {
    MailApp.sendEmail({ to: MAIL.to.join(','), bcc: MAIL.bcc.join(','), name: MAIL.senderName, subject: MAIL.subject, body: plain, htmlBody: html });
    Logger.log('발송 완료: ' + MAIL.to.join(', ') + ' / 숨은 참조 ' + MAIL.bcc.join(', '));
  }
}

function fmtM(d, p) { return Utilities.formatDate(d, MAIL.tz, p); }
