/* 냠냠 랜덤 디펜스 2 — 게임 설정값
 * 수치 조정은 이 파일에서만 한다. 괄호 안 번호는 PRD.md 의 장 번호.
 * 화면에 보이는 글자는 모두 한국어로 쓴다.
 */
var G = globalThis.G || (globalThis.G = {});

G.CONFIG = {
  // 5. 등급과 뽑기 확률 (합계 100). 히든은 해금 전에는 뽑기로 나오지 않는다 (10-1)
  grades: [
    { key: 'normal',    name: '노말',     color: '#9aa0a8', dark: '#5d636b', light: '#e6e8eb', rate: 67, mult: 1 },
    { key: 'epic',      name: '에픽',     color: '#a45ee5', dark: '#6b2fa3', light: '#efe0fb', rate: 25, mult: 1.8 },
    { key: 'unique',    name: '유니크',   color: '#f28c28', dark: '#b85a0c', light: '#fde9d3', rate: 7,  mult: 3.5 },
    { key: 'legendary', name: '레전더리', color: '#3fbf4f', dark: '#1f7f2c', light: '#dcf6df', rate: 1,  mult: 7 },
    // 2026-11-27 히든: 도전 과제로 해금하면 뽑기에도 나온다(drawRate %, 노말에서 뺀다. 해금한 히든 가운데 골고루). 레전더리(7)보다 조금 세다
    { key: 'hidden',    name: '히든',     color: '#3a2a3f', dark: '#1a1020', light: '#e4dcf0', rate: 0,  mult: 7.7, drawRate: 0.5 }
  ],
  merge: { normal: 5, epic: 3, unique: 3 },     // 5. 합성: 재료 몇 명 → 다음 등급 1명
  /* 2026-12-11 레전더리 별(성급): 이미 가진 레전더리와 같은 친구가 또 오면(뽑기·합성) 새로 오지 않고 별이 하나 오른다 (1성 → 2성 → 3성).
   * mult: 별마다 등급 배율에 곱하는 값. 3성(7 × 1.09 ≈ 7.6)이 히든(7.7)과 거의 같다. 3성이 된 뒤에 또 오면 새 1성 친구로 함께한다. 히든에는 별이 없다 */
  legendStar: { max: 3, mult: [1, 1.05, 1.09] },

  // 5. 냠냠 코인
  coin: { perCorrect: 10, comboEvery: 3, comboBonus: 5, drawCost: 30, start: 60 },

  // 6-1. 직업 6가지 (노말 기준). range 는 화면 픽셀, interval 은 게임 시간 초. short: 출전 칸에 쓰는 짧은 능력 (유니크부터는 passives 의 short)
  jobs: {
    sword:  { name: '검사',     atk: 22, interval: 0.9,  range: 200, style: '가까운 적 한 명을 세게', short: '세게 때려요' },
    archer: { name: '궁수',     atk: 11, interval: 0.55, range: 330, style: '먼 적 한 명을 빠르게', short: '멀리 쏴요' },
    mage:   { name: '마법사',   atk: 18, interval: 1.4,  range: 270, splash: 70, style: '여러 적에게 한꺼번에', short: '한꺼번에 펑' },
    knight: { name: '기사',     atk: 16, interval: 1.0,  range: 220, push: 26, style: '적을 뒤로 밀어냄', short: '뒤로 밀어요' },
    chef:   { name: '요리사',   atk: 7,  interval: 1.0,  range: 200, buff: 0.25, style: '옆 친구들 공격을 빠르게', short: '친구 빠르게' },
    ice:    { name: '얼음술사', atk: 8,  interval: 1.1,  range: 250, slow: 0.4, slowSec: 1.6, style: '적을 느리게', short: '느리게 해요' }
  },
  /* 자동 능력 (2026-11-26): 유니크부터 직업마다 하나. 레전더리·히든은 legendMul 배만큼 더 세다. 보스·작은 보스에는 멈춤·얼림이 안 걸린다 */
  passives: {
    minGrade: 'unique', legendMul: 1.6,
    sword:  { name: '경직',   desc: '맞은 적이 잠깐 멈춰요',          short: '기절시켜요', stun: 0.45 },
    archer: { name: '치명타', desc: '가끔 두 배로 세게 맞혀요',        short: '가끔 두 배', crit: 0.25, critMul: 2 },
    mage:   { name: '큰 폭발', desc: '폭발이 더 넓게 퍼져요',          short: '큰 폭발', splashMul: 1.45 },
    knight: { name: '세게 밀기', desc: '적을 더 멀리 밀어내요',        short: '멀리 밀기', pushMul: 2 },
    chef:   { name: '힘내라 요리', desc: '옆 친구들 공격이 더 빨라져요', short: '더 빠르게', buffMul: 1.6 },
    ice:    { name: '꽁꽁',   desc: '가끔 적을 꽁꽁 얼려 멈춰요',      short: '꽁꽁 얼려요', freeze: 0.22, freezeSec: 1.0 },
    /* 2026-11-26 레전더리·히든은 자동 능력(×legendMul)에 더해 직업마다 더 센 능력 하나 (사용자 요청) */
    legend: {
      sword:  { name: '회오리 베기', short: '주위도 공격', desc: '맞은 적 주위의 적도 함께 공격해요', cleave: 85, cleaveMul: 0.7 },
      archer: { name: '세 배 화살', short: '가끔 세 배',  desc: '가끔 세 배로 세게 맞혀요',        crit: 0.35, critMul: 3 },
      mage:   { name: '연사 모드',  short: '연사 모드',   desc: '8초마다 3초 동안 마법을 세 배 빠르게 쏴요', rapidEvery: 8, rapidDur: 3, rapidMul: 3 },
      knight: { name: '길게 기절',  short: '길게 기절',   desc: '밀어낸 적을 오래 기절시켜요',      stun: 1.3 },
      chef:   { name: '잔치 요리',  short: '모두 빠르게', desc: '모든 친구의 공격이 빨라져요',      allBuff: 0.2 },
      ice:    { name: '얼음 폭발',  short: '얼음 폭발',   desc: '얼릴 때 주위의 적도 함께 얼려요',  freezeR: 85 }
    }
  },
  slots: 8,              // 출전 칸 (2줄 × 4칸)
  bench: 3,              // 2026-11-26 대기석: 출전 칸이 차도 이만큼 더 뽑을 수 있다 (합성 재료로 먼저 쓰인다). 친구 이어 가기로 칸이 찬 채 시작해도 코인을 쓸 수 있게
  life: 5,               // 생명. 적이 길을 한 바퀴 다 돌 때마다 생명 1 (보스는 2)
  escapeLaps: 1,         // 2026-11-25 「너무 쉬워」 → 두 바퀴에서 한 바퀴로. 2026-11-26 적은 빠져나가지 않고 쓰러질 때까지 계속 돈다
  /* 2026-11-26 중간 보스: 일반 스테이지 마지막 웨이브의 마지막 적. 그 스테이지 첫 번째 적 그림을 3배 크기로, 체력은 일반 적의 10배 */
  midBoss: { size: 3, hp: 10, speed: 0.8, at: 0.6 },
  /* 2026-11-26 친구 이어 가기: 스테이지를 깨면 친구들이 다음 판에도 함께 간다 (튜토리얼·탑 빼고).
   * 대신 데려온 친구가 센 만큼 그 판 적도 단단해진다: 적 체력 × (지금 팀 힘 ÷ 새로 시작했을 때 그 웨이브 평균 팀 힘)^pow (1~max)
   * 팀 힘 = 출전 칸 친구들 등급 배율의 합. expect 는 웨이브 1~8 의 평균 (2000판 모의, 보통 난이도) */
  carry: { expect: [4.3, 6.6, 7.2, 7.4, 8.7, 9.5, 10.2, 11.3], pow: 1.7, max: 10 },   // pow: 1.8 이면 새로 시작과 승률이 같고 1.6 이면 꽤 쉬웠다. 데려간 보람이 조금 남도록 1.7   // at: 웨이브 적이 이만큼 나왔을 때 등장 (맨 끝이면 웨이브가 너무 길어진다)

  // 9. 배속과 클리어 시간 보정
  speeds: [
    // 2026-12-15 4학년판: 2배속까지는 처음부터 쓴다. 2.5·3·4배속은 상점에서 산다 (shop: 상점 물건 key). 선생님 모드 「빠르게 하기」로도 열 수 있다
    { name: '1배속',   v: 1,   count: 1.0, shop: null },
    { name: '1.5배속', v: 1.5, count: 1.1, shop: null },
    { name: '2배속',   v: 2,   count: 1.2, shop: null },
    { name: '2.5배속', v: 2.5, count: 1.3, shop: 'speed25' },
    { name: '3배속',   v: 3,   count: 1.4, shop: 'speed3' },
    { name: '4배속',   v: 4,   count: 1.6, shop: 'speed4' }
  ],
  /* 2026-11-27 상점 (준비 화면 뽑기 칸). 코인은 하나로: 뽑기에 쓰는 냠냠 코인으로 산다 (지갑 코인 없앰).
   * 무기는 먼저 사고(prices[0]) 「강화」로 +1 · +2 · +3 (prices[1..3]). 산 것과 강화는 계속 남는다.
   * 단계(level) = 사면 1, +1 이면 2 … +3 이면 4. 한 단계마다 lvBonus 만큼 세진다 (+3 이면 4배).
   * 가격 셈: 한 판에 버는 코인 약 250~300 (문제 20개 + 연속 보너스), 뽑기 1번 = 30.
   *   무기 사기 = 뽑기 1~3번 값. 뽑기와 강화 중에서 아이가 고른다. 모두 사고 다 강화하면 약 1800 (6~7판 몫) */
  shop: [
    { key: 'sword', icon: '🗡️', name: '검',     desc: '노말 친구 공격력',          lvBonus: { atk: 0.1 },  prices: [40, 30, 50, 80] },
    { key: 'spear', icon: '🔱', name: '창',     desc: '에픽 친구 공격력',          lvBonus: { atk: 0.1 },  prices: [60, 40, 60, 90] },
    { key: 'bow',   icon: '🏹', name: '활',     desc: '유니크·레전더리 공격력',     lvBonus: { atk: 0.1 },  prices: [80, 50, 80, 120] },
    { key: 'gun',   icon: '🔫', name: '총',     desc: '영웅 공격력',              lvBonus: { atk: 0.2 },  prices: [30, 20, 40, 60] },
    { key: 'mgun',  icon: '💥', name: '따발총', desc: '모두 더 빨리 공격',          lvBonus: { speed: 0.06 }, prices: [100, 60, 90, 130] },
    { key: 'speed25', icon: '⏩', name: '2.5배속', desc: '전투를 2.5배 빠르게', speed: true, prices: [150] },   // 2026-12-15 2배속은 처음부터 (4학년판)
    { key: 'speed3',  icon: '🚀', name: '3배속',   desc: '전투를 3배 빠르게',   speed: true, prices: [250] },
    { key: 'speed4',  icon: '⚡', name: '4배속',   desc: '전투를 4배 빠르게',   speed: true, prices: [400] }
  ],
  teacherPassword: { len: 4, hash: 'f2a942b64c6b1f739dbf2c8ab8d6c45f9727ceb4dc093e2c4c4b44f2bc1ba21e' },   // 처음 화면 「선생님」 처음 비밀번호 (숫자가 보이지 않게 바꿔 둔 값). 기기마다 선생님 모드 「🔑 비밀번호 바꾸기」로 바꿀 수 있어요. 모든 기기의 처음 비밀번호를 바꾸려면 이 줄을 teacherPassword: '5678', 처럼 숫자로 적어도 돼요
  teacherCoins: [30, 100, 300, 1000],   // 2026-12-11 선생님 모드 「코인 주기」 단추 (다음 판을 시작할 때 한꺼번에 받는다)
  /* 웨이브 수는 미리 정하지 않고 실제 전투 시간으로 정한다 (9-3 원칙 2).
   * 웨이브가 끝날 때마다: 지금까지 실제 전투 시간 ≥ targetRealSec − (다음 웨이브 예상 실제 시간 × 0.5) 이면 끝.
   * 배속을 바꾸지 않으면 1배속 4, 1.5배속 5, 2배속 6, 2.5배속 7, 3배속 8, 4배속 9 웨이브가 된다. */
  battleTime: { targetRealSec: 220, waveGameSec: 66, minWaves: 4, maxWaves: 9 },   // 2026-12-15 4배속이 생겨 maxWaves 8 → 9 (4배속도 3분 반쯤)   // 2026-11-27 3배속이 생겨 maxWaves 7 → 8   // 적이 나오는 시간 = 66 × 0.9 ≈ 59초 (1배속)
  bossSpeedCap: 1.5,
  questionBubbleSec: 16.5,     // 전투 중 문제 풍선 간격 (실제 시간). 2026-12-15 20 → 16.5초 (약 1.2배 자주)
  questionBubbleLife: 2,       // 풍선이 떠 있는 시간 (실제 시간). 2026-11-26 10 → 2초 (얼른 눌러야 하는 보너스)
  minCorrectToClear: 15,       // 9-3 원칙 3
  turboEnemyBonus: 5,          // 터보 적 코인
  problems: { prep: 5, betweenWaves: 3 },
  /* 튜토리얼은 2분 안에 끝난다 (2026-11-26): 문제 수·웨이브 수·웨이브 길이를 줄이고, 답을 알려 준다 */
  tutorialQuick: { prep: 3, betweenWaves: 1, waves: 2, minionWaves: 1, minCorrect: 4, waveMul: 0.45 },

  /* 7. 스테이지 10개 (섬 4개: 덧뺄셈 (1) 1·2·3 / 덧뺄셈 (2) 4·5·6 / 규칙 11 / 덧뺄셈 (3) 7·8·9)
   * gimmick: bubble(거품 적) / blizzard(눈보라) / storm(모래폭풍·갈림길) / dark(어둠·조명)
   * 2026-11-26 적이 사라지지 않고 계속 돌고 중간 보스가 생겨서 일반 스테이지 hp 를 약 10% 낮춤 (1.15·1.55·1.22·1.3·1.3·0.95 → 0.9(과자 숲, 2026-11-26 두 번 더 낮춤: 첫 판이 48~70%로 흔들림)·1.7·1.1·1.17·1.1·0.78. 바닷속은 복어가 빠르고 약해져서 오히려 올림)
   * hp: 적 체력 배율. 뒤 스테이지일수록 조금씩 세진다. speed: 적 빠르기 배율 (우주 정거장은 길이 아주 길어서 빠르게) */
  /* 2026-12-01 이 번호의 스테이지만 열린 사본을 만들 때 (예: [11] = 규칙 찾기만). null 이면 보통대로 차례로 열림. 선생님 모드 열기는 그대로 된다 */
  onlyStages: null,
  extraKinds: { cmp: 0.12, odd: 0.1 },   // 2026-12-11 학습지: 덧뺄셈 (1)·(2) 일반 판 문제 중 크기 비교(>, =, <)·「다른 하나 고르기」 비율
  /* 2026-12-10 이 섬들만 하는 날 (섬 번호 unit: 1 덧뺄셈 (1), 2 덧뺄셈 (2), 4 규칙, 3 덧뺄셈 (3)). 넣은 섬은 처음부터 모두 열리고(섬 안은 차례대로), 나머지 섬은 깨도 안 열린다.
   * null 이면 보통대로 앞 섬을 깨야 다음 섬이 열린다. 예: [1, 2, 4] = 덧뺄셈 (1)·(2)·규칙만 */
  playIslands: null,
  /* 2026-12-14 처음부터 열린 섬 수 (지도 차례로 앞에서부터). 1 이면 보통대로 첫 섬만 열림. js/curriculum.js 의 openIslands 가 있으면 그것을 따른다.
   * 열린 섬 안의 스테이지는 차례대로 열리고, 그 뒤 섬은 앞 섬을 깨야 열린다 */
  openIslands: 1,
  disasterStage: 9,   // (번호 하나나 [번호들]) 이 스테이지를 「아주 어려움」 이상으로 깨면 숨은 난이도 「재앙」이 열린다 (보통은 9 냠냠 마왕. 2026-12-01 규칙만 하는 날은 11 무늬 궁전)
  stages: [
    { no: 1, name: '과자 숲',     unit: 1, hp: 0.9, path: 'loop',    enemies: ['jellyBear', 'cookieSoldier'], types: ['A1', 'A2'], format: 'choice', ready: true,
      tip: '처음이에요! 문제를 풀고 친구를 뽑아요.' },
    { no: 2, name: '바닷속',      unit: 1, hp: 1.7, path: 'eight',   enemies: ['puffer', 'jellyfish'], types: ['A3', 'A4', 'A5', 'A6'], format: 'choice', ready: true, gimmick: 'bubble',
      tip: '해파리는 거품 갑옷을 입었어요. 세 번 맞혀야 거품이 터져요!' },
    { no: 3, name: '문어 대장',   unit: 1, hp: 1.3, minionHp: 1.35, path: 'whirl',   boss: 'octopus', enemies: ['babyOctopus', 'puffer'], types: ['A5', 'A3'], format: 'choice', ready: true,
      tip: '보스가 나오면 문어 다리 숫자 두 개를 골라 10을 만들어 잘라요!' },
    { no: 4, name: '눈나라',      unit: 2, hp: 1.1, path: 'zigzag',  enemies: ['snowball', 'babyBear'], types: ['B1', 'B2'], format: 'tenframe', ready: true, gimmick: 'blizzard',
      tip: '눈보라가 불면 친구 하나가 잠깐 얼어요.' },
    { no: 5, name: '사막',        unit: 2, hp: 1.17, path: 'fork',    enemies: ['mole', 'cactus'], types: ['B3', 'B4', 'B5'], format: 'keypad', ready: true, gimmick: 'storm',
      tip: '모래폭풍이 불면 적이 다른 길로 가요. 양쪽에 친구를 세워요!' },
    { no: 6, name: '전갈 왕',     unit: 2, hp: 1.7, minionHp: 1.2, path: 'arena',   boss: 'scorpion', enemies: ['babyScorpion', 'mole'], types: ['B1', 'B3'], format: 'choice', ready: true,
      tip: '보스가 나오면 영웅을 끌어서 빨간 원을 피해요!' },
    /* 2026-12-01 「규칙」 섬(섬 3번째, unit 4): 1학년 2학기 「규칙 찾기」 단원. 번호 10은 도전의 탑이라 11. 열리는 차례는 이 목록 차례(전갈 왕 → 무늬 궁전 → 우주 정거장)
     * pattern: 규칙 찾기 문제(js/patterngen.js)만 낸다(식 세우기·문장제 없음). 길 snake: 같은 모양 톱니가 되풀이되는 길 */
    { no: 11, name: '무늬 궁전', unit: 4, hp: 1.2, speed: 1.2, path: 'snake', pattern: true, enemies: ['blockBot', 'beadBug'], types: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7', 'P8', 'P9'], format: 'pattern', ready: true,
      tip: '규칙을 찾아요! 무엇이 되풀이되는지, 몇씩 커지는지 살펴봐요.' },
    { no: 7, name: '우주 정거장', unit: 3, hp: 1.1, speed: 1.5, path: 'rings',   enemies: ['alien', 'meteorRock'], types: ['C1'], format: 'column', ready: true,
      tip: '적이 바깥 고리를 돈 뒤 안쪽 고리로 갈아타요.' },
    { no: 8, name: '밤 놀이공원', unit: 3, hp: 0.78, path: 'coaster', enemies: ['toySoldier', 'balloonGhost'], types: ['C2'], format: 'pickExpr', ready: true, gimmick: 'dark',
      tip: '깜깜해서 친구들이 가까운 적만 봐요. 보너스 문제를 맞히면 조명이 켜져요!' },
    { no: 9, name: '냠냠 마왕',   unit: 3, hp: 2.0, minionHp: 1.25, path: 'star',    boss: 'demon', enemies: ['imp', 'toySoldier'], types: ['A5', 'B1', 'B3', 'C1', 'C2'], format: 'choice', ready: true,
      tip: '마왕은 세 번 변신해요. 마지막에는 5문제를 연속으로 맞혀 마지막 일격!' }
  ],

  /* 18. 영웅 (스테이지를 시작할 때 1명 고른다). cd: 능력 다시 쓰는 시간 (게임 시간 초)
   * target: true 면 능력 버튼을 누른 뒤 화면에서 위치를 고른다. dmg 는 진행 정도만큼 함께 세진다 */
  heroes: {
    mage:   { name: '시간 마법사', skillName: '느려져라!',   skill: 'slowZone',  cd: 36, target: true, r: 120, slow: 0.3, dur: 15,
      desc: '고른 곳의 적을 15초 동안 아주 느리게 만들어요.' },
    cheer:  { name: '응원단장',   skillName: '힘내라 응원!', skill: 'cheer',     cd: 40, mult: 1.7, dur: 18,
      desc: '모든 친구의 공격력을 18초 동안 크게 올려요.' },
    shield: { name: '방패병',     skillName: '길 막기!',     skill: 'block',     cd: 32, target: true, dur: 12,
      desc: '고른 길을 12초 동안 막아 적이 못 지나가요.' },
    archer: { name: '명사수 궁수', skillName: '화살비!',      skill: 'arrowRain', cd: 30, target: true, r: 110, dmg: 160,
      desc: '고른 곳에 화살비를 쏟아 강하게 공격해요.' },
    // 아크메이지: 수학이 어려운 친구를 위한 치트키. 일부러 아주 세다(약하게 만들지 않는다). 2026-11-26 대기 26 → 10초, 피해 900 → 2500
    arch:   { name: '아크메이지', skillName: '메테오!',      skill: 'meteor',    cd: 10, dmg: 2500, secret: true,
      desc: '화면 모든 적에게 메테오를 떨어뜨려요. 10초마다 쓸 수 있어요!' }
  },
  heroOrder: ['mage', 'cheer', 'shield', 'archer', 'arch'],

  /* 8. 보스전. 보스 스테이지는 부하 웨이브 2개 → 문제 3개 → 보스
   * hp: 보스 체력 (스테이지 hp·난이도 bossHp 를 곱한다), speed: 길을 도는 빠르기 (난이도와 상관없이 같다). 한 바퀴를 다 돌면 생명 2 를 잃고 다시 돈다
   * 보스전 문제 칸: 맞힐 때마다 필살기 칸 1개 (3개가 차면 영웅 능력). 보스전 동안 능력 대기 시간은 멈춘다 */
  boss: {
    minionWaves: 2, lapLife: 2, pipsNeed: 3, heroMove: 320,
    octopus:  { name: '문어 대장', hp: 4100, speed: 16, legRegrow: 22, armor: 0.3, stun: 5, vuln: 2 },
    scorpion: { name: '전갈 왕',   hp: 3800, speed: 18, stingEvery: 5, stingWarn: 1.5, stingR: 52, heroStun: 3, quickSec: 7 },
    demon:    { name: '냠냠 마왕', hp: 5800, speed: 15, summonEvery: 8, summonHp: 60, starEvery: 4, starWarn: 1.6, starR: 56, eatEvery: 7, eatSec: 6, comboNeed: 5 }
  },

  /* 2026-11-26 적이 단단해져서 배율이 크게 곱해지면 어려움부터 절벽이 됐다(보통 83% → 어려움 30%). 한 단계마다 고르게 어려워지도록 줄임
   * 난이도 5단계 (영웅 고르기 화면에서 고른다). 재앙은 숨은 난이도: 냠냠 마왕을 「아주 어려움」으로 깨면 열린다
   * word: 준비·웨이브 사이 문제 중 식 세우기(setup)·문장제(story)가 나오는 비율 (문장제는 어려움부터)
   * hp·count·speed: 적 체력·수·빠르기 배율, bossHp: 보스 체력 배율, life: 생명, keypad: 보기 고르기 문제를 숫자 자판으로, flash: 식이 이 초 뒤에 사라짐 */
  difficulties: [
    { key: 'tutorial', word: { setup: 0, story: 0 }, bossHp: 0.4, bossSpeed: 0.75, name: '튜토리얼',   hp: 0.5,  count: 0.7,  speed: 0.8,  life: 5, coins: 120, tutorial: true,
      desc: '처음이라면 여기부터! 답을 알려 주고 2분이면 끝나요.' },
    { key: 'easy', word: { setup: 0.15, story: 0 }, bossHp: 0.9, bossSpeed: 0.95,     name: '쉬움',       hp: 0.95, count: 0.95, speed: 0.92,  life: 5, coins: 90, desc: '처음 하는 친구에게 딱!' },
    { key: 'normal', word: { setup: 0.25, story: 0 }, bossHp: 1.0, bossSpeed: 1.06,   name: '보통',       hp: 1.0,  count: 1.0,  speed: 1.0,  life: 5, coins: 60, desc: '기본 난이도예요.' },
    { key: 'hard', word: { setup: 0.2, story: 0.25 }, bossHp: 1.25, bossSpeed: 1.08,     name: '어려움',     hp: 1.12, count: 1.05, speed: 1.05,  life: 4, coins: 60, keypad: true, desc: '답을 키보드로 직접 써요.' },
    { key: 'veryhard', word: { setup: 0.2, story: 0.35 }, bossHp: 1.7, bossSpeed: 1.2, name: '아주 어려움', hp: 1.32, count: 1.12, speed: 1.12,  life: 3, coins: 60, keypad: true, flash: 5.5, desc: '생명 3개, 적이 훨씬 강해요. 계산 식은 5.5초 뒤 가려져요.' },
    { key: 'disaster', word: { setup: 0.15, story: 0.4 }, bossHp: 1.9, bossSpeed: 1.2, name: '재앙',       hp: 1.52,  count: 1.15, speed: 1.15,  life: 1, coins: 60, keypad: true, flash: 2, hidden: true,
      desc: '생명은 단 1개! 식은 2초 뒤에 사라져요.' }
  ],
  defaultDifficulty: 'normal',

  /* 6-3. 도감 보상. need: 모은 수 (hiddenOut 이면 히든을 빼고 센다) */
  bookRewards: [
    { key: 'gift100', need: 10, text: '선물 코인 100', desc: '다음 판을 시작할 때 코인 100을 더 받아요.' },
    { key: 'slot9',   need: 20, text: '출전 칸 +1',    desc: '친구 9명이 함께 싸워요.' },
    { key: 'gold',    need: 54, hiddenOut: true, text: '도감 금테', desc: '도감이 반짝이는 금테로 바뀌어요.' }
  ],
  extraSlots: 1,          // 출전 칸 +1 을 받으면 9칸

  /* 10-1. 도전 과제. 도전 영역은 스테이지 3을 깨면 열린다 */
  challengeUnlock: 3,
  achievements: [
    { key: 'bolt',     name: '번개 보스 사냥',   desc: '보스 셋(1-3 · 2-3 · 3-7)을 모두 1.5배속 이상으로 이기기', char: 'h1' },
    { key: 'combo15',  name: '척척 연속 정답',   desc: '한 판에서 15문제를 연속으로 맞히기', char: 'h2' },
    { key: 'tower30',  name: '탑 꼭대기',       desc: '도전의 탑 30층에 오르기',        char: 'h3' },
    { key: 'noHit',    name: '하나도 안 맞았어', desc: '생명을 잃지 않고 영웅도 안 맞고 보스 이기기', gift: 300 },
    { key: 'allStars', name: '별 부자',         desc: '모든 스테이지 별 3개',          frame: 'rainbow' },
    // 2026-12-11 히든 4종 더 (모두 7종)
    { key: 'disaster', name: '재앙을 이겨라',   desc: '난이도 「재앙」으로 스테이지 하나 깨기 (재앙은 4-2를 「아주 어려움」으로 깨면 열려요)', char: 'h4' },
    { key: 'star3',    name: '전설의 3성',     desc: '레전더리 친구를 3성으로 만들기',     char: 'h5' },
    { key: 'solve500', name: '문제 박사',       desc: '모두 합쳐 문제 120개 맞히기',      char: 'h6', need: 120 },   // 2026-12-12 500 → 120: 보통으로 1시간쯤(6~7판) 하면 열린다. key 는 옛 저장과 맞추려고 그대로
    { key: 'veryhard5', name: '어려움 정복',    desc: '「아주 어려움」 이상으로 서로 다른 스테이지 5개 깨기', char: 'h7' }
  ],

  /* 10-2. 도전의 탑. 한 층 = 웨이브 1개 + 문제 3개. 5층마다 작은 보스.
   * 5층마다 배경이 바뀐다 (themes 의 스테이지 길과 적을 빌려 쓴다. 기믹은 없다).
   * 적 수 = (base + countGrowth × (층 − 1)) × 배속 적 수 배율, 적 체력 = wave.hp × hpGrowth^(층 − 1) (곱으로 늘어야 뽑기·합성으로 강해지는 친구들을 따라잡는다) */
  tower: { name: '도전의 탑', hpMul: 0.32, themes: [1, 2, 4, 5, 7, 8, 9], themeFloors: 5, spawnSec: 24, base: 9, countGrowth: 0.45, hpGrowth: 1.1,
    miniEvery: 5, miniHp: 16, miniSpeed: 0.55, miniBosses: ['octopus', 'scorpion', 'demon'], problems: 3, goal: 30,
    units: [[1, 10, 1], [11, 20, 2], [21, 999, 3]] },   // 층 범위별로 새로 섞는 단원 (1~10층 단원 1, 11층부터 2까지, 21층부터 3까지)

  /* 10-3. 만들어요 놀이. rounds: 한 번에 몇 판, coin: 한 판 성공마다 선물 코인 */
  plays: [
    { key: 'dice',    name: '주사위 10 만들기', unit: '2단원', rounds: 6, coin: 5, desc: '주사위 두 개로 10을 만들고 남은 수를 더해요.' },
    { key: 'road',    name: '덧셈과 뺄셈 길',   unit: '4단원', rounds: 5, coin: 6, desc: '+, − 카드를 골라 도착 수까지 가요.' },
    { key: 'command', name: '명령어 만들기',    unit: '6단원', rounds: 5, coin: 6, desc: '앞으로, 뒤로 명령으로 깃발에 가요.' }
  ],
  giftMax: 600,           // 모아 둘 수 있는 선물 코인
  giftPerRun: 60,         // 한 판을 시작할 때 받는 선물 코인 (남은 것은 다음 판에)
  heroAttack: { atk: 18, interval: 0.9, range: 280 },   // 영웅의 보통 공격
  // 2026-11-27 아크메이지는 물음표 칸 5번 + 비밀번호가 아니라 선생님 모드에서만 켠다
  /* 웨이브 적 수 = (base + countGrowth × 진행 정도) × 배속 적 수 배율
   * 적 체력   = hp × (1 + hpGrowth × 진행 정도)
   * 진행 정도 = 그 웨이브 전까지의 계획 실제 시간 ÷ targetRealSec (0 ~ 약 0.9). 배속과 상관없이 마지막 웨이브 세기가 같다 */
  /* 2026-11-26 「나오자마자 5초도 안 돼서 죽는다」 → 적을 적게, 훨씬 단단하게. 첫 웨이브부터 길을 꽤 돌게 하고, 뒤로 갈수록 덜 가파르게 센다
   * (전: base 16 · countGrowth 13 · hp 66 · hpGrowth 1.2. 첫 웨이브 적이 길의 5% 만에 죽었다) */
  wave: { base: 13, countGrowth: 8, spawnPortion: 0.9, hp: 210, hpGrowth: 0.45, speed: 70 }   // 2026-11-26 「몹이 더 자주」: 웨이브 길이는 그대로, 적 수 ×1.4(9+6 → 13+8), 한 마리 체력 ×0.76(275 → 210). 나오는 간격이 약 0.7배
};

