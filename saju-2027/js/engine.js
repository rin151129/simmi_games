/* =====================================================================
   2027 사주 이야기 · 브라우저 만세력 엔진 (100% 클라이언트 사이드)
   - 만세력 변환·절기·대운: lunar-javascript v1.8.3 (MIT, vendor/lunar.js)
   - 십신·12운성·지장간·오행·신살·합충형해·월운 지수: 이 파일에서 계산
   - 서버 전송·저장 0건. 모든 계산은 방문자 기기 안에서만 실행됩니다.
   ===================================================================== */
(function (global) {
  'use strict';

  var GAN = ['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸'];
  var ZHI = ['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥'];
  var GAN_KR = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
  var ZHI_KR = ['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해'];
  var GAN_EL = { '甲': '木', '乙': '木', '丙': '火', '丁': '火', '戊': '土', '己': '土', '庚': '金', '辛': '金', '壬': '水', '癸': '水' };
  var ZHI_EL = { '子': '水', '丑': '土', '寅': '木', '卯': '木', '辰': '土', '巳': '火', '午': '火', '未': '土', '申': '金', '酉': '金', '戌': '土', '亥': '水' };
  var GAN_POL = { '甲': '양', '丙': '양', '戊': '양', '庚': '양', '壬': '양', '乙': '음', '丁': '음', '己': '음', '辛': '음', '癸': '음' };
  var EL_KR = { '木': '목', '火': '화', '土': '토', '金': '금', '水': '수' };
  var EL_NAME = { '木': '나무', '火': '불', '土': '흙', '金': '쇠', '水': '물' };

  var HIDDEN = {
    '子': [['癸', '본기', 1.0]], '丑': [['己', '본기', 0.6], ['癸', '중기', 0.3], ['辛', '여기', 0.1]],
    '寅': [['甲', '본기', 0.6], ['丙', '중기', 0.3], ['戊', '여기', 0.1]], '卯': [['乙', '본기', 1.0]],
    '辰': [['戊', '본기', 0.6], ['乙', '중기', 0.3], ['癸', '여기', 0.1]], '巳': [['丙', '본기', 0.6], ['庚', '중기', 0.3], ['戊', '여기', 0.1]],
    '午': [['丁', '본기', 0.7], ['己', '중기', 0.3]], '未': [['己', '본기', 0.6], ['丁', '중기', 0.3], ['乙', '여기', 0.1]],
    '申': [['庚', '본기', 0.6], ['壬', '중기', 0.3], ['戊', '여기', 0.1]], '酉': [['辛', '본기', 1.0]],
    '戌': [['戊', '본기', 0.6], ['辛', '중기', 0.3], ['丁', '여기', 0.1]], '亥': [['壬', '본기', 0.7], ['甲', '중기', 0.3]]
  };

  var STAGE_ORDER = ['長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絕', '胎', '養'];
  var STAGE_START = { '甲': '亥', '乙': '午', '丙': '寅', '丁': '酉', '戊': '寅', '己': '酉', '庚': '巳', '辛': '子', '壬': '申', '癸': '卯' };
  var STAGE_KR = { '長生': '장생', '沐浴': '목욕', '冠帶': '관대', '臨官': '임관', '帝旺': '제왕', '衰': '쇠', '病': '병', '死': '사', '墓': '묘', '絕': '절', '胎': '태', '養': '양' };
  var STAGE_KR_HAN = { '長生': '장생', '沐浴': '목욕', '冠帶': '관대', '臨官': '임관', '帝旺': '제왕', '衰': '쇠', '病': '병', '死': '사', '墓': '묘', '絕': '절', '胎': '태', '養': '양' };

  var TEN_SHORT = { '比肩': '비견', '劫財': '겁재', '食神': '식신', '傷官': '상관', '偏財': '편재', '正財': '정재', '七殺': '칠살', '正官': '정관', '偏印': '편인', '正印': '정인' };
  var TEN_GROUP = { '比肩': '비겁', '劫財': '비겁', '食神': '식상', '傷官': '식상', '偏財': '재물', '正財': '재물', '七殺': '관살', '正官': '관살', '偏印': '인성', '正印': '인성' };
  var GROUP_ORDER = ['비겁', '식상', '재물', '관살', '인성'];

  var NAYIN = [
    ['海中金', '甲子', '乙丑'], ['爐中火', '丙寅', '丁卯'], ['大林木', '戊辰', '己巳'], ['路傍土', '庚午', '辛未'], ['劍鋒金', '壬申', '癸酉'],
    ['山頭火', '甲戌', '乙亥'], ['澗下水', '丙子', '丁丑'], ['城頭土', '戊寅', '己卯'], ['白蠟金', '庚辰', '辛巳'], ['楊柳木', '壬午', '癸未'],
    ['泉中水', '甲申', '乙酉'], ['屋上土', '丙戌', '丁亥'], ['霹靂火', '戊子', '己丑'], ['松柏木', '庚寅', '辛卯'], ['長流水', '壬辰', '癸巳'],
    ['沙中金', '甲午', '乙未'], ['山下火', '丙申', '丁酉'], ['平地木', '戊戌', '己亥'], ['壁上土', '庚子', '辛丑'], ['金箔金', '壬寅', '癸卯'],
    ['覆燈火', '甲辰', '乙巳'], ['天河水', '丙午', '丁未'], ['大驛土', '戊申', '己酉'], ['釵釧金', '庚戌', '辛亥'], ['桑柘木', '壬子', '癸丑'],
    ['大溪水', '甲寅', '乙卯'], ['沙中土', '丙辰', '丁巳'], ['天上火', '戊午', '己未'], ['石榴木', '庚申', '辛酉'], ['大海水', '壬戌', '癸亥']
  ];

  var LIU_HE = { '子丑': '土', '寅亥': '木', '卯戌': '火', '辰酉': '金', '巳申': '水', '午未': '土' };
  var LIU_CHONG = ['子午', '丑未', '寅申', '卯酉', '辰戌', '巳亥'];
  var LIU_HAI = ['子未', '丑午', '寅巳', '卯辰', '申亥', '酉戌'];
  var LIU_PO = ['子酉', '卯午', '丑辰', '未戌', '寅亥', '巳申'];
  var XING_PAIRS = {
    '寅巳': '寅巳刑', '巳申': '巳申刑', '寅申': '寅申刑', '丑戌': '丑戌刑', '未戌': '未戌刑', '丑未': '丑未刑', '子卯': '子卯刑',
    '辰辰': '辰辰自刑', '午午': '午午自刑', '酉酉': '酉酉自刑', '亥亥': '亥亥自刑'
  };

  var TIANYI = { '甲': ['丑', '未'], '戊': ['丑', '未'], '庚': ['丑', '未'], '乙': ['子', '申'], '己': ['子', '申'], '丙': ['亥', '酉'], '丁': ['亥', '酉'], '壬': ['卯', '巳'], '癸': ['卯', '巳'], '辛': ['寅', '午'] };
  var WENCHANG = { '甲': '巳', '乙': '午', '丙': '申', '丁': '酉', '戊': '申', '己': '酉', '庚': '亥', '辛': '子', '壬': '寅', '癸': '卯' };
  var YUEDE = { '寅': '丙', '午': '丙', '戌': '丙', '申': '壬', '子': '壬', '辰': '壬', '亥': '甲', '卯': '甲', '未': '甲', '巳': '庚', '酉': '庚', '丑': '庚' };
  var STAR_MAP = {
    '申': { '도화': '酉', '역마': '寅', '화개': '辰', '장성': '子' }, '子': { '도화': '酉', '역마': '寅', '화개': '辰', '장성': '子' }, '辰': { '도화': '酉', '역마': '寅', '화개': '辰', '장성': '子' },
    '寅': { '도화': '卯', '역마': '申', '화개': '戌', '장성': '午' }, '午': { '도화': '卯', '역마': '申', '화개': '戌', '장성': '午' }, '戌': { '도화': '卯', '역마': '申', '화개': '戌', '장성': '午' },
    '巳': { '도화': '午', '역마': '亥', '화개': '丑', '장성': '酉' }, '酉': { '도화': '午', '역마': '亥', '화개': '丑', '장성': '酉' }, '丑': { '도화': '午', '역마': '亥', '화개': '丑', '장성': '酉' },
    '亥': { '도화': '子', '역마': '巳', '화개': '未', '장성': '卯' }, '卯': { '도화': '子', '역마': '巳', '화개': '未', '장성': '卯' }, '未': { '도화': '子', '역마': '巳', '화개': '未', '장성': '卯' }
  };

  // 출생 지역 — 경도(°E). 동경 135° 대비 경도 보정 = (경도 − 135) × 4분
  // 자유 입력(창원, 진주, 부산 해운대, 경남 창원 …)을 부분 일치로 찾기 위한 전국 시·도·시·군·구 표.
  // 주요 시·도 → 시·군 → 자치구 순. 실제 시청·구청 좌표 기반 동경.
  var REGION_LIST = [
    // 특별시·광역시·특별자치시
    { key: 'seoul', name: '서울', lon: 126.9780, type: 'city', alias: ['서울시', '서울특별시'] },
    { key: 'seoul-gangnam', name: '서울 강남', lon: 127.0471, type: 'district', alias: ['강남', '강남구'] },
    { key: 'seoul-gangdong', name: '서울 강동', lon: 127.1460, type: 'district', alias: ['강동', '강동구'] },
    { key: 'seoul-gangbuk', name: '서울 강북', lon: 127.0250, type: 'district', alias: ['강북', '강북구'] },
    { key: 'seoul-gangseo', name: '서울 강서', lon: 126.8220, type: 'district', alias: ['강서', '강서구'] },
    { key: 'seoul-gwanak', name: '서울 관악', lon: 126.9510, type: 'district', alias: ['관악', '관악구'] },
    { key: 'seoul-gwangjin', name: '서울 광진', lon: 127.0820, type: 'district', alias: ['광진', '광진구'] },
    { key: 'seoul-guro', name: '서울 구로', lon: 126.8870, type: 'district', alias: ['구로', '구로구'] },
    { key: 'seoul-geumcheon', name: '서울 금천', lon: 126.9020, type: 'district', alias: ['금천', '금천구'] },
    { key: 'seoul-nowon', name: '서울 노원', lon: 127.0750, type: 'district', alias: ['노원', '노원구'] },
    { key: 'seoul-dobong', name: '서울 도봉', lon: 127.0470, type: 'district', alias: ['도봉', '도봉구'] },
    { key: 'seoul-dongdaemun', name: '서울 동대문', lon: 127.0400, type: 'district', alias: ['동대문', '동대문구'] },
    { key: 'seoul-dongjak', name: '서울 동작', lon: 126.9510, type: 'district', alias: ['동작', '동작구'] },
    { key: 'seoul-mapo', name: '서울 마포', lon: 126.9010, type: 'district', alias: ['마포', '마포구'] },
    { key: 'seoul-seodaemun', name: '서울 서대문', lon: 126.9360, type: 'district', alias: ['서대문', '서대문구'] },
    { key: 'seoul-seocho', name: '서울 서초', lon: 127.0320, type: 'district', alias: ['서초', '서초구'] },
    { key: 'seoul-seongdong', name: '서울 성동', lon: 127.0360, type: 'district', alias: ['성동', '성동구'] },
    { key: 'seoul-seongbuk', name: '서울 성북', lon: 127.0200, type: 'district', alias: ['성북', '성북구'] },
    { key: 'seoul-songpa', name: '서울 송파', lon: 127.1050, type: 'district', alias: ['송파', '송파구'] },
    { key: 'seoul-yangcheon', name: '서울 양천', lon: 126.8660, type: 'district', alias: ['양천', '양천구'] },
    { key: 'seoul-yeongdeungpo', name: '서울 영등포', lon: 126.8960, type: 'district', alias: ['영등포', '영등포구'] },
    { key: 'seoul-yongsan', name: '서울 용산', lon: 126.9810, type: 'district', alias: ['용산', '용산구'] },
    { key: 'seoul-eunpyeong', name: '서울 은평', lon: 126.9290, type: 'district', alias: ['은평', '은평구'] },
    { key: 'seoul-jongno', name: '서울 종로', lon: 126.9830, type: 'district', alias: ['종로', '종로구'] },
    { key: 'seoul-jung', name: '서울 중구', lon: 126.9970, type: 'district', alias: ['중구'] },
    { key: 'seoul-jungnang', name: '서울 중랑', lon: 127.0930, type: 'district', alias: ['중랑', '중랑구'] },
    { key: 'incheon', name: '인천', lon: 126.7052, type: 'city', alias: ['인천시', '인천광역시'] },
    { key: 'incheon-bupyeong', name: '인천 부평', lon: 126.7230, type: 'district', alias: ['부평', '부평구'] },
    { key: 'incheon-namdong', name: '인천 남동', lon: 126.7310, type: 'district', alias: ['남동', '남동구'] },
    { key: 'incheon-yeonsu', name: '인천 연수', lon: 126.6580, type: 'district', alias: ['연수', '연수구', '송도'] },
    { key: 'incheon-gyeyang', name: '인천 계양', lon: 126.7380, type: 'district', alias: ['계양', '계양구'] },
    { key: 'busan', name: '부산', lon: 129.0750, type: 'city', alias: ['부산시', '부산광역시'] },
    { key: 'busan-haeundae', name: '부산 해운대', lon: 129.1600, type: 'district', alias: ['해운대', '해운대구'] },
    { key: 'busan-suyeong', name: '부산 수영', lon: 129.1130, type: 'district', alias: ['수영', '수영구', '광안리'] },
    { key: 'busan-saha', name: '부산 사하', lon: 128.9770, type: 'district', alias: ['사하', '사하구'] },
    { key: 'busan-jin', name: '부산 부산진', lon: 129.0530, type: 'district', alias: ['부산진', '부산진구', '서면'] },
    { key: 'busan-dongnae', name: '부산 동래', lon: 129.0850, type: 'district', alias: ['동래', '동래구'] },
    { key: 'busan-nam', name: '부산 남구', lon: 129.0860, type: 'district', alias: ['남구'] },
    { key: 'busan-geumjeong', name: '부산 금정', lon: 129.0920, type: 'district', alias: ['금정', '금정구'] },
    { key: 'busan-gijang', name: '부산 기장', lon: 129.2220, type: 'district', alias: ['기장', '기장군'] },
    { key: 'daegu', name: '대구', lon: 128.6000, type: 'city', alias: ['대구시', '대구광역시'] },
    { key: 'daegu-suseong', name: '대구 수성', lon: 128.6310, type: 'district', alias: ['수성', '수성구'] },
    { key: 'daegu-dalseo', name: '대구 달서', lon: 128.5330, type: 'district', alias: ['달서', '달서구'] },
    { key: 'daegu-buk', name: '대구 북구', lon: 128.5820, type: 'district', alias: ['북구'] },
    { key: 'gwangju', name: '광주', lon: 126.8520, type: 'city', alias: ['광주시', '광주광역시'] },
    { key: 'gwangju-buk', name: '광주 북구', lon: 126.9100, type: 'district', alias: ['북구'] },
    { key: 'gwangju-gwangsan', name: '광주 광산', lon: 126.7930, type: 'district', alias: ['광산', '광산구'] },
    { key: 'gwangju-seo', name: '광주 서구', lon: 126.8900, type: 'district', alias: ['서구'] },
    { key: 'daejeon', name: '대전', lon: 127.4200, type: 'city', alias: ['대전시', '대전광역시'] },
    { key: 'daejeon-yuseong', name: '대전 유성', lon: 127.3560, type: 'district', alias: ['유성', '유성구'] },
    { key: 'daejeon-seo', name: '대전 서구', lon: 127.3840, type: 'district', alias: ['서구'] },
    { key: 'ulsan', name: '울산', lon: 129.3110, type: 'city', alias: ['울산시', '울산광역시'] },
    { key: 'ulsan-nam', name: '울산 남구', lon: 129.3300, type: 'district', alias: ['남구'] },
    { key: 'ulsan-jung', name: '울산 중구', lon: 129.3320, type: 'district', alias: ['중구'] },
    { key: 'ulsan-buk', name: '울산 북구', lon: 129.3610, type: 'district', alias: ['북구'] },
    { key: 'sejong', name: '세종', lon: 127.2900, type: 'city', alias: ['세종시', '세종특별자치시'] },
    // 경기
    { key: 'suwon', name: '수원', lon: 127.0170, type: 'city', alias: ['수원시'] },
    { key: 'seongnam', name: '성남', lon: 127.1370, type: 'city', alias: ['성남시'] },
    { key: 'seongnam-bundang', name: '성남 분당', lon: 127.1230, type: 'district', alias: ['분당', '분당구'] },
    { key: 'yongin', name: '용인', lon: 127.1780, type: 'city', alias: ['용인시'] },
    { key: 'yongin-suji', name: '용인 수지', lon: 127.1000, type: 'district', alias: ['수지', '수지구'] },
    { key: 'goyang', name: '고양', lon: 126.8350, type: 'city', alias: ['고양시'] },
    { key: 'goyang-ilsan', name: '고양 일산', lon: 126.7700, type: 'district', alias: ['일산'] },
    { key: 'hwaseong', name: '화성', lon: 126.8310, type: 'city', alias: ['화성시'] },
    { key: 'hwaseong-dongtan', name: '화성 동탄', lon: 127.0700, type: 'district', alias: ['동탄'] },
    { key: 'bucheon', name: '부천', lon: 126.7820, type: 'city', alias: ['부천시'] },
    { key: 'anyang', name: '안양', lon: 126.9570, type: 'city', alias: ['안양시'] },
    { key: 'ansan', name: '안산', lon: 126.8300, type: 'city', alias: ['안산시'] },
    { key: 'namyangju', name: '남양주', lon: 127.2160, type: 'city', alias: ['남양주시'] },
    { key: 'pyeongtaek', name: '평택', lon: 127.1130, type: 'city', alias: ['평택시'] },
    { key: 'paju', name: '파주', lon: 126.7800, type: 'city', alias: ['파주시'] },
    { key: 'uijeongbu', name: '의정부', lon: 127.0340, type: 'city', alias: ['의정부시'] },
    { key: 'gimpo', name: '김포', lon: 126.7150, type: 'city', alias: ['김포시'] },
    { key: 'gwangmyeong', name: '광명', lon: 126.8650, type: 'city', alias: ['광명시'] },
    { key: 'siheung', name: '시흥', lon: 126.8030, type: 'city', alias: ['시흥시'] },
    { key: 'gunpo', name: '군포', lon: 126.9350, type: 'city', alias: ['군포시'] },
    { key: 'osan', name: '오산', lon: 127.0770, type: 'city', alias: ['오산시'] },
    { key: 'icheon', name: '이천', lon: 127.4350, type: 'city', alias: ['이천시'] },
    { key: 'yangju', name: '양주', lon: 127.0450, type: 'city', alias: ['양주시'] },
    { key: 'guri', name: '구리', lon: 127.1300, type: 'city', alias: ['구리시'] },
    { key: 'anseong', name: '안성', lon: 127.2800, type: 'city', alias: ['안성시'] },
    { key: 'pocheon', name: '포천', lon: 127.2010, type: 'city', alias: ['포천시'] },
    { key: 'hanam', name: '하남', lon: 127.2150, type: 'city', alias: ['하남시'] },
    { key: 'dongducheon', name: '동두천', lon: 127.0610, type: 'city', alias: ['동두천시'] },
    { key: 'yeoju', name: '여주', lon: 127.4850, type: 'city', alias: ['여주시'] },
    { key: 'gwacheon', name: '과천', lon: 126.9880, type: 'city', alias: ['과천시'] },
    { key: 'yangpyeong', name: '양평', lon: 127.4900, type: 'county', alias: ['양평군'] },
    { key: 'gapyeong', name: '가평', lon: 127.5100, type: 'county', alias: ['가평군'] },
    { key: 'yeoncheon', name: '연천', lon: 127.0750, type: 'county', alias: ['연천군'] },
    // 강원
    { key: 'chuncheon', name: '춘천', lon: 127.7350, type: 'city', alias: ['춘천시'] },
    { key: 'wonju', name: '원주', lon: 127.9200, type: 'city', alias: ['원주시'] },
    { key: 'gangneung', name: '강릉', lon: 128.8760, type: 'city', alias: ['강릉시'] },
    { key: 'sokcho', name: '속초', lon: 128.5900, type: 'city', alias: ['속초시'] },
    { key: 'donghae', name: '동해', lon: 129.1140, type: 'city', alias: ['동해시'] },
    { key: 'samcheok', name: '삼척', lon: 129.1650, type: 'city', alias: ['삼척시'] },
    { key: 'taebaek', name: '태백', lon: 128.9860, type: 'city', alias: ['태백시'] },
    { key: 'hongcheon', name: '홍천', lon: 127.8890, type: 'county', alias: ['홍천군'] },
    { key: 'cheorwon', name: '철원', lon: 127.3130, type: 'county', alias: ['철원군'] },
    { key: 'pyeongchang', name: '평창', lon: 128.3900, type: 'county', alias: ['평창군'] },
    { key: 'jeongseon', name: '정선', lon: 128.6600, type: 'county', alias: ['정선군'] },
    { key: 'inje', name: '인제', lon: 128.1900, type: 'county', alias: ['인제군'] },
    { key: 'yanggu', name: '양구', lon: 127.9900, type: 'county', alias: ['양구군'] },
    { key: 'hwacheon', name: '화천', lon: 127.7100, type: 'county', alias: ['화천군'] },
    { key: 'yangyang', name: '양양', lon: 128.6200, type: 'county', alias: ['양양군'] },
    { key: 'yeongwol', name: '영월', lon: 128.4600, type: 'county', alias: ['영월군'] },
    // 충북
    { key: 'cheongju', name: '청주', lon: 127.4890, type: 'city', alias: ['청주시'] },
    { key: 'chungju', name: '충주', lon: 127.9260, type: 'city', alias: ['충주시'] },
    { key: 'jecheon', name: '제천', lon: 128.1910, type: 'city', alias: ['제천시'] },
    { key: 'boeun', name: '보은', lon: 127.7200, type: 'county', alias: ['보은군'] },
    { key: 'okcheon', name: '옥천', lon: 127.5700, type: 'county', alias: ['옥천군'] },
    { key: 'yeongdong', name: '영동', lon: 127.7800, type: 'county', alias: ['영동군'] },
    { key: 'jincheon', name: '진천', lon: 127.4300, type: 'county', alias: ['진천군'] },
    { key: 'eumseong', name: '음성', lon: 127.6900, type: 'county', alias: ['음성군'] },
    { key: 'goesan', name: '괴산', lon: 127.7900, type: 'county', alias: ['괴산군'] },
    { key: 'danyang', name: '단양', lon: 128.3600, type: 'county', alias: ['단양군'] },
    { key: 'jeungpyeong', name: '증평', lon: 127.5800, type: 'county', alias: ['증평군'] },
    // 충남
    { key: 'cheonan', name: '천안', lon: 127.1520, type: 'city', alias: ['천안시'] },
    { key: 'gongju', name: '공주', lon: 127.1200, type: 'city', alias: ['공주시'] },
    { key: 'asan', name: '아산', lon: 127.0050, type: 'city', alias: ['아산시'] },
    { key: 'seosan', name: '서산', lon: 126.4500, type: 'city', alias: ['서산시'] },
    { key: 'nonsan', name: '논산', lon: 127.1000, type: 'city', alias: ['논산시'] },
    { key: 'dangjin', name: '당진', lon: 126.6300, type: 'city', alias: ['당진시'] },
    { key: 'geumsan', name: '금산', lon: 127.4900, type: 'county', alias: ['금산군'] },
    { key: 'buyeo', name: '부여', lon: 126.9100, type: 'county', alias: ['부여군'] },
    { key: 'seocheon', name: '서천', lon: 126.6900, type: 'county', alias: ['서천군'] },
    { key: 'cheongyang', name: '청양', lon: 126.8000, type: 'county', alias: ['청양군'] },
    { key: 'hongseong', name: '홍성', lon: 126.6600, type: 'county', alias: ['홍성군'] },
    { key: 'yesan', name: '예산', lon: 126.8500, type: 'county', alias: ['예산군'] },
    { key: 'taean', name: '태안', lon: 126.3000, type: 'county', alias: ['태안군'] },
    { key: 'gyeryong', name: '계룡', lon: 127.2500, type: 'city', alias: ['계룡시'] },
    // 전북
    { key: 'jeonju', name: '전주', lon: 127.1480, type: 'city', alias: ['전주시'] },
    { key: 'iksan', name: '익산', lon: 126.9580, type: 'city', alias: ['익산시'] },
    { key: 'gunsan', name: '군산', lon: 126.7370, type: 'city', alias: ['군산시'] },
    { key: 'jeongeup', name: '정읍', lon: 126.8560, type: 'city', alias: ['정읍시'] },
    { key: 'namwon', name: '남원', lon: 127.3900, type: 'city', alias: ['남원시'] },
    { key: 'gimje', name: '김제', lon: 126.8800, type: 'city', alias: ['김제시'] },
    { key: 'wanju', name: '완주', lon: 127.1500, type: 'county', alias: ['완주군'] },
    { key: 'gochang', name: '고창', lon: 126.7050, type: 'county', alias: ['고창군'] },
    { key: 'buan', name: '부안', lon: 126.7300, type: 'county', alias: ['부안군'] },
    { key: 'sunchang', name: '순창', lon: 127.1400, type: 'county', alias: ['순창군'] },
    { key: 'jinan', name: '진안', lon: 127.4300, type: 'county', alias: ['진안군'] },
    { key: 'jangsu', name: '장수', lon: 127.5200, type: 'county', alias: ['장수군'] },
    { key: 'imsil', name: '임실', lon: 127.2800, type: 'county', alias: ['임실군'] },
    { key: 'muju', name: '무주', lon: 127.6600, type: 'county', alias: ['무주군'] },
    // 전남
    { key: 'mokpo', name: '목포', lon: 126.3920, type: 'city', alias: ['목포시'] },
    { key: 'yeosu', name: '여수', lon: 127.6620, type: 'city', alias: ['여수시'] },
    { key: 'suncheon', name: '순천', lon: 127.4870, type: 'city', alias: ['순천시'] },
    { key: 'naju', name: '나주', lon: 126.7100, type: 'city', alias: ['나주시'] },
    { key: 'gwangyang', name: '광양', lon: 127.6960, type: 'city', alias: ['광양시'] },
    { key: 'damyang', name: '담양', lon: 126.9900, type: 'county', alias: ['담양군'] },
    { key: 'gokseong', name: '곡성', lon: 127.2900, type: 'county', alias: ['곡성군'] },
    { key: 'gurye', name: '구례', lon: 127.4600, type: 'county', alias: ['구례군'] },
    { key: 'goheung', name: '고흥', lon: 127.2800, type: 'county', alias: ['고흥군'] },
    { key: 'boseong', name: '보성', lon: 127.0800, type: 'county', alias: ['보성군'] },
    { key: 'hwasun', name: '화순', lon: 126.9900, type: 'county', alias: ['화순군'] },
    { key: 'jangheung', name: '장흥', lon: 126.9100, type: 'county', alias: ['장흥군'] },
    { key: 'gangjin', name: '강진', lon: 126.7700, type: 'county', alias: ['강진군'] },
    { key: 'haenam', name: '해남', lon: 126.6000, type: 'county', alias: ['해남군'] },
    { key: 'yeongam', name: '영암', lon: 126.7000, type: 'county', alias: ['영암군'] },
    { key: 'muan', name: '무안', lon: 126.4800, type: 'county', alias: ['무안군'] },
    { key: 'hampyeong', name: '함평', lon: 126.5200, type: 'county', alias: ['함평군'] },
    { key: 'yeonggwang', name: '영광', lon: 126.5100, type: 'county', alias: ['영광군'] },
    { key: 'jangseong', name: '장성', lon: 126.7900, type: 'county', alias: ['장성군'] },
    { key: 'wando', name: '완도', lon: 126.7500, type: 'county', alias: ['완도군'] },
    { key: 'jindo', name: '진도', lon: 126.2600, type: 'county', alias: ['진도군'] },
    { key: 'sinan', name: '신안', lon: 126.1100, type: 'county', alias: ['신안군'] },
    // 경북
    { key: 'pohang', name: '포항', lon: 129.3650, type: 'city', alias: ['포항시'] },
    { key: 'gyeongju', name: '경주', lon: 129.2240, type: 'city', alias: ['경주시'] },
    { key: 'gimcheon', name: '김천', lon: 128.1140, type: 'city', alias: ['김천시'] },
    { key: 'andong', name: '안동', lon: 128.7290, type: 'city', alias: ['안동시'] },
    { key: 'gumi', name: '구미', lon: 128.3440, type: 'city', alias: ['구미시'] },
    { key: 'yeongju', name: '영주', lon: 128.6260, type: 'city', alias: ['영주시'] },
    { key: 'yeongcheon', name: '영천', lon: 128.9400, type: 'city', alias: ['영천시'] },
    { key: 'sangju', name: '상주', lon: 128.1600, type: 'city', alias: ['상주시'] },
    { key: 'mungyeong', name: '문경', lon: 128.1900, type: 'city', alias: ['문경시'] },
    { key: 'gyeongsan', name: '경산', lon: 128.7400, type: 'city', alias: ['경산시'] },
    { key: 'chilgok', name: '칠곡', lon: 128.4000, type: 'county', alias: ['칠곡군'] },
    { key: 'yecheon', name: '예천', lon: 128.4500, type: 'county', alias: ['예천군'] },
    { key: 'bonghwa', name: '봉화', lon: 128.7300, type: 'county', alias: ['봉화군'] },
    { key: 'uljin', name: '울진', lon: 129.4000, type: 'county', alias: ['울진군'] },
    { key: 'yeongdeok', name: '영덕', lon: 129.3700, type: 'county', alias: ['영덕군'] },
    { key: 'cheongsong', name: '청송', lon: 129.0600, type: 'county', alias: ['청송군'] },
    { key: 'yeongyang', name: '영양', lon: 129.1100, type: 'county', alias: ['영양군'] },
    { key: 'uiseong', name: '의성', lon: 128.7000, type: 'county', alias: ['의성군'] },
    { key: 'gunwi', name: '군위', lon: 128.5700, type: 'county', alias: ['군위군'] },
    // 경남
    { key: 'changwon', name: '창원', lon: 128.6811, type: 'city', alias: ['창원시', '마산', '진해'] },
    { key: 'gimhae', name: '김해', lon: 128.8890, type: 'city', alias: ['김해시'] },
    { key: 'jinju', name: '진주', lon: 128.0840, type: 'city', alias: ['진주시'] },
    { key: 'yangsan', name: '양산', lon: 129.0340, type: 'city', alias: ['양산시'] },
    { key: 'geoje', name: '거제', lon: 128.6220, type: 'city', alias: ['거제시'] },
    { key: 'tongyeong', name: '통영', lon: 128.4330, type: 'city', alias: ['통영시'] },
    { key: 'sacheon', name: '사천', lon: 128.0640, type: 'city', alias: ['사천시'] },
    { key: 'miryang', name: '밀양', lon: 128.7470, type: 'city', alias: ['밀양시'] },
    { key: 'haman', name: '함안', lon: 128.4070, type: 'county', alias: ['함안군'] },
    { key: 'changnyeong', name: '창녕', lon: 128.4930, type: 'county', alias: ['창녕군'] },
    { key: 'goseong-gn', name: '고성 경남', lon: 128.3230, type: 'county', alias: ['경남 고성', '고성군'] },
    { key: 'namhae', name: '남해', lon: 127.8920, type: 'county', alias: ['남해군'] },
    { key: 'hadong', name: '하동', lon: 127.7500, type: 'county', alias: ['하동군'] },
    { key: 'sancheong', name: '산청', lon: 127.8700, type: 'county', alias: ['산청군'] },
    { key: 'hamyang', name: '함양', lon: 127.7250, type: 'county', alias: ['함양군'] },
    { key: 'geochang', name: '거창', lon: 127.9100, type: 'county', alias: ['거창군'] },
    { key: 'hapcheon', name: '합천', lon: 128.1680, type: 'county', alias: ['합천군'] },
    { key: 'uiryeong', name: '의령', lon: 128.2600, type: 'county', alias: ['의령군'] },
    // 제주
    { key: 'jeju', name: '제주', lon: 126.5320, type: 'city', alias: ['제주시', '제주도', '제주특별자치도'] },
    { key: 'seogwipo', name: '서귀포', lon: 126.5600, type: 'city', alias: ['서귀포시'] },
    { key: 'jeju-aewol', name: '제주 애월', lon: 126.3300, type: 'district', alias: ['애월'] },
    // 보정 안 함
    { key: 'none', name: '보정 안 함', lon: 135.0, type: 'none', alias: [] }
  ];
  // 기존 9개 도시 키 호환 (REGIONS)
  var REGIONS = REGION_LIST.filter(function (r) {
    return ['seoul', 'incheon', 'suwon', 'daejeon', 'daegu', 'busan', 'gwangju', 'jeju', 'none'].indexOf(r.key) >= 0;
  });
  var SEOUL_ENTRY = REGION_LIST[0];

  function normRegionText(t) {
    return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[()（）,.:;\-·ㆍ_]/g, '');
  }
  function mkRegion(e, raw, fallback, reason) {
    var corr = (e.lon - 135.0) * 4;
    return {
      key: e.key, name: e.name, lon: e.lon, corr: corr, none: e.key === 'none',
      matched: !fallback, fallback: !!fallback, fallbackReason: reason || '', query: raw == null ? '' : String(raw).trim()
    };
  }
  // 자유 입력 → 지역. 키(seoul …) · '보정 안 함' · 부분 일치 모두 지원.
  function resolveRegion(query) {
    var raw = String(query == null ? '' : query).trim();
    if (raw === 'none' || /^보정\s*안\s*함$/.test(raw)) return mkRegion(REGION_LIST[REGION_LIST.length - 1], raw, false, '');
    for (var i = 0; i < REGION_LIST.length; i++) if (REGION_LIST[i].key === raw) return mkRegion(REGION_LIST[i], raw, false, '');
    var norm = normRegionText(raw);
    if (!norm) return mkRegion(SEOUL_ENTRY, raw, true, 'blank');
    var best = null, bestLen = 0;
    REGION_LIST.forEach(function (r) {
      if (r.type === 'none') return;
      // 시·도 이름은 짧은 이름으로 비교해, 구·군 이름이 더 구체적으로 들어 있으면 구·군이 이기게 한다.
      var keys = [r.name].concat(r.type === 'district' || r.type === 'county' ? (r.alias || []) : []);
      keys.forEach(function (k) {
        var nk = normRegionText(k);
        if (nk.length < 2 || norm.indexOf(nk) < 0) return;
        if (nk.length > bestLen || (nk.length === bestLen && best && best.type !== 'district' && r.type === 'district')) {
          best = r; bestLen = nk.length;
        }
      });
    });
    if (best) return mkRegion(best, raw, false, '');
    return mkRegion(SEOUL_ENTRY, raw, true, 'notfound');
  }

  // 2027 정미년 월운 절입 구간 (한국천문연구원·lunar-javascript 절기표와 일치)
  var MONTH_META = [
    { idx: 1, label: '1월', start: '1월 1일', end: '2월 3일', gz: '辛丑', yearGz: '丙午', jie: '소한 1월 5일', dates: '1월 1일 ~ 2월 3일 · 소한 1월 5일', season: '한겨울 · 안을 고르는 달' },
    { idx: 2, label: '2월', start: '2월 4일', end: '3월 5일', gz: '壬寅', yearGz: '丁未', jie: '입춘 2월 4일', dates: '2월 4일 입춘 ~ 3월 5일', season: '입춘 · 봄의 문이 열리는 달' },
    { idx: 3, label: '3월', start: '3월 6일', end: '4월 4일', gz: '癸卯', yearGz: '丁未', jie: '경칩 3월 6일', dates: '3월 6일 경칩 ~ 4월 4일', season: '꽃샘추위 · 씨앗을 심는 달' },
    { idx: 4, label: '4월', start: '4월 5일', end: '5월 5일', gz: '甲辰', yearGz: '丁未', jie: '청명 4월 5일', dates: '4월 5일 청명 ~ 5월 5일', season: '맑은 봄날 · 자리를 고르는 달' },
    { idx: 5, label: '5월', start: '5월 6일', end: '6월 5일', gz: '乙巳', yearGz: '丁未', jie: '입하 5월 6일', dates: '5월 6일 입하 ~ 6월 5일', season: '초여름 · 사람을 만나는 달' },
    { idx: 6, label: '6월', start: '6월 6일', end: '7월 6일', gz: '丙午', yearGz: '丁未', jie: '망종 6월 6일', dates: '6월 6일 망종 ~ 7월 6일', season: '한낮의 볕 · 숨을 고르는 달' },
    { idx: 7, label: '7월', start: '7월 7일', end: '8월 7일', gz: '丁未', yearGz: '丁未', jie: '소서 7월 7일', dates: '7월 7일 소서 ~ 8월 7일', season: '장마 · 판을 다시 짜는 달' },
    { idx: 8, label: '8월', start: '8월 8일', end: '9월 7일', gz: '戊申', yearGz: '丁未', jie: '입추 8월 8일', dates: '8월 8일 입추 ~ 9월 7일', season: '늦여름 · 다시 힘이 오르는 달' },
    { idx: 9, label: '9월', start: '9월 8일', end: '10월 7일', gz: '己酉', yearGz: '丁未', jie: '백로 9월 8일', dates: '9월 8일 백로 ~ 10월 7일', season: '가을 문턱 · 실력이 드러나는 달' },
    { idx: 10, label: '10월', start: '10월 8일', end: '11월 6일', gz: '庚戌', yearGz: '丁未', jie: '한로 10월 8일', dates: '10월 8일 한로 ~ 11월 6일', season: '깊어가는 가을 · 함께 점검하는 달' },
    { idx: 11, label: '11월', start: '11월 7일', end: '12월 6일', gz: '辛亥', yearGz: '丁未', jie: '입동 11월 7일', dates: '11월 7일 입동 ~ 12월 6일', season: '초겨울 · 밖으로 넓히는 달' },
    { idx: 12, label: '12월', start: '12월 7일', end: '1월 5일', gz: '壬子', yearGz: '丁未', jie: '대설 12월 7일', dates: '12월 7일 대설 ~ 1월 5일', season: '한 해의 끝 · 정산하는 달' }
  ];

  // ---------------- 기본 계산 ----------------
  function r1(x) { return Math.round(x * 10) / 10; }
  // 십분율(0.1 단위 정수) 비율 → 소수 첫째 자리 반올림 (정확히 .x5면 짝수로)
  function pct1(part10, total10) {
    var num = part10 * 1000, q = Math.floor(num / total10), r = num % total10;
    if (r * 2 > total10 || (r * 2 === total10 && q % 2 === 1)) q++;
    return q / 10;
  }

  function tenGod(dayGan, other) {
    var elD = GAN_EL[dayGan], elO = GAN_EL[other];
    var same = GAN_POL[dayGan] === GAN_POL[other];
    var sheng = { '木': '火', '火': '土', '土': '金', '金': '水', '水': '木' };
    var ke = { '木': '土', '土': '水', '水': '火', '火': '金', '金': '木' };
    if (elD === elO) return same ? '比肩' : '劫財';
    if (sheng[elD] === elO) return same ? '食神' : '傷官';
    if (sheng[elO] === elD) return same ? '偏印' : '正印';
    if (ke[elD] === elO) return same ? '偏財' : '正財';
    if (ke[elO] === elD) return same ? '七殺' : '正官';
    throw new Error('tenGod');
  }

  function stageOf(dayGan, zhi) {
    var start = ZHI.indexOf(STAGE_START[dayGan]);
    var zi = ZHI.indexOf(zhi);
    var idx = GAN_POL[dayGan] === '양' ? (start + zi) % 12 : ((start - zi) % 12 + 12) % 12;
    return STAGE_ORDER[idx];
  }

  function xunKong(gan, zhi) {
    var g = GAN.indexOf(gan), z = ZHI.indexOf(zhi);
    for (var n = 0; n < 60; n++) {
      if (n % 10 === g && n % 12 === z) {
        var x = n - (n % 10);
        return [ZHI[(x + 10) % 12], ZHI[(x + 11) % 12]];
      }
    }
    return [];
  }

  function nayin(gan, zhi) {
    var gz = gan + zhi;
    for (var i = 0; i < NAYIN.length; i++) {
      if (NAYIN[i][1] === gz || NAYIN[i][2] === gz) return NAYIN[i][0];
    }
    return '';
  }

  function pairKey(a, b) {
    var ia = ZHI.indexOf(a), ib = ZHI.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia <= ib ? a + b : b + a;
    ia = GAN.indexOf(a); ib = GAN.indexOf(b);
    if (ia >= 0 && ib >= 0) return ia <= ib ? a + b : b + a;
    return a < b ? a + b : b + a;
  }

  function branchRelation(a, b) {
    var rels = [];
    if (a === b) rels.push(['복음', '伏吟']);
    var k = pairKey(a, b);
    if (LIU_HE[k]) rels.push(['육합', '육합(' + LIU_HE[k] + ')']);
    if (LIU_CHONG.indexOf(k) >= 0) rels.push(['충', '충']);
    if (LIU_HAI.indexOf(k) >= 0) rels.push(['해', '해']);
    if (LIU_PO.indexOf(k) >= 0) rels.push(['파', '파']);
    if (XING_PAIRS[k]) rels.push(['형', XING_PAIRS[k]]);
    return rels;
  }

  function primaryRelations(a, b) {
    var rels = branchRelation(a, b);
    var kinds = {};
    rels.forEach(function (r) { kinds[r[0]] = true; });
    return rels.filter(function (r) {
      if (r[0] === '형' && kinds['충']) return false;
      if (r[0] === '파' && kinds['형']) return false;
      return true;
    });
  }

  function sanheCheck(branches) {
    var SANHE = [['申', '子', '辰', '水'], ['亥', '卯', '未', '木'], ['寅', '午', '戌', '火'], ['巳', '酉', '丑', '金']];
    var out = [];
    var s = {};
    branches.forEach(function (b) { s[b] = true; });
    SANHE.forEach(function (g) {
      var have = [g[0], g[1], g[2]].filter(function (x) { return s[x]; });
      if (have.length === 3) out.push({ kind: '삼합', text: g[0] + g[1] + g[2] + ' 三合' + g[3] + '局', el: g[3], members: g[0] + g[1] + g[2] });
      else if (have.length === 2) {
        var wang = g[1];
        if (have.indexOf(wang) >= 0) out.push({ kind: '반합', text: have[0] + have[1] + ' 半合' + g[3], el: g[3], members: have.join('') });
        else out.push({ kind: '가합', text: have[0] + have[1] + ' 拱合' + g[3], el: g[3], members: have.join('') });
      }
    });
    return out;
  }

  function eotNoaa(y, m, d) {
    var start = Date.UTC(y, 0, 1);
    var N = Math.floor((Date.UTC(y, m - 1, d) - start) / 86400000) + 1;
    var gamma = 2 * Math.PI / 365 * (N - 1);
    return 229.18 * (0.000075 + 0.001868 * Math.cos(gamma) - 0.032077 * Math.sin(gamma)
      - 0.014615 * Math.cos(2 * gamma) - 0.040849 * Math.sin(2 * gamma));
  }

  function isValidSolarDate(y, m, d) {
    if (m < 1 || m > 12 || d < 1) return false;
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function addDays(y, m, d, days) {
    var dt = new Date(Date.UTC(y, m - 1, d + days));
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate() };
  }

  function weekdayKR(y, m, d) {
    return ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  // ---------------- 원국 ----------------
  function buildChart(solar, hh, mm, timeKnown, isAlt) {
    var s = Solar.fromYmdHms(solar.y, solar.m, solar.d, hh, mm, 0);
    var l = s.getLunar();
    var ec = l.getEightChar();
    ec.setSect(2);
    var specs = [
      ['년주', '년지', ec.getYearGan(), ec.getYearZhi(), '조상 · 어린 시절'],
      ['월주', '월지', ec.getMonthGan(), ec.getMonthZhi(), '부모 · 성장'],
      ['일주', '일지', ec.getDayGan(), ec.getDayZhi(), '나 · 배우자']
    ];
    if (timeKnown) specs.push(['시주', '시지', ec.getTimeGan(), ec.getTimeZhi(), '꿈 · 미래']);
    var dayGan = ec.getDayGan();
    var pillars = specs.map(function (sp) {
      var pos = sp[0], gan = sp[2], zhi = sp[3];
      var hid = HIDDEN[zhi].map(function (h) {
        var ss = tenGod(dayGan, h[0]);
        return { gan: h[0], el: GAN_EL[h[0]], level: h[1], ss: ss, ssShort: TEN_SHORT[ss], w: h[2] };
      });
      var st = stageOf(dayGan, zhi);
      return {
        pos: pos, posZhi: sp[1], role: sp[4], gan: gan, zhi: zhi,
        ganKr: GAN_KR[GAN.indexOf(gan)], zhiKr: ZHI_KR[ZHI.indexOf(zhi)],
        ganEl: GAN_EL[gan], zhiEl: ZHI_EL[zhi],
        ganSs: pos === '일주' ? '日主' : tenGod(dayGan, gan),
        ganSsShort: pos === '일주' ? '일간' : TEN_SHORT[tenGod(dayGan, gan)],
        zhiSsMain: TEN_SHORT[tenGod(dayGan, hid[0].gan)],
        hidden: hid, stage: st, stageKr: STAGE_KR[st], stageIdx: STAGE_ORDER.indexOf(st),
        nayin: nayin(gan, zhi), xunkong: xunKong(gan, zhi),
        elBg: EL_BG[GAN_EL[gan]], zhiElBg: EL_BG[ZHI_EL[zhi]]
      };
    });
    // 0.1 단위 정수(십분율)로 누적해 십진 반올림 오차를 없앰
    var elT = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    var elRaw = { '木': 0, '火': 0, '土': 0, '金': 0, '水': 0 };
    pillars.forEach(function (p) {
      elRaw[GAN_EL[p.gan]]++; elRaw[ZHI_EL[p.zhi]]++;
      elT[GAN_EL[p.gan]] += 10;
      p.hidden.forEach(function (h) { elT[h.el] += Math.round(h.w * 10); });
    });
    var tot = 0; ['木', '火', '土', '金', '水'].forEach(function (k) { tot += elT[k]; });
    var elW = {}, elPct = {};
    ['木', '火', '土', '金', '水'].forEach(function (k) { elW[k] = elT[k] / 10; elPct[k] = pct1(elT[k], tot); });
    var ggT = { '비겁': 0, '식상': 0, '재물': 0, '관살': 0, '인성': 0 };
    pillars.forEach(function (p) {
      if (p.pos !== '일주') ggT[TEN_GROUP[tenGod(dayGan, p.gan)]] += 10;
      p.hidden.forEach(function (h) { ggT[TEN_GROUP[h.ss]] += Math.round(h.w * 10); });
    });
    var gtot = 0; GROUP_ORDER.forEach(function (k) { gtot += ggT[k]; });
    var gg = {}, godPct = {};
    GROUP_ORDER.forEach(function (k) { gg[k] = ggT[k] / 10; godPct[k] = pct1(ggT[k], gtot); });

    var chart = {
      isAlt: !!isAlt, timeKnown: timeKnown, solar: solar, hour: hh, minute: mm,
      pillars: pillars, four: pillars.map(function (p) { return p.gan + p.zhi; }).join(''),
      dayGan: dayGan, dayGanKr: GAN_KR[GAN.indexOf(dayGan)],
      elW: elW, elRaw: elRaw, elPct: elPct, godGroupsW: gg, godPct: godPct,
      xunkongDay: xunKong(ec.getDayGan(), ec.getDayZhi()), xunkongYear: xunKong(ec.getYearGan(), ec.getYearZhi())
    };
    chart.shensha = shenshaOf(chart);
    chart.relations = relationsOfChart(chart);
    return chart;
  }

  var EL_BG = { '木': '#4F6D59', '火': '#B4553F', '土': '#A4875A', '金': '#8A8378', '水': '#3F5D75' };

  function shenshaOf(chart) {
    var pillars = chart.pillars;
    var dayGan = chart.dayGan;
    var zhis = pillars.map(function (p) { return { pos: p.posZhi, zhi: p.zhi }; });
    var gans = pillars.map(function (p) { return { pos: p.pos === '일주' ? '일간' : p.pos === '년주' ? '년간' : p.pos === '월주' ? '월간' : '시간', gan: p.gan }; });
    var monthZhi = pillars[1].zhi;
    var out = [];
    var hits;
    // 천을귀인
    hits = zhis.filter(function (z) { return TIANYI[dayGan].indexOf(z.zhi) >= 0; }).map(function (z) { return z.pos; });
    out.push({ name: '天乙貴人', kr: '천을귀인', where: hits, desc: '일간 ' + GAN_KR[GAN.indexOf(dayGan)] + ' 기준 ' + TIANYI[dayGan].map(function (z) { return ZHI_KR[ZHI.indexOf(z)]; }).join('·') });
    // 문창귀인
    hits = zhis.filter(function (z) { return z.zhi === WENCHANG[dayGan]; }).map(function (z) { return z.pos; });
    if (hits.length) out.push({ name: '文昌貴人', kr: '문창귀인', where: hits, desc: '학문·문서·표현의 별' });
    // 월덕귀인
    hits = gans.filter(function (g) { return g.gan === YUEDE[monthZhi]; }).map(function (g) { return g.pos; });
    if (hits.length) out.push({ name: '月德貴人', kr: '월덕귀인', where: hits, desc: '덕망·복지의 별' });
    ['년지', '일지'].forEach(function (basePos) {
      var base = zhis.filter(function (z) { return z.pos === basePos; })[0];
      if (!base) return;
      ['도화', '역마', '화개', '장성'].forEach(function (sn) {
        var target = STAR_MAP[base.zhi][sn];
        var h = zhis.filter(function (z) { return z.zhi === target; }).map(function (z) { return z.pos; });
        if (h.length) out.push({ name: sn, kr: sn, where: h, desc: basePos + ' ' + ZHI_KR[ZHI.indexOf(base.zhi)] + ' 기준' });
      });
    });
    var seen = {}, uniq = [];
    out.forEach(function (r) {
      var k = r.kr + '|' + r.where.join(',');
      if (!seen[k]) { seen[k] = true; uniq.push(r); }
    });
    return uniq;
  }

  function relationsOfChart(chart) {
    var pillars = chart.pillars;
    var rels = [];
    for (var i = 0; i < pillars.length; i++) {
      for (var j = i + 1; j < pillars.length; j++) {
        primaryRelations(pillars[i].zhi, pillars[j].zhi).forEach(function (r) {
          rels.push({ a: pillars[i].posZhi, b: pillars[j].posZhi, aZhi: pillars[i].zhi, bZhi: pillars[j].zhi, kind: r[0], text: pillars[i].zhi + pillars[j].zhi + ' ' + r[1] });
        });
      }
    }
    sanheCheck(pillars.map(function (p) { return p.zhi; })).forEach(function (s) {
      rels.push({ a: '원국', b: '원국', kind: s.kind, text: s.text, el: s.el });
    });
    return rels;
  }

  // ---------------- 대운 ----------------
  function buildDayun(solar, hh, mm, gender, dayGan) {
    var yun = Solar.fromYmdHms(solar.y, solar.m, solar.d, hh, mm, 0).getLunar().getEightChar().getYun(gender === 'male' ? 1 : 0);
    var list = [];
    yun.getDaYun(12).forEach(function (dy) {
      var gz = dy.getGanZhi();
      if (!gz) return;
      var g = gz[0], z = gz[1];
      var st = stageOf(dayGan, z);
      list.push({
        index: dy.getIndex(), ganzhi: gz, gan: g, zhi: z,
        ganSs: TEN_SHORT[tenGod(dayGan, g)], zhiSs: TEN_SHORT[tenGod(dayGan, HIDDEN[z][0][0])],
        stage: st, stageKr: STAGE_KR[st],
        startAge: dy.getStartAge(), endAge: dy.getEndAge(),
        startAgeMan: dy.getStartAge() - 1, endAgeMan: dy.getEndAge() - 1,
        startYear: dy.getStartYear(), endYear: dy.getEndYear(),
        isCurrent2027: dy.getStartYear() <= 2027 && 2027 <= dy.getEndYear()
      });
    });
    var cur = null, curIdx = -1;
    list.forEach(function (d, i) { if (d.isCurrent2027) { cur = d; curIdx = i; } });
    if (!cur && list.length) { cur = list[0]; curIdx = 0; }
    return {
      list: list,
      meta: { forward: yun.isForward(), startSolar: yun.getStartSolar().toYmd(), startYear: yun.getStartYear(), startMonth: yun.getStartMonth(), startDay: yun.getStartDay() },
      current: cur, currentIdx: curIdx,
      next: curIdx >= 0 ? (list[curIdx + 1] || null) : null,
      prev: curIdx > 0 ? list[curIdx - 1] : null
    };
  }

  // ---------------- 2027 세운 ----------------
  function buildAnnual(chart, dayun) {
    var dayGan = chart.dayGan;
    var gan = '丁', zhi = '未';
    var hidden = HIDDEN[zhi].map(function (h) {
      var ss = tenGod(dayGan, h[0]);
      return { gan: h[0], el: GAN_EL[h[0]], level: h[1], ss: ss, ssShort: TEN_SHORT[ss] };
    });
    var st = stageOf(dayGan, zhi);
    var annual = {
      gan: gan, zhi: zhi, ganzhi: '丁未',
      ganSs: TEN_SHORT[tenGod(dayGan, gan)], zhiSs: TEN_SHORT[tenGod(dayGan, hidden[0].gan)],
      hidden: hidden, stage: st, stageKr: STAGE_KR[st],
      startText: '2027년 2월 4일 입춘', endText: '2028년 2월 4일 입춘 전'
    };
    // 세운과 원국·대운의 관계
    var rels = [];
    var nativeZ = chart.pillars.map(function (p) { return { pos: p.posZhi, zhi: p.zhi }; });
    nativeZ.forEach(function (nz) {
      primaryRelations(zhi, nz.zhi).forEach(function (r) {
        rels.push({ target: nz.pos, targetZhi: nz.zhi, kind: r[0], text: '세운 ' + zhi + ' · ' + nz.pos + ' ' + nz.zhi + ': ' + r[1] });
      });
    });
    if (dayun.current) {
      primaryRelations(zhi, dayun.current.zhi).forEach(function (r) {
        rels.push({ target: '대운', targetZhi: dayun.current.zhi, kind: r[0], text: '세운 ' + zhi + ' · 대운 ' + dayun.current.zhi + ': ' + r[1] });
      });
    }
    // 반합·삼합 (세운 未 포함)
    var allz = [zhi];
    nativeZ.forEach(function (nz) { if (allz.indexOf(nz.zhi) < 0) allz.push(nz.zhi); });
    if (dayun.current && allz.indexOf(dayun.current.zhi) < 0) allz.push(dayun.current.zhi);
    sanheCheck(allz).forEach(function (s) {
      if (s.members.indexOf(zhi) >= 0) rels.push({ target: '원국', targetZhi: '', kind: s.kind, text: '세운 ' + zhi + ' 포함 ' + s.text, el: s.el });
    });
    // 천간 합·복음
    var stemTargets = [];
    chart.pillars.forEach(function (p) { if (p.pos !== '일주') stemTargets.push({ pos: p.pos === '년주' ? '년간' : '월간', gan: p.gan }); });
    if (dayun.current) stemTargets.push({ pos: '대운', gan: dayun.current.gan });
    stemTargets.forEach(function (stg) {
      var combos = { '甲己': '甲己合(土)', '乙庚': '乙庚合(金)', '丙辛': '丙辛合(水)', '丁壬': '丁壬合(木)', '戊癸': '戊癸合(火)' };
      var k1 = pairKey(gan, stg.gan);
      if (combos[k1]) {
        rels.push({ target: stg.pos, targetZhi: stg.gan, kind: '합', text: '세운 ' + gan + ' · ' + stg.pos + ' ' + stg.gan + ': ' + combos[k1] });
      }
      if (gan === stg.gan) rels.push({ target: stg.pos, targetZhi: stg.gan, kind: '복음', text: '세운 ' + gan + ' · ' + stg.pos + ' ' + stg.gan + ': 伏吟' });
    });
    annual.relations = rels;
    var ags = {};
    ags[TEN_GROUP[tenGod(dayGan, gan)]] = true;
    hidden.forEach(function (h) { ags[TEN_GROUP[h.ss]] = true; });
    annual.godSet = ags;
    annual.hiddenGroups = hidden.map(function (h) { return TEN_GROUP[h.ss]; });
    return annual;
  }

  // ---------------- 2027 월운 ----------------
  function monthlyScores(chart, dayun) {
    var dayGan = chart.dayGan;
    var nativeZ = chart.pillars.map(function (p) { return { pos: p.posZhi, zhi: p.zhi }; });
    // 같은 지지는 하나의 자리로 묶음 (예: 시지와 대운 지지가 같으면 '시지·대운')
    var targets = [];
    nativeZ.concat(dayun.current ? [{ pos: '대운', zhi: dayun.current.zhi }] : []).forEach(function (t) {
      for (var i = 0; i < targets.length; i++) {
        if (targets[i].zhi === t.zhi) { targets[i].pos = targets[i].pos + '·' + t.pos; return; }
      }
      targets.push({ pos: t.pos, zhi: t.zhi });
    });

    var STEM_PTS = { '比肩': 9, '劫財': 4, '食神': 8, '傷官': 6, '正財': 4, '偏財': 2, '正印': 5, '偏印': 1, '正官': -4, '七殺': -7 };
    var BRANCH_PTS = { '比肩': 11, '劫財': 5, '食神': 9, '傷官': 6, '正財': 5, '偏財': 3, '正印': 6, '偏印': 1, '正官': -5, '七殺': -9 };
    var STAGE_PTS = { '長生': 8, '沐浴': 0, '冠帶': 5, '臨官': 10, '帝旺': 11, '衰': -2, '病': -5, '死': -6, '墓': -3, '絕': -7, '胎': -1, '養': 2 };

    var months = MONTH_META.map(function (meta) {
      var g = meta.gz[0], z = meta.gz[1];
      var hasWei = meta.yearGz === '丁未';
      var tg = targets.map(function (t) { return { pos: t.pos, zhi: t.zhi }; });
      if (hasWei) {
        var merged = false;
        for (var i = 0; i < tg.length; i++) if (tg[i].zhi === '未') { tg[i].pos = tg[i].pos + '·세운'; merged = true; break; }
        if (!merged) tg.push({ pos: '세운', zhi: '未' });
      }
      var stemSs = tenGod(dayGan, g);
      var branchSs = tenGod(dayGan, HIDDEN[z][0][0]);
      var st = stageOf(dayGan, z);
      var raw = 60 + STEM_PTS[stemSs] + BRANCH_PTS[branchSs] + STAGE_PTS[st];
      var detail = [
        '월간 ' + TEN_SHORT[stemSs] + ' ' + fmtSigned(STEM_PTS[stemSs]),
        '월지 ' + TEN_SHORT[branchSs] + ' ' + fmtSigned(BRANCH_PTS[branchSs]),
        '12운성 ' + STAGE_KR[st] + ' ' + fmtSigned(STAGE_PTS[st])
      ];
      var relList = [];
      var cautions = [];
      tg.forEach(function (t) {
        primaryRelations(z, t.zhi).forEach(function (r) {
          var kind = r[0], txt = r[1], pts = 0;
          if (kind === '복음') { pts = -3; detail.push('복음(' + t.pos + ' ' + t.zhi + ') -3'); }
          else if (kind === '충') {
            pts = (t.pos.indexOf('월지') >= 0 || t.pos.indexOf('일지') >= 0) ? -9 : (t.pos.indexOf('세운') >= 0 ? -4 : -5);
            detail.push('충(' + t.pos + ' ' + t.zhi + ') ' + fmtSigned(pts));
          } else if (kind === '형') { pts = t.pos.indexOf('세운') >= 0 ? -3 : -4; detail.push('형(' + t.pos + ' ' + t.zhi + ') ' + fmtSigned(pts)); }
          else if (kind === '해') { pts = t.pos.indexOf('세운') >= 0 ? -2 : -3; detail.push('해(' + t.pos + ' ' + t.zhi + ') ' + fmtSigned(pts)); }
          else if (kind === '파') { pts = -2; detail.push('파(' + t.pos + ' ' + t.zhi + ') -2'); }
          else if (kind === '육합') {
            var el = txt.split('(')[1].replace(')', '');
            pts = ({ '金': 6, '水': 6, '木': 2, '火': -4, '土': 0 })[el] || 0;
            detail.push('육합 ' + el + '(' + t.pos + ' ' + t.zhi + ') ' + (pts ? fmtSigned(pts) : '0'));
            raw += pts;
            relList.push({ target: t.pos, targetZhi: t.zhi, kind: kind, el: el, pts: pts, text: t.zhi + ' ' + r[1] });
            return;
          }
          raw += pts;
          relList.push({ target: t.pos, targetZhi: t.zhi, kind: kind, text: t.zhi + ' ' + r[1], pts: pts });
        });
      });
      // 三合·半合·拱合
      var allz = [z];
      tg.forEach(function (t) { if (allz.indexOf(t.zhi) < 0) allz.push(t.zhi); });
      var shList = [];
      sanheCheck(allz).forEach(function (s) {
        if (s.members.indexOf(z) < 0) return;
        var pts = 0;
        if (s.kind === '삼합') pts = s.el === '木' ? 4 : ((s.el === '金' || s.el === '水') ? 6 : -4);
        else if (s.kind === '반합') pts = (s.el === '金' || s.el === '水') ? 6 : (s.el === '木' ? 2 : -4);
        raw += pts;
        detail.push(s.kind + ' ' + s.text + ' ' + fmtSigned(pts));
        shList.push({ kind: s.kind, text: s.text, el: s.el, pts: pts });
      });
      var tianyi = TIANYI[dayGan].indexOf(z) >= 0;
      if (tianyi) { raw += 4; detail.push('천을귀인 +4'); }
      if (g === '丁' && dayun.current && dayun.current.gan === '壬') { raw += 2; detail.push('丁壬合(대운 壬) +2'); }
      else if (g === '壬' && dayun.current && dayun.current.gan === '丁') { raw += 2; detail.push('丁壬合(대운 丁) +2'); }

      var hiddenSs = HIDDEN[z].map(function (h) { var ss = tenGod(dayGan, h[0]); return { gan: h[0], el: GAN_EL[h[0]], level: h[1], ss: TEN_SHORT[ss], group: TEN_GROUP[ss], w: h[2] }; });
      var godSet = {};
      godSet[TEN_GROUP[stemSs]] = true;
      HIDDEN[z].forEach(function (h) { godSet[TEN_GROUP[tenGod(dayGan, h[0])]] = true; });
      return {
        idx: meta.idx, label: meta.label, start: meta.start, end: meta.end, dates: meta.dates, scene: meta.season, jie: meta.jie,
        gz: meta.gz, yearGz: meta.yearGz, gan: g, zhi: z,
        ganSs: TEN_SHORT[stemSs], zhiSs: TEN_SHORT[branchSs], ganGroup: TEN_GROUP[stemSs], zhiGroup: TEN_GROUP[branchSs],
        hiddenSs: hiddenSs, godSet: godSet,
        stage: STAGE_KR[st], stageHan: st, stageKr: STAGE_KR[st], scoreRaw: raw, scoreDetail: detail,
        relations: relList, sanhe: shList, tianyi: tianyi,
        relationsForContent: relList
      };
    });

    var rawVals = months.map(function (m) { return m.scoreRaw; });
    var rmin = Math.min.apply(null, rawVals), rmax = Math.max.apply(null, rawVals);
    months.forEach(function (m) {
      m.score = rmax === rmin ? 70 : Math.round(40 + (m.scoreRaw - rmin) * (93 - 40) / (rmax - rmin));
      m.stars = r1(1 + (m.score - 40) / 53 * 4);
    });
    return months;
  }

  function fmtSigned(n) { return (n >= 0 ? '+' : '−') + Math.abs(n); }

  // ---------------- 공개 API ----------------
  function compute(inp) {
    if (typeof Solar === 'undefined') throw new Error('만세력 엔진을 불러오지 못했어요.');
    var gender = inp.gender === 'male' ? 'male' : 'female';
    var calendar = inp.calendar; // 'solar' | 'lunar' | 'lunar_leap'
    var y = +inp.year, mo = +inp.month, d = +inp.day;
    var timeKnown = inp.hour !== null && inp.hour !== undefined && inp.hour !== '';
    var hh = timeKnown ? +inp.hour : 12;
    var mi = timeKnown ? (+inp.minute || 0) : 0;
    var region = resolveRegion(inp.regionNone ? '보정 안 함' : inp.region);

    if (!(y >= 1940 && y <= 2015)) throw new Error('출생 연도는 1940년부터 2015년 사이로 골라 주세요.');
    if (mo < 1 || mo > 12) throw new Error('출생 월을 다시 확인해 주세요.');
    if (timeKnown && (hh < 0 || hh > 23 || mi < 0 || mi > 59)) throw new Error('태어난 시간을 다시 확인해 주세요.');

    var solarY, solarM, solarD, lunarText;
    if (calendar === 'solar') {
      if (!isValidSolarDate(y, mo, d)) throw new Error(y + '년 ' + mo + '월에는 ' + d + '일이 없어요.');
      solarY = y; solarM = mo; solarD = d;
      lunarText = null;
    } else {
      var lmKey = calendar === 'lunar_leap' ? -mo : mo;
      var lm = LunarMonth.fromYm(y, lmKey);
      if (!lm) throw new Error(y + '년에는 윤' + mo + '월이 없어요. 달력 구분을 평달로 바꾸거나 다른 달을 골라 주세요.');
      if (calendar === 'lunar_leap' && lm.getMonth() !== -mo) throw new Error(y + '년에는 윤' + mo + '월이 없어요. 달력 구분을 평달로 바꾸거나 다른 달을 골라 주세요.');
      if (calendar === 'lunar' && lm.getMonth() !== mo) throw new Error(y + '년 ' + mo + '월은 윤달이에요. 달력 구분에서 윤달을 골라 주세요.');
      if (d > lm.getDayCount()) throw new Error('음력 ' + y + '년 ' + mo + '월은 ' + lm.getDayCount() + '일까지 있어요.');
      var lun = Lunar.fromYmdHms(y, lmKey, d, hh, mi, 0);
      var sol = lun.getSolar();
      solarY = sol.getYear(); solarM = sol.getMonth(); solarD = sol.getDay();
      lunarText = '음력 ' + y + '년 ' + (calendar === 'lunar_leap' ? '윤' : '') + mo + '월 ' + d + '일';
    }
    var solar = { y: solarY, m: solarM, d: solarD };
    var solarText = solarY + '년 ' + solarM + '월 ' + solarD + '일 ' + weekdayKR(solarY, solarM, solarD);

    // 진태양시 보정 — 사용자가 적은 지역을 해석한 결과를 함께 남김
    var tst = {
      applied: false, lon: region.lon, regionName: region.name, meridianCorr: 0, eot: 0, trueSolarText: null, dateShift: 0,
      regionKey: region.key, regionQuery: region.query, regionMatched: region.matched, regionFallback: region.fallback,
      regionFallbackReason: region.fallbackReason, regionNone: region.none, corrMin: region.corr
    };
    var mainSolar = solar, mainH = hh, mainM = mi;
    if (timeKnown && !region.none) {
      var meridian = region.corr;
      var eot = eotNoaa(solarY, solarM, solarD);
      var total = hh * 60 + mi + meridian + eot;
      var rounded = Math.floor(total + 0.5 + 1e-9);
      var dayShift = Math.floor(rounded / 1440);
      var cmin = ((rounded % 1440) + 1440) % 1440;
      mainSolar = addDays(solarY, solarM, solarD, dayShift);
      mainH = Math.floor(cmin / 60); mainM = cmin % 60;
      tst.applied = true;
      tst.meridianCorr = r1(meridian);
      tst.eot = r1(eot);
      tst.trueSolarText = mainSolar.y + '년 ' + mainSolar.m + '월 ' + mainSolar.d + '일 ' + pad2(mainH) + '시 ' + pad2(mainM) + '분';
      tst.dateShift = dayShift;
    }

    var chart = buildChart(mainSolar, mainH, mainM, timeKnown, false);
    chart.tst = tst;
    chart.clockText = timeKnown ? pad2(hh) + '시 ' + pad2(mi) + '분' : null;
    chart.clockZhi = timeKnown ? ZHI_KR[ZHI.indexOf(zhiOfHour(hh))] + '시' : null;
    chart.trueZhi = timeKnown ? ZHI_KR[ZHI.indexOf(zhiOfHour(mainH))] + '시' : null;

    // 표준시 기준 비교 (시주가 달라질 때만 의미)
    var altChart = null;
    if (timeKnown) {
      altChart = buildChart(solar, hh, mi, true, true);
      var mainTime = chart.pillars[3].gan + chart.pillars[3].zhi;
      var altTime = altChart.pillars[3].gan + altChart.pillars[3].zhi;
      if (altTime !== mainTime) {
        altChart.timePillar = altTime;
        altChart.timePillarKr = altChart.pillars[3].ganKr + altChart.pillars[3].zhiKr;
        altChart.dayChanged = altChart.pillars[2].gan + altChart.pillars[2].zhi !== chart.pillars[2].gan + chart.pillars[2].zhi;
      } else {
        altChart = null;
      }
    }

    var dayun = buildDayun(solar, hh, mi, gender, chart.dayGan);
    var annual = buildAnnual(chart, dayun);
    var months = monthlyScores(chart, dayun);

    // 프로필 (오행·십신 순위)
    var elSorted = ['木', '火', '土', '金', '水'].slice().sort(function (a, b) { return chart.elPct[b] - chart.elPct[a]; });
    var godSorted = GROUP_ORDER.slice().sort(function (a, b) { return chart.godPct[b] - chart.godPct[a]; });
    var profile = {
      elSorted: elSorted, strongestEl: elSorted[0], weakestEl: elSorted[4],
      elNameStrong: EL_NAME[elSorted[0]], elNameWeak: EL_NAME[elSorted[4]],
      elKrStrong: EL_KR[elSorted[0]], elKrWeak: EL_KR[elSorted[4]],
      elUnder: elSorted.filter(function (e) { return chart.elPct[e] < 12; }),
      elOver: elSorted.filter(function (e) { return chart.elPct[e] >= 28; }),
      godSorted: godSorted, topGod: godSorted[0], secondGod: godSorted[1], lowGod: godSorted[4]
    };

    return {
      version: '1.0.0',
      input: {
        name: (inp.name || '').trim(), gender: gender, genderKr: gender === 'male' ? '남성' : '여성',
        calendar: calendar, year: y, month: mo, day: d,
        hour: timeKnown ? hh : null, minute: timeKnown ? mi : null, timeKnown: timeKnown,
        region: region.key, regionName: region.name, regionQuery: region.query, regionFallback: region.fallback
      },
      solar: solar, solarText: solarText, lunarText: lunarText,
      tst: tst, chart: chart, altChart: altChart,
      dayun: dayun, annual: annual, months: months, profile: profile
    };
  }

  function zhiOfHour(h) {
    // 23:00~00:59 子, 01~02:59 丑 ... (정각 경계는 lunar-javascript와 동일하게 1시간 단위)
    return ZHI[Math.floor((h + 1) / 2) % 12];
  }

  global.SajuEngine = {
    compute: compute,
    tenGod: tenGod,
    stageOf: stageOf,
    REGIONS: REGIONS,
    REGION_LIST: REGION_LIST,
    resolveRegion: resolveRegion,
    MONTH_META: MONTH_META,
    GAN_KR: GAN_KR, ZHI_KR: ZHI_KR, EL_KR: EL_KR, EL_NAME: EL_NAME,
    STAGE_KR: STAGE_KR, TEN_SHORT: TEN_SHORT, TEN_GROUP: TEN_GROUP,
    GAN: GAN, ZHI: ZHI, GAN_EL: GAN_EL, ZHI_EL: ZHI_EL,
    _primaryRelations: primaryRelations, _sanheCheck: sanheCheck, _branchRelation: branchRelation
  };
})(typeof window !== 'undefined' ? window : this);
