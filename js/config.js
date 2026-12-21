window.WEDDING_CONFIG = {
  // 예식 정보
  weddingDate: "2027-03-28",          // KST 기준
  venueName: "경기교총웨딩하우스",
  venueAddress: "경기도 수원시 팔달구 팔달산로 89-13",

  // 지도
  kakaoJsKey: "7c172468c4489b92708b7380687d7fce",
  kakaoPlaceId: "12643620",
  naverPlaceId: "13536000",
  placeLinks: {                       // 각 지도 앱의 장소 공유 링크 (좌표를 모를 때 / 앱이 없을 때 사용)
    naver: "https://naver.me/F1rxrdq0",
    tmap:  "https://tmap.life/2b397a3c"
  },
  lat: 37.276812,                     // 경기교총웨딩하우스 (카카오 장소 12643620 기준, WGS84). null 이면 카카오 장소 검색으로 자동 지정
  lng: 127.007424,

  // Google Apps Script 웹앱 URL (사진 업로드 + 방명록 공용). 비워두면 '준비 중' 안내
  appsScriptUrl: "https://script.google.com/macros/s/AKfycbyOk3z9hdNOrn1SGC7LeIsl9TYvmIuwSGPDCKZCIQbOlJRdtO8EDZk6T5U5_iCdLsC3/exec",

  // 공유
  shareUrl: "https://wedding-jhoon-sua.github.io/",
  shareTitle: "김정훈 · 김수아 결혼합니다",
  shareText: "귀한 걸음으로 축복해 주셔서 감사합니다.\n정훈 · 수아 드림",

  // 공휴일 (2027년 3월)
  holidays: [1],

  // 계좌 (실제 계좌는 나중에 입력)
  accounts: [
    { side: "신랑측", rows: [
      { rel: "신랑", name: "김정훈", bank: "토스뱅크", number: "1000-6122-9456" },
      { rel: "아버지", name: "김도형", bank: "농협은행", number: "461-02-393163" },
      { rel: "어머니", name: "강혜영", bank: "토스뱅크", number: "1000-1789-9995" }
    ]},
    { side: "신부측", rows: [
      { rel: "신부", name: "김수아", bank: "카카오뱅크", number: "3333-07-0185524" },
      { rel: "아버지", name: "김동회", bank: "국민은행", number: "612525-01-002852" },
      { rel: "어머니", name: "정선영", bank: "신한은행", number: "110-301-670891" }
    ]}
  ]
};
