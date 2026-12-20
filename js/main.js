(function () {
  "use strict";
  var C = window.WEDDING_CONFIG;
  var doc = document;
  doc.documentElement.classList.add("js");
  var $ = function (s, r) { return (r || doc).querySelector(s); };
  var isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);

  /* ---------- 토스트 / 클립보드 ---------- */
  var toastEl = $("#toast"), toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("is-show"); }, 1800);
  }
  function copyText(text, msg) {
    function done() { toast(msg || "클립보드에 복사되었습니다"); }
    function legacy() {
      var ta = doc.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", "");
      ta.style.cssText = "position:fixed;top:0;left:0;opacity:0";
      doc.body.appendChild(ta); ta.select();
      try { doc.execCommand("copy"); done(); } catch (e) { toast("복사하지 못했습니다"); }
      doc.body.removeChild(ta);
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, legacy);
    } else { legacy(); }
  }
  doc.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (b) copyText(b.getAttribute("data-copy"), b.getAttribute("data-copy-msg"));
  });

  // Apps Script 로 전송. 서버가 처리를 마치고 "ok" 를 돌려줘야 성공
  function post(body) {
    return fetch(C.appsScriptUrl, { method: "POST", body: body })
      .then(function (r) { return r.text(); })
      .then(function (t) { if (t !== "ok") throw new Error(t); });
  }

  /* ---------- 스크롤 등장 애니메이션 ---------- */
  var reveals = doc.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-visible"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* ---------- 달력 (2027년 3월) ---------- */
  (function calendar() {
    var parts = C.weddingDate.split("-").map(Number);
    var y = parts[0], m = parts[1], wd = parts[2];
    var first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
    var last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var dows = ["일", "월", "화", "수", "목", "금", "토"];
    var h = '<div class="cal__title">' + y + "년 " + m + "월</div><div class=\"cal__grid\">";
    dows.forEach(function (d, i) {
      h += '<div class="cal__dow' + (i === 0 ? " is-sun" : i === 6 ? " is-sat" : "") + '">' + d + "</div>";
    });
    for (var i = 0; i < first; i++) h += "<div></div>";
    for (var d = 1; d <= last; d++) {
      var dow = (first + d - 1) % 7, cls = "cal__day";
      if (dow === 0) cls += " is-sun"; else if (dow === 6) cls += " is-sat";
      if (C.holidays.indexOf(d) > -1) cls += " is-holiday";
      if (d === wd) cls += " is-wedding";
      h += '<div class="' + cls + '"><span>' + d + "</span></div>";
    }
    $("#calendar").innerHTML = h + "</div>";
  })();

  /* ---------- D-day (KST) ---------- */
  (function dday() {
    var p = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" })
      .format(new Date()).split("-").map(Number);
    var today = Date.UTC(p[0], p[1] - 1, p[2]);
    var t = C.weddingDate.split("-").map(Number);
    var diff = Math.round((Date.UTC(t[0], t[1] - 1, t[2]) - today) / 86400000);
    var v = $("#dday"), tx = $("#dday-text");
    if (diff > 0) { v.textContent = "D-" + diff; tx.textContent = "결혼식까지 " + diff + "일 남았습니다"; }
    else if (diff === 0) { v.textContent = "D-Day"; tx.textContent = "오늘 결혼합니다"; }
    else { v.textContent = "D+" + (-diff); tx.textContent = "함께해 주셔서 감사합니다"; }
  })();

  /* ---------- 지도 길찾기 버튼 ---------- */
  function hasCoords() { return typeof C.lat === "number" && typeof C.lng === "number"; }
  function buildLinks() {
    var name = C.venueName, lat = C.lat, lng = C.lng, e = encodeURIComponent, app = "io.github.wedding-jhoon-sua";
    var kakaoWeb = C.kakaoPlaceId ? "https://map.kakao.com/link/to/" + C.kakaoPlaceId
                 : hasCoords() ? "https://map.kakao.com/link/to/" + e(name) + "," + lat + "," + lng
                 : "https://map.kakao.com/link/search/" + e(name);
    return {
      naver: {
        app: hasCoords() ? "nmap://route/public?dlat=" + lat + "&dlng=" + lng + "&dname=" + e(name) + "&appname=" + app
                         : C.placeLinks.naver,
        // 모바일 웹은 길찾기 대신 '앱 설치' 안내만 띄우므로, 길찾기 버튼이 있는 장소 페이지로 보냄
        web: isMobile ? "https://m.place.naver.com/place/" + C.naverPlaceId + "/location"
           : hasCoords() ? "https://map.naver.com/p/directions/-/" + lng + "," + lat + "," + e(name) + "," + C.naverPlaceId + ",PLACE_POI/-/transit"
           : C.placeLinks.naver
      },
      kakao: {
        app: hasCoords() ? "kakaomap://route?ep=" + lat + "," + lng + "&by=PUBLICTRANSIT"
                         : (C.kakaoPlaceId ? "kakaomap://place?id=" + C.kakaoPlaceId : "kakaomap://search?q=" + e(name)),
        web: kakaoWeb
      },
      tmap: {
        // 공식 문서가 없어 두 가지 파라미터 형식을 함께 보냄 (goal* = 널리 쓰이는 형식, rGo* = iOS 에서 보고된 형식)
        app: hasCoords() ? "tmap://route?goalname=" + e(name) + "&goalx=" + lng + "&goaly=" + lat +
                           "&rGoName=" + e(name) + "&rGoX=" + lng + "&rGoY=" + lat
                         : C.placeLinks.tmap,
        web: C.placeLinks.tmap
      }
    };
  }
  (function mapLinks() {
    doc.querySelectorAll("[data-map]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-map");
        var l = buildLinks()[key];
        if (!isMobile) { window.open(l.web, "_blank", "noopener"); return; }
        // 앱 실행 시도 → 1.5초 뒤에도 화면이 그대로면 앱이 없는 것으로 보고 웹으로 이동
        var left = false;
        var onHide = function () { if (doc.hidden) left = true; };
        doc.addEventListener("visibilitychange", onHide);
        window.location.href = l.app;
        setTimeout(function () {
          doc.removeEventListener("visibilitychange", onHide);
          if (!left && !doc.hidden) window.location.href = l.web;
        }, 1500);
      });
    });
  })();

  /* ---------- 카카오맵 임베드 ---------- */
  (function embedMap() {
    var fb = $("#map-fallback");
    function showCard(msg) {
      fb.innerHTML = "<div><p style=\"font-weight:700;margin-bottom:4px\">" + C.venueName + "</p><p>" + C.venueAddress + "</p>" +
        (msg ? "<p style=\"margin-top:10px;font-size:12px;opacity:.7\">" + msg + "</p>" : "") + "</div>";
    }
    if (!C.kakaoJsKey) { showCard("config.js 의 kakaoJsKey 를 입력하면 이곳에 카카오맵이 표시됩니다."); return; }
    function draw(lat, lng) {
      var pos = new kakao.maps.LatLng(lat, lng);
      var map = new kakao.maps.Map($("#map"), { center: pos, level: 3 });
      new kakao.maps.Marker({ position: pos, map: map, title: C.venueName });
      fb.remove();
    }
    function locate() {
      if (hasCoords()) { draw(C.lat, C.lng); return; }
      var ps = new kakao.maps.services.Places();
      ps.keywordSearch(C.venueName, function (data, status) {
        if (status === kakao.maps.services.Status.OK && data.length) {
          var hit = data.filter(function (d) { return d.id === C.kakaoPlaceId; })[0] || data[0];
          C.lat = parseFloat(hit.y); C.lng = parseFloat(hit.x);
          draw(C.lat, C.lng); return;
        }
        new kakao.maps.services.Geocoder().addressSearch(C.venueAddress, function (res, st) {
          if (st === kakao.maps.services.Status.OK && res.length) {
            C.lat = parseFloat(res[0].y); C.lng = parseFloat(res[0].x); draw(C.lat, C.lng);
          } else { showCard("지도를 불러오지 못했습니다."); }
        });
      });
    }
    var s = doc.createElement("script");
    s.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + encodeURIComponent(C.kakaoJsKey) + "&libraries=services&autoload=false";
    s.onerror = function () { showCard("지도를 불러오지 못했습니다."); };
    s.onload = function () {
      try { kakao.maps.load(locate); } catch (err) { showCard("지도를 불러오지 못했습니다."); }
    };
    doc.head.appendChild(s);
  })();

  /* ---------- 계좌 ---------- */
  (function accounts() {
    var chev = '<svg class="acc__chev ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
    var copyIco = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/></svg>';
    var h = "";
    C.accounts.forEach(function (g, gi) {
      h += '<div class="acc is-open" id="acc' + gi + '"><button class="acc__head" type="button" aria-expanded="true"><span>' + g.side + "</span>" + chev + '</button><div class="acc__body">';
      g.rows.forEach(function (r) {
        var full = r.bank + " " + r.number;
        h += '<button class="acc__row" type="button" data-copy="' + full + '" data-copy-msg="' + r.rel + ' ' + r.name + ' 계좌번호가 복사되었습니다">' +
          '<span><span class="acc__who">' + r.rel + "<b>" + r.name + '</b></span><span class="acc__num">' + full + "</span></span>" + copyIco + "</button>";
      });
      h += "</div></div>";
    });
    var box = $("#accounts");
    box.innerHTML = h;
    box.addEventListener("click", function (e) {
      var head = e.target.closest(".acc__head");
      if (!head) return;
      var acc = head.parentNode, open = acc.classList.toggle("is-open");
      head.setAttribute("aria-expanded", open);
    });
  })();

  /* ---------- 사진첩 + 모달 ---------- */
  (function gallery() {
    var photos = window.WEDDING_PHOTOS || [];
    var grid = $("#gallery-grid");
    var srcs = photos.map(function (p) { return p.src; });
    var COLS = Math.min(4, photos.length);
    var size = photos.map(function (p) { return String(p.ratio || "1:1").split(":").map(Number); });
    var k = size.map(function (s) { return s[1] / s[0]; });   // 너비 1 당 높이

    // 1) photos.js 순서 그대로 1열 위→아래, 2열 위→아래… 로 채우고, 끊는 위치만 열 높이가 가장 고르게 고름
    var best = null;
    if (COLS) (function cut(from, left, parts) {
      if (left === 1) {
        var all = parts.concat([[from, photos.length]]);
        var sums = all.map(function (r) { var t = 0; for (var i = r[0]; i < r[1]; i++) t += k[i]; return t; });
        var spread = Math.max.apply(null, sums) - Math.min.apply(null, sums);
        if (!best || spread < best.spread) best = { spread: spread, parts: all, sums: sums };
        return;
      }
      for (var to = from + 1; to <= photos.length - left + 1; to++) cut(to, left - 1, parts.concat([[from, to]]));
    })(0, COLS, []);
    var cols = !best ? [] : best.parts.map(function (r, c) {
      var items = [];
      for (var i = r[0]; i < r[1]; i++) items.push(i);
      return { items: items, sum: best.sums[c] };
    });
    cols.forEach(function (col) {
      col.el = doc.createElement("div"); col.el.className = "gallery__col";
      col.items.forEach(function (idx) {
        var b = doc.createElement("button");
        b.type = "button"; b.className = "gallery__item"; b.setAttribute("aria-label", "사진 " + (idx + 1) + " 확대");
        b.style.aspectRatio = size[idx][0] + " / " + size[idx][1];
        var img = doc.createElement("img");
        img.src = photos[idx].src; img.alt = ""; img.loading = "lazy";
        img.onerror = function () { img.remove(); };
        b.appendChild(img);
        b.addEventListener("click", function () { show(idx); });
        col.el.appendChild(b);
      });
      grid.appendChild(col.el);
    });

    // 2) 남은 높이 차이는 열 너비로 맞춤: 모든 열 높이 H 가 같고 (열 너비 합 + 여백) = 전체 폭
    //    열 높이 = 너비 × sum + 여백 × (장수 - 1)  →  H 를 구한 뒤 열마다 너비를 역산
    function layout() {
      var W = grid.clientWidth, gap = parseFloat(getComputedStyle(grid).columnGap) || 0, inv = 0, adj = 0;
      if (!W || !COLS) return;
      cols.forEach(function (col) { inv += 1 / col.sum; adj += (col.items.length - 1) / col.sum; });
      var H = (W - gap * (COLS - 1) + gap * adj) / inv;
      cols.forEach(function (col) { col.el.style.width = (H - gap * (col.items.length - 1)) / col.sum + "px"; });
    }
    layout();
    window.addEventListener("resize", layout);


    var modal = $("#modal"), mimg = $("#modal-img"), cur = 0;
    $("#modal-prev").hidden = $("#modal-next").hidden = srcs.length < 2;
    function render() { mimg.src = srcs[cur]; }
    function show(i) { cur = i; render(); modal.hidden = false; doc.body.style.overflow = "hidden"; }
    function close() { stop(); modal.hidden = true; mimg.removeAttribute("src"); doc.body.style.overflow = ""; }

    // 사진 넘김: 지금 사진이 넘기는 방향으로 빠지고, 새 사진이 반대쪽에서 들어옴
    var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, token = 0;
    function stop() { token++; if (mimg.getAnimations) mimg.getAnimations().forEach(function (a) { a.cancel(); }); }
    function move(d) {
      if (srcs.length < 2) return;
      cur = (cur + d + srcs.length) % srcs.length;
      if (reduce || !mimg.animate) { render(); return; }
      stop();
      var t = token, x = 48 * d;
      mimg.animate([{ transform: "none", opacity: 1 }, { transform: "translateX(" + -x + "px)", opacity: 0 }],
                   { duration: 150, easing: "ease-in", fill: "forwards" }).finished
        .then(function () {
          if (t !== token) return;
          render();
          return mimg.decode && mimg.decode().catch(function () {});   // 새 사진이 준비된 뒤에 들어오게
        })
        .then(function () {
          if (t !== token) return;
          stop();
          mimg.animate([{ transform: "translateX(" + x + "px)", opacity: 0 }, { transform: "none", opacity: 1 }],
                       { duration: 220, easing: "ease-out" });
        }, function () {});   // 연달아 누르면 이전 애니메이션은 취소됨
    }
    $("#modal-close").addEventListener("click", function (e) { e.stopPropagation(); close(); });
    $("#modal-prev").addEventListener("click", function (e) { e.stopPropagation(); move(-1); });
    $("#modal-next").addEventListener("click", function (e) { e.stopPropagation(); move(1); });
    modal.addEventListener("click", function (e) { if (e.target !== mimg) close(); });
    doc.addEventListener("keydown", function (e) {
      if (modal.hidden) return;
      if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") move(-1); else if (e.key === "ArrowRight") move(1);
    });
    var sx = null;
    modal.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    modal.addEventListener("touchend", function (e) {
      if (sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 50) move(dx < 0 ? 1 : -1);
    });
  })();

  /* ---------- 사진 업로드 (Google Apps Script → Google Drive) ---------- */
  (function upload() {
    var input = $("#upload-input"), label = $("#upload-label"), status = $("#upload-status");
    label.addEventListener("click", function (e) {
      if (!C.appsScriptUrl) { e.preventDefault(); status.textContent = "사진 업로드는 곧 열릴 예정입니다."; }
    });
    function shrink(file) {
      return new Promise(function (resolve, reject) {
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () {
          var max = 2000, r = Math.min(1, max / Math.max(im.width, im.height));
          var cv = doc.createElement("canvas");
          cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r);
          cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
          URL.revokeObjectURL(url);
          resolve(cv.toDataURL("image/jpeg", 0.85).split(",")[1]);
        };
        im.onerror = function () { URL.revokeObjectURL(url); reject(new Error("load")); };
        im.src = url;
      });
    }
    input.addEventListener("change", function () {
      var files = Array.prototype.slice.call(input.files); input.value = "";
      if (!files.length) return;
      var ok = 0, i = 0;
      (function next() {
        if (i >= files.length) {
          var fail = files.length - ok;
          status.textContent = !fail ? ok + "장의 사진이 전달되었습니다. 감사합니다!"
            : !ok ? "사진을 전달하지 못했습니다. 잠시 후 다시 시도해 주세요."
            : ok + "장은 전달되었고, " + fail + "장은 전달하지 못했습니다.";
          return;
        }
        status.textContent = "업로드 중… (" + (i + 1) + "/" + files.length + ")";
        var f = files[i++];
        shrink(f).then(function (b64) {
          var body = new URLSearchParams();
          body.set("type", "photo");
          body.set("filename", (f.name || "photo").replace(/\.[^.]+$/, "") + ".jpg");
          body.set("data", b64);
          return post(body);
        }).then(function () { ok++; next(); }, next);
      })();
    });
  })();

  /* ---------- 방명록 (Apps Script + Google Sheets) ---------- */
  (function guestbook() {
    var form = $("#gb-form"), list = $("#gb-list"), status = $("#gb-status"), count = $("#gb-count");
    var pager = $("#gb-pager"), prev = $("#gb-prev"), next = $("#gb-next"), pageEl = $("#gb-page");
    var items = [], page = 0, PAGE = 5, busy = false;
    function el(tag, cls, text) { var n = doc.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
    form.message.addEventListener("input", function () { count.textContent = form.message.value.length + "/300"; });
    if (!C.appsScriptUrl) {
      status.textContent = "방명록은 곧 열릴 예정입니다.";
      Array.prototype.forEach.call(form.elements, function (x) { x.disabled = true; });
      return;
    }
    function render() {
      list.innerHTML = "";
      var pages = Math.max(1, Math.ceil(items.length / PAGE));
      page = Math.min(page, pages - 1);
      if (!items.length) { list.appendChild(el("p", "gb__empty", "첫 번째 축하 메시지를 남겨주세요.")); pager.hidden = true; return; }
      items.slice(page * PAGE, page * PAGE + PAGE).forEach(function (it) {
        var d = el("div", "gb__item"), hd = el("div", "gb__head");
        hd.appendChild(el("strong", "", it.name)); hd.appendChild(el("span", "", it.time));
        d.appendChild(hd); d.appendChild(el("p", "", it.message)); list.appendChild(d);
      });
      pager.hidden = pages <= 1;
      pageEl.textContent = (page + 1) + " / " + pages;
      prev.disabled = page === 0; next.disabled = page >= pages - 1;
    }
    function load() {
      var cb = "__gb" + Date.now(), s = doc.createElement("script");
      function cleanup() { delete window[cb]; s.remove(); }
      window[cb] = function (res) {
        cleanup();
        if (res && res.ok) { items = res.items; render(); }
      };
      s.onerror = function () { cleanup(); list.innerHTML = ""; list.appendChild(el("p", "gb__empty", "방명록을 불러오지 못했습니다.")); };
      s.src = C.appsScriptUrl + "?action=list&callback=" + cb + "&_=" + Date.now();
      doc.head.appendChild(s);
    }
    function go(d) { page += d; render(); list.scrollIntoView({ behavior: "smooth", block: "start" }); }
    prev.addEventListener("click", function () { go(-1); });
    next.addEventListener("click", function () { go(1); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy || form.website.value) return;   // 숨은 입력칸이 채워져 있으면 봇
      var name = form.name.value.trim(), msg = form.message.value.trim();
      if (!name || !msg) return;
      try {
        var last = Number(localStorage.getItem("gb_last") || 0);
        if (Date.now() - last < 30000) { status.textContent = "잠시 후 다시 남겨주세요."; return; }
      } catch (err) {}
      busy = true; status.textContent = "등록 중…";
      var body = new URLSearchParams();
      body.set("type", "guestbook"); body.set("name", name); body.set("message", msg);
      post(body).then(function () {
        try { localStorage.setItem("gb_last", String(Date.now())); } catch (err) {}
        form.reset(); count.textContent = "0/300";
        status.textContent = "소중한 한 말씀 감사합니다. 잘 살겠습니다!";
        page = 0; load();
      }, function () { status.textContent = "등록에 실패했습니다. 잠시 후 다시 시도해 주세요."; })
        .then(function () { busy = false; });
    });
    load();
  })();


  /* ---------- 공유하기 ---------- */
  // 1) OS 공유창(navigator.share) → 2) 모바일: 카카오톡 대화방 선택(Kakao.Share) → 3) 주소 복사
  // 안드로이드 카톡 인앱 브라우저(웹뷰)에는 navigator.share 가 없어서 2) 로 넘어갑니다.
  if (isMobile && C.kakaoJsKey) {   // 클릭 후에 로드하면 늦으므로 미리 로드
    var ks = doc.createElement("script");
    ks.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js";
    ks.integrity = "sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj";
    ks.crossOrigin = "anonymous";
    ks.onload = function () { try { if (!Kakao.isInitialized()) Kakao.init(C.kakaoJsKey); } catch (e) {} };
    doc.head.appendChild(ks);
  }
  function shareFallback() {
    try {
      if (isMobile && window.Kakao && Kakao.isInitialized()) { Kakao.Share.sendScrap({ requestUrl: C.shareUrl }); return; }
    } catch (e) {}
    copyText(C.shareUrl, "주소가 복사되었습니다");
  }
  $("#share-btn").addEventListener("click", function () {
    var data = { title: C.shareTitle, text: C.shareText, url: C.shareUrl };
    if (navigator.share) {
      navigator.share(data).catch(function (err) {
        if (err && err.name === "AbortError") return;   // 사용자가 공유창을 닫음
        shareFallback();
      });
    } else { shareFallback(); }
  });
})();
