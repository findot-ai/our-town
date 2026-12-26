/* 마을 친구들. 종족마다 12마리, 건물을 지을 때마다 한 마리씩 온다. 움직임은 life.js. 마지막 값이 1이면 날아다니는 친구
   옆모습 그림을 두께 3으로 늘려 블록으로 만든다. 소문자 l은 다리(양옆만), K는 눈 */
const C = { G: '#4fae5b', g: '#2f7d3d', B: '#4a8fe0', b: '#2c5fa8', R: '#e2503c', O: '#ee8a35', Y: '#ffc93a', P: '#a06fd6', p: '#ff9ab8', W: '#f7f9fb', S: '#a9b2c3', D: '#3b3f52', N: '#9a6a3e', n: '#6b4527', T: '#35cfc6', K: '#141b28', C: '#ffe2b8' };
const F = {
  dino: [
    ['트리케라톱스', ['......OO.W.', '.....OOOOWW', 'OOOOOOOOKO.', 'OOOOOOOOOOO', '.OOOOOOO...', '.l..l......', '.l..l......'], 'O'],
    ['브라키오사우루스', ['.......BBB', '.......BKB', '.......BB.', '.......BB.', '.BBBBBBB..', 'BBBBBBBB..', 'B.BBBBBB..', '..l..l....', '..l..l....'], 'B'],
    ['스테고사우루스', ['...R.R....', '..RRRRR...', '.GGGGGGG..', 'GGGGGGGGGG', 'G.GGGGGGKG', '...l..l...', '...l..l...'], 'g'],
    ['아기 공룡', ['..YYY..', '..YKY..', '..YYYY.', '.WYYYW.', '.WWWWW.', '.WWpWW.', '..WWW..'], 'Y'],
    ['안킬로사우루스', ['...W.W.W...', 'DD.NNNNNN..', 'DDNNNNNNNKN', '..NNNNNNNNN', '...l...l...'], 'n'],
    ['익룡', ['....P....', 'PP..PP..Y', '.PPPPPPKP', '..PPPPPP.', '....P....'], 'P', 1],
    ['파키케팔로사우루스', ['......NN..', '.....NNNN.', '.....TKTT.', '.....TTTT.', 'T..TTTT...', 'TTTTTTW...', '.TTTTTW...', '..l.l.....', '..l.l.....'], 'T'],
    ['랩터', ['.......BBB.', '......BBKBB', '......BBBWW', 'B....BBB...', 'BBBBBBBB...', '.BBBBBBWB..', '...BBBB....', '...l.l.....', '...l.l.....'], 'b'],
    ['파라사우롤로푸스', ['..RR......', '...RRR....', '....OOOO..', '.....OKOO.', '.....OO...', 'O.OOOOO...', 'OOOOOOC...', '.OOOOOC...', '..l..l....', '..l..l....'], 'O'],
    ['스피노사우루스', ['...RRR......', '..RORORR....', '..RORORR....', '.PPPPPPPPPP.', 'PPPPPPPPPKPP', 'P..PPPPP.WWW', '...l..l.....', '...l..l.....'], 'P'],
    ['알에서 나온 아기', ['...GGG.', '..GGKG.', '..GGGGG', 'W.GGG.W', 'WWWWWWW', 'WpWWWGW', 'WWWGWWW', '.WWWWW.'], 'W'],
    ['꼬마 익룡', ['...TTT....', '....TTT..Y', 'T..TTTTYKT', '.TTTTTT.OO', '...WW.....'], 'T', 1]
  ],
  sea: [
    ['꽃게', ['R......R', 'RR....RR', '.RKRRKR.', '.RRRRRR.', 'RRRRRRRR', 'l.l..l.l'], 'R'],
    ['문어', ['..PPPP..', '.PPPPPP.', '.PKPPKP.', '.PPPPPP.', '.PPPPPP.', 'P.P..P.P', 'P.P..P.P'], 'P'],
    ['바다거북', ['..ggg....', '.gGgGg...', 'gGgGgGgGG', 'GGGGGGGKG', '.l...l...'], 'G'],
    ['펭귄', ['..DDD.', '..DKD.', '..DDOO', '.DDWW.', 'DDWWW.', '.DWWW.', '.DWWW.', '..OO..'], 'O'],
    ['돌고래', ['...b......', '..BBBBB...', '.BBBBBBKB.', 'BB.WWWWWBB', 'B.........'], 'B'],
    ['갈매기', ['..SSS....', '...SSS...', 'S.WWWWKW.', 'SSWWWWWOO', '..WWWW...'], 'S', 1],
    ['해마', ['...Y...', '..YYY..', '..YKYYY', '..YYY..', '.OYYY..', 'OOYYC..', '.OYYC..', '..YY...', '.YY....', '.YYY...', '...Y...'], 'Y'],
    ['불가사리', ['....O....', '...OOO...', 'OOOOOOOOO', '.OOKOKOO.', '..OOpOO..', '.OOOOOOO.', '.OO...OO.', 'OO.....OO'], 'O'],
    ['복어', ['..Y.Y.Y..', '.YYYYYYY.', 'YYYYYYKYY', 'YYYYYYYYp', 'YWWWWWWWY', '.WWWWWWW.', '..W.W.W..'], 'Y'],
    ['고래', ['.......T.T..', '........T...', 'B..BBBBBBB..', 'BBBBBBBBBBB.', '.BBBBBBBBKBB', '..BBBBBBBBBB', '..WWWWWWWWW.', '...WWWWWWW..'], 'B'],
    ['아기 물개', ['.....SSS.', '.....SKSD', '.....SSSW', 'S..SSSSS.', 'SSSSSSSS.', '.SSSSSWW.', '..SS..SS.'], 'S'],
    ['해파리', ['..ppp..', '.ppppp.', 'pppWppp', 'pKppKpp', 'ppppppp', 'P.P.P.P', '.P.P.P.', 'P.P.P..'], 'p', 1]
  ],
  robot: [
    ['로봇 강아지', ['......S.S', 'S.....SSS', 'S.....SKS', 'SSSSSSSSS', '.SSSSSS..', '.l...l...', '.l...l...'], 'D'],
    ['바퀴 로봇', ['..Y...', '.WWWW.', '.WTTW.', '.WWWW.', 'SSSSSS', '.OOOO.', '.DDDD.', '..DD..'], 'D'],
    ['초록 외계인', ['Y....Y', '.G..G.', 'GGGGGG', 'GKGGKG', 'GGGGGG', '.GGGG.', '..GG..', '.l..l.'], 'G'],
    ['우주인', ['.WWWW.', '.WbbbW', '.WbbbW', '.WWWW.', 'SWWWW.', 'SWRWW.', '.WWWW.', '.l..l.'], 'W'],
    ['젤리 외계인', ['..pp..', '.pppp.', '.pWKp.', 'pppppp', 'pppppp', 'pppppp'], 'p'],
    ['비행접시', ['...TTT...', '..TTTTT..', '.SSSSSSS.', 'SYSSYSSYS', '..SSSSS..'], 'S', 1],
    ['로봇 고양이', ['......T.T', '......SSS', 'T.....SKS', 'S.....SSS', 'SSSSSSS..', '.SSTSSS..', '.l...l...', '.l...l...'], 'S'],
    ['청소 로봇', ['....Y....', '...WWW...', '..WWKWK..', '.OOOOOOO.', 'WWWWWWWWW', 'DDDDDDDDD', 'YYY...YYY'], 'D'],
    ['달 토끼', ['...W.W.', '...W.W.', '...WpW.', '..WWWW.', '..WWKWp', '.SSSSS.', 'WSSTSS.', '.SSSSS.', '.l..l..'], 'W'],
    ['문어 외계인', ['..OOOO..', '.OOOOOO.', 'OOKOOKOO', 'OOOOOOOO', '.OOYYOO.', 'O.O..O.O', 'O.O..O.O', 'O......O'], 'O'],
    ['외눈 외계인', ['..Y.Y..', '..B.B..', '.BBBBB.', 'BBWWWBB', 'BBWKWBB', 'BBWWWBB', '.BBBBB.', '.BBBBB.', '.l...l.'], 'b'],
    ['로봇 새', ['..TTT....', '...TTT...', 'T.SSSSKS.', 'TTSSSSSYY', '..SOOS...'], 'T', 1]
  ],
  forest: [
    ['토끼', ['...W.W', '...W.W', '...WWW', '...WKW', '.WWWWp', 'WWWWWW', '.WWWW.', '.l..l.'], 'W'],
    ['곰', ['.....N.N', '.....NNN', 'NNNNNNKN', 'NNNNNNNC', 'NNNNNNN.', 'NNNNNNN.', '.l..l...', '.l..l...'], 'n'],
    ['고슴도치', ['..n.n.n..', '.nnnnnn..', 'nnnnnnnCC', 'nnnnnnCKC', '.nnnnCCCD', '..l..l...'], 'C'],
    ['다람쥐', ['NN....', 'NNN.NN', 'NN..KN', '.NNNNN', '..NCC.', '.NNCC.', '..l.l.'], 'N'],
    ['사슴', ['.....n.n', '.....nnn', '......O.', '.....OKO', '.....OOO', 'OOOOOO..', 'WOOOOO..', '.l..l...', '.l..l...'], 'n'],
    ['파랑새', ['..bbb...', '...bbb..', 'b.BBBBKY', 'bbBBBBB.', '..OOO...'], 'b', 1],
    ['강아지', ['.....CCC.', '....nCKC.', '....nCCCD', 'C...nCCC.', '.CCCCCC..', '.CCCCCC..', '.CCCCCC..', '.l...l...', '.l...l...'], 'C'],
    ['고양이', ['.....O.O', 'O....OOO', 'O....OKO', 'O....OOp', '.OOWOOW.', '.OOWOOW.', '.OOOOOW.', '.l..l...', '.l..l...'], 'O'],
    ['판다', ['.....D..D', '.....WWWW', '....WWDKW', '....WWWWD', '.WWDDWWW.', 'WWWDDWW..', 'WWWDDWW..', '.WWDDW...', '.l..l....', '.l..l....'], 'D'],
    ['돼지', ['.....p.p.', '.....ppp.', 'p.ppppKp.', '.ppppppPP', '.ppppppPP', '.pppppp..', '.pppppp..', '.l...l...'], 'p'],
    ['개구리', ['....GG.', '....GKG', '.GGGGGG', 'GGGGGRR', 'GGGCCC.', 'GGGCCC.', 'GG..GG.'], 'G'],
    ['부엉이', ['.n...n.', '.nnnnn.', '.CKCKC.', '.CCYCC.', 'nnCCCnn', 'nnCNCnn', '.nCCCn.', '..Y.Y..'], 'Y', 1]
  ]
};
export const MAX = 12;
export const count = (k) => Math.min(MAX, 1 + k.builds.length);
// 오는 차례. 날아다니는 친구가 두 번째와 마지막에 온다
const who = (w, i) => F[w][i === 1 ? 5 : i > 1 && i < 6 ? i - 1 : i];
export const friend = (w, i) => ({ name: who(w, i)[0], fly: who(w, i)[3] === 1 });
// both면 눈을 양쪽에 그린다(걸어 다니며 볼 때)
export function friendV(w, i, both) {
  const q = who(w, i), r = q[1], leg = C[q[2]], v = new Map();
  r.forEach((s, j) => s.split('').forEach((c, x) => {
    if (c === '.') return;
    // 눈은 앞쪽 면에만. 뒤쪽은 옆 칸의 몸 색으로 채운다
    const side = c === 'K' ? C[s[x - 1] === '.' ? s[x + 1] : s[x - 1]] : C[c];
    for (let y = 0; y < 3; y++) if (c !== 'l' || y !== 1) v.set(x + ',' + y + ',' + (r.length - 1 - j), c === 'l' ? leg : c === 'K' && (y === 2 || (both && !y)) ? C.K : side);
  }));
  return v;
}
