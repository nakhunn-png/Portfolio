/* 캐릭터 도트 그림 (임시 그림) — 1편 nyam-defense 에서 가져와 2편 모자·무기를 더했다
 * config.js 의 look 값을 재료로 32×32 칸 캐릭터를 만든다. 4학년판(2026-12-14)은 머리를 줄이고 몸을 늘린 2.8등신에 눈썹을 넣었다.
 * 실제 그림이 준비되면 assets/캐릭터/<번호>.png 로 넣으면 자동으로 바뀐다.
 */
var G = globalThis.G || (globalThis.G = {});

G.CharArt = (function () {
  var P = G.Pixel, sh = P.shade;
  var EYE = '#2a1f2e', WHITE = '#ffffff', BLUSH = '#ff9fb0', MOUTH = '#b8475a';
  var GOLD = '#ffd23f', GOLD2 = '#d9a21b', METAL = '#dfe6ee';

  // 2026-12-14 4학년판: 머리를 줄이고 몸을 늘린 2.8등신, 눈썹과 또렷한 눈, 볼터치 없음, 옷 음영·어깨 장식.
  // 모자·동물 귀는 1편 좌표 그대로 그리되 머리 크기에 맞게 줄여서(T) 얹는다.
  var HEAD_S = 0.74, OLD_CX = 16, OLD_CY = 12, NEW_CY = 9.5;
  function shrink(g) {
    var T = Object.create(g);
    T.px = function (x, y, c) { g.px(Math.floor(16 + (Math.round(x) + 0.5 - OLD_CX) * HEAD_S), Math.floor(NEW_CY + (Math.round(y) + 0.5 - OLD_CY) * HEAD_S), c); };
    return T;
  }
  function make(ch) {
    var L = ch.look, g0 = new P.Grid(32, 32), g = g0;
    var skin = L.skin || '#ffd9b8', hair = L.hair, out = L.outfit, out2 = L.outfit2 || sh(out, -0.3);
    var grade = ch.grade, high = grade === 'unique' || grade === 'legendary' || grade === 'hidden';
    var BROW = sh(hair, -0.45), BOOT = '#4a3328', LEG = sh(out2, -0.25);

    // ── 뒤쪽 (날개, 망토, 긴 머리) ──
    if (L.extra === 'wings') {
      var wc = grade === 'legendary' ? '#d9ffd0' : '#d6fbff';
      g.ellipse(7, 16, 4, 5.4, wc); g.ellipse(25, 16, 4, 5.4, wc);
      g.ellipse(8, 22, 3, 3, sh(wc, -0.08)); g.ellipse(24, 22, 3, 3, sh(wc, -0.08));
      g.vline(7, 13, 19, sh(wc, -0.12)); g.vline(25, 13, 19, sh(wc, -0.12));
    }
    if (L.extra === 'cape') {
      var cp = L.capeColor;
      g.rect(11, 15, 10, 10, cp); g.rect(10, 22, 12, 6, cp); g.hline(9, 22, 27, sh(cp, -0.2));
      g.vline(10, 22, 27, sh(cp, -0.2)); g.vline(21, 22, 27, sh(cp, -0.2));
    }
    if (L.hairStyle === 'long') { g.rect(10, 8, 2, 10, hair); g.rect(20, 8, 2, 10, hair); g.px(10, 18, sh(hair, -0.2)); g.px(21, 18, sh(hair, -0.2)); }
    if (L.hairStyle === 'twin') { g.ellipse(8.5, 12.5, 2.2, 4.2, hair); g.ellipse(23.5, 12.5, 2.2, 4.2, hair); g.px(9, 8, '#ff6f91'); g.px(22, 8, '#ff6f91'); }

    // ── 몸 (길어진 몸통과 다리) ──
    g.rect(15, 14, 2, 1, sh(skin, -0.15));                // 목
    g.rect(12, 15, 8, 8, out);                            // 윗옷
    g.vline(12, 16, 22, sh(out, -0.2)); g.vline(19, 16, 22, sh(out, -0.2));   // 옆 그림자
    g.vline(16, 16, 20, out2);                            // 앞 여밈
    g.px(14, 15, out2); g.px(15, 16, out2); g.px(17, 15, out2); g.px(16, 16, out2);   // 깃
    g.hline(12, 19, 21, out2);                            // 허리띠
    g.px(15, 21, high ? GOLD : sh(out2, 0.35)); g.px(16, 21, high ? GOLD2 : sh(out2, 0.35));
    // 어깨 장식
    if (grade === 'epic') { g.px(12, 15, sh(out, 0.35)); g.px(19, 15, sh(out, 0.35)); g.px(14, 18, '#e6c3ff'); }
    if (high) { g.rect(10, 15, 3, 2, grade === 'unique' ? METAL : GOLD); g.rect(19, 15, 3, 2, grade === 'unique' ? METAL : GOLD); g.px(10, 15, WHITE); g.px(19, 15, WHITE); }
    if (grade === 'legendary') { g.px(16, 18, GOLD); g.px(15, 18, '#bfffb0'); g.px(17, 18, '#bfffb0'); g.px(16, 17, '#bfffb0'); g.px(16, 19, '#bfffb0'); }
    // 팔과 손
    g.rect(10, 16, 2, 5, out); g.rect(20, 16, 2, 5, out);
    g.hline(10, 11, 20, out2); g.hline(20, 21, 20, out2);
    g.rect(10, 21, 2, 1, skin); g.rect(20, 21, 2, 1, skin);
    // 바지와 다리, 장화
    g.rect(13, 22, 6, 2, LEG);
    g.rect(13, 24, 2, 4, LEG); g.rect(17, 24, 2, 4, LEG); g.px(14, 24, sh(LEG, 0.2)); g.px(18, 24, sh(LEG, 0.2));
    g.rect(12, 28, 3, 2, BOOT); g.rect(17, 28, 3, 2, BOOT); g.px(13, 28, '#6b4a3a'); g.px(18, 28, '#6b4a3a');

    // ── 머리 ──
    var T = shrink(g0);
    g = T;
    if (L.ears === 'bunny') {
      g.ellipse(12, 3.5, 1.8, 4.5, L.earColor); g.ellipse(20, 3.5, 1.8, 4.5, L.earColor);
      g.vline(12, 1, 5, '#ffb7c8'); g.vline(20, 1, 5, '#ffb7c8');
    }
    if (L.ears === 'dog') { g.ellipse(8, 11, 2, 4, L.earColor); g.ellipse(24, 11, 2, 4, L.earColor); }
    if (L.ears === 'bear') { g.ellipse(9, 6, 2.6, 2.6, L.earColor); g.ellipse(23, 6, 2.6, 2.6, L.earColor); g.px(9, 6, '#ffb7c8'); g.px(23, 6, '#ffb7c8'); }
    if (L.ears === 'fox') { g.line(8, 7, 9, 1, L.earColor); g.line(9, 7, 10, 2, L.earColor); g.line(10, 7, 11, 3, L.earColor); g.px(9, 2, '#ffffff');
      g.line(24, 7, 23, 1, L.earColor); g.line(23, 7, 22, 2, L.earColor); g.line(22, 7, 21, 3, L.earColor); g.px(23, 2, '#ffffff'); }
    g = g0;
    if (L.ears === 'elf') { g.line(11, 9, 8, 7, skin); g.line(11, 10, 9, 8, skin); g.line(21, 9, 24, 7, skin); g.line(21, 10, 23, 8, skin); }

    g.ellipse(16, 9.6, 5.4, 5.2, skin);                   // 얼굴 (11~21열, 5~14줄)
    g.px(11, 12, sh(skin, -0.12)); g.px(21, 12, sh(skin, -0.12));   // 턱선
    for (var y = 3; y <= 7; y++) for (var x = 10; x <= 22; x++) {   // 머리카락 윗부분
      var dx = (x + 0.5 - 16) / 5.9, dy = (y + 0.5 - 9.4) / 5.8;
      if (dx * dx + dy * dy <= 1) g.px(x, y, hair);
    }
    g.hline(11, 21, 7, hair); g.px(12, 8, hair); g.px(13, 8, hair); g.px(18, 8, hair); g.px(20, 8, hair); g.px(21, 8, hair);   // 앞머리
    g.rect(10, 6, 2, 4, hair); g.rect(21, 6, 2, 4, hair);   // 옆머리
    if (L.hairStyle === 'bob' || L.hairStyle === 'long' || L.hairStyle === 'twin') { g.rect(10, 6, 2, 8, hair); g.rect(21, 6, 2, 8, hair); }
    if (L.hairStyle === 'spiky') { g.px(11, 3, hair); g.px(10, 4, hair); g.px(13, 2, hair); g.px(14, 2, hair); g.px(16, 1, hair); g.px(17, 2, hair); g.px(19, 2, hair); g.px(21, 3, hair); g.px(22, 4, hair); }
    g.px(13, 4, sh(hair, 0.35)); g.px(14, 4, sh(hair, 0.35)); g.px(12, 5, sh(hair, 0.35));   // 머리카락 반짝임

    // 얼굴: 눈썹, 또렷한 눈, 작은 입
    g.hline(12, 14, 9, BROW); g.hline(17, 19, 9, BROW);
    g.rect(13, 10, 2, 2, EYE); g.rect(17, 10, 2, 2, EYE);
    g.px(13, 10, WHITE); g.px(17, 10, WHITE);
    g.px(16, 12, sh(skin, -0.18));                         // 코
    g.px(15, 13, '#9a3d4c'); g.px(16, 13, '#9a3d4c');      // 입

    if (L.ears === 'cat') {
      g = T;
      g.line(9, 3, 9, 7, L.earColor); g.line(10, 4, 11, 6, L.earColor); g.px(10, 5, L.earColor); g.px(10, 6, '#ffb7c8');
      g.line(22, 3, 22, 7, L.earColor); g.line(21, 4, 20, 6, L.earColor); g.px(21, 5, L.earColor); g.px(21, 6, '#ffb7c8');
      g = g0;
    }

    // ── 모자 (머리 크기에 맞게 줄여서) ──
    var hc = L.hatColor;
    g = T;
    switch (L.hat) {
      case 'hood':
        for (y = 4; y <= 10; y++) for (x = 7; x <= 24; x++) { var a = (x + 0.5 - 16) / 7.8, b = (y + 0.5 - 12) / 7.4; if (a * a + b * b <= 1) g.px(x, y, hc); }
        g.rect(8, 10, 2, 7, hc); g.rect(22, 10, 2, 7, hc); g.line(24, 7, 27, 10, hc); g.px(27, 11, hc);
        g.px(12, 6, sh(hc, 0.3)); g.px(13, 5, sh(hc, 0.3));
        break;
      case 'wizard':
        g.hline(6, 25, 9, hc); g.hline(7, 24, 8, hc);
        g.rect(11, 5, 10, 3, hc); g.rect(12, 3, 8, 2, hc); g.rect(14, 1, 5, 2, hc); g.px(19, 0, hc); g.px(20, 0, hc); g.px(21, 1, hc);
        g.hline(11, 20, 7, sh(hc, -0.25));
        g.px(13, 5, sh(hc, 0.3));
        if (L.hatStar) { g.px(16, 4, GOLD); g.px(15, 5, GOLD); g.px(17, 5, GOLD); g.px(16, 5, '#fff7b0'); g.px(16, 6, GOLD); }
        break;
      case 'helmet':
      case 'crownHelm':
        for (y = 3; y <= 10; y++) for (x = 7; x <= 24; x++) { var c1 = (x + 0.5 - 16) / 7.8, d1 = (y + 0.5 - 12) / 7.8; if (c1 * c1 + d1 * d1 <= 1) g.px(x, y, L.hat === 'crownHelm' ? METAL : hc); }
        var hm = L.hat === 'crownHelm' ? METAL : hc;
        g.rect(8, 10, 2, 6, hm); g.rect(22, 10, 2, 6, hm); g.hline(9, 22, 10, sh(hm, -0.2));
        g.px(11, 5, WHITE); g.px(12, 5, WHITE); g.px(10, 6, WHITE);
        if (L.plume) { g.rect(15, 0, 3, 3, L.plume); g.px(18, 1, L.plume); g.px(14, 1, sh(L.plume, 0.3)); }
        if (L.hat === 'crownHelm') {
          g.rect(11, 2, 10, 2, GOLD); g.px(11, 1, GOLD); g.px(14, 0, GOLD); g.px(14, 1, GOLD); g.px(17, 0, GOLD); g.px(17, 1, GOLD); g.px(20, 1, GOLD);
          g.px(13, 2, '#3fbf4f'); g.px(16, 2, '#ff5a7a'); g.px(19, 2, '#3fbf4f');
        }
        break;
      case 'pot':
        g.rect(9, 4, 14, 6, hc); g.hline(8, 23, 9, sh(hc, -0.2)); g.rect(6, 6, 3, 2, hc); g.rect(23, 6, 3, 2, hc);
        g.hline(10, 21, 4, sh(hc, 0.3)); g.px(15, 3, '#555b61'); g.px(16, 3, '#555b61');
        break;
      case 'crown':
        g.rect(11, 3, 10, 3, GOLD); g.px(11, 2, GOLD); g.px(11, 1, GOLD); g.px(14, 1, GOLD); g.px(14, 2, GOLD); g.px(15, 0, GOLD);
        g.px(17, 1, GOLD); g.px(17, 2, GOLD); g.px(16, 0, GOLD); g.px(20, 1, GOLD); g.px(20, 2, GOLD);
        g.hline(11, 20, 5, GOLD2); g.px(13, 4, '#ff5a7a'); g.px(16, 4, '#3fbf4f'); g.px(18, 4, '#5ab0ff');
        break;
      case 'flower':
        g.ellipse(21, 5, 2.4, 2.4, hc); g.px(21, 5, '#fff17a'); g.px(20, 5, '#fff17a'); g.px(23, 7, '#6cc04a'); g.px(24, 7, '#6cc04a');
        break;
      case 'feather':
        g.rect(10, 5, 12, 3, '#3d9a8b'); g.hline(9, 22, 8, '#276b60');
        g.line(21, 6, 26, 0, hc); g.line(22, 6, 27, 1, hc); g.px(25, 2, '#ffe066');
        break;
      case 'tiara':
        g.hline(12, 19, 6, hc); g.px(15, 5, hc); g.px(16, 5, hc); g.px(16, 4, '#ffffff'); g.px(13, 5, hc); g.px(18, 5, hc);
        break;
      // ── 2편에서 새로 더한 모자 ──
      case 'chef':
        g.rect(10, 6, 12, 4, hc); g.ellipse(12, 4, 3, 3, hc); g.ellipse(16, 3, 3.4, 3, hc); g.ellipse(20, 4, 3, 3, hc);
        g.hline(10, 21, 9, sh(hc, -0.12)); g.px(13, 3, sh(hc, -0.08));
        break;
      case 'beanie':
        for (y = 4; y <= 9; y++) for (x = 8; x <= 23; x++) { var bb = (x + 0.5 - 16) / 7.8, bc2 = (y + 0.5 - 10) / 6.2; if (bb * bb + bc2 * bc2 <= 1) g.px(x, y, hc); }
        g.hline(8, 23, 9, sh(hc, -0.25)); g.ellipse(16, 3, 2, 1.6, sh(hc, 0.35));
        break;
      case 'bucket':
        g.rect(11, 3, 10, 5, hc); g.hline(9, 22, 8, sh(hc, -0.25)); g.hline(11, 20, 3, sh(hc, 0.25));
        break;
      case 'shark':
        for (y = 3; y <= 10; y++) for (x = 7; x <= 24; x++) { var s1 = (x + 0.5 - 16) / 7.8, s2 = (y + 0.5 - 12) / 7.6; if (s1 * s1 + s2 * s2 <= 1) g.px(x, y, hc); }
        g.line(15, 3, 18, 0, hc); g.line(16, 3, 19, 0, hc); g.vline(19, 0, 3, hc);
        for (x = 9; x <= 22; x += 2) g.px(x, 9, '#ffffff');
        g.px(9, 7, EYE); g.px(22, 7, EYE);
        break;
      case 'penguin':
        for (y = 3; y <= 10; y++) for (x = 7; x <= 24; x++) { var p1 = (x + 0.5 - 16) / 7.8, p2 = (y + 0.5 - 12) / 7.6; if (p1 * p1 + p2 * p2 <= 1) g.px(x, y, hc); }
        g.rect(8, 10, 2, 6, hc); g.rect(22, 10, 2, 6, hc);
        g.rect(14, 5, 4, 2, '#ffb02e'); g.px(13, 4, '#ffffff'); g.px(18, 4, '#ffffff');
        break;
      case 'astro':
        for (y = 3; y <= 19; y++) for (x = 6; x <= 25; x++) { var a1 = (x + 0.5 - 16) / 9.6, a2 = (y + 0.5 - 12) / 8.6; var r = a1 * a1 + a2 * a2; if (r <= 1 && r > 0.72) g.px(x, y, hc); }
        g.px(9, 7, '#ffffff'); g.px(10, 6, '#ffffff'); g.rect(15, 2, 2, 2, '#ff5a7a');
        break;
      case 'band':
        g.hline(8, 23, 8, hc); g.hline(8, 23, 9, hc); g.px(24, 9, hc); g.px(25, 10, hc); g.px(25, 11, hc); g.px(15, 8, '#ffffff'); g.px(16, 8, '#ffffff');
        break;
      case 'horns':
        g.line(10, 6, 7, 1, hc); g.line(11, 6, 8, 1, hc); g.line(21, 6, 24, 1, hc); g.line(20, 6, 23, 1, hc);
        g.px(7, 0, sh(hc, 0.3)); g.px(24, 0, sh(hc, 0.3));
        break;
      // ── 2026-12-11 히든 4종에 쓰는 모자 ──
      case 'halo':   // 머리 위 금빛 고리
        g.hline(12, 19, 0, hc); g.hline(12, 19, 2, sh(hc, -0.2)); g.px(11, 1, hc); g.px(20, 1, hc); g.px(14, 0, '#fff7b0');
        break;
      case 'ninja':  // 머리띠(뒤로 휘날리는 끈)와 얼굴 가리개
        g.hline(8, 23, 8, hc); g.hline(8, 23, 9, sh(hc, -0.2)); g.px(15, 8, '#dfe6ee'); g.px(16, 8, '#dfe6ee');
        g.line(24, 9, 28, 12, hc); g.line(24, 10, 27, 14, sh(hc, -0.2));
        g.rect(11, 15, 10, 3, '#2b2b45'); g.hline(12, 19, 15, '#3a3a5a');
        break;
      // ── 2026-12-11 새 친구들(노말·에픽·유니크·레전더리 2배)에 쓰는 모자 ──
      case 'cap':    // 앞챙 모자
        for (y = 4; y <= 9; y++) for (x = 8; x <= 23; x++) { var q1 = (x + 0.5 - 16) / 7.8, q2 = (y + 0.5 - 10) / 6; if (q1 * q1 + q2 * q2 <= 1) g.px(x, y, hc); }
        g.hline(6, 17, 9, sh(hc, -0.25)); g.hline(5, 12, 10, sh(hc, -0.25)); g.px(16, 4, sh(hc, 0.35));
        break;
      case 'ribbon': // 큰 리본
        g.ellipse(19, 5, 2.6, 2, hc); g.ellipse(24, 5, 2.6, 2, hc); g.rect(21, 4, 2, 3, sh(hc, -0.25)); g.px(19, 5, sh(hc, 0.35)); g.px(24, 5, sh(hc, 0.35));
        break;
      case 'pirate': // 해적 모자와 해골 표시
        g.rect(9, 5, 14, 4, hc); g.hline(7, 24, 9, hc); g.rect(11, 3, 10, 2, hc); g.px(8, 8, hc); g.px(23, 8, hc);
        g.rect(15, 5, 2, 2, '#ffffff'); g.px(15, 7, '#ffffff'); g.px(16, 7, '#ffffff'); g.hline(9, 22, 9, '#ffd23f');
        break;
      case 'frog':   // 개구리 모자 (눈 두 개)
        for (y = 4; y <= 10; y++) for (x = 7; x <= 24; x++) { var f1 = (x + 0.5 - 16) / 7.8, f2 = (y + 0.5 - 11) / 6.8; if (f1 * f1 + f2 * f2 <= 1) g.px(x, y, hc); }
        g.ellipse(11, 3, 2.4, 2.2, hc); g.ellipse(21, 3, 2.4, 2.2, hc);
        g.rect(10, 2, 2, 2, '#ffffff'); g.px(11, 3, EYE); g.rect(20, 2, 2, 2, '#ffffff'); g.px(21, 3, EYE);
        g.rect(8, 10, 2, 5, hc); g.rect(22, 10, 2, 5, hc);
        break;
      case 'santa':  // 빨간 털모자
        g.rect(10, 4, 12, 5, hc); g.rect(12, 2, 8, 2, hc); g.line(19, 2, 25, 5, hc); g.line(19, 3, 25, 6, hc);
        g.hline(8, 23, 9, '#ffffff'); g.hline(8, 23, 8, '#ffffff'); g.ellipse(26, 6, 1.6, 1.6, '#ffffff');
        break;
      case 'cowboy': // 넓은 챙 모자
        g.rect(11, 3, 10, 5, hc); g.px(15, 3, sh(hc, -0.2)); g.px(16, 3, sh(hc, -0.2));
        g.hline(5, 26, 8, hc); g.hline(6, 25, 9, sh(hc, -0.25)); g.hline(11, 20, 7, '#e0603a');
        break;
      case 'mushroom': // 버섯 모자
        for (y = 1; y <= 9; y++) for (x = 5; x <= 26; x++) { var m1 = (x + 0.5 - 16) / 10.4, m2 = (y + 0.5 - 9) / 8; if (m1 * m1 + m2 * m2 <= 1 && y <= 9) g.px(x, y, hc); }
        g.ellipse(11, 5, 1.6, 1.4, '#ffffff'); g.ellipse(18, 3, 1.8, 1.4, '#ffffff'); g.ellipse(23, 6, 1.4, 1.2, '#ffffff');
        break;
      case 'leafCrown':
        for (var i = 0; i < 6; i++) { g.px(10 + i * 2, 5 - (i % 2), hc); g.px(11 + i * 2, 5, sh(hc, 0.3)); }
        g.px(16, 3, GOLD); g.px(16, 4, GOLD);
        break;
    }
    g = g0;

    // ── 무기 ──
    if (L.weapon === 'sword') {
      var bl = L.blade || METAL;
      if (L.bladeGlow) { g.vline(23, 7, 19, L.bladeGlow); g.vline(26, 7, 19, L.bladeGlow); g.px(24, 5, L.bladeGlow); }
      g.vline(24, 7, 19, bl); g.vline(25, 7, 19, sh(bl, -0.15)); g.px(24, 6, bl);
      g.hline(22, 27, 20, ch.grade === 'normal' ? '#a0794a' : GOLD);
      g.rect(24, 21, 2, 2, '#7a4a2a');
    } else if (L.weapon === 'bow') {
      var bc = L.bowColor || '#a0693a';
      g.line(23, 10, 26, 13, bc); g.line(26, 13, 26, 19, bc); g.line(26, 19, 23, 22, bc); g.px(27, 15, bc); g.px(27, 16, bc); g.px(27, 17, bc);
      g.vline(23, 11, 21, '#f3efe6');
      g.hline(19, 28, 16, '#8a5a32'); g.px(29, 16, '#cfd6de'); g.px(28, 15, '#cfd6de'); g.px(28, 17, '#cfd6de');
      if (L.bowGem) { g.px(27, 16, L.bowGem); }
    } else if (L.weapon === 'staff') {
      g.vline(24, 7, 26, '#8a5a32'); g.vline(25, 9, 26, '#6b4426');
      g.ellipse(24.5, 5, 2.6, 2.6, L.orb || '#7fe3ff'); g.px(24, 4, WHITE);
      if (ch.grade !== 'normal') { g.px(22, 5, sh(L.orb, -0.2)); g.px(27, 5, sh(L.orb, -0.2)); }
    } else if (L.weapon === 'shield') {
      // 오른손에 작은 칼
      g.vline(24, 12, 19, METAL); g.vline(25, 12, 19, sh(METAL, -0.15)); g.hline(23, 26, 20, '#a0794a'); g.rect(24, 21, 2, 1, '#7a4a2a');
      // 왼손에 방패
      var sc = L.shieldColor;
      g.rect(5, 16, 7, 7, sc); g.rect(6, 23, 5, 1, sc); g.rect(7, 24, 3, 1, sc);
      g.hline(5, 11, 16, sh(sc, 0.35)); g.vline(5, 16, 22, sh(sc, 0.35));
      if (L.shieldStar) { g.px(8, 18, GOLD); g.rect(7, 19, 3, 1, GOLD); g.px(8, 20, GOLD); g.px(7, 21, GOLD); g.px(9, 21, GOLD); }
      else { g.vline(8, 17, 23, sh(sc, -0.25)); }
    } else if (L.weapon === 'pompom') {
      // 양손에 응원 술
      [[6, 19], [26, 19]].forEach(function (c, k) {
        g.ellipse(c[0], c[1], 3.6, 3.4, k ? '#ffd23f' : '#ff5a7a');
        g.px(c[0] - 2, c[1] - 2, '#ffffff'); g.px(c[0] + 1, c[1] + 2, k ? '#e8a21b' : '#c0392b');
      });
    } else if (L.weapon === 'bigShield') {
      var bs = L.shieldColor;
      g.rect(3, 13, 10, 12, bs); g.rect(4, 25, 8, 1, bs); g.rect(6, 26, 4, 1, bs);
      g.hline(3, 12, 13, sh(bs, 0.4)); g.vline(3, 13, 24, sh(bs, 0.4));
      g.rect(7, 15, 2, 8, '#ffffff'); g.rect(5, 18, 6, 2, '#ffffff');
      g.vline(24, 12, 19, METAL); g.vline(25, 12, 19, sh(METAL, -0.15)); g.hline(23, 26, 20, '#a0794a');
    } else if (L.weapon === 'ladle') {
      g.vline(24, 8, 21, '#c9a05a'); g.vline(25, 9, 21, '#a7764a');
      g.ellipse(24.5, 6, 3, 2.4, METAL); g.hline(22, 27, 5, sh(METAL, 0.2)); g.px(24, 6, '#8fd0f5');
    } else if (L.weapon === 'fishbun') {
      g.ellipse(25, 18, 4, 2.6, '#e0a24a'); g.px(28, 16, '#e0a24a'); g.px(28, 20, '#e0a24a'); g.px(29, 17, '#e0a24a'); g.px(29, 19, '#e0a24a');
      g.px(22, 17, EYE); g.hline(23, 27, 19, '#b5762a'); g.px(24, 17, '#f6d37a');
    } else if (L.weapon === 'cotton') {
      g.vline(24, 12, 22, '#f2f2f2'); g.ellipse(24.5, 8, 3.8, 3.6, '#ffb3d9'); g.px(23, 7, '#ffe0f0'); g.px(26, 9, '#e07bb0');
    }

    if (L.extra === 'dragon') {
      var dc = '#ff8a3d';
      g.ellipse(5, 24, 3.2, 2.6, dc); g.ellipse(3.5, 20.5, 2.4, 2.2, dc);
      g.px(2, 20, EYE); g.px(4, 18, '#ffe066'); g.px(2, 18, '#ffe066'); g.px(8, 22, '#ffb36b'); g.px(9, 21, '#ffb36b');
      g.px(6, 26, sh(dc, -0.2)); g.px(4, 26, sh(dc, -0.2)); g.px(5, 24, '#ffd2a8');
    }

    g.outline();
    if (grade === 'legendary') { g.px(2, 3, GOLD); g.px(29, 6, '#bfffb0'); g.px(28, 26, GOLD); g.px(1, 13, '#bfffb0'); }
    return g.toCanvas();
  }

  function sprite(charId) {
    var ch = G.charById(charId);
    return P.get('캐릭터/' + charId, function () { return make(ch); });
  }

  // 아직 발견하지 못한 캐릭터: 검은 그림자
  function shadow(charId) {
    return P.get('그림자/' + charId, function () {
      // 교체 그림 파일 대신 내장 그림으로 그림자를 만든다 (파일로 직접 열었을 때 브라우저 보안 제한 방지)
      var src = make(G.charById(charId)), c = document.createElement('canvas');
      c.width = src.width; c.height = src.height;
      var x = c.getContext('2d'); x.drawImage(src, 0, 0);
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4b4560'; x.fillRect(0, 0, c.width, c.height);
      return c;
    });
  }

  function overrideList() {
    return G.CHARACTERS.map(function (c) { return { key: '캐릭터/' + c.id, src: 'assets/캐릭터/' + c.id + '.png' }; });
  }

  return { sprite: sprite, shadow: shadow, overrideList: overrideList };
})();

