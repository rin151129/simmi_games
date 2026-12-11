# 수수 포에버 3D 🏰

언덕과 폐허, 화산 요새를 누비는 **성인용 정통 3인칭 백뷰 MMORPG 웹게임**입니다.
Three.js 3D 월드 위에 AI로 생성한 애니메이션 스프라이트로 캐릭터와 몬스터가 살아 움직입니다.

- 플레이: https://rin151129.github.io/simmi_games/susu-forever-3d/
- 검색 노출 방지: `index.html`에 `noindex, nofollow`
- 외부 CDN 없음: `three.min.js`(r158, MIT)를 로컬 번들

## 지역

| 지역 | 내용 |
|---|---|
| 구릉지 초원 (Golden Hills) | 소나무·단풍나무 숲, 흙길, 늑대·멧돼지, 궤짝 회수 |
| 저주받은 폐허 (Cursed Ruins) | 무너진 석조·묘비·수정, 해골·원혼, 고대 수정 회수 |
| 화산 요새 (Ember Citadel) | 용암·흑요석·성벽과 아레나, 화염 정령, 보스 「불꽃 군주 아그니르」 |

## 조작

- **이동** W A S D / 방향키, **달리기** Shift
- **시점** 마우스 좌·우 드래그 회전, 휠 줌 (모바일: 화면 드래그)
- **대상** 몬스터 클릭 / Tab
- **기본 공격** F · **기술 3개** 1 · 2 · 3 · **물약** Q
- **장비창** C · **지도** M · **도움말** ?
- **모바일** 좌측 가상 조이스틱 이동, 하단 슬롯 터치로 기술 사용

## 직업과 기술 (각 3개)

- **전사** 회전베기 · 돌진 · 전투의 함성
- **마법사** 화염구 · 얼음화살 · 유성 낙하
- **사냥꾼** 연속 사격 · 가시 덫 · 화살 폭우

## 장비 8부위

머리 · 어깨 · 몸통 · 바지 · 다리 · 무기 · 목걸이 · 반지.
등급은 일반 / 고급 / 희귀 / 영웅 / 전설이며, 등급이 높을수록 능력치와
발밑 오라·룬 마법진·빛기둥이 화려해집니다. 장비창에서 캐릭터 실루엣과
부위별 슬롯, 능력치를 한눈에 확인하고 눌러 장착/해제할 수 있습니다.

## 저장

브라우저 `localStorage`(`susuForever3D.v3`)에 자동 저장됩니다. 8초마다, 그리고
레벨업·장비 획득·퀘스트 완료 시 저장하며, 시작 화면의 「이어하기」로 복원합니다.

## 파일 구성

```
index.html          HUD · 시작 화면 마크업
susu.css            와우풍 금속 프레임 UI
susu.js             게임 본체(파트 1~6 결합)
three.min.js        three.js r158 번들(MIT)
LICENSE-three.txt   three.js 라이선스
sprites/            AI 생성 애니메이션 스프라이트(마젠타 배경 제거 후 4프레임 아틀라스)
  warrior_back.png  전사 4프레임(대기·걷기2·공격)
  mage_back.png / hunter_back.png
  wolf.png / skeleton.png / wraith.png / elemental.png / boss.png
  *_front.png       장비창·시작 화면용 전신
  *_face.png        HUD 초상화
  shadow.png / ring.png / pillar.png
tools/process_sprites.py  스프라이트 후처리(누끼·정렬·아틀라스)
```

## 로컬 실행

`file://`로 열면 브라우저 보안 정책상 스프라이트 텍스처가 막힐 수 있습니다.
폴더에서 간단한 정적 서버를 띄워 실행하세요.

```
python3 -m http.server 8000
# http://localhost:8000/
```

## 스프라이트 제작

`images` CLI로 2×2 포즈 시트(순수 마젠타 배경)를 생성한 뒤,
`tools/process_sprites.py`로 크로마키·테두리 제거·프레임 정렬(발 위치 통일)·
4프레임 아틀라스 합성을 수행했습니다. 3D 월드에서는 Y축 빌보드 + UV 프레임
애니메이션 + 바닥 그림자로 렌더링합니다.

## 라이선스

- 게임 코드·아트: 개인용
- three.js: MIT (LICENSE-three.txt)