// 적 종류 (hp·speed 는 wave 기본값에 곱하는 배율)
// shield: 방어막 (이만큼 맞아야 터지고, 그 뒤에 체력이 준다)
// trait: 화면에 보이는 특징 — fast(빨라요: 뒤에 바람 줄), tank(튼튼해요: 조금 크다), shield(방어막)
// 2026-11-26 「몬스터마다 빠르기·체력·방어막이 달랐으면」: 스테이지마다 서로 다른 특징의 적 둘이 섞이도록 차이를 크게 함
G.ENEMIES = {
  jellyBear:     { name: '젤리 곰',     hp: 1.0, speed: 1.0 },
  cookieSoldier: { name: '쿠키 병정',   hp: 1.9, speed: 0.7,  trait: 'tank' },
  puffer:        { name: '복어',       hp: 0.75, speed: 1.35, trait: 'fast' },
  jellyfish:     { name: '해파리',     hp: 0.8, speed: 0.9,  shield: 3, trait: 'shield' },
  snowball:      { name: '눈덩이',     hp: 0.7, speed: 1.4,  trait: 'fast' },
  babyBear:      { name: '아기 백곰',   hp: 1.9, speed: 0.68, trait: 'tank' },
  mole:          { name: '모래 두더지', hp: 0.75, speed: 1.35, trait: 'fast' },
  cactus:        { name: '선인장',     hp: 1.1, speed: 0.85, shield: 2, trait: 'shield' },
  alien:         { name: '꼬마 외계인', hp: 0.8, speed: 1.0,  shield: 2, trait: 'shield' },
  meteorRock:    { name: '운석',       hp: 1.9, speed: 0.68, trait: 'tank' },
  toySoldier:    { name: '장난감 병정', hp: 1.6, speed: 0.75, trait: 'tank' },
  balloonGhost:  { name: '풍선 유령',   hp: 0.6, speed: 1.45, trait: 'fast' },
  blockBot:      { name: '블록 로봇',   hp: 1.7, speed: 0.72, trait: 'tank' },
  beadBug:       { name: '구슬 애벌레', hp: 0.7, speed: 1.4,  trait: 'fast' },
  // 보스 스테이지 부하
  babyOctopus:   { name: '꼬마 문어',   hp: 1.0, speed: 1.0 },
  babyScorpion:  { name: '아기 전갈',   hp: 1.2, speed: 1.0 },
  imp:           { name: '마왕의 부하', hp: 1.1, speed: 1.05 }
};