/* 2026-12-15 캐릭터 모습 고르기: 처음 「시작하기」를 누르면 「귀여운 캐릭터」(1학년판과 같은 그림, characters-cute.js)와
 * 「어른 캐릭터」(이 파일의 4학년 그림) 가운데 하나를 고른다. 고른 것은 이 기기에 저장되고 바꿀 수 없다.
 * 아직 안 골랐으면 어른 캐릭터로 그린다. G.CharArt.sprite·shadow는 고른 모습을 그린다 */
(function () {
  var KEY = '냠냠2_4학년_캐릭터모습', adult = G.CharArt, cute = G.CharArtCute || adult, style = null;
  try { style = JSON.parse(localStorage.getItem(KEY)); } catch (e) { }
  if (style !== 'cute' && style !== 'adult') style = null;
  function cur() { return style === 'cute' ? cute : adult; }
  G.CharArt = {
    adult: adult, cute: cute,
    style: function () { return style; },
    setStyle: function (s) {
      if (style || (s !== 'cute' && s !== 'adult')) return;   // 한 번 고르면 바꾸지 않는다
      style = s; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { }
    },
    key: function () { return style === 'cute' ? '귀여운' : ''; },   // 화면 그림 주소를 모습마다 따로 저장
    sprite: function (id) { return cur().sprite(id); },
    shadow: function (id) { return cur().shadow(id); },
    overrideList: adult.overrideList
  };
})();
