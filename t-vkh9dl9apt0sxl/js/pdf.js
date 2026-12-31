/* =====================================================================
   2027 사주 이야기 · 45장 전체 PDF 저장
   - 100% 브라우저 안에서 생성 (서버 전송 0 · 저장 0)
   - 카드 1장 = 9:16 페이지 1장 (390 × 693 pt, 108 × 192 mm)
   - html2canvas(로컬 번들)로 카드 DOM을 캡처 → jsPDF(로컬 번들)에 JPEG로 삽입
   - 카드가 페이지보다 길면, 레이아웃 폭을 390→480px까지 넓혀 보고
     비율에 맞춰 축소해 글자 잘림 없이 9:16 한 장에 담는다.
   ===================================================================== */
(function () {
  'use strict';
  var global = typeof window !== 'undefined' ? window : this;

  var PAGE_W = 390, PAGE_H = 693;   // 9:16 (pt = CSS px 기준 390×693)
  var PDF_W = 390, PDF_H = 693;     // jsPDF 페이지 크기 (pt)
  var SCALE = 2;                     // 캔버스 배율 → 780 × 1386 px
  var JPEG_Q = 0.88;
  var WIDTH_STEP = 10, WIDTH_MIN = 390, WIDTH_MAX = 480;
  var PAPER = '#FAF7F2';
  var FILENAME = '2027-나의사주이야기.pdf';
  var KIND_CLS = { cover: ' cover', closing: ' closing', feedback: ' feedback', top3: ' top3', dayun: ' dayun' };

  function ensureStage() {
    var stage = document.getElementById('pdfStage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'pdfStage';
      stage.setAttribute('aria-hidden', 'true');
      var host = document.getElementById('app') || document.body;
      host.appendChild(stage);
    }
    return stage;
  }

  function nextFrame() {
    return new Promise(function (res) {
      var done = false;
      function go() { if (done) return; done = true; res(); }
      if (window.requestAnimationFrame) requestAnimationFrame(function () { setTimeout(go, 0); });
      setTimeout(go, 80);
    });
  }

  function fontsReady() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    try {
      ['700 28px "Noto Serif KR"', '600 18px "Noto Serif KR"', '400 16px "Noto Sans KR"', '600 13px "Noto Sans KR"',
        '400 44px "Cinzel"', 'italic 500 15px "Cormorant Garamond"'].forEach(function (f) { document.fonts.load(f); });
    } catch (e) { /* ignore */ }
    var ready = document.fonts.ready;
    var timeout = new Promise(function (res) { setTimeout(res, 4000); });
    return Promise.race([ready, timeout]);
  }

  function applyLayout(el, W, k) {
    el.style.width = W + 'px';
    el.style.left = ((PAGE_W - W * k) / 2) + 'px';
    el.style.top = '0px';
    el.style.transformOrigin = 'top left';
    el.style.transform = 'scale(' + k + ')';
    el.style.height = (PAGE_H / k) + 'px';
  }

  // 페이지 밖으로 삐져나온 양(px) — 글자 잘림 방지용 안전 점검
  function overflowAmount(el, page) {
    var pr = page.getBoundingClientRect();
    var worst = 0;
    var nodes = el.querySelectorAll('*');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      var r = n.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      var cs = window.getComputedStyle(n);
      if (cs.position === 'fixed') continue;
      var over = Math.max(r.right - pr.right, pr.left - r.left, r.bottom - pr.bottom, pr.top - r.top);
      if (over > worst) worst = over;
    }
    return worst;
  }

  function prepare(stage, card) {
    var page = stage.querySelector('.pdf-page');
    if (!page) {
      page = document.createElement('div');
      page.className = 'pdf-page';
      stage.appendChild(page);
    }
    page.className = 'pdf-page';
    page.style.width = PAGE_W + 'px';
    page.style.height = PAGE_H + 'px';
    page.style.background = PAPER;
    page.innerHTML = '<article class="card pdf-card' + (KIND_CLS[card.kind] || '') + '">' + card.html + '</article>';
    var el = page.firstElementChild;
    el.style.left = '0px'; el.style.top = '0px';
    el.style.transform = 'none'; el.style.transformOrigin = 'top left';
    el.style.height = 'auto'; el.style.width = WIDTH_MIN + 'px';

    // 1) 390~480px 레이아웃 폭을 넓혀 가며 9:16 한 장에 비율 그대로 들어가는 첫 폭을 찾는다
    var W = WIDTH_MIN, H = 0, found = false;
    for (W = WIDTH_MIN; W <= WIDTH_MAX; W += WIDTH_STEP) {
      el.style.width = W + 'px';
      H = el.getBoundingClientRect().height;
      if (H * PAGE_W / W <= PAGE_H + 0.01) { found = true; break; }
    }
    if (!found) {
      W = WIDTH_MAX;
      el.style.width = W + 'px';
      H = el.getBoundingClientRect().height;
    }
    var k = Math.min(PAGE_W / W, PAGE_H / H);
    applyLayout(el, W, k);

    // 2) 넘침이 있으면 조금 더 줄여서 담는다 (이름이 길거나 글줄이 많은 경우 안전장치)
    var over = overflowAmount(el, page);
    var tries = 0;
    while (over > 0.5 && tries < 8) {
      k *= 0.98;
      applyLayout(el, W, k);
      over = overflowAmount(el, page);
      tries++;
    }

    // 3) 페이지 바탕색 = 카드 바탕색 (축소된 카드 양옆 여백도 같은 색으로)
    var bg = PAPER;
    try {
      var bc = window.getComputedStyle(el).backgroundColor;
      if (bc && bc !== 'rgba(0, 0, 0, 0)' && bc !== 'transparent') bg = bc;
    } catch (e) { /* ignore */ }
    page.style.background = bg;

    return { page: page, bg: bg, width: W, scale: k, natH: H, overflow: over };
  }

  function build(report, opts) {
    opts = opts || {};
    var cards = (report && report.cards) || [];
    if (!cards.length) return Promise.reject(new Error('no cards'));
    if (!window.html2canvas) return Promise.reject(new Error('html2canvas missing'));
    var JsPDF = (window.jspdf && window.jspdf.jsPDF) || window.jsPDF;
    if (!JsPDF) return Promise.reject(new Error('jsPDF missing'));

    var t0 = (window.performance && performance.now) ? performance.now() : Date.now();
    var total = cards.length;
    var warnings = [];
    var stage = ensureStage();
    var doc = new JsPDF({ orientation: 'portrait', unit: 'pt', format: [PDF_W, PDF_H], compress: true });
    var i = 0;

    if (opts.onProgress) opts.onProgress(0, total);

    function step() {
      if (i >= total) {
        var blob = doc.output('blob');
        var t1 = (window.performance && performance.now) ? performance.now() : Date.now();
        if (opts.onProgress) opts.onProgress(total, total);
        return Promise.resolve({ blob: blob, pages: total, elapsedMs: Math.round(t1 - t0), warnings: warnings, filename: FILENAME });
      }
      if (opts.onProgress) opts.onProgress(i, total);
      return nextFrame().then(function () {
        var info = prepare(stage, cards[i]);
        if (info.overflow > 0.5) warnings.push({ page: i + 1, kind: cards[i].kind, overflow: +info.overflow.toFixed(2) });
        return window.html2canvas(info.page, {
          scale: SCALE,
          backgroundColor: info.bg,
          logging: false,
          useCORS: false,
          width: PAGE_W,
          height: PAGE_H,
          scrollX: 0,
          scrollY: 0
        }).then(function (canvas) {
          var data = canvas.toDataURL('image/jpeg', JPEG_Q);
          canvas.width = 0; canvas.height = 0;
          if (i > 0) doc.addPage([PDF_W, PDF_H], 'portrait');
          doc.addImage(data, 'JPEG', 0, 0, PDF_W, PDF_H, undefined, 'FAST');
          i++;
          return nextFrame().then(step);
        });
      });
    }

    return fontsReady().then(step);
  }

  global.SajuPdf = { build: build, PAGE_W: PAGE_W, PAGE_H: PAGE_H, FILENAME: FILENAME };
})(typeof window !== 'undefined' ? window : this);
