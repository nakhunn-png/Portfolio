/* 말랑 레이스 — 기본 데이터와 작은 도우미 */
const DATA = {
  // 처음 열었을 때 보여 줄 예시 명단 (명단 편집에서 바꿔요)
  sampleNames: ['김하늘', '이서윤', '박도윤', '최지우', '정하준', '강서아', '조은우', '윤시아', '장민준',
    '임채원', '한유진', '오지호', '서다인', '신이안', '권소율', '황준서', '안예린', '송태오', '류나은', '홍건우'],

  colors: ['#FFD95E', '#FF9DB8', '#7EDDD0', '#B6A2FF', '#8CC4FF', '#FFB077', '#B6E77F', '#E3A6FF', '#FF8E8E', '#9EE6FF'],
  accs: ['none', 'sprout', 'party', 'bunny', 'cat', 'bow', 'beanie', 'glasses', 'flower', 'leaf'],
  eyes: ['dot', 'round', 'happy', 'dot', 'round'],

  cheers: ['GO!', '화이팅!', '가자~!', '♥', '최고!', '달려!', '★', '힘내!'],

  lines: {
    start: ['출발했습니다! 말랑말랑 달려요~', '모두 힘차게 출발!', '탕! 경기가 시작됐어요!'],
    lead: ['{n}{이/가} 선두로 나섭니다!', '{n}, 1등으로 치고 나가요!', '앞으로 쭉쭉! {n}{이/가} 맨 앞!'],
    boost: ['{n} 부스터 발동! 슝~', '{n}{이/가} 엄청 빨라졌어요!', '{n}, 다리에 모터 달았나요?'],
    super: ['{n}, 바람을 타고 슈웅~!', '{n}{이/가} 날아갑니다!'],
    stun: ['앗! {n} 꽈당!', '{n}{이/가} 넘어졌어요! 괜찮아요?', '{n}, 바나나 밟았나 봐요!'],
    nap: ['{n}{은/는} 잠깐 낮잠 중… 쿨쿨', '어라? {n}{이/가} 졸고 있어요!'],
    chase: ['{n}, 뒤에서 무섭게 따라와요!', '{n}{이/가} 힘을 내고 있어요!', '{n}의 추격이 시작됐어요!'],
    half: ['벌써 절반을 지났어요!', '반쯤 왔어요! 아직 몰라요~'],
    final: ['마지막 직선 주로!', '결승선이 보여요! 두근두근!'],
    photo: ['아슬아슬! 사진 판독 들어갑니다!', '거의 동시에! 느린 화면으로 봐요!'],
    win: ['{n} 당첨! 축하해요~', '{n}{이/가} 들어왔어요! 당첨!'],
    safe: ['{n} 세이프! 휴~', '{n}{은/는} 무사 통과!'],
    order: ['{n} 결승선 통과!', '{n}{이/가} 들어왔어요!'],
    endPick: ['당첨자가 모두 정해졌어요!', '두근두근 결과 발표!'],
    endLast: ['꼴찌가 정해졌어요! 축하(?)해요~'],
    endOrder: ['모두 들어왔어요! 순서 확정!'],
  },
};

function pickOne(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

// 받침에 따라 이/가, 은/는, 을/를 고르기
function josa(name, pair) {
  const [a, b] = pair.split('/');
  const ch = name.charCodeAt(name.length - 1);
  if (ch < 0xAC00 || ch > 0xD7A3) return b;
  return (ch - 0xAC00) % 28 !== 0 ? a : b;
}
function fmt(t, name) {
  return t.replace('{n}', name).replace(/\{(이\/가|은\/는|을\/를|과\/와)\}/g, (_, p) => josa(name, p));
}
function escHtml(s) {
  return String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