/* 18. 영웅 그림 재료 (도감에는 들어가지 않는다) */
G.HERO_CHARS = [
  { id: 'mage',   grade: 'unique', job: 'mage',   name: '시간 마법사',
    look: { hair: '#c9a8ff', hairStyle: 'long', hat: 'wizard', hatColor: '#5a3fb0', hatStar: true, outfit: '#7b5fd8', outfit2: '#3c2a8a', weapon: 'staff', orb: '#7fe3ff', extra: 'cape', capeColor: '#2a6ad0' } },
  { id: 'cheer',  grade: 'unique', job: 'chef',   name: '응원단장',
    look: { hair: '#ffb02e', hairStyle: 'twin', hat: 'band', hatColor: '#e0303a', outfit: '#e0303a', outfit2: '#ffffff', weapon: 'pompom' } },
  { id: 'shield', grade: 'unique', job: 'knight', name: '방패병',
    look: { hair: '#5a3a1e', hairStyle: 'short', hat: 'helmet', hatColor: '#7d8894', plume: '#3aa0f0', outfit: '#9fb2d8', outfit2: '#4b5a78', weapon: 'bigShield', shieldColor: '#3aa0f0' } },
  { id: 'archer', grade: 'unique', job: 'archer', name: '명사수 궁수',
    look: { hair: '#f5c542', hairStyle: 'long', ears: 'elf', hat: 'feather', hatColor: '#e0603a', outfit: '#2e9a3d', outfit2: '#1f6a2a', weapon: 'bow', bowColor: '#ffd23f', bowGem: '#ff5a7a' } },
  { id: 'arch',   grade: 'legendary', job: 'mage', name: '아크메이지',
    look: { hair: '#f2f2f2', hairStyle: 'long', hat: 'wizard', hatColor: '#3a1a5a', hatStar: true, outfit: '#5a1a3a', outfit2: '#ffd23f', weapon: 'staff', orb: '#ff7a3a', extra: 'wings' } }
];

