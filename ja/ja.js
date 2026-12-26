// 일본어판(/ja) 전용. main.js 보다 먼저 로드됨.
// 1) 공용 config.js 값 중 일본어판에서 달라지는 것만 덮어씀 (계좌번호 등 데이터는 공용 그대로)
// 2) main.js 가 화면에 그리는 한국어 문구를 일본어로 바꿈 → main.js 는 한국어판과 공유, 수정하지 않음
//    main.js 의 문구가 바뀌어 아래 규칙과 안 맞으면 그 문구만 한국어로 보임 (동작은 그대로)
(function () {
  "use strict";
  var C = window.WEDDING_CONFIG;
  C.shareUrl = "https://wedding-jhoon-sua.github.io/ja/";
  C.shareTitle = "jhoon.kim · suakim ふたり、結婚します";
  C.shareText = "大切なお時間を割いて祝福してくださり、心より感謝いたします。\njhoon · suaより";

  var SIDE = { "신랑측": "新郎側", "신부측": "新婦側" };
  var REL = { "신랑": "新郎", "신부": "新婦", "아버지": "父", "어머니": "母" };
  C.accounts = C.accounts.map(function (g) {
    return { side: SIDE[g.side] || g.side, rows: g.rows.map(function (r) {
      return { rel: REL[r.rel] || r.rel, name: r.name, bank: r.bank, number: r.number };
    }) };
  });

  var DOW = { "일": "日", "월": "月", "화": "火", "수": "水", "목": "木", "금": "金", "토": "土" };
  var RULES = [
    // 달력 · D-day
    [/^(\d+)년 (\d+)월$/, "$1年$2月"],
    [/^결혼식까지 (\d+)일 남았습니다$/, "結婚式まで、あと$1日です"],
    [/^오늘 결혼합니다$/, "本日、結婚式を迎えます"],
    [/^함께해 주셔서 감사합니다$/, "お祝いいただき、ありがとうございました"],
    // 복사 토스트
    [/^(.+) 계좌번호가 복사되었습니다$/, "$1の口座番号をコピーしました"],
    [/^주소가 복사되었습니다$/, "URLをコピーしました"],   // main.js 에서 이 문구는 공유 주소(URL) 복사에만 쓰임
    [/^클립보드에 복사되었습니다$/, "コピーしました"],
    [/^복사하지 못했습니다$/, "コピーできませんでした"],
    // 지도
    [/^지도를 불러오지 못했습니다\.$/, "地図を読み込めませんでした。"],
    // 사진첩 · 업로드
    [/^사진 (\d+) 확대$/, "写真$1を拡大"],
    [/^사진 업로드는 곧 열릴 예정입니다\.$/, "写真の受付はまもなく開始します。"],
    [/^업로드 중… \((\d+)\/(\d+)\)$/, "送信中…（$1/$2）"],
    [/^(\d+)장의 사진이 전달되었습니다\. 감사합니다!$/, "写真$1枚が届きました。ありがとうございます！"],
    [/^사진을 전달하지 못했습니다\. 잠시 후 다시 시도해 주세요\.$/, "写真を送信できませんでした。しばらくしてから、もう一度お試しください。"],
    [/^(\d+)장은 전달되었고, (\d+)장은 전달하지 못했습니다\.$/, "$1枚は送信できましたが、$2枚は送信できませんでした。"],
    // 방명록
    [/^방명록은 곧 열릴 예정입니다\.$/, "メッセージの受付はまもなく開始します。"],
    [/^첫 번째 축하 메시지를 남겨주세요\.$/, "最初のお祝いメッセージをお寄せください。"],
    [/^방명록을 불러오지 못했습니다\.$/, "メッセージを読み込めませんでした。"],
    [/^잠시 후 다시 남겨주세요\.$/, "少し時間をおいてから、もう一度お送りください。"],
    [/^등록 중…$/, "送信中…"],
    [/^소중한 한 말씀 감사합니다\. 잘 살겠습니다!$/, "温かいお言葉をありがとうございます。ふたりで幸せになります！"],
    [/^등록에 실패했습니다\. 잠시 후 다시 시도해 주세요\.$/, "送信できませんでした。しばらくしてから、もう一度お試しください。"]
  ];
  function tr(s) {
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(s)) return s.replace(RULES[i][0], RULES[i][1]);
    return s;
  }
  function walk(n) {
    if (n.nodeType === 3) {
      var p = n.parentNode;
      if (!p || p.closest(".gb__item")) return;   // 방명록에 남긴 글은 번역하지 않음
      var t = p.classList.contains("cal__dow") ? (DOW[n.nodeValue] || n.nodeValue) : tr(n.nodeValue);
      if (t !== n.nodeValue) n.nodeValue = t;
      return;
    }
    if (n.nodeType !== 1 || n.closest(".gb__item")) return;
    var a = n.getAttribute("aria-label");
    if (a && tr(a) !== a) n.setAttribute("aria-label", tr(a));
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  // main.js 가 그린 직후(같은 프레임 안)에 바뀌므로 한국어가 화면에 보이지 않음
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === "characterData") walk(m.target);
      else for (var i = 0; i < m.addedNodes.length; i++) walk(m.addedNodes[i]);
    });
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
})();
