/* =====================================================================
   2027 사주 이야기 · 앱 로직
   입력 폼 · 카드 넘기기 · 목차 · 요약 카드 이미지(Canvas) · 베타 피드백 복사 · 전체 PDF 저장
   ===================================================================== */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var state = {
    gender: 'female', calendar: 'solar', timeUnknown: false,
    report: null, data: null, idx: 0, scroll: {}, cur: false,
    fb: { rating: 0, easy: '', price: '' },
    pdfBusy: false, pdfUrl: null, pdfFile: null
  };

  var landing = $('#landing'), reader = $('#reader'), stage = $('#stage');
  var tocSheet = $('#tocSheet'), imgModal = $('#imgModal');
  var pdfOverlay = $('#pdfOverlay'), pdfModal = $('#pdfModal');
  var toastEl = $('#toast'), toastTimer = null;
  var PDF_FILENAME = '2027-나의사주이야기.pdf';

  // ---------------- 폼 초기화 ----------------
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function initForm() {
    var ySel = $('#fYear'), mSel = $('#fMonth'), dSel = $('#fDay'), hSel = $('#fHour'), miSel = $('#fMinute'), rInp = $('#fRegion');
    for (var y = 1940; y <= 2015; y++) addOpt(ySel, y, y + '년');
    ySel.value = '1990';
    for (var m = 1; m <= 12; m++) addOpt(mSel, m, m + '월');
    mSel.value = '5';
    for (var h = 0; h < 24; h++) addOpt(hSel, h, h + '시');
    hSel.value = '12';
    for (var mi = 0; mi < 60; mi++) addOpt(miSel, mi, mi + '분');
    miSel.value = '0';
    // 태어난 지역: 전국 시·도·시·군·구 자동완성 + 자유 입력
    var dl = $('#regionList');
    if (dl && SajuEngine.REGION_LIST) {
      SajuEngine.REGION_LIST.forEach(function (r) {
        if (r.key === 'none') return;
        var o = document.createElement('option');
        o.value = r.name; dl.appendChild(o);
      });
    }
    rInp.value = '서울';
    updateRegionHint();
    rInp.addEventListener('input', updateRegionHint);
    var regionNoneEl = $('#fRegionNone');
    var syncRegionNone = function () {
      rInp.disabled = !!regionNoneEl.checked;
      rInp.parentNode.classList.toggle('region-off', !!regionNoneEl.checked);
      updateRegionHint();
    };
    regionNoneEl.addEventListener('change', syncRegionNone);
    syncRegionNone();

    rebuildDays('15');

    $$('#segGender button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.gender = b.dataset.val;
        $$('#segGender button').forEach(function (x) { x.classList.toggle('on', x === b); });
      });
    });
    $$('#segCal button').forEach(function (b) {
      b.addEventListener('click', function () {
        state.calendar = b.dataset.val;
        $$('#segCal button').forEach(function (x) { x.classList.toggle('on', x === b); });
        rebuildDays(dSel.value);
      });
    });
    ySel.addEventListener('change', function () { rebuildDays(dSel.value); });
    mSel.addEventListener('change', function () { rebuildDays(dSel.value); });
    var timeUnknownEl = $('#fTimeUnknown');
    var syncTimeUnknown = function () {
      state.timeUnknown = !!timeUnknownEl.checked;
      var row = $('#timeRow');
      if (row) row.classList.toggle('off', state.timeUnknown);
      hSel.disabled = state.timeUnknown; miSel.disabled = state.timeUnknown;
      if (!state.timeUnknown) {
        if (!hSel.value) hSel.value = '12';
        if (!miSel.value) miSel.value = '0';
      }
    };
    timeUnknownEl.addEventListener('change', syncTimeUnknown);
    syncTimeUnknown();
    // 뒤로가기(bfcache)로 돌아왔을 때 브라우저가 체크 표시만 되살리는 경우까지 상태를 맞춘다
    window.addEventListener('pageshow', function () { syncTimeUnknown(); syncRegionNone(); });
    $('#goBtn').addEventListener('click', onGo);
    $('#sajuForm').addEventListener('submit', function (e) { e.preventDefault(); onGo(); });

    // 리더 버튼
    $('#prevBtn').addEventListener('click', function () { go(state.idx - 1, 'prev'); });
    $('#nextBtn').addEventListener('click', function () { go(state.idx + 1, 'next'); });
    $('#tocBtn').addEventListener('click', openToc);
    $('#tocBack').addEventListener('click', closeToc);
    $('#tocClose').addEventListener('click', closeToc);
    $('#homeBtn').addEventListener('click', goHome);
    $('#imBack').addEventListener('click', closeImgModal);
    $('#imClose').addEventListener('click', closeImgModal);
    $('#pdfTopBtn').addEventListener('click', startPdfExport);
    $('#pmBack').addEventListener('click', closePdfModal);
    $('#pmClose').addEventListener('click', closePdfModal);
    $('#pmShare').addEventListener('click', sharePdf);

    stage.addEventListener('click', onStageClick);

    // 스와이프
    var tsX = 0, tsY = 0, tsT = 0;
    stage.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) return;
      tsX = e.touches[0].clientX; tsY = e.touches[0].clientY; tsT = Date.now();
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (!state.report || e.changedTouches.length !== 1) return;
      var dx = e.changedTouches[0].clientX - tsX, dy = e.changedTouches[0].clientY - tsY;
      if (Date.now() - tsT > 700) return;
      if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        go(state.idx + (dx < 0 ? 1 : -1), dx < 0 ? 'next' : 'prev');
      }
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (!state.report || !reader.classList.contains('on')) return;
      if (imgModal.classList.contains('on') || tocSheet.classList.contains('on') || pdfModal.classList.contains('on') || state.pdfBusy) return;
      if (e.key === 'ArrowRight') go(state.idx + 1, 'next');
      if (e.key === 'ArrowLeft') go(state.idx - 1, 'prev');
    });
  }

  function addOpt(sel, val, text) {
    var o = document.createElement('option');
    o.value = String(val); o.textContent = text; sel.appendChild(o);
  }

  // 입력한 지역이 어디로 보정되는지 바로 보여 주는 안내
  function updateRegionHint() {
    var hint = $('#regionHint'), none = $('#fRegionNone').checked;
    if (!hint) return;
    hint.classList.remove('warn');
    if (none) { hint.textContent = '한국 표준시 그대로 풀어요. 지역에 따른 시각 보정을 하지 않아요.'; return; }
    var q = $('#fRegion').value.trim();
    var r = SajuEngine.resolveRegion(q);
    if (r.none) { hint.textContent = '한국 표준시 그대로 풀어요. 지역에 따른 시각 보정을 하지 않아요.'; return; }
    if (r.fallback) {
      if (!q) { hint.textContent = '비워 두면 서울 기준으로 보정해요. 도시 이름을 적으면 그곳 기준으로 바꿔요.'; return; }
      hint.textContent = '입력하신 지역을 찾지 못했어요. 이대로면 서울 기준으로 보정돼요.';
      hint.classList.add('warn');
      return;
    }
    var corr = Math.round(r.corr);
    var sign = corr < 0 ? '-' : (corr > 0 ? '+' : '');
    hint.textContent = r.name + ' 기준으로 보정해요. 경도 ' + r.lon.toFixed(2) + '° · 시각 보정 ' + sign + Math.abs(corr) + '분';
  }

  function rebuildDays(keep) {
    var y = +$('#fYear').value, m = +$('#fMonth').value;
    var dSel = $('#fDay'), hint = $('#dateHint');
    var maxDay = 31, note = '';
    if (state.calendar === 'solar') {
      maxDay = new Date(Date.UTC(y, m, 0)).getUTCDate();
      note = '양력 ' + y + '년 ' + m + '월';
    } else {
      var key = state.calendar === 'lunar_leap' ? -m : m;
      var lm = LunarMonth.fromYm(y, key);
      if (state.calendar === 'lunar_leap') {
        if (lm && lm.getMonth() === -m) { maxDay = lm.getDayCount(); note = y + '년 윤' + m + '월 · ' + maxDay + '일까지'; }
        else { maxDay = 30; note = y + '년에는 윤' + m + '월이 없어요'; }
      } else {
        if (lm && lm.getMonth() === -m) { maxDay = 30; note = y + '년 ' + m + '월은 윤달이에요 · 윤달을 골라 주세요'; }
        else { maxDay = lm ? lm.getDayCount() : 30; note = '음력 ' + y + '년 ' + m + '월 · ' + maxDay + '일까지'; }
      }
    }
    var prev = Math.min(+keep || 1, maxDay);
    dSel.innerHTML = '';
    for (var d = 1; d <= maxDay; d++) addOpt(dSel, d, d + '일');
    dSel.value = String(prev);
    hint.textContent = note;
  }

  // ---------------- 계산 · 리포트 ----------------
  function onGo() {
    var btn = $('#goBtn');
    if (btn.disabled) return;
    var errEl = $('#formErr');
    errEl.hidden = true; errEl.textContent = '';
    var inp = {
      name: $('#fName').value.trim(),
      gender: state.gender,
      calendar: state.calendar,
      year: +$('#fYear').value,
      month: +$('#fMonth').value,
      day: +$('#fDay').value,
      hour: state.timeUnknown ? null : +$('#fHour').value,
      minute: state.timeUnknown ? null : +$('#fMinute').value,
      region: $('#fRegion').value.trim(),
      regionNone: $('#fRegionNone').checked
    };
    btn.disabled = true; btn.textContent = '사주를 읽는 중…';
    setTimeout(function () {
      var shownReader = false;
      try {
        var data = SajuEngine.compute(inp);
        var rep = SajuContent.buildReport(data);
        state.data = data; state.report = rep; state.idx = 0; state.scroll = {};
        state.fb = { rating: 0, easy: '', price: '' };
        landing.style.display = 'none';
        reader.classList.add('on');
        shownReader = true;
        buildDots(); buildToc();
        go(0, 'none');
        window.scrollTo(0, 0);
      } catch (err) {
        // 리포트 화면을 연 뒤에 문제가 생겼다면 빈 화면이 남지 않도록 입력 화면으로 되돌린다
        if (shownReader) {
          reader.classList.remove('on');
          landing.style.display = '';
          stage.innerHTML = '';
          state.report = null; state.cur = false; state.idx = 0;
        }
        errEl.textContent = (err && err.message) ? err.message : '입력을 확인해 주세요.';
        errEl.hidden = false;
        try { errEl.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e2) {}
      } finally {
        btn.disabled = false; btn.textContent = '나의 2027 사주 보기';
      }
    }, 30);
  }

  function sectionOf(i) {
    var sec = 0, r = state.report;
    for (var s = 0; s < r.sections.length; s++) if (r.sections[s].card <= i) sec = s;
    return sec;
  }

  function buildDots() {
    var dots = $('#dots'); dots.innerHTML = '';
    state.report.sections.forEach(function (sec, si) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'dot'; b.dataset.sec = si;
      b.setAttribute('aria-label', sec.title);
      b.addEventListener('click', function () { go(sec.card, state.idx < sec.card ? 'next' : 'prev'); });
      dots.appendChild(b);
    });
  }

  function buildToc() {
    var list = $('#tocList'); list.innerHTML = '';
    state.report.sections.forEach(function (sec, si) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'toc-row'; b.dataset.sec = si;
      b.innerHTML = '<span class="n">' + pad2(si + 1) + '</span><span class="t"><b>' + sec.title + '</b><span>' + sec.sub + '</span></span>';
      b.addEventListener('click', function () { closeToc(); go(sec.card, state.idx < sec.card ? 'next' : 'prev'); });
      list.appendChild(b);
    });
  }

  function go(i, dir) {
    var r = state.report;
    if (!r) return;
    i = Math.max(0, Math.min(r.cards.length - 1, i));
    var oldEl = stage.firstElementChild;
    if (oldEl && state.cur !== false) state.scroll[state.idx] = oldEl.scrollTop;
    state.idx = i; state.cur = i;
    var c = r.cards[i];
    var cls = 'card' + (c.kind === 'cover' ? ' cover' : '') + (c.kind === 'closing' ? ' closing' : '') + (c.kind === 'feedback' ? ' feedback' : '') + (c.kind === 'top3' ? ' top3' : '') + (c.kind === 'dayun' ? ' dayun' : '');
    stage.innerHTML = '<article class="' + cls + '" data-idx="' + i + '">' + c.html + '</article>';
    var el = stage.firstElementChild;
    if (dir === 'next') el.classList.add('slide-next'); else if (dir === 'prev') el.classList.add('slide-prev');
    el.scrollTop = state.scroll[i] || 0;
    updateChrome();
  }

  function updateChrome() {
    var r = state.report, i = state.idx, total = r.cards.length;
    $('#progressBar').style.width = ((i + 1) / total * 100).toFixed(2) + '%';
    $('#pageNum').textContent = (i + 1) + ' / ' + total;
    $('#prevBtn').disabled = i <= 0;
    $('#nextBtn').disabled = i >= total - 1;
    var sec = sectionOf(i);
    $('#topTitle').textContent = r.sections[sec].title;
    $$('#dots .dot').forEach(function (d, si) { d.classList.toggle('on', si === sec); });
    $$('#tocList .toc-row').forEach(function (d, si) { d.classList.toggle('on', si === sec); });
  }

  function openToc() { tocSheet.classList.add('on'); tocSheet.setAttribute('aria-hidden', 'false'); }
  function closeToc() { tocSheet.classList.remove('on'); tocSheet.setAttribute('aria-hidden', 'true'); }
  function goHome() {
    closeToc(); closeImgModal(); closePdfModal();
    revokePdfUrl();
    clearPdfStage();
    reader.classList.remove('on');
    landing.style.display = '';
    state.report = null; state.cur = false; state.idx = 0; state.scroll = {};
    stage.innerHTML = '';
    landing.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  // ---------------- 카드 내 버튼 (위임) ----------------
  function onStageClick(e) {
    var t = e.target;
    var home = t.closest('[data-action="home"]');
    if (home) { goHome(); return; }
    var pdfBtn = t.closest('[data-pdf-btn]');
    if (pdfBtn) { startPdfExport(); return; }
    var saveBtn = t.closest('#saveCardBtn');
    if (saveBtn) { openSummaryImage(); return; }
    var fbOpt = t.closest('.fb-opt');
    if (fbOpt) { onFbOpt(fbOpt); return; }
    var copyBtn = t.closest('#fbCopyBtn');
    if (copyBtn) { onCopyFeedback(); return; }
  }

  function onFbOpt(btn) {
    var block = btn.closest('.fb-block');
    var key = block.dataset.fb;
    var val = btn.dataset.val;
    if (key === 'rating') {
      state.fb.rating = +val;
      $$('.fb-opt', block).forEach(function (b, i) { b.classList.toggle('on', i < state.fb.rating); });
    } else {
      state.fb[key] = val;
      $$('.fb-opt', block).forEach(function (b) { b.classList.toggle('on', b === btn); });
    }
  }

  function composeFeedback() {
    var fb = state.fb;
    var textEl = $('#fbText');
    var text = textEl ? textEl.value.trim() : '';
    var stars = fb.rating ? '★★★★★'.slice(0, fb.rating) + '☆☆☆☆☆'.slice(0, 5 - fb.rating) + ' ' + fb.rating + '점' : '아직 없음';
    return [
      '[2027 사주 리포트 베타 후기]',
      '별점: ' + stars,
      '읽기: ' + (fb.easy || '아직 없음'),
      '가격: ' + (fb.price || '아직 없음'),
      '한 줄: ' + (text || '없음')
    ].join('\n');
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, text.length);
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function onCopyFeedback() {
    var text = composeFeedback();
    copyText(text).then(function () {
      var hint = $('#fbHint');
      if (hint) { hint.textContent = '복사됐어요! 카카오톡 대화창에 길게 눌러 붙여넣고 보내 주세요.'; hint.classList.add('ok'); }
      showToast('후기가 복사됐어요. 카톡에 붙여넣어 보내 주세요.');
    });
  }

  function showToast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, 2600);
  }

  // ---------------- 45장 전체 PDF 저장 (100% 브라우저 안) ----------------
  function setPdfButtonsDisabled(busy) {
    var btns = $$('#pdfTopBtn, .pdf-cta');
    btns.forEach(function (b) { b.disabled = busy; });
  }

  function updatePdfProgress(done, total) {
    var st = $('#pdfStatus'), bar = $('#pdfBar');
    var shown = Math.min(done + 1, total);
    if (st) st.textContent = 'PDF 만드는 중... ' + shown + ' / ' + total + '장';
    if (bar) bar.style.width = (total ? (done / total * 100) : 0).toFixed(1) + '%';
  }

  function openPdfOverlay(total) {
    updatePdfProgress(0, total);
    pdfOverlay.classList.add('on'); pdfOverlay.setAttribute('aria-hidden', 'false');
  }
  function closePdfOverlay() {
    pdfOverlay.classList.remove('on'); pdfOverlay.setAttribute('aria-hidden', 'true');
  }
  function clearPdfStage() {
    var st = document.getElementById('pdfStage');
    if (st) st.innerHTML = '';
  }
  function closePdfModal() {
    pdfModal.classList.remove('on'); pdfModal.setAttribute('aria-hidden', 'true');
  }

  function startPdfExport() {
    if (state.pdfBusy || !state.report) return;
    if (!window.SajuPdf || !window.html2canvas || !(window.jspdf && window.jspdf.jsPDF)) {
      showToast('PDF 도구를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 다시 시도해 주세요.');
      return;
    }
    state.pdfBusy = true;
    setPdfButtonsDisabled(true);
    openPdfOverlay(state.report.cards.length);
    var report = state.report;
    SajuPdf.build(report, { onProgress: updatePdfProgress }).then(function (res) {
      state.pdfBusy = false;
      setPdfButtonsDisabled(false);
      clearPdfStage();
      closePdfOverlay();
      finishPdfExport(res);
    }).catch(function (err) {
      state.pdfBusy = false;
      setPdfButtonsDisabled(false);
      clearPdfStage();
      closePdfOverlay();
      showToast('PDF를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
      if (window.console && console.warn) console.warn('PDF export failed:', err);
    });
  }

  function revokePdfUrl() {
    if (state.pdfUrl) {
      try { URL.revokeObjectURL(state.pdfUrl); } catch (e) {}
    }
    state.pdfUrl = null; state.pdfFile = null;
  }

  function triggerDownload(url, name) {
    var a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener';
    a.style.position = 'fixed'; a.style.left = '-1000px'; a.style.opacity = '0';
    document.body.appendChild(a);
    try { a.click(); } catch (e) {}
    setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 400);
  }

  function finishPdfExport(res) {
    revokePdfUrl();
    var name = res.filename || PDF_FILENAME;
    var url = URL.createObjectURL(res.blob);
    state.pdfUrl = url;
    var mb = res.blob.size / 1048576;
    var sizeTxt = mb >= 1 ? mb.toFixed(1) + 'MB' : Math.round(res.blob.size / 1024) + 'KB';
    var sec = (res.elapsedMs / 1000).toFixed(res.elapsedMs >= 10000 ? 0 : 1);
    $('#pmInfo').textContent = res.pages + '장 · ' + sizeTxt + ' · ' + sec + '초 · ' + name;
    var a = $('#pmDownload');
    a.href = url; a.setAttribute('download', name);
    // 공유 시트(파일 저장)를 지원하는 기기(아이폰·안드로이드 크롬)면 공유 버튼도 보여 준다
    var shareBtn = $('#pmShare');
    state.pdfFile = null;
    try { state.pdfFile = new File([res.blob], name, { type: 'application/pdf' }); } catch (e) { state.pdfFile = null; }
    var canShare = false;
    if (state.pdfFile && navigator.share && navigator.canShare) {
      try { canShare = navigator.canShare({ files: [state.pdfFile] }); } catch (e) { canShare = false; }
    }
    shareBtn.hidden = !canShare;
    pdfModal.classList.add('on'); pdfModal.setAttribute('aria-hidden', 'false');
    triggerDownload(url, name);
  }

  function sharePdf() {
    if (!state.pdfFile || !navigator.share) return;
    navigator.share({
      files: [state.pdfFile],
      title: '2027, 나의 사주 이야기',
      text: '2027 정미년 맞춤 사주 이야기 · 45장'
    }).catch(function () {});
  }

  // ---------------- 요약 카드 이미지 (Canvas) ----------------
  function closeImgModal() { imgModal.classList.remove('on'); imgModal.setAttribute('aria-hidden', 'true'); }

  function openSummaryImage() {
    var sum = state.report && state.report.summary;
    if (!sum) return;
    var ready = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
    var timeout = new Promise(function (res) { setTimeout(res, 1500); });
    Promise.race([ready, timeout]).then(function () {
      try {
        var canvas = drawSummary(sum);
        var url = canvas.toDataURL('image/png');
        $('#imPreview').src = url;
        var a = $('#imDownload');
        a.href = url; a.setAttribute('download', '2027-saju-summary.png');
        imgModal.classList.add('on'); imgModal.setAttribute('aria-hidden', 'false');
      } catch (err) {
        showToast('이미지를 만들지 못했어요. 화면을 캡처해 저장해 주세요.');
      }
    });
  }

  function drawSummary(sum) {
    var W = 1080, H = 1350;
    var c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d');
    var SERIF = '"Noto Serif KR", "NotoSerifKR", "Apple SD Gothic Neo", serif';
    var SANS = '"Noto Sans KR", "NotoSansKR", "Apple SD Gothic Neo", sans-serif';
    var CINZEL = '"Cinzel", "Noto Sans KR", serif';
    // 배경 + 프레임
    x.fillStyle = '#F4EFE6'; x.fillRect(0, 0, W, H);
    var g = x.createRadialGradient(W / 2, 300, 40, W / 2, 300, 640);
    g.addColorStop(0, 'rgba(200,176,138,0.20)'); g.addColorStop(1, 'rgba(200,176,138,0)');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = '#C8B08A'; x.lineWidth = 2; x.strokeRect(36, 36, W - 72, H - 72);
    x.strokeStyle = 'rgba(200,176,138,0.55)'; x.lineWidth = 1; x.setLineDash([6, 7]); x.strokeRect(50, 50, W - 100, H - 100); x.setLineDash([]);

    function centerText(text, y, font, color, spacing) {
      x.font = font; x.fillStyle = color; x.textBaseline = 'alphabetic';
      if (!spacing) { x.textAlign = 'center'; x.fillText(text, W / 2, y); return; }
      var total = 0, i;
      for (i = 0; i < text.length; i++) total += x.measureText(text[i]).width + spacing;
      total -= spacing;
      var cx = (W - total) / 2; x.textAlign = 'left';
      for (i = 0; i < text.length; i++) { x.fillText(text[i], cx, y); cx += x.measureText(text[i]).width + spacing; }
    }
    function wrapLines(text, font, maxW) {
      x.font = font;
      var lines = [], line = '';
      for (var i = 0; i < text.length; i++) {
        var ch = text[i];
        if (ch === '\n') { lines.push(line); line = ''; continue; }
        if (x.measureText(line + ch).width > maxW && line) { lines.push(line); line = ch; }
        else line += ch;
      }
      if (line) lines.push(line);
      return lines;
    }

    centerText('SAJU STORY · 2027', 128, '500 22px ' + CINZEL, '#A4875A', 8);
    centerText('2027', 300, '400 138px ' + CINZEL, '#23201E', 10);
    centerText(sum.keyword, 368, '700 44px ' + SERIF, '#8C3B3E', 0);
    x.strokeStyle = '#C8B08A'; x.lineWidth = 2; x.beginPath(); x.moveTo(W / 2 - 34, 402); x.lineTo(W / 2 + 34, 402); x.stroke();

    // 요약 행
    var rows = [
      ['좋은 달', sum.best.join(' · ')],
      ['조심할 달', sum.care.join(' · ')],
      ['귀인과 인연', sum.luck],
      ['한 줄 처방', sum.rx]
    ];
    var y = 464, left = 110, valX = 268, valW = W - valX - 110;
    rows.forEach(function (r) {
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.font = '500 24px ' + SANS; x.fillStyle = '#877D70'; x.fillText(r[0], left, y);
      var font = '500 31px ' + SANS; var lines = wrapLines(r[1], font, valW);
      x.font = font; x.fillStyle = '#23201E';
      lines.forEach(function (ln, li) { x.fillText(ln, valX, y + li * 44); });
      var rowH = Math.max(1, lines.length) * 44;
      y += rowH + 20;
      x.strokeStyle = '#E2D9C9'; x.lineWidth = 1; x.beginPath(); x.moveTo(left, y - 24); x.lineTo(W - 110, y - 24); x.stroke();
      y += 12;
    });

    // 올해의 문장
    var quoteY = Math.max(y + 40, 800);
    centerText('올해의 문장', quoteY, '500 23px ' + SANS, '#877D70', 4);
    var qLines = wrapLines(sum.quote, '700 42px ' + SERIF, W - 220);
    x.font = '700 42px ' + SERIF; x.fillStyle = '#23201E'; x.textAlign = 'center';
    qLines.slice(0, 3).forEach(function (ln, i) { x.fillText(ln, W / 2, quoteY + 66 + i * 62); });

    // 하단
    x.strokeStyle = '#C8B08A'; x.lineWidth = 1; x.beginPath(); x.moveTo(W / 2 - 22, H - 196); x.lineTo(W / 2 + 22, H - 196); x.stroke();
    centerText(sum.name + ' 님의 2027 사주 이야기', H - 148, '600 27px ' + SERIF, '#23201E', 0);
    centerText('rin151129.github.io/simmi_games/t-vkh9dl9apt0sxl', H - 108, '400 20px ' + SANS, '#877D70', 2);
    return c;
  }

  // 시작
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initForm);
  else initForm();
})();
