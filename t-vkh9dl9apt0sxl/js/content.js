/* =====================================================================
   2027 사주 이야기 · 동적 리포트 생성기 (카드 45장)
   - 입력된 사주팔자·오행·십신·12운성·대운·2027 세운·월운에 따라 달라짐
   - 한자와 괄호는 「내 사주 한눈에 보기」 카드 한 장에만
   ===================================================================== */
(function (global) {
  'use strict';

  var D = global.SAJU_DATA;
  var GROUP_ORDER = ['비겁', '식상', '재물', '관살', '인성'];
  var EL_ORDER = ['木', '火', '土', '金', '水'];
  var EL_KR = { '木': '목', '火': '화', '土': '토', '金': '금', '水': '수' };
  var EL_NAME = { '木': '나무', '火': '불', '土': '흙', '金': '쇠', '水': '물' };
  var EL_BODY = { '木': '간과 눈, 근육과 목', '火': '심장과 혈압, 잠과 피부', '土': '소화와 위, 근육', '金': '폐와 호흡, 피부와 대장', '水': '신장과 허리, 수면' };
  var EL_HEALTH = {
    '木': '간과 눈, 근육이 지치지 않게 스트레칭과 산책을 챙기세요.',
    '火': '잠과 소화, 가슴 두근거림과 피부를 살피세요.',
    '土': '소화와 위가 편하도록 따뜻한 밥을 천천히 챙겨 드세요.',
    '金': '폐와 호흡, 피부와 대장을 챙기세요. 깊게 숨 쉬는 시간이 도움이 돼요.',
    '水': '허리와 신장, 수면을 챙기고 물을 충분히 마시세요.'
  };
  var STRONG_TIP = {
    '木': '나무가 넘치면 시작만 늘고 마무리가 흐려져요. 벌이기 전에 하나를 끝내세요.',
    '火': '불이 넘치면 조급함과 과열이 커져요. 일정에 쉬는 칸을 먼저 넣으세요.',
    '土': '흙이 넘치면 생각이 무거워지고 움직임이 늦어요. 작은 일부터 몸으로 움직이세요.',
    '金': '쇠가 넘치면 기준이 날카로워져요. 말하기 전에 한 박자 재어 보세요.',
    '水': '물이 넘치면 생각이 많아 결정이 늦어요. 오늘 할 일 하나만 정해 두세요.'
  };

  // 12운성을 용어 대신 쉬운 말로 풀어 쓴 달의 분위기
  var STAGE_MONTH = {
    '長生': '새 기운이 막 움트는 달이에요',
    '沐浴': '마음이 설레 새것에 눈이 가는 달이에요',
    '冠帶': '옷을 갖춰 입고 나설 준비를 마치는 달이에요',
    '臨官': '실력이 드러나 자리를 잡는 달이에요',
    '帝旺': '기운이 한 해 가장 왕성하게 솟는 달이에요',
    '衰': '한 걸음 물러나 결산을 준비하는 달이에요',
    '病': '몸과 마음이 쉬어 가자고 신호를 보내는 달이에요',
    '死': '기운이 땅속으로 내려가 잠시 멈추는 달이에요',
    '墓': '거둔 것을 갈무리해 창고에 넣는 달이에요',
    '絕': '기운이 바닥을 딛고 다시 일어설 준비를 하는 달이에요',
    '胎': '새 씨앗이 막 자리 잡는 달이에요',
    '養': '기운을 고르고 안을 채우는 달이에요'
  };
  var STAGE_SHORT = {
    '長生': '새 기운이 움트는 자리', '沐浴': '새것에 눈이 가는 자리', '冠帶': '나설 준비를 마치는 자리', '臨官': '자리를 잡는 자리',
    '帝旺': '기운이 가장 왕성한 자리', '衰': '한 걸음 물러나 결산하는 자리', '病': '쉬어 가야 하는 자리', '死': '잠시 멈추는 자리',
    '墓': '갈무리하는 자리', '絕': '다시 일어서는 자리', '胎': '씨앗이 자리 잡는 자리', '養': '안을 채우는 자리'
  };
  var STAGE_ANNUAL = {
    '長生': '새 기운이 움트는 쪽이에요', '沐浴': '마음이 들떠 새것에 눈이 가는 쪽이에요', '冠帶': '나설 준비를 마치는 쪽이에요',
    '臨官': '실력이 드러나 자리를 잡는 쪽이에요', '帝旺': '기운이 가장 왕성한 쪽이에요', '衰': '한 걸음 물러나 결산을 준비하는 쪽이에요',
    '病': '쉬어 가야 하는 쪽이에요', '死': '잠시 멈추는 쪽이에요', '墓': '갈무리하는 쪽이에요', '絕': '바닥을 딛고 다시 시작하는 쪽이에요',
    '胎': '새 씨앗이 자리 잡는 쪽이에요', '養': '안을 채우는 쪽이에요'
  };
  var STAGE_LOW = { '沐浴': 1, '衰': 1, '病': 1, '死': 1, '墓': 1, '絕': 1 };
  // 기운은 낮은 자리지만 해의 흐름이 힘찬 달(78점 이상)에 쓰는 말
  var STAGE_MONTH_HI = {
    '沐浴': '마음이 설레 새 시도가 잘 통하는 달이에요',
    '衰': '한 걸음 물러나 지금까지 쌓은 것을 다지기 좋은 달이에요',
    '病': '몸이 먼저 쉬자고 신호를 보내니, 무리만 줄이면 잘 풀리는 달이에요',
    '死': '기운이 잠시 내려가 정리에 집중하면 빛이 나는 달이에요',
    '墓': '거둔 것을 갈무리해 정리하기에 좋은 달이에요',
    '絕': '바닥을 딛고 다시 일어서는 달이에요'
  };
  var STAGE_ADVICE = {
    '沐浴': '마음이 들떠 결정이 앞서기 쉬우니 한 박자 재어 보세요.',
    '衰': '기운이 한 걸음 물러나는 때라 일정은 절반만 잡으세요.',
    '病': '몸과 마음이 신호를 보내니 휴식과 잠을 먼저 챙기세요.',
    '死': '기운이 잠시 멈추는 때라 무리한 확장은 피하세요.',
    '墓': '거둬서 정리하는 때라 점검과 마무리에 집중하세요.',
    '絕': '기운이 바닥을 딛는 때라 과로와 무리한 일정을 조심하세요.'
  };

  // 십신 이름 대신 쓰는 쉬운 말
  var GOD_ENERGY = { '비겁': '나와 같은 기운', '식상': '표현과 재능의 기운', '재물': '돈과 결과의 기운', '관살': '책임과 규율의 기운', '인성': '배움과 보호의 기운' };
  var GOD_PLAIN = { '비겁': '나와 같은 기운', '식상': '표현과 재능', '재물': '돈과 결과', '관살': '책임과 규율', '인성': '배움과 보호' };

  // 달에 들어오는 앞 기운(천간) — '이 달에는 ～이 들어와요' 에 넣는 명사구
  var GAN_SS_NOUN = {
    '비견': '내 생각과 페이스를 또렷하게 세워 주는 기운',
    '겁재': '추진력을 올려 주지만 씀씀이도 함께 키우는 기운',
    '식신': '여유를 되찾고 재능을 천천히 펼치게 하는 기운',
    '상관': '하고 싶은 이야기가 많아지고 표현이 밖으로 뻗는 기운',
    '정재': '차분히 쌓고 관리하기 좋은, 안정된 수입의 기운',
    '편재': '뜻밖의 기회와 활동으로 판로가 넓어지는 기운',
    '정관': '자리와 규칙, 책임이 반듯하게 잡히는 기운',
    '칠살': '나를 밀어붙이며 승부를 부르는 책임의 기운',
    '정인': '나를 감싸 안아 주는 배움과 보호의 기운',
    '편인': '생각이 깊어지고 길을 다시 보게 하는 낯선 지혜의 기운'
  };
  // 달의 바탕에 깔린 기운(지지)
  var ZHI_SS_NOUN = {
    '비견': '내 페이스와 자존심',
    '겁재': '추진력과 경쟁심',
    '식신': '여유와 재능',
    '상관': '표현과 도전',
    '정재': '차곡차곡 쌓는 재물',
    '편재': '활동과 큰 재물',
    '정관': '반듯한 책임과 평판',
    '칠살': '밀어붙이는 책임과 승부',
    '정인': '배움과 보호',
    '편인': '생각과 재정비'
  };

  // 이달의 조심할 점에 붙는 한 문장
  var GOD_CAUTION = {
    '비견': '내 고집과 씀씀이가 커지지 않게 한 번 더 살피세요.',
    '겁재': '동료와의 돈 거래와 지출 속도도 함께 살피세요.',
    '식신': '느슨해진 마음과 과한 식탐도 살피세요.',
    '상관': '말실수와 감정 소모도 함께 살피세요.',
    '정재': '급한 수입 욕심과 지나친 알뜰함도 살피세요.',
    '편재': '들뜬 투자와 큰 지출은 하루 재어 보세요.',
    '정관': '규칙과 평판에 대한 부담도 함께 살피세요.',
    '칠살': '압박과 과로, 감정 충돌도 함께 살피세요.',
    '정인': '기대에 짓눌린 부담은 나눠서 안아 보세요.',
    '편인': '생각이 많아져 결정이 늦어지지 않게 살피세요.'
  };

  // 사주 안의 자리 이름을 일상의 말로 바꾼 것
  var AREA_NOUN = {
    '년지': '주변 사람과의 자리', '월지': '일의 자리와 조건', '일지': '생활의 바탕과 가까운 관계',
    '시지': '앞날 계획', '대운': '지금 흐르는 열 해', '세운': '한 해의 흐름', '원국': '내 사주의 바탕',
    '년간': '어린 시절의 기운', '월간': '성장기의 기운'
  };

  // 받침에 맞춰 조사를 붙이는 도우미
  function hasBatchim(s) {
    if (!s) return false;
    var c = s.charCodeAt(s.length - 1);
    return c >= 0xAC00 && c <= 0xD7A3 && ((c - 0xAC00) % 28) !== 0;
  }
  function josa(word, form) {
    var s = String(word);
    var c = s.charCodeAt(s.length - 1);
    var hangul = c >= 0xAC00 && c <= 0xD7A3;
    var batchim = hangul ? ((c - 0xAC00) % 28) : 0;
    if (form === '으로로') return s + (batchim === 0 || batchim === 8 ? '로' : '으로');
    if (!hangul) return s + form.charAt(0);
    if (form === '이가') return s + (batchim ? '이' : '가');
    if (form === '은는') return s + (batchim ? '은' : '는');
    if (form === '을를') return s + (batchim ? '을' : '를');
    if (form === '과와') return s + (batchim ? '과' : '와');
    return s + form;
  }
  function whereOf(target) {
    var parts = String(target).split('·').map(function (t) { return AREA_NOUN[t] || t; });
    if (parts.length === 1) return parts[0];
    return parts.slice(0, -1).map(function (p) { return josa(p, '과와'); }).join(' ') + ' ' + parts[parts.length - 1];
  }

  var KEYWORD_25 = {
    '비겁|비겁': '자립 · 경쟁', '비겁|식상': '확장 · 표현', '비겁|재물': '동업 · 수입', '비겁|관살': '책임 · 경쟁', '비겁|인성': '정리 · 회복',
    '식상|비겁': '표현 · 추진', '식상|식상': '재능 · 확장', '식상|재물': '수입의 씨앗', '식상|관살': '평판 · 조율', '식상|인성': '정리 · 공부',
    '재물|비겁': '동료 · 거래', '재물|식상': '판로 · 홍보', '재물|재물': '수입 · 정산', '재물|관살': '계약 · 평판', '재물|인성': '문서 · 재정비',
    '관살|비겁': '승부 · 추진', '관살|식상': '설득 · 표현', '관살|재물': '계약 · 성과', '관살|관살': '압박 · 과열', '관살|인성': '전환 · 결단',
    '인성|비겁': '회복 · 추진', '인성|식상': '배움 · 표현', '인성|재물': '자격 · 수입', '인성|관살': '공부 · 책임', '인성|인성': '정리 · 회복'
  };
  var KW_TITLE = {
    '정리 · 회복': '안을 고르고 비우는 달', '회복 · 배움': '배움으로 안을 채우는 달', '표현 · 시도': '작게 표현해 보는 달',
    '동업 · 수입': '함께 움직이는 달', '책임 · 경쟁': '책임을 나눠 갖는 달', '회복 · 추진': '함께 밀어붙이는 달',
    '재능 · 확장': '재능을 펼치는 달', '수입의 씨앗': '작게 시작해 보는 달', '평판 · 조율': '사람 사이 거리를 재는 달',
    '정리 · 공부': '머리를 식히고 정리하는 달', '동료 · 거래': '거래와 동료를 살피는 달', '판로 · 홍보': '알리고 넓히는 달',
    '수입 · 정산': '돈을 정산하고 지키는 달', '계약 · 평판': '약속을 다지는 달', '문서 · 재정비': '자리를 고르는 달',
    '승부 · 추진': '밀고 나가는 달', '설득 · 표현': '말로 풀어내는 달', '계약 · 성과': '결과로 말하는 달',
    '압박 · 과열': '멈추는 것이 이기는 달', '전환 · 결단': '결론을 미뤄도 되는 달', '배움 · 표현': '배운 것을 말로 꺼내는 달',
    '자격 · 수입': '자격과 값을 매기는 달', '공부 · 책임': '공부로 힘을 모으는 달', '새 출발 · 귀인': '먼저 손을 내미는 달',
    '실력 · 결실': '값을 매기는 달', '동반자 · 점검': '함께 점검하는 달', '성과 · 유연': '정산하고 넘기는 달',
    '확장 · 표현': '표현이 돈이 되는 달', '자립 · 경쟁': '스스로 서 보는 달', '고르고 나아가기': '고르고 나아가는 달'
  };
  var KW_DESC = {
    '정리 · 회복': '안을 고르고 비우며 기운을 되찾기 좋아요.', '회복 · 배움': '배움으로 안을 채우기 좋아요.', '표현 · 시도': '작게 표현하고 시험해 보기 좋아요.',
    '동업 · 수입': '함께 움직이며 수입의 문이 열려요.', '책임 · 경쟁': '책임과 경쟁이 함께 커져요.', '회복 · 추진': '막혀 있던 흐름이 트여 미뤄 둔 일이 풀려요.',
    '재능 · 확장': '재능이 넓게 펼쳐져요.', '수입의 씨앗': '작은 시도가 수입의 씨앗이 돼요.', '평판 · 조율': '사람과 조건을 조율하기 좋아요.',
    '정리 · 공부': '공부와 정리로 힘을 모아요.', '동료 · 거래': '동료와 거래로 판로가 열려요.', '판로 · 홍보': '알리고 넓히기 좋아요.',
    '수입 · 정산': '수입을 정산하고 지키기 좋아요.', '계약 · 평판': '약속과 평판이 중요해지고, 사람 사이를 조율하기 좋아요.', '문서 · 재정비': '문서와 자리를 다시 정비하기 좋아요.',
    '승부 · 추진': '밀어붙이는 힘이 세요.', '설득 · 표현': '말과 표현으로 풀어내기 좋아요.', '계약 · 성과': '계약과 성과로 값을 매기기 좋아요.',
    '압박 · 과열': '불기운이 겹쳐 감정과 지출이 과열되기 쉬워요.', '전환 · 결단': '바꾸겠다는 마음이 크게 들지만, 큰 결정은 조금 미뤄 두는 게 좋아요.', '배움 · 표현': '배운 것을 꺼내 보이기 좋아요.',
    '자격 · 수입': '자격과 문서가 수입으로 이어져요.', '공부 · 책임': '공부로 책임을 감당해 내기 좋아요.', '새 출발 · 귀인': '귀한 사람과 첫걸음을 떼기 좋아요.',
    '실력 · 결실': '실력이 드러나 값을 매기기 좋아요.', '동반자 · 점검': '동료와 함께 점검하기 좋아요.', '성과 · 유연': '성과를 정산하고 유연하게 넘기기 좋아요.',
    '확장 · 표현': '사람과 콘텐츠로 판로가 넓어져요.', '자립 · 경쟁': '스스로 서는 힘이 커져요.', '고르고 나아가기': '고르고 나아가기 좋은 달이에요.'
  };

  var MISSION_HIGH = {
    '비견': '미뤄 둔 연락 두 통과 작은 약속 하나를 이번 달 안에 실행하기',
    '겁재': '함께할 사람 한 명에게 연락해 이번 달 안에 만나기',
    '식신': '작은 결과물 하나를 만들어 세상에 내놓기',
    '상관': '내 생각을 글이나 영상으로 한 편 정리해 보여 주기',
    '정재': '받을 돈을 정리하고 조건 하나를 분명히 하기',
    '편재': '새 판로나 거래처 하나에 연락해 보기',
    '정관': '자격·허가·문서 신청 하나를 실제로 넣기',
    '칠살': '미뤄 둔 계약 하나를 조건을 확인한 뒤 실행하기',
    '정인': '학습·자격·문서 하나를 구체적인 결과로 남기기',
    '편인': '공부한 것을 한 장으로 정리해 꺼내 놓기'
  };
  var MISSION_MID = {
    '비견': '내가 맡은 일 한 가지를 끝까지 마무리하고 기록 남기기',
    '겁재': '동료와 역할을 나누고 문서로 남기기',
    '식신': '아이디어 세 개를 적고 가장 가벼운 것 하나 해 보기',
    '상관': '하고 싶은 말은 한 박자 재어 부드럽게 전하기',
    '정재': '한 주 지출을 적어 새는 곳 하나 막기',
    '편재': '큰 지출은 하루 재어 보고 결정하기',
    '정관': '약속 시간과 조건을 한 번 더 확인하기',
    '칠살': '바꾸고 싶은 것 세 가지를 적고 가장 작은 것 하나만 초안 만들기',
    '정인': '책상과 서류 한 곳을 정리하고 다음 공부를 정하기',
    '편인': '생각을 적고 가장 작은 행동 하나만 오늘 해 보기'
  };
  var MISSION_LOW = '이번 달에 가장 무거운 약속 하나를 다음 달로 미루기';
  var DO_BY_GOD = {
    '비견': '내 페이스 지키기, 미뤄 둔 일 마무리', '겁재': '동료와 역할 나누기, 지출 점검',
    '식신': '재능 펼치기, 작은 결과물 내놓기', '상관': '표현하기, 말은 한 박자 재기',
    '정재': '수입 정리, 고정비 점검', '편재': '판로 실험, 큰 지출은 하루 재기',
    '정관': '자격·문서 신청, 평판 챙기기', '칠살': '큰 결정 전 검토, 일정 덜어 내기',
    '정인': '공부·자격, 문서 정리', '편인': '머리 식히기, 공부한 것 정리'
  };

  var ANNUAL_LEAD = {
    '비겁|비겁': '스스로를 다시 세우는, 내 힘을 믿어 보는 해', '비겁|식상': '내 재능을 꺼내 보이는, 표현이 트이는 해',
    '비겁|재물': '내 손으로 버는 기운이 커지는, 수입의 문이 열리는 해', '비겁|관살': '책임이 무거워지는 만큼 나도 단단해지는 해',
    '비겁|인성': '배움과 쉼으로 나를 다시 채우는 해', '식상|비겁': '하고 싶은 말과 일이 많아지는, 기운이 뻗어 나가는 해',
    '식상|식상': '재능이 밖으로 드러나는, 표현이 꽃피는 해', '식상|재물': '재능이 돈으로 이어지는, 판로가 열리는 해',
    '식상|관살': '말과 실력으로 평판을 쌓는, 책임이 커지는 해', '식상|인성': '배운 것을 정리해 꺼내는, 차분히 안을 채우는 해',
    '재물|비겁': '동료와 함께 수입의 판을 넓히는 해', '재물|식상': '재능을 팔아 수입을 만드는, 판로가 넓어지는 해',
    '재물|재물': '돈의 흐름을 새로 짜는, 수입이 쌓이는 해', '재물|관살': '계약과 평판으로 자리를 다지는 해',
    '재물|인성': '배운 것을 값으로 바꾸는, 문서와 자격이 힘이 되는 해', '관살|비겁': '책임을 나눠 들고 함께 밀어붙이는 해',
    '관살|식상': '책임을 말과 실력으로 풀어 가는 해', '관살|재물': '계약과 성과로 값을 매기는 해',
    '관살|관살': '책임이 두 배로 커지는, 멈추지 말고 살펴야 하는 해', '관살|인성': '묵은 것을 정리하고, 내 판을 다시 세우는 해',
    '인성|비겁': '배운 힘으로 스스로 서는 해', '인성|식상': '배운 것을 꺼내 보여 주는 해',
    '인성|재물': '자격과 문서가 수입으로 이어지는 해', '인성|관살': '배움으로 책임을 감당해 내는 해',
    '인성|인성': '안을 정리하고 다시 채우는, 생각이 깊어지는 해'
  };

  var DAYUN_LEAD = {
    '비겁|비겁': '스스로 서는 힘을 기르는 열 해', '비겁|식상': '내 재능을 펼치는 열 해', '비겁|재물': '내 손으로 버는 열 해',
    '비겁|관살': '책임이 커지고 단단해지는 열 해', '비겁|인성': '배움으로 나를 채우는 열 해', '식상|비겁': '표현과 실행이 함께 가는 열 해',
    '식상|식상': '재능이 꽃피는 열 해', '식상|재물': '재능을 수입으로 바꾸는 열 해', '식상|관살': '말과 실력으로 평판을 쌓는 열 해',
    '식상|인성': '정리하고 다시 세우는 열 해', '재물|비겁': '동업과 수입의 결을 다지는 열 해', '재물|식상': '판로와 재능이 만나는 열 해',
    '재물|재물': '돈의 흐름을 새로 짜는 열 해', '재물|관살': '계약과 자리로 신뢰를 쌓는 열 해', '재물|인성': '배운 것을 값으로 바꾸는 열 해',
    '관살|비겁': '책임을 나눠 들고 함께 가는 열 해', '관살|식상': '책임을 말과 실력으로 푸는 열 해', '관살|재물': '계약과 성과로 값을 매기는 열 해',
    '관살|관살': '책임이 커지고 시험대에 서는 열 해', '관살|인성': '책임을 배움으로 감당하는 열 해', '인성|비겁': '배운 힘으로 스스로 서는 열 해',
    '인성|식상': '배운 것을 꺼내 보여 주는 열 해', '인성|재물': '자격과 문서가 수입으로 이어지는 열 해', '인성|관살': '배움으로 책임을 감당하는 열 해',
    '인성|인성': '안을 정리하고 다시 채우는 열 해'
  };

  function fixLeadKeys(obj) { var o = {}; Object.keys(obj).forEach(function (k) { o[k.replace('|', '+')] = obj[k]; }); return o; }
  ANNUAL_LEAD = fixLeadKeys(ANNUAL_LEAD);
  DAYUN_LEAD = fixLeadKeys(DAYUN_LEAD);

  var CLOSING_QUOTE = {
    '비견': '스스로 서는 건,<br><span class="em">내 편이 되어 주는 중</span>이라는 뜻이에요.',
    '겁재': '함께 부딪히는 건,<br><span class="em">나를 넓히는 중</span>이라는 뜻이에요.',
    '식신': '느긋하게 펼치는 건,<br><span class="em">내 재능을 믿는 중</span>이라는 뜻이에요.',
    '상관': '하고 싶은 말이 많은 건,<br><span class="em">내 목소리를 찾는 중</span>이라는 뜻이에요.',
    '정재': '차곡차곡 쌓는 건,<br><span class="em">내일을 준비하는 중</span>이라는 뜻이에요.',
    '편재': '문이 여러 개 열리는 건,<br><span class="em">내 판로가 넓어지는 중</span>이라는 뜻이에요.',
    '정관': '자리를 다지는 건,<br><span class="em">내 이름을 세우는 중</span>이라는 뜻이에요.',
    '칠살': '흔들리는 건,<br><span class="em">내 자리를 다시 잡는 중</span>이라는 뜻이에요.',
    '정인': '배우고 채우는 건,<br><span class="em">내 뿌리를 내리는 중</span>이라는 뜻이에요.',
    '편인': '생각이 깊어지는 건,<br><span class="em">내 길을 다시 보는 중</span>이라는 뜻이에요.'
  };

  var LOVE_ANNUAL_REL = {
    '충': '2027년은 생활의 바탕과 가까운 관계가 흔들리는 해예요. 함께 사는 공간과 두 사람 사이의 역할이 “이대로는 안 되겠다” 하고 다시 맞춰져요. 오래된 관계라면 서운함을 털어놓으세요.',
    '형': '가까운 관계의 오래된 역할과 약속을 다시 맞춰 보게 되는 해예요. 고집이 커지기 쉬우니 서운함을 쌓아 두지 말고 짧게라도 꺼내 보세요.',
    '해': '가까운 사이일수록 오해와 서운함이 싹트기 쉬운 해예요. 추측 대신 먼저 물어보는 한마디가 관계를 지켜요.',
    '파': '약속이나 함께 잡은 계획이 중간에 흔들릴 수 있는 해예요. 기대를 말로 분명히 해 두면 덜 흔들려요.',
    '복음': '오래된 관계의 익숙한 문제가 다시 보여요. 이번에는 피하지 말고 작게라도 풀어 보세요.',
    '육합': '인연의 결이 부드럽게 이어지는 해예요. 마음을 열고 새로운 만남이나 관계의 진전을 환영해 보세요.',
    '반합': '인연의 힘이 보태지는 해예요. 사람을 통해 좋은 인연이 이어지기 좋아요.',
    '삼합': '인연의 결이 크게 이뤄지는 해예요. 모임과 소개 자리를 열어 두세요.',
    '합': '인연의 결이 부드럽게 이어지는 해예요.',
    '없음': '관계의 큰 물결 없이 잔잔하게 흘러요. 평소의 다정함을 이어 가면 좋아요.'
  };
  var LOVE_MONTH_REL = {
    '충': '가까운 관계의 자리가 흔들려요. 함께 사는 공간과 서로의 역할을 다시 맞춰 보는 대화가 필요해요.',
    '형': '서운함을 꾹 누르면 마찰이 커지기 쉬워요. 작은 감정도 그날 안에 짧게 꺼내 보세요.',
    '해': '사소한 오해가 쌓이지 않게, 추측보다 먼저 물어봐 주세요.',
    '파': '약속이 흔들리지 않게 한 번 더 확인하고, 기대를 말로 분명히 해 두세요.',
    '복음': '오래된 관계의 익숙한 문제가 다시 보여요. 이번에는 피하지 말고 작게라도 풀어 보세요.',
    '육합': '인연의 결이 부드럽게 이어져요. 마음을 열고 다정함을 먼저 건네 보세요.',
    '반합': '관계에 힘이 보태져요. 사람을 통해 좋은 인연이 이어지기 좋아요.',
    '삼합': '인연의 결이 크게 이어져요. 모임과 소개 자리를 열어 두세요.'
  };

  // ---------------- 공통 도우미 ----------------
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function gOrder(g) { return GROUP_ORDER.indexOf(g); }
  function pairKey(a, b) { return gOrder(a) <= gOrder(b) ? a + '+' + b : b + '+' + a; }
  function fmtPct(v) { return (Math.round(v * 10) / 10).toFixed(1) + '%'; }
  function targetText(t) { return String(t).split('·').join('와 '); }
  function kwFirst(kw) { return kw.split(' · ')[0]; }
  function kwSecond(kw) { return kw.split(' · ')[1] || kwFirst(kw); }
  function joinAnd(arr) {
    if (!arr.length) return '';
    if (arr.length === 1) return arr[0];
    var head = arr.slice(0, -2), prev = arr[arr.length - 2], last = arr[arr.length - 1];
    return (head.length ? head.join(', ') + ', ' : '') + josa(prev, '과와') + ' ' + last;
  }
  function joinComma(arr) { return arr.join(', '); }

  // 오행 정수 퍼센트 (합 100, 최대 나머지 방식)
  function intPercents(elPct) {
    var floors = {}, rem = [], sum = 0;
    EL_ORDER.forEach(function (e) { var f = Math.floor(elPct[e]); floors[e] = f; sum += f; rem.push({ e: e, r: elPct[e] - f }); });
    rem.sort(function (a, b) { return b.r - a.r || EL_ORDER.indexOf(a.e) - EL_ORDER.indexOf(b.e); });
    var need = 100 - sum;
    for (var i = 0; i < need && i < rem.length; i++) floors[rem[i].e] += 1;
    return floors;
  }

  function icon(name) {
    if (name === 'money') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.4"/><path d="M9.3 8.9L12 12.4l2.7-3.5M12 12.4v4.1M9.5 13.3h5M9.5 15.2h5"/></svg>';
    if (name === 'love') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7.2-4.4-7.2-9.4A4.2 4.2 0 0 1 12 8.3a4.2 4.2 0 0 1 7.2 2.3C19.2 15.6 12 20 12 20z"/></svg>';
    if (name === 'work') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="7.5" width="17" height="12" rx="2"/><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17"/></svg>';
    if (name === 'health') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5.5-13 14-13 0 8.5-5 14-14 13z"/><path d="M5 19c3.5-4.5 7-7 11-8.5"/></svg>';
    if (name === 'lock') return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/></svg>';
    return '';
  }

  function kicker(t, gold) { return '<div class="kicker' + (gold ? ' gold' : '') + '">' + t + '</div>'; }
  function title(t) { return '<div class="title">' + t + '</div>'; }
  function lead(t) { return '<div class="lead">' + t + '</div>'; }
  function rule() { return '<div class="rule"></div>'; }
  function paras(arr) { return '<div class="paras">' + arr.filter(Boolean).map(function (p) { return '<p>' + p + '</p>'; }).join('') + '</div>'; }
  function close(t) { return t ? '<div class="close">' + t + '</div>' : ''; }
  function scene(label, text) { return '<div class="scene"><div class="sc-lab">' + label + '</div><p>' + text + '</p></div>'; }
  function voices(items) {
    return '<div class="voices">' + items.map(function (v) { return '<div class="voice"><div class="v-in">' + v[0] + '</div><div class="v-out">' + v[1] + '</div></div>'; }).join('') + '</div>';
  }
  function rlist(head, items) {
    return '<div class="rlist"><div class="rl-h">' + head + '</div>' + items.map(function (it) {
      return '<div class="rl-item"><div class="rl-n">' + it[0] + '</div><div><div class="rl-t">' + it[1] + '</div>' + (it[2] ? '<div class="rl-d">' + it[2] + '</div>' : '') + '</div></div>';
    }).join('') + '</div>';
  }
  function vcs(cards) {
    return '<div class="vcs">' + cards.map(function (c) {
      return '<div class="vc ' + c.cls + '"><div class="vc-h">' + c.h + '<span class="k">' + c.k + '</span></div><ul>' + c.items.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
  }
  function steps(items) {
    return '<div class="steps"><div class="rl-h">타이밍 한눈에</div>' + items.map(function (it) {
      return '<div class="step"><span class="mo">' + it.mo + '</span><span class="st"><b>' + it.b + '</b> ' + it.t + '</span></div>';
    }).join('') + '</div>';
  }
  function pointsHtml(items) {
    return '<div class="points">' + items.map(function (pt) {
      return '<div class="pt"><div class="n">' + pt.n + '</div><div><div class="h">' + pt.h + '</div><div class="t">' + pt.t + '</div><div class="t-mom"><span>' + pt.tag + '</span>' + pt.moment + '</div></div></div>';
    }).join('') + '</div>';
  }
  function chips(items) {
    return '<div class="chips"><div class="chips-h">특히 조심할 달</div><div class="chip-row">' + items.map(function (it) {
      return '<div class="chip"><div class="m">' + it.idx + '<small>월</small></div><div class="sc">' + it.score + '점</div><div class="kw">' + it.kw + '</div></div>';
    }).join('') + '</div></div>';
  }

  function toneColor(score) { return score >= 78 ? '#4F6D59' : (score >= 60 ? '#A4875A' : '#8C3B3E'); }
  function toneName(score) { return score >= 78 ? 'hi' : (score >= 60 ? 'mid' : 'lo'); }

  // ---------------- 월별 콘텐츠 ----------------
  function monthKeyword(m) {
    if (m.tianyi && m.score >= 75) return '새 출발 · 귀인';
    if (m.zhiSs === '비견' && m.stage === '임관') return '실력 · 결실';
    if (m.ganSs === '겁재' && m.stage === '관대') return '동반자 · 점검';
    if (m.stage === '장생' && (m.ganSs === '상관' || m.zhiSs === '식신')) return '성과 · 유연';
    if (m.ganSs === '비견' && m.stage === '목욕') return '확장 · 표현';
    return KEYWORD_25[m.ganGroup + '|' + m.zhiGroup] || '고르고 나아가기';
  }

  function relStory(r) {
    var w = whereOf(r.target);
    if (r.kind === '충') return josa(w, '이가') + ' 한 번 흔들릴 수 있어요.';
    if (r.kind === '형') return w + '에 고집과 마찰이 생기기 쉬워요.';
    if (r.kind === '해') return w + '에서 오해와 서운함이 싹트기 쉬워요.';
    if (r.kind === '파') return w + '에서 잡은 약속이 중간에 흔들리기 쉬워요.';
    if (r.kind === '복음') return w + '에 같은 기운이 겹쳐 익숙한 숙제가 다시 보여요.';
    if (r.kind === '육합' || r.kind === '반합' || r.kind === '삼합' || r.kind === '합') return harmonyLine(r);
    return '';
  }

  function harmonyLine(r) {
    var el = r.el;
    if (r.kind === '육합' || r.kind === '합') {
      if (el === '金') return '힘이 단단해져요.';
      if (el === '水') return '생각이 맑아지고 일이 술술 풀려요.';
      if (el === '木') return '일과 판로가 이어져요.';
      if (el === '火') return '의욕이 살아나요.';
      if (el === '土') return '자리가 단단해져요.';
      return '';
    }
    var core = {
      '金': '쇠의 기운이 모여 실력과 결실이 단단해져요',
      '水': '물의 기운이 어우러져 생각이 맑아지고 일이 술술 풀려요',
      '木': '나무의 기운이 어우러져 일과 돈이 함께 자라요',
      '火': '불의 기운이 어우러져 의욕이 뜨겁게 타올라요',
      '土': '흙의 기운이 어우러져 자리가 단단해져요'
    }[el] || '';
    if (!core) return '';
    if (r.kind === '삼합') core = core.replace('어우러져', '크게 어우러져').replace('모여', '크게 모여');
    return core + '.';
  }

  function unifiedRels(m) {
    var out = [];
    m.relations.forEach(function (r) { out.push({ target: r.target, kind: r.kind, el: r.el, pts: r.pts, text: r.text }); });
    m.sanhe.forEach(function (s) { if (s.pts !== 0) out.push({ target: '원국', kind: s.kind, el: s.el, pts: s.pts, text: s.text }); });
    return out;
  }

  function storyRelations(m) {
    var rels = unifiedRels(m);
    var prio = { '충': 1, '형': 2, '해': 3, '파': 4, '복음': 5, '삼합': 6, '반합': 7, '육합': 8 };
    rels.sort(function (a, b) { return (prio[a.kind] || 9) - (prio[b.kind] || 9); });
    var seen = {}, picked = [];
    rels.forEach(function (r) {
      var k = (r.kind === '삼합' || r.kind === '반합' || r.kind === '육합') ? r.kind + '|' + (r.el || '') : r.kind;
      if (!seen[k] && picked.length < 2) { seen[k] = 1; picked.push(r); }
    });
    return picked;
  }

  // 달의 기운을 한 줄로 — 점수대에 따라 말의 온도를 달리한다
  function tierLine(m) {
    var score = m.score, v = m.idx % 2;
    if (score >= 85) return v ? '한 해의 흐름이 가장 힘차게 올라가는 때예요.' : '올해 손꼽아 힘을 싣기 좋은 때예요.';
    if (score >= 78) return v ? '해볼 만한 일을 밀어붙이기 좋은 때예요.' : '한 해의 흐름 속에서 힘이 실리는 때예요.';
    if (score >= 60) return v ? '평소의 페이스를 지키며 가기 좋은 때예요.' : '무리하지 않으면 잔잔하게 흐르는 때예요.';
    return v ? '서두르기보다 숨을 고르며 가는 게 좋은 때예요.' : '기운이 가라앉는 때라, 지키는 쪽에 무게를 두면 좋아요.';
  }

  // 그 달에 들어오는 기운을 사람 말로 풀어 쓴 두 문장
  function energyLine(m) {
    var g = josa(GAN_SS_NOUN[m.ganSs], '이가');
    var z = ZHI_SS_NOUN[m.zhiSs];
    var v = m.idx % 3;
    if (v === 0) return '이 달에는 ' + g + ' 들어와요. 바탕에는 ' + z + '의 결이 흘러요.';
    if (v === 1) return '이 달에는 ' + g + ' 함께해요. 그 밑으로 ' + z + '의 기운이 깔려 있어요.';
    return '달의 분위기는 ' + g + ' 이끌고, 뒤로는 ' + josa(z, '이가') + ' 받쳐 주고 있어요.';
  }

  function buildMonthContent(data, m) {
    var kw = monthKeyword(m);
    var title2 = KW_TITLE[kw] || (kwFirst(kw) + '하는 달');
    var score = m.score;
    var rels = unifiedRels(m);

    // 전체 흐름 — 한 해 상담사가 그 달의 공기를 설명하듯 이어지게
    var storyParts = [(score >= 78 && STAGE_MONTH_HI[m.stageHan] ? STAGE_MONTH_HI[m.stageHan] : STAGE_MONTH[m.stageHan]) + '.', tierLine(m), energyLine(m), KW_DESC[kw] || '고르고 나아가기 좋은 달이에요.'];
    var picked = storyRelations(m);
    var relLines = picked.map(relStory).filter(Boolean);
    if (m.tianyi) relLines = relLines.slice(0, 1);
    if (relLines.length) storyParts.push(relLines.join(' '));
    if (m.tianyi) storyParts.push('귀한 사람의 도움이 닿는 달이라, 모임이나 소개 자리에서 좋은 인연이 이어지기 좋아요.');
    var story = storyParts.join(' ');

    // 재물
    var money = [];
    if (score >= 78) money.push('미뤄 둔 일과 받을 돈이 풀리기 좋은 달이에요.');
    if (m.godSet['재물']) money.push('돈과 결과의 기운이 직접 들어와요. 계약과 대금, 영업처럼 돈이 오가는 일을 밀어붙이기 좋아요.');
    else if (m.godSet['식상']) money.push('재능을 드러내는 만큼 수입이 따라와요. 말과 글, 콘텐츠처럼 표현하는 일에서 돈의 씨앗이 보여요.');
    else if (m.godSet['관살']) money.push('책임 있는 자리가 돈의 바탕이 돼요. 맡은 일을 끝까지 해내면 신뢰가 수입으로 돌아와요.');
    else if (m.godSet['인성']) money.push('배움과 문서, 자격이 돈의 바탕이 돼요. 공부와 정리가 곧 밑천이 돼요.');
    else money.push('내 힘으로 직접 버는 쪽이 잘 맞는 달이에요. 함께 움직일수록 몫이 커져요.');
    if (score < 60) money.push('다만 기운이 쉬어 가는 달이라, 새 수입을 쫓기보다 현금을 지키는 데 집중하세요. 큰 지출과 투자, 계약은 뒤로 미뤄 두는 편이 좋아요.');
    else if (score < 78) money.push('큰 지출은 하루 재어 보고, 고정비와 받을 돈을 정리해 두면 한 해가 편해져요.');
    else money.push('다만 돈이 잘 풀린다고 지출까지 늘리지는 마세요. 수입의 한 몫은 먼저 따로 옮겨 두면 좋아요.');
    if (m.godSet['비겁'] && !m.godSet['재물']) money.push('동료나 지인과의 돈 거래는 문서로 남기세요.');
    var moneyText = money.slice(0, 4).join(' ');

    // 이달의 조심할 점 — 관계의 흔들림은 짧은 말로, 뒤에 유형별 한마디
    var cautions = [];
    rels.forEach(function (r) {
      if (r.kind === '충') cautions.push(josa(whereOf(r.target), '이가') + ' 흔들리는 것');
      else if (r.kind === '형') cautions.push('고집과 마찰');
      else if (r.kind === '해') cautions.push('오해와 서운함');
      else if (r.kind === '파') cautions.push('약속의 흔들림');
      else if (r.kind === '복음') cautions.push('익숙한 고민의 반복');
      else if ((r.kind === '반합' || r.kind === '삼합') && r.pts < 0) cautions.push('감정의 과열');
    });
    var uniq = [];
    cautions.forEach(function (c) { if (uniq.indexOf(c) < 0) uniq.push(c); });
    var care = '';
    if (uniq.length) care += josa(joinKR(uniq.slice(0, 2)), '을를') + ' 조심하세요. ';
    care += GOD_CAUTION[m.ganSs];
    if (STAGE_LOW[m.stageHan]) care += ' ' + STAGE_ADVICE[m.stageHan];
    else if (score < 60) care += ' 큰 계약과 큰 결정은 뒤로 미루는 편이 좋아요.';
    else if (score >= 78) care += ' 기운이 넘치는 때인 만큼 지출과 일정은 조금만 덜어 내면 더 편해요.';

    // 연애 · 인간관계
    var love = [];
    var loveRel = m.relations.filter(function (r) { return r.target.indexOf('일지') >= 0; })[0];
    if (loveRel && LOVE_MONTH_REL[loveRel.kind]) love.push(LOVE_MONTH_REL[loveRel.kind]);
    else if (score >= 78) love.push('마음이 활짝 열리는 달이에요. 함께 무언가를 시작하거나 미뤄 둔 약속을 지키기 좋아요.');
    else if (score < 60) love.push('마음이 예민해지기 쉬운 달이에요. 화가 오르면 하룻밤 두고 이야기하세요.');
    else love.push('마음의 흐름이 잔잔한 달이에요. 가까운 사람에게 안부 한마디를 건네 보세요.');
    var starGroup = data.input.gender === 'female' ? '관살' : '재물';
    if (m.godSet[starGroup]) love.push('인연을 이끄는 기운이 함께해요. 새로운 만남이나 관계의 진전을 기대해 볼 만해요.');
    if (m.tianyi) love.push('귀한 사람의 소개나 모임 자리가 열려 있으니, 마음을 열고 나가 보세요.');
    if (score >= 78) love.push('표현이 통하는 때이니 마음에 담아 둔 바람을 부드럽게 꺼내 보세요.');
    else if (!loveRel) {
      if (score < 60) love.push('결론은 뒤로 미루고, 지금은 마음만 알아 주세요.');
      else love.push('서운함은 짧게라도 그날 안에 꺼내 두면 좋아요.');
    }
    var loveText = love.slice(0, 4).join(' ');

    // 직장 · 사업 · 이직
    var work = [];
    if (m.godSet['관살']) work.push('책임과 규율, 자리 정리가 화두예요. 맡은 일의 범위와 조건을 분명히 해 두면 평판이 따라와요.');
    else if (m.godSet['인성']) work.push('배움과 문서, 자격이 힘이 되는 달이에요. 공부와 기록으로 밑천을 쌓기 좋아요.');
    else if (m.godSet['식상']) work.push('표현과 기획, 새로운 시도가 잘 통하는 달이에요. 만들고 보여 주는 일에 힘을 실으세요.');
    else if (m.godSet['재물']) work.push('계약과 조건, 수입의 흐름이 화두예요. 숫자와 날짜를 분명히 해 두세요.');
    else work.push('동료와의 협업과 경쟁이 함께 들어와요. 역할을 나누면 일이 한결 가벼워져요.');
    var workRel = m.relations.filter(function (r) {
      return (r.target.indexOf('월지') >= 0 || r.target.indexOf('시지') >= 0 || r.target.indexOf('대운') >= 0) && (r.kind === '충' || r.kind === '형' || r.kind === '해' || r.kind === '파');
    })[0];
    if (workRel) {
      if (workRel.kind === '충') work.push('일의 자리와 조건이 바뀌기 쉬우니, 서류와 날짜를 한 번 더 확인하세요.');
      else if (workRel.kind === '형') work.push('일이 꼬이는 자리가 생기기 쉬우니, 말과 조건을 한 번 더 다듬어 보세요.');
      else if (workRel.kind === '해') work.push('일에서 오해가 싹트기 쉬우니, 구두 약속은 글로 남겨 두세요.');
      else work.push('일정과 조건이 흔들리기 쉬우니, 약속을 한 번 더 확인하세요.');
    }
    if (score >= 78) work.push('서류와 조건을 확정하고 밀어붙이기 좋아요.');
    else if (score < 60) work.push('큰 계약과 결정은 뒤로 미루고, 지금 하는 일을 점검하는 데 집중하세요.');
    else work.push('무리하게 일을 더 벌이지 말고 맡은 것만 제대로 마무리하세요.');
    var workText = work.slice(0, 4).join(' ');

    // 건강
    var zhiEl = data.zhiElOfMonth(m.zhi) || '土';
    var pct = data.chart.elPct[zhiEl] || 0;
    var health = [];
    if (pct >= 28) health.push(EL_NAME[zhiEl] + ' 기운이 원래 두터운 편이라, 이 달에 ' + josa(EL_NAME[zhiEl], '이가') + ' 또 더해지면 ' + josa(EL_BODY[zhiEl], '이가') + ' 과열되기 쉬워요.');
    else if (pct <= 12) health.push('부족하던 ' + EL_NAME[zhiEl] + ' 기운이 이 달에 채워져 ' + EL_BODY[zhiEl] + ' 컨디션이 한결 가벼워져요.');
    else health.push('이 달에는 ' + EL_NAME[zhiEl] + ' 기운이 들어와 ' + EL_BODY[zhiEl] + '의 균형을 살펴보세요.');
    if (STAGE_LOW[m.stageHan]) health.push('기운이 내려가는 때라 잠과 소화, 일교차에 신경 쓰고 일정에 쉬는 칸을 먼저 넣으세요.');
    else if (score >= 78) health.push('기운이 좋은 만큼 일정을 꽉 채우기 쉬우니, 잠을 줄이는 대신 일을 조금씩 나누세요.');
    else health.push('컨디션이 무난하니 자주 마시고 자주 걷는 작은 습관으로 균형을 지키세요.');
    var healthText = health.join(' ');

    // 실천 미션
    var mission = score < 60 ? MISSION_LOW : (score >= 78 ? MISSION_HIGH[m.ganSs] : MISSION_MID[m.ganSs]);

    var shortDesc = STAGE_SHORT[m.stageHan] + ' · ' + (KW_DESC[kw] || '고르고 나아가기 좋은 달이에요.').replace(/\.$/, '');

    return {
      kw: kw, title2: title2, story: story, money: moneyText, care: care, love: loveText, work: workText, health: healthText,
      mission: mission, doText: DO_BY_GOD[m.ganSs] || '맡은 일 마무리하기', shortDesc: shortDesc
    };
  }

  function joinKR(arr) { // '흔들림, 마찰' → '흔들림과 마찰'
    if (!arr.length) return '';
    if (arr.length === 1) return arr[0];
    return arr.slice(0, -2).concat(josa(arr[arr.length - 2], '과와') + ' ' + arr[arr.length - 1]).join(', ');
  }

  // ---------------- 리포트 조립 ----------------
  function buildReport(data) {
    var S = global.SajuEngine;
    var ch = data.chart;
    var dayGan = ch.dayGan;
    var day = D.DAY[dayGan];
    var annual = data.annual;
    var dayun = data.dayun;
    var cur = dayun.current;
    var months = data.months;
    var prof = data.profile;
    var rawName = data.input.name;
    var nameOnly = rawName ? esc(rawName) : '당신';
    var nameHon = rawName ? esc(rawName) + ' 님' : '당신';
    var nameSubj = rawName ? esc(rawName) + ' 님은' : '당신은';
    var namePoss = rawName ? esc(rawName) + ' 님의' : '당신의';

    // 월별 콘텐츠
    data.zhiElOfMonth = function (zhi) { return S.ZHI_EL[zhi]; };
    var MC = [];
    months.forEach(function (m, i) { MC[i] = buildMonthContent(data, m); m.kw = MC[i].kw; });

    var byScoreDesc = months.slice().sort(function (a, b) { return b.score - a.score || a.idx - b.idx; });
    var byScoreAsc = months.slice().sort(function (a, b) { return a.score - b.score || a.idx - b.idx; });
    var top3 = byScoreDesc.slice(0, 3);
    var bottom3 = byScoreAsc.slice(0, 3);
    var worst = byScoreAsc[0], secondWorst = byScoreAsc[1], best = byScoreDesc[0], secondBest = byScoreDesc[1], thirdBest = byScoreDesc[2];
    var monthByNo = {};
    months.forEach(function (m, i) { monthByNo[m.idx] = { m: m, mc: MC[i] }; });

    var annualPair = pairKey(S.TEN_GROUP[tenGodOf(dayGan, annual.gan, S)], annualGroup(annual, S));
    var annualLead = ANNUAL_LEAD[annualPair] || '한 해의 흐름을 차분히 읽어 가는 해';
    var annualLeadHtml = annualLead.replace(/,\s/, ',<br>');
    var annualLeadPlain = annualLead;

    var cards = [];
    var sections = [];
    function section(t, sub) { sections.push({ title: t, sub: sub, card: cards.length }); }
    function add(sec, kind, html) { cards.push({ sec: sec, kind: kind, html: html }); }

    // ---------- 0. 표지 ----------
    section('표지', '2027 나의 사주 이야기');
    add(0, 'cover', '<div class="cover-inner">' +
      '<div class="cover-top">SAJU STORY · 2027</div>' +
      '<div class="cover-orn"><div class="cover-ring"></div><div class="cover-year">2027</div></div>' +
      '<div class="cover-kr">나의 사주 이야기</div>' +
      '<div class="cover-sub">따뜻한 촛불의 기운이 들어오는 해,<br>' + annualLeadHtml + '</div>' +
      '<div class="cover-line"></div>' +
      '<div class="cover-en">A year to read your own season</div>' +
      '<div class="cover-name">' + nameHon + '</div>' +
      '<div class="cover-foot">2027 정미년 맞춤 사주 이야기 · 모바일 매거진</div>' +
      '<div class="cover-note">' + TEST_NOTICE + '</div>' +
      '</div>');

    // ---------- 1. 내 사주 한눈에 보기 (유일한 한자 카드) ----------
    section('내 사주 한눈에 보기', '만세력 원본과 다섯 기운');
    add(1, 'pillars', pillarsCard(data, nameHon));

    // ---------- 2. 나는 어떤 사람일까? ----------
    section('나는 어떤 사람일까?', '성향 · 장점 · 지치는 이유');
    add(2, 'essay', kicker('첫째 이야기 · 나라는 사람') + title('나는 어떤 사람일까?') +
      lead(nameSubj + ' ' + day.lead) + rule() +
      paras(['태어난 날의 기운을 바탕으로 보면, ' + namePoss + ' 중심은 ' + day.elem + '의 기운이에요.'].concat(day.paras)) +
      scene(day.scene.label, day.scene.text) + close(day.close));
    add(2, 'points', kicker('첫째 이야기 · 나라는 사람') + title('나의 진짜 장점 세 가지') + rule() +
      pointsHtml(day.strengths.map(function (s, i) { return { n: '0' + (i + 1), h: s.h, t: s.t, tag: s.tag, moment: s.moment }; })) +
      close(day.pointsClose));
    add(2, 'voices', kicker('첫째 이야기 · 나라는 사람') + title('이렇게 지치곤 해요') + lead(day.tired.lead) + rule() +
      paras([day.tired.para]) + voices(day.tired.voices) + close(day.tired.close));

    // ---------- 3. 돈 · 일 · 인간관계 성향 ----------
    section('돈 · 일 · 인간관계 성향', '비율로 읽는 타고난 결');
    var godSorted = prof.godSorted;
    var topGod = godSorted[0], secondGod = godSorted[1], lowGod = godSorted[4];
    var sortedText = godSorted.map(function (g) { return GOD_PLAIN[g] + ' ' + fmtPct(ch.godPct[g]); }).join(', ');
    // 3-1 돈
    var godBars = '<div class="el-block god-block"><div class="el-cap"><b>다섯 기운의 비율</b><span>' + josa(GOD_PLAIN[topGod], '이가') + ' 가장 두터워요</span></div>' +
      GROUP_ORDER.slice().sort(function (a, b) { return ch.godPct[b] - ch.godPct[a]; }).map(function (g) {
        return '<div class="el-row' + (g === topGod ? ' top' : '') + '"><span class="nm god-nm">' + GOD_PLAIN[g] + '</span><span class="track"><i style="width: ' + Math.max(4, Math.round(ch.godPct[g])) + '%;"></i></span><span class="pc">' + fmtPct(ch.godPct[g]) + '</span></div>';
      }).join('') +
      '<div class="el-note">다섯 기운은 차례대로 나와 같은 기운, 표현과 재능, 돈과 결과, 책임과 규율, 배움과 보호를 뜻해요.</div></div>';
    add(3, 'essay', kicker('첫째 이야기 · 돈과 일') + title('돈이 모이는 방식') +
      lead(nameSubj + ' <span class="hl">' + josa(D.GOD[topGod].short, '이가') + '</span> 가장 두터운 사람이에요') + rule() +
      paras([
        '다섯 기운의 비율을 보면 ' + sortedText + ' 순이에요. 가장 두터운 쪽은 ' + josa(GOD_PLAIN[topGod], '으로로') + ' ' + fmtPct(ch.godPct[topGod]) + ', 가장 얇은 쪽은 ' + josa(GOD_PLAIN[lowGod], '으로로') + ' ' + fmtPct(ch.godPct[lowGod]) + '예요.',
        D.GOD[topGod].money + ' ' + (D.PAIR_WORK[pairKey(topGod, secondGod)] || ''),
        D.GOD[lowGod].lack
      ]) + godBars +
      rlist('돈이 머물게 하는 현실 규칙 세 가지', day.rules.map(function (r) { return [r[0], r[1], r[2]]; })) +
      close('이기는 해는 돈을 많이 번 해가 아니라, 남긴 해예요.'));
    // 3-2 일
    add(3, 'essay', kicker('첫째 이야기 · 일') + title('나에게 맞는 일과 자리') + lead(day.work.lead) + rule() +
      paras([day.work.para, D.GOD[topGod].work + ' ' + D.GOD[secondGod].work]) +
      vcs([
        { cls: 'sage', h: '조직 안에서 일할 때', k: '직장 · 안정', items: day.work.org },
        { cls: 'burg', h: '혼자 · 1인으로 일할 때', k: '독립 · 1인', items: day.work.solo }
      ]) + close(day.work.close));
    // 3-3 사람과 사랑
    add(3, 'essay', kicker('첫째 이야기 · 사람과 사랑') + title('사람과 사랑, 어떤 결일까요') + lead(day.love.lead) + rule() +
      paras([day.love.para, D.GOD[topGod].relation]) +
      vcs([
        { cls: 'sage', h: '곁에 두면 편한 사람', k: '잘 맞는 사람', items: day.love.good },
        { cls: 'burg', h: '함께 있으면 지치는 사람', k: '힘 빼는 사람', items: day.love.hard }
      ]) + close(day.love.close));

    // ---------- 4. 인생의 계절 ----------
    section('지금 지나고 있는 인생의 계절', '큰 흐름');
    add(4, 'essay', dayunCard(data, cur, nameSubj, S));

    // ---------- 5. 2027 정미년 ----------
    section('2027년 정미년', '한 줄 요약과 분야별 운세');
    // 5-1 한 줄 요약
    var half1 = months.filter(function (m) { return m.idx <= 6; });
    var half2 = months.filter(function (m) { return m.idx >= 7; });
    function halfCard(label, k, arr) {
      var b = arr.slice().sort(function (x, y) { return y.score - x.score || x.idx - y.idx; })[0];
      var w = arr.slice().sort(function (x, y) { return x.score - y.score || x.idx - y.idx; })[0];
      return { cls: b.score >= w.score ? 'sage' : 'burg', h: label, k: k, items: [
        '가장 힘을 싣는 달은 ' + b.idx + '월, ' + b.kw + ' — ' + b.score + '점',
        w.idx + '월은 ' + w.kw + ' — ' + w.score + '점으로 조심해요',
        '분기 안에서 ' + (b.score >= 78 ? '큰일은 ' + b.idx + '월에 밀고, ' : '') + (w.score < 60 ? '무거운 약속은 ' + w.idx + '월 뒤로 미뤄요' : '일정은 절반만 잡아요')
      ] };
    }
    var h1b = half1.slice().sort(function (x, y) { return y.score - x.score; })[0], h1w = half1.slice().sort(function (x, y) { return x.score - y.score; })[0];
    var h2b = half2.slice().sort(function (x, y) { return y.score - x.score; })[0], h2w = half2.slice().sort(function (x, y) { return x.score - y.score; })[0];
    var avg1 = half1.reduce(function (s, m) { return s + m.score; }, 0) / 6;
    var avg2 = half2.reduce(function (s, m) { return s + m.score; }, 0) / 6;
    add(5, 'essay', kicker('둘째 이야기 · 2027') + title('2027년은 이런 해예요') +
      '<div class="lead q">' + annualLeadHtml + '</div>' + rule() +
      paras([
        '2027년에는 ' + josa(ANNUAL_GAN_NOUN[annual.ganSs], '이가') + ' 함께 들어와요. ' + ANNUAL_ZHI_SENT[annual.zhiSs] + ' 한 해의 분위기는 ' + STAGE_BRIEF[annual.stage] + '. ' + annualMoodLine(annual),
        '2027년의 기운이 내 사주와 만나는 자리를 보면 이래요. ' + annualRelationsText(annual)
      ]) +
      vcs([
        { cls: 'sage', h: '상반기', k: '1월 ~ 6월 · ' + josa(kwFirst(h1b.kw), '과와') + ' ' + kwFirst(h1w.kw), items: ['가장 힘을 싣는 달은 ' + h1b.idx + '월 — ' + h1b.kw, h1w.idx + '월은 ' + h1w.score + '점으로 조심해요 — ' + h1w.kw, h1b.score >= 78 ? '1월부터 6월 사이에 밀어붙일 일을 정해 두세요' : '작은 일부터 차분히 쌓아 가세요'] },
        { cls: 'burg', h: '하반기', k: '7월 ~ 12월 · ' + josa(kwFirst(h2b.kw), '과와') + ' ' + kwFirst(h2w.kw), items: ['가장 힘을 싣는 달은 ' + h2b.idx + '월 — ' + h2b.kw, h2w.idx + '월은 ' + h2w.score + '점으로 조심해요 — ' + h2w.kw, h2w.score < 60 ? '무거운 계약은 ' + h2b.idx + '월 이후로 미뤄 두세요' : '하반기의 기운을 차분히 이어 가세요'] }
      ]) +
      close(avg1 < avg2 ? '상반기에 힘을 모으고, 하반기에 밀어붙이는 한 해예요.' : '상반기에 밀고, 하반기에 정리하며 결실을 맺는 한 해예요.'));

    // 5-2 재물
    add(5, 'field', annualMoneyCard(data, months, MC, day, topGod, worst, secondWorst, nameSubj));
    // 5-3 직장/사업
    add(5, 'field', annualWorkCard(data, months, MC, day, worst, secondWorst));
    // 5-4 연애/인연
    add(5, 'field', annualLoveCard(data, months, MC, annual, worst));
    // 5-5 건강
    add(5, 'field', annualHealthCard(data, months, MC, prof, worst, secondWorst, best));

    // ---------- 6. TOP 3 ----------
    section('가장 좋은 달 · 조심할 달', 'TOP 3');
    var bestItems = top3.map(function (m) {
      return { m: m, sc: m.score, col: toneColor(m.score), d: MC[months.indexOf(m)].shortDesc };
    });
    var careItems = bottom3; // worst first
    var moreBest = months.filter(function (m) { return m.score >= 78 && top3.indexOf(m) < 0; });
    var moreCare = months.filter(function (m) { return m.score < 62 && bottom3.indexOf(m) < 0; });
    add(6, 'top3', kicker('둘째 이야기 · 2027') + title('가장 좋은 달, 조심할 달') +
      '<div class="grp best"><div class="grp-h">가장 좋은 달 TOP 3</div>' + bestItems.map(function (it, i) {
        return '<div class="t3-item' + (i === 0 ? ' t3-first' : '') + '"><div class="t3-top"><span class="t3-mon">' + pad2(it.m.idx) + '<small>월</small></span><span class="t3-kw">' + it.m.kw + '</span><span class="t3-sc" style="color: ' + it.col + ';">' + it.sc + '<small>점</small></span></div><div class="t3-d">' + it.d + '</div></div>';
      }).join('') + '<div class="t3-more">' + (moreBest.length ? joinAnd(moreBest.map(function (m) { return m.idx + '월'; })) + '도 ' + Math.max.apply(null, moreBest.map(function (m) { return m.score; })) + '점으로 함께 좋은 달이에요.' : '그 밖에는 70점대의 무난한 달이 이어져요.') + '</div></div>' +
      '<div class="grp care"><div class="grp-h">조심할 달 TOP 3</div>' + careItems.map(function (m, i) {
        return '<div class="t3-item' + (i === 0 ? ' t3-first' : '') + '"><div class="t3-top"><span class="t3-mon">' + pad2(m.idx) + '<small>월</small></span><span class="t3-kw">' + m.kw + '</span><span class="t3-sc" style="color: ' + toneColor(m.score) + ';">' + m.score + '<small>점</small></span></div><div class="t3-d">' + MC[months.indexOf(m)].shortDesc + '</div></div>';
      }).join('') + '<div class="t3-more">' + (moreCare.length ? joinAnd(moreCare.map(function (m) { return m.idx + '월'; })) + '도 ' + moreCare[0].score + '점대로 힘이 빠지는 달이에요.' : '그 밖의 달은 무난하게 흐르는 편이에요.') + '</div></div>' +
      close('좋은 달은 밀고, 조심할 달은 멈추는 것으로 한 해의 절반은 지켜져요.'));

    // ---------- 7. 그래프 ----------
    section('열두 달 에너지', '1~12월 막대그래프');
    var bars = months.map(function (m) {
      var tone = toneName(m.score);
      return '<div class="bcol"><div class="bval">' + m.score + '</div><div class="bar ' + tone + '" style="height: ' + Math.round(m.score / 100 * 190) + 'px;"></div></div>';
    }).join('');
    var labels = months.map(function (m) { return '<span class="' + toneName(m.score) + '">' + m.idx + '월</span>'; }).join('');
    var topOther = top3.slice(1).map(function (m) { return m.idx + '월 ' + m.score + '점'; });
    add(7, 'chart', kicker('둘째 이야기 · 2027') + title('2027년 열두 달의 흐름') +
      '<div class="chart-wrap"><div class="chart">' + bars + '</div><div class="blab">' + labels + '</div>' +
      '<div class="legend"><span><i style="background:#4F6D59"></i>힘을 실을 달 · 78점 이상</span><span><i style="background:#C8B08A"></i>무난한 달</span><span><i style="background:#8C3B3E"></i>멈추고 지킬 달 · 60점 미만</span></div></div>' +
      '<div class="chart-reading"><p>' + best.idx + '월에 ' + best.score + '점으로 크게 오르고, ' + worst.idx + '월에 ' + worst.score + '점으로 힘이 빠지는 한 해예요. ' + joinKR(topOther) + '에도 좋은 기운이 들어와요.</p>' +
      '<p>숫자는 그 달의 기운을 편하게 읽도록 매긴 눈금이에요. 높다고 좋은 일만, 낮다고 나쁜 일만 있는 건 아니에요.</p></div>' +
      close(worst.idx + '월에 멈추고, ' + best.idx + '월에 밀고, ' + secondBest.idx + '월에 넓히는 한 해예요.'));

    // ---------- 8. 월별 상세 ----------
    section('1월 ~ 12월 상세', '한 달에 두 장 · 흐름과 돈 · 연애와 일');
    months.forEach(function (m, i) {
      var mc = MC[i], col = toneColor(m.score);
      add(8, 'm1', kicker(pad2(m.idx) + '월 ① · 전체 흐름과 돈') +
        '<div class="m-head"><div class="m-num">' + pad2(m.idx) + '<span>월</span></div><div class="m-meta"><div class="m-season">' + m.scene + '</div><div class="m-date">' + m.dates + '</div></div></div>' +
        '<div class="m-rule"></div>' +
        '<div class="m-energy"><div class="me-row"><span class="lab">이 달의 기운</span><span class="val" style="color: ' + col + ';">' + m.score + '<small>/ 100</small></span></div><div class="me-track"><i style="width: ' + m.score + '%; background: ' + col + ';"></i></div></div>' +
        '<div class="m-story">' + mc.story + '</div>' +
        '<div class="m-block"><div class="sec-h money">' + icon('money') + '<span>재물 · 돈 흐름</span></div><p>' + mc.money + '</p></div>' +
        '<div class="m-caution"><div class="lab">이달의 조심할 점</div><div class="t">' + mc.care + '</div></div>');
      add(8, 'm2', kicker(pad2(m.idx) + '월 ② · 연애와 일') + '<div class="title2">' + mc.title2 + '</div>' +
        '<div class="m2-sec"><div class="sec-h love">' + icon('love') + '<span>연애 · 인간관계</span></div><p>' + mc.love + '</p></div>' +
        '<div class="m2-sec"><div class="sec-h work">' + icon('work') + '<span>직장 · 사업 · 이직</span></div><p>' + mc.work + '</p></div>' +
        '<div class="m2-sec"><div class="sec-h health">' + icon('health') + '<span>컨디션 · 건강</span></div><p>' + mc.health + '</p></div>' +
        '<div class="m-mission"><div class="lab">이달의 실천 미션</div><div class="t">' + mc.mission + '</div></div>');
    });

    // ---------- 9. 분기 로드맵 & 습관 ----------
    section('분기 로드맵과 작은 습관', '한 해 가이드');
    add(9, 'roadmap', roadmapCard(months, MC));
    add(9, 'habits', habitsCard(data, prof, nameSubj));

    // ---------- 10. 요약 카드 ----------
    section('한 장 요약 카드', '이미지로 저장');
    var sum = {
      keyword: kwFirst(best.kw) + ' · ' + kwSecond(best.kw) + ' · ' + kwFirst(secondBest.kw),
      best: top3.map(function (m) { return m; }),
      care: bottom3.map(function (m) { return m; }),
      luckMonths: months.filter(function (m) { return m.tianyi && m.score >= 60; }).map(function (m) { return m.idx; }),
      expandMonth: pickExpandMonth(months),
      rxWorst: worst.idx, rxBest: best.idx, rxSecond: secondBest.idx,
      quoteHtml: annualLeadHtml
    };
    sum.luck = (sum.luckMonths.length ? joinAnd(sum.luckMonths.map(function (i) { return i + '월'; })) + '의 귀한 사람, ' : '') + sum.expandMonth + '월의 인연과 판로';
    sum.rx = sum.rxWorst + '월에 멈추고, ' + sum.rxBest + '월에 밀고, ' + sum.rxSecond + '월에 넓히세요.';
    add(10, 'summary', kicker('넷째 이야기 · 한 해 가이드') + title('한 장으로 보는 2027') +
      '<div class="sum-card" id="sumCard"><div class="sum-top"><div class="sum-en">2027 SUMMARY</div><div class="sum-year">2027</div><div class="sum-kw">' + sum.keyword + '</div><div class="sum-rule"></div></div>' +
      '<div class="sum-rows">' +
      '<div class="sum-row"><span class="sum-lab">좋은 달</span><span class="sum-val">' + top3.map(function (m) { return '<b class="best">' + m.idx + '월</b> ' + m.score + '점'; }).join(' · ') + '</span></div>' +
      '<div class="sum-row"><span class="sum-lab">조심할 달</span><span class="sum-val">' + bottom3.map(function (m) { return '<b class="care">' + m.idx + '월</b> ' + m.score + '점'; }).join(' · ') + '</span></div>' +
      '<div class="sum-row"><span class="sum-lab">귀인과 인연</span><span class="sum-val">' + sum.luck + '</span></div>' +
      '<div class="sum-row"><span class="sum-lab">한 줄 처방</span><span class="sum-val">' + sum.rx + '</span></div></div>' +
      '<div class="sum-quote"><span>올해의 문장</span>' + annualLeadHtml + '</div></div>' +
      '<div class="save-row"><button type="button" id="saveCardBtn" class="btn primary">요약 카드 이미지로 저장</button>' +
      '<button type="button" class="btn pdf-cta" data-pdf-btn>📄 전체 PDF 저장 · 45장</button></div>' +
      close('저장해 두고, 마음이 흔들리는 날마다 한 번씩 꺼내 보세요.'));

    // ---------- 11. 마지막 인사 & 피드백 ----------
    section('마지막 인사와 베타 피드백', '나의 문장 · 후기');
    add(11, 'closing', kicker('마지막 인사 · 2027년 나의 문장', true) + title('힘들 때마다 꺼내 보는 문장') +
      '<div class="quote">' + CLOSING_QUOTE[annual.ganSs] + '</div><div class="q-rule"></div>' +
      '<div class="c-body"><p>' + nameSubj + ' 이미 ' + day.shortTitle + ' 같은 힘을 타고났어요. 2027년은 그 힘을 알맞은 자리에 놓는 해예요.</p>' +
      '<p>' + worst.idx + '월에 멈추고, ' + best.idx + '월에 밀고, ' + secondBest.idx + '월에 넓히세요. 그리고 오늘 하루는, ' + nameOnly + ' 님이 ' + nameOnly + ' 님을 가장 다정하게 대해 주세요.</p></div>' +
      '<div class="test-note">' + TEST_NOTICE + '</div>' +
      '<div class="disc">이 리포트는 전통 사주를 참고용으로 풀어 쓴 안내이며, 의료·법률·투자 자문을 대신하지 않아요. 숫자와 등급은 해석을 돕는 편집 눈금이에요.</div>' +
      '<div class="end-actions"><button type="button" class="btn ghost" data-action="home">처음으로 · 다른 사람 사주 보기</button></div>');
    add(11, 'feedback', feedbackCard(nameOnly));

    var summaryForCanvas = {
      name: nameOnly, keyword: sum.keyword,
      best: top3.map(function (m) { return m.idx + '월 ' + m.score + '점'; }),
      care: bottom3.map(function (m) { return m.idx + '월 ' + m.score + '점'; }),
      luck: sum.luck, rx: sum.rx, quote: annualLeadPlain
    };

    return { cards: cards, sections: sections, summary: summaryForCanvas, name: nameOnly, total: cards.length };
  }

  function tenGodOf(dayGan, other, S) { return S.tenGod(dayGan, other); }
  var SHORT2GROUP = { '비견': '비겁', '겁재': '비겁', '식신': '식상', '상관': '식상', '정재': '재물', '편재': '재물', '정관': '관살', '칠살': '관살', '정인': '인성', '편인': '인성' };
  function groupOfSs(ssShort) { return SHORT2GROUP[ssShort] || '인성'; }
  function annualGroup(annual, S) { return SHORT2GROUP[annual.zhiSs] || '인성'; }
  function GODfull(g) { return g + ', ' + D.GOD[g].label; }

  var TEST_NOTICE = '이 웹앱은 핵심 흐름을 빠르게 체험하는 무료 테스트판이에요. 정식 46장 리포트는 사주 전체 조합을 1:1로 더 깊게 풀어 드립니다.';

  var ANNUAL_GAN_NOUN = {
    '비견': '스스로를 믿고 내 페이스로 서 보려는 기운',
    '겁재': '동료와 함께 부딪히며 나를 넓히려는 기운',
    '식신': '여유를 되찾고 재능을 천천히 펼치려는 기운',
    '상관': '하고 싶은 말이 많아지고 재능을 드러내려는 기운',
    '정재': '차곡차곡 쌓고 관리하는 안정된 기운',
    '편재': '활동의 범위가 넓어지고 판로가 열리는 기운',
    '정관': '자리와 평판, 책임이 반듯하게 자리 잡는 기운',
    '칠살': '나를 밀어붙여 판을 다시 짜게 하는 책임의 기운',
    '정인': '배움과 문서, 자격이 나를 감싸 안아 주는 기운',
    '편인': '낯선 지혜가 들어와 길을 다시 보게 하는 기운'
  };
  var ANNUAL_ZHI_SENT = {
    '비견': '그 바탕에는 자기 자리를 다시 세우려는 결이 깔려 있어요.',
    '겁재': '그 바탕에는 함께 밀어붙이려는 결이 깔려 있어요.',
    '식신': '그 바탕에는 여유와 표현의 결이 깔려 있어요.',
    '상관': '그 바탕에는 말과 재능의 결이 깔려 있어요.',
    '정재': '그 바탕에는 차곡차곡 쌓는 재물의 결이 깔려 있어요.',
    '편재': '그 바탕에는 뜻밖의 씨앗이 트는 결이 깔려 있어요.',
    '정관': '그 바탕에는 자리와 평판의 결이 깔려 있어요.',
    '칠살': '그 바탕에는 책임과 승부의 결이 깔려 있어요.',
    '정인': '그 바탕에는 배움과 보호의 결이 깔려 있어요.',
    '편인': '그 바탕에는 생각을 가다듬고 다시 채우려는 결이 깔려 있어요.'
  };
  var ANNUAL_MOOD = {
    '관살': '책임이 커지는 만큼, 편하게 해 온 방식이 조금은 통하지 않는다고 느낄 수 있어요.',
    '인성': '배움과 정리로 안을 채우는 해라, 서두르기보다 기초를 다지는 쪽이 오래 갑니다.',
    '식상': '하고 싶은 말과 일이 많아지는 해라, 하나를 골라 끝까지 보여 주는 게 힘이 돼요.',
    '재물': '돈의 흐름을 새로 짜는 해라, 들어오는 문보다 남기는 습관이 중요해요.',
    '비겁': '내 힘으로 밀고 나가는 해라, 함께 나눌 사람 하나를 곁에 두면 더 멀리 가요.'
  };
  function annualMoodLine(annual) {
    var order = ['관살', '인성', '식상', '재물', '비겁'];
    for (var i = 0; i < order.length; i++) if (annual.godSet[order[i]]) return ANNUAL_MOOD[order[i]];
    return '';
  }
  var STAGE_BRIEF = STAGE_ANNUAL;

  function annualRelPhrase(r) {
    var w = whereOf(r.target);
    if (r.kind === '충') return josa(w, '이가') + ' 흔들려요.';
    if (r.kind === '형') return w + '에 마찰이 생기기 쉬워요.';
    if (r.kind === '해') return w + '에서 오해와 서운함이 싹트기 쉬워요.';
    if (r.kind === '파') return w + '에서 잡은 약속이 흔들리기 쉬워요.';
    if (r.kind === '복음') return w + '에 같은 기운이 겹쳐 익숙한 숙제가 다시 보여요.';
    if (r.kind === '육합') return josa(w, '과와') + ' 서로 어우러져요.';
    if (r.kind === '합') return josa(w, '과와') + ' 서로 어울려요.';
    if (r.kind === '반합' || r.kind === '삼합') return harmonyLine(r);
    return w + '에도 기운이 함께해요.';
  }

  function annualRelationsText(annual) {
    var parts = [], seen = {};
    annual.relations.forEach(function (r) {
      var k = (r.kind === '반합' || r.kind === '삼합') ? r.kind + '|' + (r.el || '') : r.kind;
      if (seen[k]) return; seen[k] = 1;
      parts.push(annualRelPhrase(r));
    });
    if (!parts.length) return '2027년의 기운이 사주와 크게 부딪히지 않아 잔잔한 흐름이 이어져요.';
    return parts.slice(0, 6).join(' ');
  }

  // ---------- 1. 원본표 ----------
  function pillarsCard(data, nameHon) {
    var ch = data.chart, tst = data.tst, inp = data.input, alt = data.altChart;
    var cols = ch.pillars.map(function (x) {
      return '<div class="pcol' + (x.pos === '일주' ? ' me' : '') + '"><div class="pos">' + x.pos[0] + '</div><div class="kr">' + x.ganKr + x.zhiKr + '</div><div class="hz">' + x.gan + x.zhi + '</div><div class="role">' + x.role + '</div></div>';
    }).join('');
    if (!ch.timeKnown) cols += '<div class="pcol ghost"><div class="pos">시</div><div class="kr">모름</div><div class="hz">·</div><div class="role">태어난 시간</div></div>';
    var ip = intPercents(ch.elPct);
    var elRows = EL_ORDER.map(function (e) {
      return '<div class="el-row' + (e === data.profile.strongestEl ? ' top' : '') + '"><span class="nm">' + EL_KR[e] + '</span><span class="track"><i style="width: ' + ip[e] + '%;"></i></span><span class="pc">' + ip[e] + '%</span></div>';
    }).join('');
    var cap = '<div class="el-cap"><b>다섯 기운의 크기</b><span>' + EL_KR[data.profile.strongestEl] + '의 기운이 가장 두텁고, ' + josa(EL_KR[data.profile.weakestEl], '이가') + ' 가장 얇아요</span></div>';

    var sub;
    if (inp.calendar === 'solar') {
      sub = '양력 ' + inp.year + '년 ' + inp.month + '월 ' + inp.day + '일' + (inp.timeKnown ? ' ' + pad2(inp.hour) + '시 ' + pad2(inp.minute) + '분' : '') + ' · ' + inp.genderKr + (inp.timeKnown ? '' : ' · 시간 모름');
    } else {
      sub = (inp.calendar === 'lunar_leap' ? '음력 ' : '음력 ') + inp.year + '년 ' + (inp.calendar === 'lunar_leap' ? '윤' : '') + inp.month + '월 ' + inp.day + '일' + (inp.timeKnown ? ' ' + pad2(inp.hour) + '시 ' + pad2(inp.minute) + '분' : '') + ' · ' + inp.genderKr + ' → 양력 ' + data.solar.y + '년 ' + data.solar.m + '월 ' + data.solar.d + '일';
    }

    var note1;
    if (!ch.timeKnown) {
      note1 = '태어난 시간을 몰라 연·월·일 세 기둥으로 풀었어요. 시주 자리는 비워 두었고, 큰 흐름이 시작되는 나이는 정오 기준 근사값이에요.';
    } else if (tst.applied) {
      var hh = ch.hour, mm = ch.minute;
      var corrCut = Math.round(tst.meridianCorr);
      var corrTxt = (corrCut < 0 ? '-' : '+') + Math.abs(corrCut) + '분';
      var regionBasis;
      if (tst.regionFallback) {
        regionBasis = tst.regionQuery ? '입력하신 지역을 찾지 못해 서울 기준으로 보정했어요.' : '태어난 지역을 적지 않아 서울 기준으로 보정했어요.';
      } else {
        regionBasis = tst.regionName + '(' + tst.lon.toFixed(2) + '° · ' + corrTxt + ') 기준으로 보정했어요.';
      }
      note1 = regionBasis + ' 태어난 시각은 ' + tst.regionName + ' 기준 진태양시로 보정해 ' + (hh < 12 ? '오전 ' : '오후 ') + (hh % 12 === 0 ? 12 : hh % 12) + '시 ' + mm + '분, ' + ch.trueZhi + ' 기준으로 풀었어요.';
      if (tst.dateShift) note1 += ' 보정 결과 날짜가 하루 ' + (tst.dateShift < 0 ? '전날' : '다음 날') + '로 넘어가 그날의 일지로 풀었어요.';
      if (alt) note1 += ' 보정 전 표준시 ' + ch.clockText + ' 기준이면 마지막 글자가 <span class="hz">' + alt.timePillarKr + ' ' + alt.timePillar + '</span>가 돼요.';
      else note1 += ' 보정 전 표준시로 풀어도 시주는 같아요.';
    } else {
      note1 = '출생 지역 보정 없이 한국 표준시 그대로 풀었어요.';
    }
    var note2 = (ch.timeKnown ? '여덟 글자' : '보이는 여섯 글자') + '와 오행 비율은 오픈소스 만세력 엔진으로 계산했어요. 오행 비율은 보이는 글자와 숨은 글자의 무게를 함께 반영한 값이에요.';

    return kicker('만세력 원본 · 한눈에 보기') + title('내 사주 한눈에 보기') + '<div class="p-sub">' + sub + '</div>' +
      '<div class="pgrid' + (ch.timeKnown ? '' : ' three') + '">' + cols + '</div>' +
      '<div class="el-block">' + cap + elRows + '</div>' +
      '<div class="p-quote">' + dayPillarNick(ch) + '</div>' +
      '<div class="pnote">' + note1 + '<br>' + note2 + '</div>';
  }

  function dayPillarNick(ch) {
    var dg = ch.dayGan, p = ch.pillars[2];
    var el = global.SajuEngine.ZHI_EL[p.zhi];
    if (dg === '辛') {
      var map = { '土': '차가운 흙 속에서 조용히 빛을 닦는 보석', '水': '맑은 물을 만나 반짝이는 보석', '木': '나뭇잎에 맺힌 이슬처럼 맑은 보석', '火': '불빛 아래 더 환하게 빛나는 보석', '金': '서로를 비추며 빛나는 두 보석' };
      return map[el] + ', ' + p.ganKr + p.zhiKr;
    }
    return D.DAY[dg].shortTitle + ', ' + p.ganKr + p.zhiKr;
  }

  // ---------- 4. 대운 ----------
  function dayunCard(data, cur, nameSubj, S) {
    if (!cur) {
      return kicker('둘째 이야기 · 큰 흐름') + title('지금, 인생의 어느 계절일까요') + rule() + paras(['대운 흐름을 계산하지 못했어요.']) ;
    }
    var startY = cur.startYear, endY = cur.endYear + 1;
    var leadText = startY + '년부터 ' + endY + '년까지,<br><span class="hl">' + (DAYUN_LEAD[pairKey(groupOfSs(cur.ganSs), groupOfSs(cur.zhiSs))] || '새 계절을 여는 열 해') + '</span>';
    var nth = Math.max(1, 2027 - startY + 1);
    var p1 = '사주에는 큰 흐름이 열 해마다 바뀌어요. ' + startY + '년에 새 계절이 시작되어 2027년은 그 ' + nth + '번째 해예요. 이 계절에는 ' + GOD_ENERGY[groupOfSs(cur.ganSs)] + ', 그리고 ' + GOD_ENERGY[groupOfSs(cur.zhiSs)] + '이 함께 들어와요. 지금 시기는 ' + STAGE_ANNUAL[cur.stage] + '.';
    var rels = dayunRelations(data, cur, S);
    var p2 = '이 계절이 내 사주와 만나는 자리를 보면 ' + (rels.length ? rels.join(' ') : '사주와 크게 부딪히지 않아 잔잔하게 흐르고 있어요.');
    var midYear = Math.min(2029, endY);
    if (midYear <= 2027) midYear = endY;
    var tl = '<div class="tl four"><div class="tl-dots"><i></i><i class="now"></i><i></i><i></i></div><div class="tl-labels">' +
      '<div><b>' + startY + '</b><span>열 해의 시작</span></div>' +
      '<div class="now"><b>2027</b><span>지금 · ' + nth + '번째 해</span></div>' +
      '<div><b>' + midYear + '</b><span>결실의 구간</span></div>' +
      '<div><b>' + endY + '</b><span>다음 계절</span></div></div></div>';
    var tasks = D.GOD[groupOfSs(cur.zhiSs)].tasks;
    var nextLead = data.dayun.next ? (DAYUN_LEAD[pairKey(groupOfSs(data.dayun.next.ganSs), groupOfSs(data.dayun.next.zhiSs))] || '새로운 열 해') : '';
    var nextLine = data.dayun.next ? '다음 계절은 ' + data.dayun.next.startYear + '년부터 시작돼요. ' + josa(nextLead, '이가') + ' 기다려요.' : '';
    return kicker('둘째 이야기 · 큰 흐름') + title('지금, 인생의 어느 계절일까요') + lead(leadText) + rule() +
      paras([p1, p2]) + tl +
      vcs([{ cls: 'sage', h: '지금 시기의 진짜 숙제', k: '세 가지', items: tasks }]) +
      (nextLine ? '<div class="routine"><span class="r-lab">다음 계절</span>' + nextLine + '</div>' : '') +
      close('계절이 바뀌어도 나를 지탱하는 중심은 그대로예요.');
  }

  function dayunRelations(data, cur, S) {
    var ch = data.chart, out = [], seen = {};
    var zhis = ch.pillars.map(function (p) { return { pos: p.posZhi, zhi: p.zhi }; });
    zhis.forEach(function (z) {
      S._primaryRelations(cur.zhi, z.zhi).forEach(function (r) {
        var k = z.pos + '|' + r[0];
        if (seen[k]) return; seen[k] = 1;
        var w = whereOf(z.pos);
        if (r[0] === '충') out.push(josa(w, '이가') + ' 한 번 흔들릴 수 있어요.');
        else if (r[0] === '형') out.push(w + '에 고집과 마찰이 생기기 쉬워요.');
        else if (r[0] === '해') out.push(w + '에서 오해가 싹트기 쉬워요.');
        else if (r[0] === '파') out.push(w + '의 약속이 흔들리기 쉬워요.');
        else if (r[0] === '복음') out.push(w + '에 같은 기운이 겹쳐, 이 계절의 숙제가 다시 보여요.');
        else if (r[0] === '육합') {
          var el = r[1].indexOf('木') >= 0 ? '木' : (r[1].indexOf('火') >= 0 ? '火' : (r[1].indexOf('水') >= 0 ? '水' : (r[1].indexOf('金') >= 0 ? '金' : '土')));
          var hl = harmonyLine({ kind: '육합', el: el });
          var hk = '육합|' + el;
          if (hl && !seen[hk]) { seen[hk] = 1; out.push(w + '의 기운이 어우러져 ' + hl); }
        }
      });
    });
    // 천간 합·겹침
    ch.pillars.forEach(function (p) {
      if (p.pos === '일주') return;
      var combos = { '丁壬': 1, '甲己': 1, '乙庚': 1, '丙辛': 1, '戊癸': 1 };
      var gi = S.GAN.indexOf(cur.gan), gp = S.GAN.indexOf(p.gan);
      var key = gi <= gp ? cur.gan + p.gan : p.gan + cur.gan;
      var stemName = p.pos === '년주' ? AREA_NOUN['년간'] : (p.pos === '월주' ? AREA_NOUN['월간'] : '앞날 계획의 기운');
      if (combos[key] && (gi + 5) % 10 === gp) out.push(josa(stemName, '과와') + ' 서로 어울려요.');
      if (cur.gan === p.gan) out.push(stemName + '에 같은 기운이 겹쳐요.');
    });
    // 지지가 셋 이상 어우러지는 자리
    var allz = [cur.zhi];
    zhis.forEach(function (z) { if (allz.indexOf(z.zhi) < 0) allz.push(z.zhi); });
    S._sanheCheck(allz).forEach(function (s) {
      if (s.members.indexOf(cur.zhi) < 0) return;
      if (s.kind !== '반합' && s.kind !== '삼합') return;
      var k = '원국|' + s.kind + s.el;
      if (seen[k]) return; seen[k] = 1;
      var hl = harmonyLine({ kind: s.kind, el: s.el });
      if (hl) out.push(hl);
    });
    return out.slice(0, 4);
  }

  // ---------- 5. 분야별 카드 ----------
  function annualMoneyCard(data, months, MC, day, topGod, worst, secondWorst, nameSubj) {
    var a = data.annual, flags = a.godSet;
    var moneyMonths = months.filter(function (m) { return m.godSet['재물'] || m.godSet['식상']; });
    if (moneyMonths.length < 3) {
      months.slice().sort(function (x, y) { return y.score - x.score; }).forEach(function (m) { if (moneyMonths.length < 3 && moneyMonths.indexOf(m) < 0) moneyMonths.push(m); });
    }
    moneyMonths = moneyMonths.sort(function (x, y) { return y.score - x.score; }).slice(0, 3).sort(function (x, y) { return x.idx - y.idx; });
    var leadText = moneyMonths[0].idx + '월에 씨앗을 심고, ' + moneyMonths[1].idx + '월에 미뤄 둔 일이 풀리며, ' + moneyMonths[2].idx + '월에는 판로가 넓어져요.';
    var basis;
    if (flags['재물']) basis = '2027년에는 돈과 결과의 기운이 들어와 수입의 문이 열려요.';
    else if (flags['식상']) basis = '2027년에는 재능과 표현의 기운이 들어와 수입으로 이어져요.';
    else if (flags['인성']) basis = '2027년에는 배움과 자격, 문서의 기운이 들어와 돈의 바탕이 돼요.';
    else if (flags['관살']) basis = '2027년에는 책임과 자리의 기운이 들어와 수입의 바탕이 돼요.';
    else basis = '2027년에는 나와 같은 기운이 들어와 내 힘으로 버는 쪽이 잘 맞아요.';
    var p1 = basis + ' ' + D.GOD[topGod].money;
    var jichung = a.relations.filter(function (r) { return r.target === '일지' && (r.kind === '충' || r.kind === '형' || r.kind === '해'); })[0];
    var lowPair = [worst, secondWorst].sort(function (a, b) { return a.idx - b.idx; });
    var p2 = '다만 ' + lowPair[0].idx + '월과 ' + lowPair[1].idx + '월에는 들어오는 돈보다 나가는 돈이 빨라질 수 있어요. 큰 지출과 투자, 계약은 그 뒤로 미뤄 두세요.' + (jichung ? ' 가까운 관계와 생활의 바탕이 흔들리는 해라, 고정비와 생활비의 틀이 흔들리지 않게 한 번 더 점검하세요.' : '');
    var p3 = '돈이 잘 들어오는 달은 ' + moneyMonths.map(function (m) { return m.idx + '월 ' + m.score + '점'; }).join(', ') + '이에요. 이 달에는 받을 돈을 미루지 말고 조건을 분명히 해 두세요.';
    return kicker('둘째 이야기 · 2027') + title('2027년 돈의 흐름') + lead(leadText) + rule() + paras([p1, p2, p3]) +
      rlist('돈을 지키는 세 가지 원칙', day.rules.map(function (r) { return [r[0], r[1], r[2]]; })) +
      close('이기는 해는 돈을 많이 번 해가 아니라, 남긴 해예요.');
  }

  function annualWorkCard(data, months, MC, day, worst, secondWorst) {
    var a = data.annual, flags = a.godSet;
    var openPool = months.filter(function (m) { return m.idx >= 2 && m.idx <= 4; });
    var openM = openPool.slice().sort(function (x, y) { return y.score - x.score; })[0];
    var topM = months.slice().sort(function (x, y) { return y.score - x.score; })[0];
    var leadText = '문은 ' + openM.idx + '월에 열리고, 가장 크게 열리는 건 ' + topM.idx + '월이에요.';
    var theme;
    if (flags['관살']) theme = '2027년은 책임이 커지는 만큼 실력도 자라는 해예요. 맡은 자리의 조건과 역할을 분명히 해 두면 평판이 올라가요.';
    else if (flags['인성']) theme = '2027년은 배움과 자격, 문서가 힘이 되는 해예요. 공부와 정리로 밑천을 쌓고 그 위에 일을 세우세요.';
    else if (flags['식상']) theme = '2027년은 재능과 표현으로 일의 길이 넓어지는 해예요. 만들고 보여 주는 일에서 기회가 와요.';
    else if (flags['재물']) theme = '2027년은 계약과 성과로 수입과 자리가 함께 커지는 해예요. 숫자와 조건을 분명히 해 두세요.';
    else theme = '2027년은 내 힘으로 직접 밀고 나가는 해예요. 동료와 역할을 나누면 더 멀리 가요.';
    var p1 = theme + ' ' + day.work.para;
    var picks = months.filter(function (m) { return m.idx >= 2; }).slice().sort(function (x, y) { return y.score - x.score || x.idx - y.idx; }).slice(0, 5).sort(function (x, y) { return x.idx - y.idx; });
    var stepsItems = picks.map(function (m) {
      var i = months.indexOf(m);
      return { mo: m.idx + '월', b: kwFirst(MC[i].kw), t: MC[i].doText };
    });
    var lowPair = [worst, secondWorst].sort(function (a, b) { return a.idx - b.idx; });
    var p2 = '반면 ' + lowPair[0].idx + '월과 ' + lowPair[1].idx + '월의 큰 계약과 큰 결정은 ' + topM.idx + '월 이후로 미뤄 주세요. 그 달에는 지금 하는 일을 점검하고 잘못된 방향이라면 빠르게 멈추는 게 이겨요.';
    return kicker('둘째 이야기 · 2027') + title('2027년 일과 새 출발') + lead(leadText) + rule() + paras([p1]) +
      steps(stepsItems) + paras([p2]) + close(leadText);
  }

  function pickExpandMonth(months) {
    var h2 = months.filter(function (m) { return m.idx >= 7; });
    var cand = h2.filter(function (m) {
      return m.score >= 70 && (m.godSet['재물'] || m.godSet['관살'] || m.sanhe.some(function (s) { return s.kind === '삼합' && s.pts > 0; }));
    }).sort(function (x, y) { return y.score - x.score; })[0];
    if (cand) return cand.idx;
    var good = h2.filter(function (m) { return m.godSet['관살'] || m.godSet['재물'] || m.sanhe.length; }).sort(function (x, y) { return y.score - x.score; })[0];
    if (good && good.score >= 60) return good.idx;
    return h2.slice().sort(function (x, y) { return y.score - x.score; })[0].idx;
  }

  function annualLoveCard(data, months, MC, a, worst) {
    var rel = a.relations.filter(function (r) { return r.target === '일지'; })[0];
    var kind = rel ? rel.kind : '없음';
    var h1 = months.filter(function (m) { return m.idx <= 6; });
    var goodH1 = h1.filter(function (m) { return (m.tianyi || m.godSet['관살'] || m.godSet['재물']) && m.score >= 70; }).sort(function (x, y) { return x.idx - y.idx; })[0];
    if (!goodH1) goodH1 = h1.slice().sort(function (x, y) { return y.score - x.score; })[0];
    var expandMonth = pickExpandMonth(months);
    var leadText = '인연은 ' + goodH1.idx + '월에 문을 두드리고, ' + expandMonth + '월에 사람을 통해 넓어져요.';
    var p1 = LOVE_ANNUAL_REL[kind] || LOVE_ANNUAL_REL['없음'];
    var starGroup = data.input.gender === 'female' ? '관살' : '재물';
    var starName = starGroup;
    var p2 = a.godSet[starGroup] ? '올해는 인연을 이끄는 기운이 함께해, 새로운 만남이나 관계의 진전을 기대할 수 있어요. ' : '올해는 인연을 이끄는 기운이 조용한 편이라, 새로운 인연보다는 오래된 관계를 돌보는 쪽이 잘 맞아요. ';
    p2 += '특히 ' + goodH1.idx + '월과 ' + expandMonth + '월에 사람을 만나는 자리가 열려 있어요.';
    var tips = [
      ['01', '솔직한 말', '“이렇게 느꼈어”를 먼저 꺼내 보세요'],
      ['02', worst.idx + '월엔 거리 두기', '말보다 한 박자 쉬어 가는 게 좋아요'],
      ['03', expandMonth + '월 모임은 열어 두기', '인연의 문이 열리는 달이에요']
    ];
    return kicker('둘째 이야기 · 2027') + title('2027년 사랑과 인연') + lead(leadText) + rule() + paras([p1, p2]) +
      rlist('관계에 도움이 되는 세 가지', tips) + close('좋은 인연은 먼저 손을 내미는 사람에게 와요.');
  }

  function annualHealthCard(data, months, MC, prof, worst, secondWorst, best) {
    var low = [worst, secondWorst].sort(function (a, b) { return a.idx - b.idx; });
    var leadText = low[0].idx + '월과 ' + low[1].idx + '월에 힘이 바닥을 찍고, ' + best.idx + '월에 다시 올라와요.';
    var firePct = data.chart.elPct['火'];
    var p1 = '2027년은 불과 흙의 기운이 함께 들어와요. 불이 강한 해라 잠과 소화, 가슴 두근거림, 피부가 예민해지기 쉬워요.';
    if (firePct >= 28) p1 += ' 원래 불이 두터운 편이라 더 조심하세요.';
    else if (firePct <= 12) p1 += ' 불이 얇은 편이라 오히려 기운이 채워져 좋아요.';
    var weak = prof.weakestEl;
    var p2 = '부족한 ' + EL_NAME[weak] + ' 기운을 채우는 쪽이 좋아요. ' + EL_HEALTH[weak] + ' ' + STRONG_TIP[prof.strongestEl];
    var chipsItems = months.slice().sort(function (a, b) { return a.score - b.score || a.idx - b.idx; }).slice(0, 3).sort(function (a, b) { return a.idx - b.idx; }).map(function (m) { return { idx: m.idx, score: m.score, kw: m.kw }; });
    var hb = D.EL_HABIT[weak].habit;
    var routineItems = [hb[0][0], hb[1][0], '저녁 11시 전 잠자리', '걱정은 하루 15분만 적기'];
    routineItems = routineItems.filter(function (x, i, arr) { return arr.indexOf(x) === i; });
    var routine = '<div class="routine"><span class="r-lab">매일의 루틴</span>' + routineItems.join(' · ') + '</div>';
    return kicker('둘째 이야기 · 2027') + title('2027년 몸과 마음') + lead(leadText) + rule() + paras([p1, p2]) +
      chips(chipsItems) + routine + close('건강은 큰 결심보다, 힘이 빠지는 달에 한 번 멈추는 용기에서 지켜져요.');
  }

  // ---------- 9. 로드맵 · 습관 ----------
  function roadmapCard(months, MC) {
    var qs = [
      { se: '봄', mo: '1월 ~ 3월', arr: months.filter(function (m) { return m.idx <= 3; }) },
      { se: '여름', mo: '4월 ~ 6월', arr: months.filter(function (m) { return m.idx >= 4 && m.idx <= 6; }) },
      { se: '가을', mo: '7월 ~ 9월', arr: months.filter(function (m) { return m.idx >= 7 && m.idx <= 9; }) },
      { se: '겨울', mo: '10월 ~ 12월', arr: months.filter(function (m) { return m.idx >= 10; }) }
    ];
    var html = '<div class="road">' + qs.map(function (q) {
      var b = q.arr.slice().sort(function (x, y) { return y.score - x.score || x.idx - y.idx; })[0];
      var w = q.arr.slice().sort(function (x, y) { return x.score - y.score || x.idx - y.idx; })[0];
      var bi = months.indexOf(b);
      var lineText = b.idx + '월에는 ' + kwFirst(b.kw) + ' 쪽에 힘을 싣고, ' + w.idx + '월에는 ' + kwFirst(w.kw) + ' 쪽을 조심해요.';
      return '<div class="rd"><div class="rd-top"><span class="rd-se">' + q.se + '</span><span class="rd-mo">' + q.mo + '</span></div><div class="rd-line">' + lineText + '</div><div class="rd-do"><b>할 일</b><span>' + MC[bi].doText + '</span></div></div>';
    }).join('') + '</div>';
    return kicker('넷째 이야기 · 한 해 가이드') + title('2027년 분기별 로드맵') + rule() + html +
      close('한 해는 네 번의 계절로, 천천히 그러나 또렷하게 흘러가요.');
  }

  function habitsCard(data, prof, nameSubj) {
    var weak = prof.weakestEl, strong = prof.strongestEl;
    var hb = D.EL_HABIT[weak];
    var groups = [
      { cls: 'c', h: '행운의 색', rows: hb.color },
      { cls: 's', h: '나를 돕는 공간', rows: hb.space },
      { cls: 'h', h: '생활 습관', rows: hb.habit },
      { cls: 'a', h: '대화법', rows: hb.talk }
    ];
    var html = '<div class="habits v4">' + groups.map(function (g) {
      return '<div class="hb ' + g.cls + '"><div class="hb-h"><i></i>' + g.h + '</div><ul>' + g.rows.map(function (r) { return '<li><span><b>' + r[0] + '</b> ' + r[1] + '</span></li>'; }).join('') + '</ul></div>';
    }).join('') + '</div>';
    return kicker('넷째 이야기 · 한 해 가이드') + title('나를 돕는 작은 습관') +
      lead(nameSubj + ' 부족한 기운은 <span class="hl">' + EL_NAME[weak] + '</span>이고, 넘치는 기운은 ' + EL_NAME[strong] + '이에요') + rule() + html +
      '<div class="routine"><span class="r-lab">덜어 낼 것</span>' + STRONG_TIP[strong] + '</div>' +
      close('작은 습관 하나가, 흔들리는 날의 나를 잡아 줘요.');
  }

  // ---------- 11. 피드백 카드 ----------
  function feedbackCard(nameOnly) {
    return kicker('베타 피드백') + title('이 이야기, 어떠셨나요?') +
      '<div class="lead">짧게 알려 주시면 다음 판을 더 좋게 다듬어요. 입력한 내용은 어디에도 전송되지 않고 이 기기 안에만 있어요.</div>' + rule() +
      '<div class="fb-block" data-fb="rating"><div class="fb-q">별점</div><div class="fb-opts stars">' +
      [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="fb-opt" data-val="' + n + '" aria-label="별 ' + n + '개">★</button>'; }).join('') +
      '</div></div>' +
      '<div class="fb-block" data-fb="easy"><div class="fb-q">읽기 편했나요?</div><div class="fb-opts">' +
      ['아주 편해요', '괜찮아요', '조금 어려워요'].map(function (t) { return '<button type="button" class="fb-opt" data-val="' + t + '">' + t + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="fb-block" data-fb="price"><div class="fb-q">이런 리포트라면 얼마면 살 것 같나요?</div><div class="fb-opts wrap">' +
      ['무료여도 좋아요', '1,000원', '3,000원', '5,000원', '10,000원 이상'].map(function (t) { return '<button type="button" class="fb-opt" data-val="' + t + '">' + t + '</button>'; }).join('') +
      '</div></div>' +
      '<div class="fb-block fb-free"><div class="fb-q">한 줄 소감 — 비워 두어도 괜찮아요</div><textarea id="fbText" class="fb-text" rows="2" maxlength="160" placeholder="예: 월별 운세가 재밌어요"></textarea></div>' +
      '<div class="save-row"><button type="button" id="fbCopyBtn" class="btn primary">후기 복사하기</button>' +
      '<button type="button" class="btn pdf-cta" data-pdf-btn>📄 전체 PDF 저장 · 45장</button></div>' +
      '<div class="fb-hint" id="fbHint">복사한 뒤 카카오톡 대화창에 붙여넣어 보내 주세요. 서버 전송은 없어요.</div>' +
      '<div class="end-actions"><button type="button" class="btn ghost" data-action="home">처음으로 · 다른 사람 사주 보기</button></div>' +
      '<div class="disc">2027 정미년 사주 이야기 · 베타 테스트용 · 참고용 안내이며 의료·법률·투자 자문을 대신하지 않아요.</div>';
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  global.SajuContent = { buildReport: buildReport, buildMonthContent: buildMonthContent, intPercents: intPercents };
})(typeof window !== 'undefined' ? window : this);
