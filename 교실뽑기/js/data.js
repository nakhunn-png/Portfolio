/* 냠냠 말랑 랜덤 레이스 — 기본 데이터와 작은 도우미 */
const DATA = {
  // 처음 열었을 때 보여 줄 예시 명단 (설정 > 학생 명단에서 바꿔요)
  sampleNames: ['김하늘', '이서윤', '박도윤', '최지우', '정하준', '강서아', '조은우', '윤시아', '장민준',
    '임채원', '한유진', '오지호', '서다인', '신이안', '권소율', '황준서', '안예린', '송태오', '류나은', '홍건우'],

  colors: ['#FFD95E', '#FF9DB8', '#7EDDD0', '#B6A2FF', '#8CC4FF', '#FFB077', '#B6E77F', '#E3A6FF', '#FF8E8E', '#9EE6FF'],
  accs: ['none', 'none', 'sprout', 'party', 'bow', 'beanie', 'glasses', 'flower', 'leaf', 'headphones', 'headband', 'antenna', 'star'],
  // 동물 귀 (소품과 따로 골라요)
  ears: ['bunny', 'cat', 'bear', 'dog', 'mouse', 'fox', 'hamster', 'lop', 'tuft', 'bunny', 'cat', 'bear', 'none'],
  eyes: ['dot', 'round', 'happy', 'dot', 'round'],

  cheers: ['GO!', '화이팅!', '가자~!', '♥', '최고!', '달려!', '★', '힘내!'],

  // 이벤트 효과 종류
  effects: {
    fast: { label: '빨라짐', hint: '클수록 더 빨라져요', mood: 'boost' },
    giant: { label: '거대화', hint: '클수록 더 커지고 빨라져요', mood: 'boost' },
    warp: { label: '순간이동', hint: '클수록 멀리 앞으로 가요', mood: 'win' },
    slow: { label: '느려짐', hint: '클수록 더 느려져요', mood: 'dizzy' },
    stop: { label: '멈춤', hint: '세기는 사용하지 않아요', mood: 'dizzy' },
    sleep: { label: '잠들기', hint: '세기는 사용하지 않아요', mood: 'sleep' },
    back: { label: '거꾸로 달리기', hint: '클수록 더 빨리 뒤로 가요', mood: 'dizzy' },
    jump: { label: '껑충 점프', hint: '클수록 높이 뛰고 빨라져요', mood: 'boost' },
    tiny: { label: '작아짐', hint: '클수록 더 작고 느려져요', mood: 'round' },
    spin: { label: '빙글빙글', hint: '그 자리에서 돌아요 (세기는 사용하지 않아요)', mood: 'dizzy' },
    swap: { label: '자리 바꾸기', hint: '다른 친구와 자리를 바꿔요 (세기는 사용하지 않아요)', mood: 'win' },
    mystery: { label: '무작위 효과', hint: '좋은 일일지 나쁜 일일지 아무도 몰라요', mood: 'happy' },
  },
  targets: { any: '아무나', lead: '선두권', mid: '중위권', back: '후미권' },

  defaultEvents: [
    { id: 'boost', on: true, icon: '🚀', name: '부스터', weight: 6, dur: 1.5, power: 2, target: 'any', effect: 'fast', cutin: false,
      lines: ['{name} 부스터 발동! 슝~', '{name}{이/가} 엄청 빨라졌어요!'] },
    { id: 'trip', on: true, icon: '💫', name: '꽈당', weight: 5, dur: 1.1, power: 1, target: 'any', effect: 'stop', cutin: false,
      lines: ['앗! {name} 꽈당!', '{name}{이/가} 넘어졌어요! 괜찮아요?'] },
    { id: 'nap', on: true, icon: '💤', name: '낮잠', weight: 3, dur: 1.9, power: 1, target: 'lead', effect: 'sleep', cutin: false,
      lines: ['{name}{은/는} 잠깐 낮잠 중… 쿨쿨', '어라? {name}{이/가} 졸고 있어요!'] },
    { id: 'lace', on: true, icon: '👟', name: '신발끈 풀림', weight: 5, dur: 1.6, power: 1, target: 'any', effect: 'stop', cutin: false,
      lines: ['{name}, 신발끈이 풀렸어요!', '{name}{이/가} 신발끈을 묶고 있어요~'] },
    { id: 'candy', on: true, icon: '🍬', name: '거대화 사탕', weight: 3, dur: 2.8, power: 2, target: 'any', effect: 'giant', cutin: true,
      lines: ['{name}{이/가} 사탕을 먹고 커졌어요!', '우와! 거대 {name} 등장!'] },
    { id: 'dizzy', on: true, icon: '😵', name: '어질어질 역주행', weight: 3, dur: 1.4, power: 2, target: 'any', effect: 'back', cutin: false,
      lines: ['{name}, 어지러워서 거꾸로 달려요!', '{name}! 그쪽 아니에요~'] },
    { id: 'cheer', on: true, icon: '📣', name: '응원 파워', weight: 4, dur: 2, power: 2, target: 'back', effect: 'fast', cutin: false,
      lines: ['친구들 응원을 받고 {name} 힘이 솟아요!', '{name} 응원 파워 충전!'] },
    { id: 'banana', on: true, icon: '🍌', name: '바나나 껍질', weight: 3, dur: 1.6, power: 3, target: 'lead', effect: 'slow', cutin: false,
      lines: ['{name}, 바나나 껍질을 밟았어요!', '미끌~ {name}{이/가} 휘청휘청!'] },
    { id: 'wind', on: true, icon: '🌪️', name: '바람 타기', weight: 2, dur: 1.1, power: 4, target: 'any', effect: 'fast', cutin: true,
      lines: ['{name}, 바람을 타고 슈웅~!', '{name}{이/가} 날아갑니다!'] },
    { id: 'warp', on: true, icon: '✨', name: '순간이동', weight: 1, dur: .7, power: 2, target: 'back', effect: 'warp', cutin: true,
      lines: ['뿅! {name}{이/가} 순간이동했어요!', '{name}, 어떻게 거기 있어요?!'] },
    { id: 'mush', on: true, icon: '🍄', name: '버섯 점프', weight: 4, dur: 1.3, power: 2, target: 'any', effect: 'jump', cutin: false,
      lines: ['{name}, 버섯을 밟고 껑충!', '띠용~ {name}{이/가} 하늘을 날아요!'] },
    { id: 'spring', on: true, icon: '🦘', name: '스프링 신발', weight: 2, dur: 1.1, power: 3, target: 'any', effect: 'jump', cutin: true,
      lines: ['{name}, 스프링 신발로 뿅뿅!', '{name}{이/가} 캥거루처럼 뛰어요!'] },
    { id: 'balloon', on: true, icon: '🎈', name: '풍선 둥실', weight: 2, dur: 2, power: 1, target: 'back', effect: 'jump', cutin: false,
      lines: ['{name}{이/가} 풍선을 잡고 둥실~', '둥실둥실 {name} 날아올라요!'] },
    { id: 'bee', on: true, icon: '🐝', name: '벌 떼 출현', weight: 3, dur: 1.4, power: 3, target: 'any', effect: 'fast', cutin: false,
      lines: ['{name}, 벌을 피해 전력 질주!', '으악! {name} 뒤에 벌 떼가!'] },
    { id: 'puppy', on: true, icon: '🐶', name: '강아지 친구', weight: 3, dur: 1.8, power: 2, target: 'mid', effect: 'fast', cutin: false,
      lines: ['강아지가 {name}{과/와} 같이 달려요!', '멍멍! {name} 힘내라 멍!'] },
    { id: 'star', on: true, icon: '⭐', name: '슈퍼스타', weight: 1, dur: 2.2, power: 3, target: 'back', effect: 'giant', cutin: true,
      lines: ['{name}, 슈퍼스타 변신!', '반짝반짝 {name}{이/가} 무적이에요!'] },
    { id: 'potion', on: true, icon: '🧪', name: '작아지는 물약', weight: 3, dur: 2.4, power: 2, target: 'lead', effect: 'tiny', cutin: false,
      lines: ['{name}{이/가} 물약을 마시고 쪼그매졌어요!', '어디 갔지? {name}{이/가} 작아졌어요!'] },
    { id: 'turtle', on: true, icon: '🐢', name: '거북이 모드', weight: 3, dur: 2, power: 2, target: 'lead', effect: 'slow', cutin: false,
      lines: ['{name}, 거북이 모드 발동… 엉금엉금', '{name}{이/가} 느릿느릿 걸어요~'] },
    { id: 'rain', on: true, icon: '☔', name: '소나기', weight: 2, dur: 2.2, power: 1, target: 'lead', effect: 'slow', cutin: false,
      lines: ['{name} 머리 위에만 소나기가!', '{name}, 우산 쓰느라 느려졌어요!'] },
    { id: 'spin', on: true, icon: '🌀', name: '회오리 빙글빙글', weight: 3, dur: 1.3, power: 1, target: 'any', effect: 'spin', cutin: false,
      lines: ['{name}{이/가} 회오리에 빙글빙글~', '{name}, 눈이 핑핑 돌아요!'] },
    { id: 'icecream', on: true, icon: '🍦', name: '아이스크림 냠냠', weight: 3, dur: 1.5, power: 1, target: 'any', effect: 'stop', cutin: false,
      lines: ['{name}, 아이스크림 먹느라 멈췄어요!', '냠냠~ {name}{은/는} 간식 시간!'] },
    { id: 'butterfly', on: true, icon: '🦋', name: '나비 구경', weight: 3, dur: 1.6, power: 1, target: 'any', effect: 'stop', cutin: false,
      lines: ['{name}{이/가} 나비를 보고 멈췄어요~', '{name}, 경기 중이에요! 나비는 나중에!'] },
    { id: 'swap', on: true, icon: '🔄', name: '자리 바꾸기', weight: 2, dur: .8, power: 1, target: 'any', effect: 'swap', cutin: true,
      lines: ['뿅! {name}{이/가} 친구와 자리를 바꿨어요!', '이게 무슨 일이죠? {name} 자리 바꾸기!'] },
    { id: 'gift', on: true, icon: '🎁', name: '선물 상자', weight: 3, dur: 1.6, power: 2, target: 'any', effect: 'mystery', cutin: true,
      lines: ['{name}, 선물 상자를 열었어요! 과연?', '두근두근 {name}의 선물 상자!'] },
  ],

  // 중계 대사 ({name} 자리에 이름이 들어가요)
  lineLabels: [
    ['start', '출발할 때'],
    ['lead', '선두가 바뀔 때 ({name})'],
    ['half', '절반 지점 ({name} = 현재 1위)'],
    ['final', '마지막 스퍼트'],
    ['chase', '뒤에서 따라올 때 ({name})'],
    ['comeback', '막판 대역전 ({name})'],
    ['miracleCharge', '꼴찌의 기적: 힘 모을 때 ({name})'],
    ['miracle', '꼴찌의 기적: 출발할 때 ({name})'],
    ['miracleTop', '꼴찌의 기적: 앞으로 올라섰을 때 ({name})'],
    ['trip', '결승 직전 사건 ({name})'],
    ['photo', '사진 판독 시작'],
    ['first', '1등 골인 ({name})'],
    ['win', '뽑기 당첨자 골인 ({name})'],
    ['safe', '꼴찌 뽑기에서 통과 ({name})'],
    ['endPick', '뽑기 완료 순간'],
    ['endLast', '꼴찌가 정해진 순간'],
    ['endOrder', '순서가 다 정해진 순간'],
    ['chatter', '선수 혼잣말 (말풍선)'],
  ],
  lines: {
    start: ['출발했습니다! 과연 오늘의 주인공은 누구일까요?', '힘찬 출발! 모두 열심히 달려갑니다!'],
    lead: ['{name} 선수 선두로 치고 나갑니다!', '선두가 바뀌었어요! 이번엔 {name} 선수!', '{name} 선수가 맨 앞으로 나섰어요!'],
    half: ['벌써 절반! 현재 1위는 {name} 선수!', '반쯤 왔어요! 아직 아무도 몰라요!'],
    final: ['마지막 스퍼트! 결승선이 코앞입니다!', '이제부터가 진짜! 마지막 힘을 짜냅니다!'],
    chase: ['{name}, 뒤에서 무섭게 따라와요!', '{name}{이/가} 힘을 내고 있어요!'],
    comeback: ['대역전! {name} 선수가 무섭게 치고 올라옵니다!', '{name}, 막판 스퍼트! 이대로 뒤집나요?!'],
    miracleCharge: ['어? 맨 뒤의 {name}, 눈빛이 달라졌어요…!', '잠깐만요! {name}에게서 빛이 나요!', '{name}{이/가} 무언가를 준비하고 있어요…!'],
    miracleTop: ['대역전!! 꼴찌였던 {name}{이/가} 맨 앞으로!', '말도 안 돼요! {name}{이/가} 다 제쳤어요!', '이것이 바로 꼴찌의 기적! {name}!'],
    miracle: ['믿을 수 없어요! 꼴찌 {name}, 로켓처럼 튀어 나갑니다!', '{name}의 기적! 맨 뒤에서 순식간에 앞으로!', '이게 무슨 일이죠? {name}{이/가} 날아갑니다!'],
    trip: ['아앗! {name}, 결승 직전에 꽈당!', '{name}! 다 와서 넘어졌어요!'],
    photo: ['간발의 차이! 사진 판독에 들어갑니다!', '누가 먼저일까요?! 판독 중입니다!'],
    first: ['{name} 선수 1등으로 골인~!!', '1등은 바로 {name} 선수입니다!'],
    win: ['{name} 당첨! 축하해요~', '{name}{이/가} 들어왔어요! 당첨!'],
    safe: ['{name} 세이프! 휴~', '{name}{은/는} 무사 통과!'],
    endPick: ['두구두구… 오늘의 주인공이 정해졌습니다!', '결정! 축하합니다~!'],
    endLast: ['꼴찌가 정해졌어요! 축하(?)해요~'],
    endOrder: ['모두 들어왔어요! 순서 확정!'],
    chatter: ['가자!', '헥헥…', '나 먼저 간다~', '배고파…', '으쌰으쌰!', '조금만 더!', '다리 아파~', '우다다다!', '1등 할 거야!'],
  },
};

function pickOne(arr) { return arr && arr.length ? arr[Math.floor(Math.random() * arr.length)] : ''; }
function clone(o) { return JSON.parse(JSON.stringify(o)); }

// 받침에 따라 이/가, 은/는, 을/를 고르기
function josa(name, pair) {
  const [a, b] = pair.split('/');
  const ch = name.charCodeAt(name.length - 1);
  if (ch < 0xAC00 || ch > 0xD7A3) return b;
  return (ch - 0xAC00) % 28 !== 0 ? a : b;
}
function fmt(t, name = '') {
  return String(t)
    .replace(/\{name\}/g, name).replace(/\{n\}/g, name)
    .replace(/\{(이\/가|은\/는|을\/를|과\/와)\}/g, (_, p) => josa(name || '가', p));
}
function escHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