/* 6-2. 캐릭터 61종 (노말 24, 에픽 16, 유니크 10, 레전더리 4, 히든 7) — 2026-12-11 히든 말고는 2배로
 * look 은 도트 그림 재료 (js/art/characters.js). theme 은 그 테마 스테이지에서 공격 +10%.
 */
G.CHARACTERS = [
  // ── 노말 24 ──
  { id: 'n1',  grade: 'normal', job: 'sword',  name: '갈색 머리 검사', desc: '씩씩하게 칼을 휘두르는 첫 번째 친구예요.',
    look: { hair: '#8a5a32', hairStyle: 'short', outfit: '#4a7fd4', outfit2: '#2f5aa0', weapon: 'sword' } },
  { id: 'n2',  grade: 'normal', job: 'sword',  name: '토끼 귀 검사', desc: '긴 귀로 적 발소리를 먼저 들어요.',
    look: { hair: '#f2f2f2', hairStyle: 'bob', ears: 'bunny', earColor: '#f2f2f2', outfit: '#f08bb0', outfit2: '#c95a85', weapon: 'sword' } },
  { id: 'n3',  grade: 'normal', job: 'archer', name: '초록 모자 궁수', desc: '나무 위에서 화살을 쏘는 걸 좋아해요.',
    look: { hair: '#d9a441', hairStyle: 'short', hat: 'hood', hatColor: '#55b04a', outfit: '#55b04a', outfit2: '#3a7d33', weapon: 'bow' } },
  { id: 'n4',  grade: 'normal', job: 'archer', name: '꼬마 궁수', desc: '작지만 화살은 누구보다 빨라요.',
    look: { hair: '#4a3020', hairStyle: 'twin', outfit: '#e2a24a', outfit2: '#b5762a', weapon: 'bow' } },
  { id: 'n5',  grade: 'normal', job: 'mage',   name: '꼬마 마법사', desc: '처음 배운 마법으로 반짝반짝 공격해요.',
    look: { hair: '#6b4426', hairStyle: 'long', hat: 'wizard', hatColor: '#4f78d8', outfit: '#4f78d8', outfit2: '#33529e', weapon: 'staff', orb: '#7fe3ff' } },
  { id: 'n6',  grade: 'normal', job: 'mage',   name: '파란 망토 마법사', desc: '망토를 펄럭이며 물방울 마법을 써요.',
    look: { hair: '#2b2b45', hairStyle: 'spiky', outfit: '#3aa7c9', outfit2: '#24758f', weapon: 'staff', orb: '#bdf3ff', extra: 'cape', capeColor: '#2a6ad0' } },
  { id: 'n7',  grade: 'normal', job: 'knight', name: '작은 갑옷 기사', desc: '작은 갑옷을 입고 친구들을 지켜요.',
    look: { hair: '#8a5a32', hairStyle: 'short', hat: 'helmet', hatColor: '#b8c2cc', outfit: '#b8c2cc', outfit2: '#7d8894', weapon: 'shield', shieldColor: '#c9a05a' } },
  { id: 'n8',  grade: 'normal', job: 'knight', name: '냄비 투구 기사', desc: '엄마 냄비를 투구로 썼지만 아주 튼튼해요.',
    look: { hair: '#d9a441', hairStyle: 'bob', hat: 'pot', hatColor: '#8c9298', outfit: '#9c7a54', outfit2: '#6e5236', weapon: 'shield', shieldColor: '#a7764a' } },
  { id: 'n9',  grade: 'normal', job: 'chef',   name: '국자 요리사', desc: '맛있는 냄새로 친구들 힘을 북돋아요.',
    look: { hair: '#6b4426', hairStyle: 'short', hat: 'chef', hatColor: '#ffffff', outfit: '#ffffff', outfit2: '#e05a4a', weapon: 'ladle' } },
  { id: 'n10', grade: 'normal', job: 'chef',   name: '붕어빵 요리사', desc: '따끈한 붕어빵을 친구들에게 나눠 줘요.',
    look: { hair: '#2b2b45', hairStyle: 'bob', hat: 'beanie', hatColor: '#e8a24a', outfit: '#f6d37a', outfit2: '#c98a2a', weapon: 'fishbun' } },
  { id: 'n11', grade: 'normal', job: 'ice',    name: '눈사람 꼬마', desc: '눈덩이를 던져 적을 느리게 해요.',
    look: { hair: '#4a3020', hairStyle: 'short', hat: 'bucket', hatColor: '#d84a3a', outfit: '#f2f6fa', outfit2: '#9fb2c8', weapon: 'staff', orb: '#ffffff' } },
  { id: 'n12', grade: 'normal', job: 'ice',    name: '빙수 꼬마', desc: '시원한 빙수 바람으로 적을 꽁꽁.',
    look: { hair: '#ff9fb8', hairStyle: 'twin', outfit: '#bfe6ff', outfit2: '#7ab8e0', weapon: 'staff', orb: '#ffd0e0' } },

  // 2026-12-11 노말 12종 더 (모두 24)
  { id: 'n13', grade: 'normal', job: 'sword',  name: '야구 모자 검사', desc: '야구 방망이 대신 칼을 들고 나왔어요.',
    look: { hair: '#3a2a1e', hairStyle: 'short', hat: 'cap', hatColor: '#3a7fd4', outfit: '#f2f2f2', outfit2: '#3a7fd4', weapon: 'sword' } },
  { id: 'n14', grade: 'normal', job: 'sword',  name: '곰돌이 검사', desc: '꿀을 먹으면 힘이 불끈 솟아요.',
    look: { hair: '#8a5a32', hairStyle: 'bob', ears: 'bear', earColor: '#8a5a32', outfit: '#e2a24a', outfit2: '#a8702a', weapon: 'sword' } },
  { id: 'n15', grade: 'normal', job: 'archer', name: '리본 궁수', desc: '큰 리본이 바람에 살랑살랑 흔들려요.',
    look: { hair: '#6b4426', hairStyle: 'long', hat: 'ribbon', hatColor: '#ff6f91', outfit: '#ffc2d4', outfit2: '#e07b97', weapon: 'bow' } },
  { id: 'n16', grade: 'normal', job: 'archer', name: '카우보이 궁수', desc: '모자를 눌러쓰고 멀리 있는 적을 맞혀요.', theme: 5,
    look: { hair: '#c98a4a', hairStyle: 'short', hat: 'cowboy', hatColor: '#a8702a', outfit: '#d8b07a', outfit2: '#8a5a32', weapon: 'bow' } },
  { id: 'n17', grade: 'normal', job: 'mage',   name: '버섯 마법사', desc: '버섯 모자에서 포자 마법이 퐁퐁 나와요.', theme: 1,
    look: { hair: '#6b4426', hairStyle: 'bob', hat: 'mushroom', hatColor: '#e0403a', outfit: '#f6e7c8', outfit2: '#c9a46a', weapon: 'staff', orb: '#ff9f7a' } },
  { id: 'n18', grade: 'normal', job: 'mage',   name: '개구리 마법사', desc: '개굴개굴 노래로 비 마법을 불러요.', theme: 2,
    look: { hair: '#4a3020', hairStyle: 'short', hat: 'frog', hatColor: '#6cc04a', outfit: '#9be07a', outfit2: '#4f9a3a', weapon: 'staff', orb: '#9fe8ff' } },
  { id: 'n19', grade: 'normal', job: 'knight', name: '양동이 기사', desc: '물 양동이를 투구로 쓴 씩씩한 기사예요.',
    look: { hair: '#2b2b45', hairStyle: 'short', hat: 'bucket', hatColor: '#5aa0e0', outfit: '#9fb2c8', outfit2: '#62739a', weapon: 'shield', shieldColor: '#5aa0e0' } },
  { id: 'n20', grade: 'normal', job: 'knight', name: '여우 기사', desc: '꾀가 많아서 적이 오는 길을 미리 알아요.',
    look: { hair: '#e8803a', hairStyle: 'spiky', ears: 'fox', earColor: '#e8803a', outfit: '#c9a46a', outfit2: '#8a6a3a', weapon: 'shield', shieldColor: '#e8803a' } },
  { id: 'n21', grade: 'normal', job: 'chef',   name: '떡볶이 요리사', desc: '매콤달콤 떡볶이로 친구들 힘을 내 줘요.',
    look: { hair: '#2b2b45', hairStyle: 'twin', hat: 'band', hatColor: '#e0403a', outfit: '#ffffff', outfit2: '#e0403a', weapon: 'ladle' } },
  { id: 'n22', grade: 'normal', job: 'chef',   name: '빵집 요리사', desc: '갓 구운 빵 냄새에 모두 신이 나요.',
    look: { hair: '#d9a441', hairStyle: 'short', hat: 'chef', hatColor: '#fff4d6', outfit: '#f6d37a', outfit2: '#a8702a', weapon: 'fishbun' } },
  { id: 'n23', grade: 'normal', job: 'ice',    name: '털모자 꼬마', desc: '빨간 털모자를 쓰고 눈송이를 날려요.', theme: 4,
    look: { hair: '#8a5a32', hairStyle: 'bob', hat: 'santa', hatColor: '#d8303a', outfit: '#e8f2fa', outfit2: '#d8303a', weapon: 'staff', orb: '#ffffff' } },
  { id: 'n24', grade: 'normal', job: 'ice',    name: '아이스크림 꼬마', desc: '차가운 아이스크림 바람이 솔솔 불어요.',
    look: { hair: '#7a4a2a', hairStyle: 'twin', hat: 'beanie', hatColor: '#9fe0ff', outfit: '#fff0c8', outfit2: '#ffb3c7', weapon: 'staff', orb: '#ffe0f0' } },

  // ── 에픽 16 ──
  { id: 'e1', grade: 'epic', job: 'sword',  name: '강아지 귀 검사', desc: '꼬리를 흔들며 용감하게 앞으로 나가요.',
    look: { hair: '#c98a4a', hairStyle: 'spiky', ears: 'dog', earColor: '#a36a32', outfit: '#8e5cd8', outfit2: '#5e389e', weapon: 'sword', blade: '#e9f2ff' } },
  { id: 'e2', grade: 'epic', job: 'sword',  name: '상어 모자 검사', desc: '상어처럼 빠르게 헤엄치듯 달려요.', theme: 2,
    look: { hair: '#2b2b45', hairStyle: 'short', hat: 'shark', hatColor: '#7aa7c9', outfit: '#3a6ea8', outfit2: '#24497a', weapon: 'sword', blade: '#e9f2ff' } },
  { id: 'e3', grade: 'epic', job: 'archer', name: '꽃 장식 궁수', desc: '머리의 꽃에서 좋은 향기가 나요.', theme: 1,
    look: { hair: '#f5c542', hairStyle: 'long', hat: 'flower', hatColor: '#ff7fae', outfit: '#9be07a', outfit2: '#5fae44', weapon: 'bow', bowColor: '#d07a3a' } },
  { id: 'e4', grade: 'epic', job: 'archer', name: '토끼 궁수', desc: '깡충깡충 뛰면서도 화살을 정확히 맞혀요.',
    look: { skin: '#fff4f0', hair: '#ffffff', hairStyle: 'bob', ears: 'bunny', earColor: '#ffffff', outfit: '#ffb3c7', outfit2: '#e07b97', weapon: 'bow', bowColor: '#8a5a32' } },
  { id: 'e5', grade: 'epic', job: 'mage',   name: '고양이 마법사', desc: '야옹! 별 마법으로 적을 깜짝 놀라게 해요.',
    look: { hair: '#3a3a3a', hairStyle: 'bob', ears: 'cat', earColor: '#3a3a3a', outfit: '#a45ee5', outfit2: '#6b2fa3', weapon: 'staff', orb: '#ffe066' } },
  { id: 'e6', grade: 'epic', job: 'knight', name: '별 방패 기사', desc: '별 모양 방패는 어떤 공격도 막아 줘요.',
    look: { hair: '#2b2b45', hairStyle: 'short', hat: 'helmet', hatColor: '#9fb2d8', plume: '#a45ee5', outfit: '#9fb2d8', outfit2: '#62739a', weapon: 'shield', shieldColor: '#7b4fd0', shieldStar: true } },
  { id: 'e7', grade: 'epic', job: 'chef',   name: '솜사탕 요리사', desc: '폭신한 솜사탕으로 모두를 신나게 해요.', theme: 1,
    look: { hair: '#ffb3d9', hairStyle: 'long', hat: 'chef', hatColor: '#ffe0f0', outfit: '#ffd0e8', outfit2: '#e07bb0', weapon: 'cotton' } },
  { id: 'e8', grade: 'epic', job: 'ice',    name: '펭귄 얼음술사', desc: '뒤뚱뒤뚱 걸으며 얼음 마법을 써요.', theme: 4,
    look: { hair: '#2b2b45', hairStyle: 'short', hat: 'penguin', hatColor: '#2b2b45', outfit: '#2b2b45', outfit2: '#f2f2f2', weapon: 'staff', orb: '#bdf3ff' } },

  // 2026-12-11 에픽 8종 더 (모두 16)
  { id: 'e9',  grade: 'epic', job: 'sword',  name: '해적 검사', desc: '보물을 찾아 바다를 누비는 검사예요.', theme: 2,
    look: { hair: '#3a2a1e', hairStyle: 'spiky', hat: 'pirate', hatColor: '#2b2b45', outfit: '#e0403a', outfit2: '#2b2b45', weapon: 'sword', blade: '#e9f2ff' } },
  { id: 'e10', grade: 'epic', job: 'archer', name: '여우 궁수', desc: '꼬리를 살랑이며 백발백중 화살을 쏴요.',
    look: { hair: '#f28c28', hairStyle: 'long', ears: 'fox', earColor: '#f28c28', outfit: '#3a6ea8', outfit2: '#24497a', weapon: 'bow', bowColor: '#ffd23f' } },
  { id: 'e11', grade: 'epic', job: 'mage',   name: '꽃밭 마법사', desc: '꽃잎을 흩날려 적을 한꺼번에 물리쳐요.', theme: 1,
    look: { hair: '#ffcf6b', hairStyle: 'twin', hat: 'leafCrown', hatColor: '#6cc04a', outfit: '#ffb3d9', outfit2: '#e07bb0', weapon: 'staff', orb: '#ff9fd0' } },
  { id: 'e12', grade: 'epic', job: 'mage',   name: '풍선 마법사', desc: '풍선을 펑펑 터뜨려 적을 깜짝 놀라게 해요.', theme: 8,
    look: { hair: '#2b2b45', hairStyle: 'bob', hat: 'wizard', hatColor: '#e0603a', outfit: '#ffd23f', outfit2: '#e0603a', weapon: 'staff', orb: '#ff5a7a', extra: 'cape', capeColor: '#3a7fd4' } },
  { id: 'e13', grade: 'epic', job: 'knight', name: '곰 투구 기사', desc: '곰처럼 튼튼한 몸으로 친구들을 지켜요.',
    look: { hair: '#6b4426', hairStyle: 'short', ears: 'bear', earColor: '#6b4426', outfit: '#9fb2d8', outfit2: '#4b5a78', weapon: 'shield', shieldColor: '#c9a05a', shieldStar: true } },
  { id: 'e14', grade: 'epic', job: 'knight', name: '선인장 기사', desc: '가시 방패로 적을 콕콕 밀어내요.', theme: 5,
    look: { hair: '#4f9a3a', hairStyle: 'spiky', hat: 'flower', hatColor: '#ff7fae', outfit: '#6cc04a', outfit2: '#3a7d33', weapon: 'shield', shieldColor: '#3a9a4a' } },
  { id: 'e15', grade: 'epic', job: 'chef',   name: '팝콘 요리사', desc: '팝콘 튀기는 소리에 친구들이 신이 나요.', theme: 8,
    look: { hair: '#ffd23f', hairStyle: 'short', hat: 'chef', hatColor: '#ffffff', outfit: '#e0403a', outfit2: '#ffffff', weapon: 'cotton' } },
  { id: 'e16', grade: 'epic', job: 'ice',    name: '눈토끼 얼음술사', desc: '하얀 눈토끼가 차가운 입김을 불어요.', theme: 4,
    look: { skin: '#fff4f0', hair: '#f2f6fa', hairStyle: 'long', ears: 'bunny', earColor: '#f2f6fa', outfit: '#bfe6ff', outfit2: '#7ab8e0', weapon: 'staff', orb: '#e8fbff' } },

  // ── 유니크 10 ──
  { id: 'u1', grade: 'unique', job: 'sword',  name: '불꽃 칼 검사', desc: '따뜻한 불꽃 칼로 적을 물리쳐요.', theme: 5,
    look: { hair: '#d8402a', hairStyle: 'spiky', outfit: '#f28c28', outfit2: '#b85a0c', weapon: 'sword', blade: '#ffb347', bladeGlow: '#ffe066', extra: 'cape', capeColor: '#c0392b' } },
  { id: 'u2', grade: 'unique', job: 'archer', name: '우주 비행사 궁수', desc: '별빛 화살을 우주 끝까지 쏘아요.', theme: 7,
    look: { hair: '#6b4426', hairStyle: 'short', hat: 'astro', hatColor: '#e8eef5', outfit: '#e8eef5', outfit2: '#4f78d8', weapon: 'bow', bowColor: '#4f78d8', bowGem: '#ffe066' } },
  { id: 'u3', grade: 'unique', job: 'mage',   name: '아기 용 마법사', desc: '단짝 아기 용과 함께 불 마법을 써요.',
    look: { hair: '#f5c542', hairStyle: 'long', hat: 'wizard', hatColor: '#e0603a', outfit: '#e0603a', outfit2: '#a33c20', weapon: 'staff', orb: '#ffd34d', extra: 'dragon' } },
  { id: 'u4', grade: 'unique', job: 'knight', name: '작은 요정 기사', desc: '반짝이는 날개로 친구들 앞을 지켜요.',
    look: { hair: '#7fd36b', hairStyle: 'bob', hat: 'helmet', hatColor: '#e9d27a', outfit: '#e9d27a', outfit2: '#b39a3e', weapon: 'shield', shieldColor: '#7fd3c9', extra: 'wings' } },
  { id: 'u5', grade: 'unique', job: 'ice',    name: '얼음 공주', desc: '눈송이 마법으로 적을 꽁꽁 얼려요.', theme: 4,
    look: { hair: '#bfe6ff', hairStyle: 'long', hat: 'tiara', hatColor: '#9fe8ff', outfit: '#8fd0f5', outfit2: '#4b9fd1', weapon: 'staff', orb: '#e8fbff', extra: 'cape', capeColor: '#cfefff' } },

  // 2026-12-11 유니크 5종 더 (모두 10)
  { id: 'u6',  grade: 'unique', job: 'chef',   name: '왕실 요리사', desc: '임금님 잔치 음식으로 모두에게 힘을 줘요.',
    look: { hair: '#6b4426', hairStyle: 'short', hat: 'chef', hatColor: '#ffffff', outfit: '#5a3aa8', outfit2: '#ffd23f', weapon: 'ladle', extra: 'cape', capeColor: '#8e5cd8' } },
  { id: 'u7',  grade: 'unique', job: 'mage',   name: '해파리 마법사', desc: '바닷속 빛 마법으로 적을 찌릿하게 해요.', theme: 2,
    look: { hair: '#bfa0ff', hairStyle: 'long', hat: 'tiara', hatColor: '#9fe8ff', outfit: '#7fd3ff', outfit2: '#4b6cd1', weapon: 'staff', orb: '#e0c8ff', extra: 'wings' } },
  { id: 'u8',  grade: 'unique', job: 'archer', name: '무늬 궁전 궁수', desc: '반복되는 무늬를 읽고 다음 적을 맞혀요.', theme: 11,
    look: { hair: '#2b2b45', hairStyle: 'twin', hat: 'feather', hatColor: '#a45ee5', outfit: '#ffd23f', outfit2: '#a45ee5', weapon: 'bow', bowColor: '#a45ee5', bowGem: '#7fe3ff' } },
  { id: 'u9',  grade: 'unique', job: 'knight', name: '사막 방패 기사', desc: '모래바람도 커다란 방패로 막아 내요.', theme: 5,
    look: { hair: '#3a2a1e', hairStyle: 'short', hat: 'helmet', hatColor: '#d9a441', plume: '#e0403a', outfit: '#f0d29a', outfit2: '#a8702a', weapon: 'bigShield', shieldColor: '#d9a441' } },
  { id: 'u10', grade: 'unique', job: 'ice',    name: '눈꽃 닌자', desc: '눈꽃처럼 조용히 다가가 적을 얼려요.', theme: 4,
    look: { hair: '#dff4ff', hairStyle: 'spiky', hat: 'ninja', hatColor: '#4b9fd1', outfit: '#e8f6ff', outfit2: '#4b9fd1', weapon: 'staff', orb: '#bdf3ff', extra: 'cape', capeColor: '#9fd8ff' } },

  // ── 레전더리 4 ──
  { id: 'l1', grade: 'legendary', job: 'sword', name: '왕관 검사', desc: '전설의 왕관을 쓴 용감한 검사예요.',
    look: { hair: '#8a5a32', hairStyle: 'spiky', hat: 'crown', hatColor: '#ffd23f', outfit: '#3fbf4f', outfit2: '#1f7f2c', weapon: 'sword', blade: '#fffbe0', bladeGlow: '#bfffb0', extra: 'cape', capeColor: '#d63a3a' } },
  { id: 'l2', grade: 'legendary', job: 'mage',  name: '별빛 대마법사', desc: '밤하늘의 별을 모아 커다란 마법을 만들어요.',
    look: { hair: '#f2f2f2', hairStyle: 'long', hat: 'wizard', hatColor: '#26306b', hatStar: true, outfit: '#26306b', outfit2: '#3fbf4f', weapon: 'staff', orb: '#fff27a', extra: 'cape', capeColor: '#3a2f8f' } },

  // 2026-12-11 레전더리 2종 더 (모두 4)
  { id: 'l3', grade: 'legendary', job: 'archer', name: '해님 궁수', desc: '햇살을 모은 황금 화살로 어둠을 걷어 내요.',
    look: { hair: '#ffcf3f', hairStyle: 'long', ears: 'elf', hat: 'leafCrown', hatColor: '#ffd23f', outfit: '#ffffff', outfit2: '#ffb02e', weapon: 'bow', bowColor: '#ffd23f', bowGem: '#ff5a7a', extra: 'wings' } },
  { id: 'l4', grade: 'legendary', job: 'knight', name: '용의 기사', desc: '단짝 용과 함께 모두를 지키는 전설의 기사예요.',
    look: { hair: '#2b2b45', hairStyle: 'spiky', hat: 'crownHelm', hatColor: '#ffd23f', plume: '#3fbf4f', outfit: '#3a6ea8', outfit2: '#ffd23f', weapon: 'bigShield', shieldColor: '#3fbf4f', extra: 'dragon' } },

  // ── 히든 7 (도전 과제·선생님 모드로 얻음. 별이 없다) ── 2026-12-15 15차: 여는 법 글을 4학년판(섬 4개, 보스 1-3·2-3·3-7, 재앙은 4-2)에 맞췄어요
  { id: 'h1', grade: 'hidden', job: 'sword', name: '번개 냠냠', desc: '번개처럼 빠르게 보스를 이긴 친구에게 와요.',
    hint: '보스 셋(1-3·2-3·3-7)을 모두 1.5배속 이상으로 이겨 봐요',
    look: { hair: '#ffe066', hairStyle: 'spiky', outfit: '#ffd23f', outfit2: '#3a2a3f', weapon: 'sword', blade: '#fff7b0', bladeGlow: '#7fe3ff', extra: 'cape', capeColor: '#3a2a3f' } },
  { id: 'h2', grade: 'hidden', job: 'chef',  name: '무지개 요리사', desc: '무지개 국자로 모두에게 힘을 나눠 줘요.', hint: '한 판에서 15문제를 연속으로 맞혀 봐요',
    look: { hair: '#ff7fae', hairStyle: 'twin', hat: 'chef', hatColor: '#ffffff', outfit: '#7fd3ff', outfit2: '#a45ee5', weapon: 'ladle', extra: 'wings' } },
  { id: 'h3', grade: 'hidden', job: 'mage',  name: '마왕의 아이', desc: '마왕 성에서 도망쳐 나온 착한 아이예요.', hint: '도전의 탑 30층에 올라 봐요 (탑은 1-3을 깨면 열려요)',
    look: { hair: '#3a2a3f', hairStyle: 'spiky', hat: 'horns', hatColor: '#e05a4a', outfit: '#3a2a3f', outfit2: '#a33c20', weapon: 'staff', orb: '#ff6b6b', extra: 'cape', capeColor: '#6b1f2a' } },
  // 2026-12-11 히든 4종 더
  { id: 'h4', grade: 'hidden', job: 'archer', name: '별똥별 궁수', desc: '재앙 속에서도 별똥별 화살로 길을 열어요.', hint: '「재앙」으로 스테이지를 깨 봐요 (재앙은 4-2를 「아주 어려움」으로 깨면 열려요)',
    look: { hair: '#f2f2f2', hairStyle: 'long', ears: 'elf', hat: 'halo', hatColor: '#ffd23f', outfit: '#2a2f6b', outfit2: '#ffd23f', weapon: 'bow', bowColor: '#ffd23f', bowGem: '#7fe3ff', extra: 'wings' } },
  { id: 'h5', grade: 'hidden', job: 'knight', name: '황금 방패 용사', desc: '전설의 친구를 끝까지 키운 친구에게 와요.', hint: '레전더리 친구를 3성으로 만들어 봐요',
    look: { hair: '#c0392b', hairStyle: 'short', hat: 'crownHelm', hatColor: '#ffd23f', plume: '#ff5a7a', outfit: '#ffd23f', outfit2: '#b8860b', weapon: 'bigShield', shieldColor: '#ffd23f', extra: 'cape', capeColor: '#5a1a9a' } },
  { id: 'h6', grade: 'hidden', job: 'ice', name: '오로라 마녀', desc: '밤하늘 오로라를 모아 적을 꽁꽁 얼려요.', hint: '모두 합쳐 문제 120개를 맞혀 봐요',
    look: { hair: '#9ff0d8', hairStyle: 'long', hat: 'wizard', hatColor: '#1f6f8b', hatStar: true, outfit: '#7fd3c9', outfit2: '#4b6cd1', weapon: 'staff', orb: '#c8fff0', extra: 'cape', capeColor: '#7a5fd8' } },
  { id: 'h7', grade: 'hidden', job: 'sword', name: '밤하늘 닌자', desc: '어려운 판만 골라 조용히 이기는 친구예요.', hint: '「아주 어려움」 이상으로 서로 다른 스테이지 5개를 깨 봐요',
    look: { hair: '#2b2b45', hairStyle: 'spiky', hat: 'ninja', hatColor: '#e0303a', outfit: '#2b2b45', outfit2: '#5a5a7a', weapon: 'sword', blade: '#c8f0ff', bladeGlow: '#a45ee5', extra: 'cape', capeColor: '#1a1a30' } }
];

G.charById = function (id) {
  for (var i = 0; i < G.CHARACTERS.length; i++) if (G.CHARACTERS[i].id === id) return G.CHARACTERS[i];
  for (var j = 0; j < G.HERO_CHARS.length; j++) if (G.HERO_CHARS[j].id === id) return G.HERO_CHARS[j];
  return null;
};
G.charsOfGrade = function (grade) { return G.CHARACTERS.filter(function (c) { return c.grade === grade; }); };
G.gradeIndex = function (key) { for (var i = 0; i < G.CONFIG.grades.length; i++) if (G.CONFIG.grades[i].key === key) return i; return -1; };
G.gradeInfo = function (key) { return G.CONFIG.grades[G.gradeIndex(key)]; };
// 10번은 도전의 탑 (스테이지 목록에는 없다). 길·적은 층마다 정한다 (G.Challenge.towerTheme)
G.TOWER_NO = 10;
G.stageByNo = function (no) {
  if (no === G.TOWER_NO) {
    var T = G.CONFIG.tower;
    return { no: G.TOWER_NO, name: T.name, unit: 0, hp: 1, path: 'loop', enemies: ['jellyBear', 'cookieSoldier'], types: ['A1', 'A3', 'A4', 'A5'], format: 'choice', ready: true, tower: true };
  }
  var L = G.CONFIG.stages;
  for (var i = 0; i < L.length; i++) if (L[i].no === no) return L[i];
  return undefined;
};
G.difficultyByKey = function (key) {
  var list = G.CONFIG.difficulties;
  for (var i = 0; i < list.length; i++) if (list[i].key === key) return list[i];
  return G.difficultyByKey(G.CONFIG.defaultDifficulty);
};
