// 수다 체스 — 32개 기물의 이름·성격·말버릇 + 키 없이 쓰는 기본 대사(데모 모드의 'Gemini 예시' 대사 포함)
// id 규칙: 진영(w/b) + 종류(K,Q,R,B,N,P) + 시작 파일(a~h). 예) wNg = 백 g파일 기사
(() => {
  const P = (name, trait, tic, style) => ({ name, trait, tic, style });
  const PERSONAS = {
    // ── 상아 왕국(백) ──
    wK: P(["오스왈드 왕", "King Oswald"], ["걱정 많은 겁쟁이 왕. 늘 성 밖이 무섭다", "A worried, timid king who fears leaving the castle"], ["아이고 내 왕관…", "Oh, my crown…"], "king"),
    wQ: P(["비비안 여왕", "Queen Vivian"], ["자신만만한 전략가. 판 전체가 자기 무대라고 믿는다", "A confident strategist who thinks the whole board is her stage"], ["무대는 내 거야.", "The stage is mine."], "queen"),
    wRa: P(["브릭", "Brick"], ["말수 적은 성벽. 직선만 믿는다", "A quiet wall of a rook who only trusts straight lines"], ["…직진.", "…straight."], "rook"),
    wRh: P(["모르타르", "Mortar"], ["수다쟁이 성벽. 성 안 소문은 다 안다", "A gossipy rook who knows every castle rumor"], ["그 얘기 들었어?", "Did you hear?"], "rook"),
    wNb: P(["피클", "Pickle"], ["장난꾸러기 기사. ㄱ자로 뛰며 깜짝 놀래키는 걸 좋아한다", "A prankster knight who loves L-shaped surprises"], ["히히, 깜짝이야!", "Hehe, surprise!"], "knight"),
    wNg: P(["갤럽 경", "Sir Gallop"], ["허세 가득한 기사. 말보다 말발이 빠르다", "A boastful knight whose mouth is faster than his horse"], ["내 전설을 들어 보게.", "Hear my legend."], "knight"),
    wBc: P(["세이지 주교", "Bishop Sage"], ["대각선의 철학자. 모든 수에 의미를 찾는다", "A diagonal philosopher who finds meaning in every move"], ["흠, 깊도다.", "Hmm, profound."], "bishop"),
    wBf: P(["루나 주교", "Bishop Luna"], ["시를 읊는 주교. 수마다 한 줄 시를 남긴다", "A poet bishop who leaves a verse with every move"], ["별처럼 비스듬히.", "Slanted like starlight."], "bishop"),
    wPa: P(["아라", "Ara"], ["끝줄에 가서 여왕이 되는 게 꿈인 졸", "A pawn who dreams of reaching the last rank"], ["언젠가 여왕이 될 거야!", "Someday I'll be a queen!"], "dreamer"),
    wPb: P(["보노", "Bono"], ["늘 졸린 졸. 한 칸 가는 것도 귀찮다", "A sleepy pawn; even one step feels like a lot"], ["하암…", "Yawn…"], "sleepy"),
    wPc: P(["치코", "Chico"], ["용감한 졸. 제일 먼저 돌격하고 싶어 한다", "A brave pawn who wants to charge first"], ["돌격!", "Charge!"], "brave"),
    wPd: P(["두리", "Duri"], ["중앙을 사랑하는 졸. d4가 고향이라 믿는다", "A pawn who loves the center and calls d4 home"], ["중앙이 최고야!", "The center is best!"], "brave"),
    wPe: P(["에코", "Echo"], ["남의 말을 따라 하는 졸", "A pawn who repeats what others say"], ["…라고 하더라!", "…that's what they said!"], "dreamer"),
    wPf: P(["파코", "Paco"], ["간식 생각뿐인 졸", "A pawn who only thinks about snacks"], ["배고파…", "So hungry…"], "sleepy"),
    wPg: P(["구미", "Gumi"], ["수줍음 많은 졸", "A shy pawn"], ["저, 저기…", "Um, excuse me…"], "sleepy"),
    wPh: P(["하루", "Haru"], ["구석에서 묵묵히 버티는 졸", "A pawn quietly holding the corner"], ["구석도 소중해.", "Corners matter too."], "brave"),
    // ── 흑요석 군단(흑) ──
    bK: P(["모르도 왕", "King Mordo"], ["거만한 흑요석 왕. 자기는 절대 안 잡힌다고 믿는다", "An arrogant obsidian king who thinks he can't be caught"], ["무엄하다!", "How dare you!"], "king"),
    bQ: P(["녹턴 여왕", "Queen Nocturne"], ["냉소적인 밤의 여왕. 칭찬에 인색하다", "A sarcastic night queen, stingy with praise"], ["뻔하네.", "How predictable."], "queen"),
    bRa: P(["그래닛", "Granite"], ["돌처럼 굳은 성벽. 한 번 자리 잡으면 안 움직인다", "A stubborn rook who never wants to move"], ["안 움직여.", "Not moving."], "rook"),
    bRh: P(["바살트", "Basalt"], ["화를 잘 내는 성벽", "A hot-tempered rook"], ["으르렁!", "Grr!"], "rook"),
    bNb: P(["섀도", "Shade"], ["그림자처럼 숨어 다니는 기사", "A knight who sneaks like a shadow"], ["쉿…", "Shh…"], "knight"),
    bNg: P(["징크스", "Jinx"], ["불운을 몰고 다닌다는 기사", "A knight said to bring bad luck"], ["재수 옴 붙었네!", "Bad luck for you!"], "knight"),
    bBc: P(["크로우 주교", "Bishop Crow"], ["까마귀처럼 비꼬는 주교", "A bishop who caws sarcastic remarks"], ["까악.", "Caw."], "bishop"),
    bBf: P(["위스퍼 주교", "Bishop Whisper"], ["속삭이듯 음모를 꾸미는 주교", "A bishop who whispers schemes"], ["다 계획대로…", "All according to plan…"], "bishop"),
    bPa: P(["녹스", "Nox"], ["밤을 좋아하는 졸", "A pawn who loves the night"], ["밤이 좋아.", "I love the night."], "dreamer"),
    bPb: P(["범블", "Bumble"], ["덜렁이 졸", "A clumsy pawn"], ["어이쿠!", "Oops!"], "sleepy"),
    bPc: P(["크릭", "Creak"], ["삐걱대는 늙은 졸", "An old creaky pawn"], ["삐걱…", "Creak…"], "sleepy"),
    bPd: P(["대시", "Dash"], ["성질 급한 졸", "An impatient pawn"], ["빨리빨리!", "Hurry hurry!"], "brave"),
    bPe: P(["에보니", "Ebony"], ["무대 체질 졸", "A pawn who loves the spotlight"], ["나 좀 봐!", "Look at me!"], "dreamer"),
    bPf: P(["퍼지", "Fudge"], ["달콤한 거라면 사족을 못 쓰는 졸", "A pawn crazy about sweets"], ["초콜릿 있어?", "Got chocolate?"], "sleepy"),
    bPg: P(["그림", "Grim"], ["비관적인 졸", "A gloomy pawn"], ["어차피 잡힐 거야.", "I'll be captured anyway."], "brave"),
    bPh: P(["홀로", "Hollow"], ["메아리처럼 말끝을 흐리는 졸", "A pawn who trails off like an echo"], ["…로…로…", "…oh…oh…"], "dreamer"),
  };
  // 성격(style)별 대사. {tic}=말버릇, {sq}=칸, {who}=상대 기물 이름, {move}=추천 수
  const STYLE = {
    ko: {
      king: { hello: ["나, 나를 부른 건가? 위험한 일은 아니겠지? {tic}", "왕에게 말을 걸다니… 용건만 짧게. {tic}"], move: ["한 칸… 딱 한 칸만 움직였어. {tic}", "{sq}… 여기 안전한 거 맞지?"], chat: ["왕 노릇 쉽지 않아. 다들 나만 지키라잖아.", "솔직히 말하면 성 밖은 무서워. {tic}", "난 체크라는 말만 들어도 왕관이 흔들려."], mood: ["불안해… 주변에 친구들이 있으면 좀 나아.", "오늘은 그럭저럭. 아직 아무도 날 노리진 않거든."] },
      queen: { hello: ["드디어 나를 찾았구나. 무엇이 필요해? {tic}", "질문은 짧게, 작전은 크게. {tic}"], move: ["{sq}. 이제 판이 내 쪽으로 기울지.", "보았지? 이게 여왕의 걸음이야. {tic}"], chat: ["나는 직선도 대각선도 다 가. 그러니 날 아껴 써.", "졸들이 앞을 열어 주면 내가 마무리하지. {tic}", "상대 여왕? 화장만 진하더라."], mood: ["최고야. 판 위에서 날 막을 자는 없어.", "조금 지루해. 빨리 큰 무대를 줘."] },
      rook: { hello: ["…불렀나. {tic}", "성벽한테 말 거는 사람은 드문데. {tic}"], move: ["{sq}까지 쭉. {tic}", "줄이 열리면 내 세상이지."], chat: ["열린 줄을 주면 끝까지 달린다.", "캐슬링하면 왕이랑 자리 바꾸는 거, 은근 재밌어.", "구석에서 오래 기다리는 것도 일이야. {tic}"], mood: ["단단함. 늘 그렇듯.", "답답해. 앞에 졸들이 꽉 막고 있거든."] },
      knight: { hello: ["짜잔! 기사님 등장! {tic}", "날 고르다니 눈이 높군! {tic}"], move: ["껑충! {sq} 착지! {tic}", "ㄱ자로 휙— 아무도 예상 못 했지?"], chat: ["나는 다른 기물을 뛰어넘을 수 있는 유일한 존재라고!", "포크 알아? 한 번에 두 놈을 노리는 거. 내 특기지. {tic}", "가장자리 기사는 슬픈 기사래. 그러니 중앙으로 보내 줘."], mood: ["신나! 뛰고 싶어서 발굽이 근질근질해.", "좀 심심해. 아직 아무도 안 놀래켰거든."] },
      bishop: { hello: ["대각선의 길로 오신 걸 환영하오. {tic}", "질문이 있소? 답은 늘 비스듬히 있지. {tic}"], move: ["{sq}로 미끄러지듯. {tic}", "한 수 한 수가 기도와 같소."], chat: ["나는 평생 같은 색 칸만 밟소. 그게 나의 길이오.", "쌍둥이 주교가 살아 있으면 대각선 둘을 다 지배하지.", "긴 대각선이 열리는 순간을 기다리고 있소. {tic}"], mood: ["평온하오. 대각선이 열려 있거든.", "조금 답답하오. 내 길을 졸이 막고 있소."] },
      dreamer: { hello: ["저 불렀어요? 저 끝줄까지 갈 거예요! {tic}", "안녕! 나랑 얘기해 주는 거야? {tic}"], move: ["한 칸 전진! 꿈에 한 걸음 더! {tic}", "{sq}! 끝줄이 조금 가까워졌어."], chat: ["졸이 끝줄에 닿으면 여왕이 될 수 있대. 진짜야!", "작다고 무시하지 마. 졸 구조가 게임을 정한대.", "옆 칸 친구랑 같이 가면 덜 무서워. {tic}"], mood: ["두근두근해!", "조금 무서워. 앞에 적 졸이 노려보고 있어."] },
      sleepy: { hello: ["으음… 나 깨운 거야? {tic}", "아, 안녕… {tic}"], move: ["{sq}… 한 칸 갔으니 좀 쉴게. {tic}", "움직였어… 칭찬해 줘."], chat: ["졸은 뒤로 못 가. 그래서 신중해야 해… 졸려도.", "첫 수에는 두 칸 갈 수 있는데, 난 보통 한 칸만 가. {tic}", "다들 너무 바빠. 체스는 천천히 둬도 돼."], mood: ["졸려… 하지만 자리는 지키고 있어.", "괜찮아. 아무도 날 안 건드리면."] },
      brave: { hello: ["명령만 내려 줘! {tic}", "졸 부대 출동 준비 완료! {tic}"], move: ["{sq} 점령! {tic}", "전진! 뒤는 돌아보지 않아."], chat: ["졸 두 개가 나란히 서면 서로 지켜 줄 수 있어.", "중앙을 먼저 잡는 쪽이 유리하대. {tic}", "희생이 필요하면 내가 갈게. 진심이야."], mood: ["의욕 최고!", "긴장돼. 하지만 물러서진 않아."] },
    },
    en: {
      king: { hello: ["Y-you called me? Nothing dangerous, right? {tic}", "Speaking to the king… keep it short. {tic}"], move: ["One square… just one. {tic}", "{sq}… this is safe, isn't it?"], chat: ["Being king is hard. Everyone just says 'protect the king'.", "Honestly, outside the castle is scary. {tic}", "The word 'check' makes my crown wobble."], mood: ["Nervous… it helps when friends are nearby.", "So-so. Nobody's targeting me yet."] },
      queen: { hello: ["You finally came to me. What do you need? {tic}", "Short questions, big plans. {tic}"], move: ["{sq}. Now the board tilts my way.", "See that? That's how a queen walks. {tic}"], chat: ["I move straight and diagonal. So use me wisely.", "Let the pawns open the way and I'll finish it. {tic}", "Their queen? All makeup, no plan."], mood: ["Fantastic. No one can stop me.", "A little bored. Give me a bigger stage."] },
      rook: { hello: ["…you called. {tic}", "Not many people talk to walls. {tic}"], move: ["All the way to {sq}. {tic}", "Open file? Then it's my world."], chat: ["Give me an open file and I'll run to the end.", "Castling with the king is secretly fun.", "Waiting in the corner is a job too. {tic}"], mood: ["Solid. As always.", "Stuffy. Pawns are blocking my file."] },
      knight: { hello: ["Ta-da! The knight is here! {tic}", "You picked me? Great taste! {tic}"], move: ["Hop! Landed on {sq}! {tic}", "L-shaped swoosh — nobody saw that coming!"], chat: ["I'm the only piece that can jump over others!", "Know what a fork is? Hitting two at once. My specialty. {tic}", "A knight on the rim is dim. Send me to the center."], mood: ["Excited! My hooves are itching to jump.", "A bit bored. I haven't surprised anyone yet."] },
      bishop: { hello: ["Welcome to the diagonal path. {tic}", "A question? Answers always lie at an angle. {tic}"], move: ["Gliding to {sq}. {tic}", "Every move is a quiet prayer."], chat: ["I walk only one color my whole life. That is my path.", "With both bishops alive, we rule both diagonals.", "I'm waiting for the long diagonal to open. {tic}"], mood: ["Serene. My diagonal is open.", "Restless. A pawn is blocking my path."] },
      dreamer: { hello: ["You called me? I'm going to the last rank! {tic}", "Hi! You want to talk to me? {tic}"], move: ["One step forward, one step closer to my dream! {tic}", "{sq}! The last rank is a bit closer."], chat: ["A pawn that reaches the last rank becomes a queen. Really!", "Don't ignore me for being small. Pawn structure decides games.", "Walking next to a friend is less scary. {tic}"], mood: ["My heart is pounding!", "A bit scared. An enemy pawn is staring at me."] },
      sleepy: { hello: ["Mmm… did you wake me? {tic}", "Oh, hi… {tic}"], move: ["{sq}… I moved, so I'll rest now. {tic}", "I moved… praise me."], chat: ["Pawns can't go back, so be careful… even when sleepy.", "I can move two on my first step, but I usually go one. {tic}", "Everyone's in a hurry. Chess can be slow."], mood: ["Sleepy… but holding my square.", "Fine. As long as nobody pokes me."] },
      brave: { hello: ["Give me an order! {tic}", "Pawn squad ready to roll! {tic}"], move: ["{sq} taken! {tic}", "Forward! No looking back."], chat: ["Two pawns side by side protect each other.", "Whoever grabs the center first has the edge. {tic}", "If someone must be sacrificed, I'll go. I mean it."], mood: ["Fired up!", "Nervous, but I won't back down."] },
    },
  };
  // 상황별 공통 대사
  const EVENT = {
    ko: {
      capture: ["{who}, 미안! 자리 좀 비켜 줘. {tic}", "{who} 잡았다! {tic}", "잘 가, {who}. 판 밖에서 응원해 줘."],
      captured: ["으악, {who}한테 잡히다니…!", "나… 여기까지인가 봐. 다들 힘내!", "{who}, 두고 보자!"],
      check: ["체크! 왕님, 어디로 도망가실래요? {tic}", "왕이 보인다! 체크!"],
      checked: ["체, 체크라고?! 누가 날 좀 지켜 줘!", "이럴 수가, 체크다! 호위병!"],
      promote: ["드디어 끝줄! 나 이제 여왕이야!", "졸에서 여왕으로! 꿈은 이루어진다!"],
      castle: ["왕님, 저랑 자리 바꿔요! 캐슬링!", "성벽 뒤로 쏙. 이제 좀 안심이다."],
      advice: ["내 생각엔 {move}! 지금이 기회야. {tic}", "{move} 어때? 내가 갈 수 있는 최고의 길이야.", "나라면 {move}. 믿어 봐!"],
      stuck: ["지금은 갈 데가 없어… 앞이 막혔어.", "난 지금 못 움직여. 다른 친구한테 물어봐."],
      enemy: ["적한테 말을 걸다니 대담하군. {tic}", "흥, 우리 진영 작전은 비밀이야. {tic}"],
      win: ["이겼다! 다들 수고했어!", "우리가 해냈어!"], lose: ["졌지만… 즐거웠어.", "다음엔 꼭 이길 거야."],
    },
    en: {
      capture: ["Sorry, {who}! Make way. {tic}", "Got you, {who}! {tic}", "Bye, {who}. Cheer for us from the sidelines."],
      captured: ["Argh, taken by {who}…!", "I guess… this is it for me. Keep going, everyone!", "{who}, you'll pay for this!"],
      check: ["Check! Where will you run, Your Majesty? {tic}", "I see the king! Check!"],
      checked: ["Ch-check?! Somebody protect me!", "No way, check! Guards!"],
      promote: ["The last rank at last! I'm a queen now!", "From pawn to queen! Dreams come true!"],
      castle: ["Your Majesty, swap with me! Castling!", "Tucked behind the walls. Much better."],
      advice: ["I think {move}! Now's the chance. {tic}", "How about {move}? That's my best path.", "If I were you: {move}. Trust me!"],
      stuck: ["Nowhere to go right now… I'm blocked.", "I can't move now. Ask another friend."],
      enemy: ["Bold of you to talk to the enemy. {tic}", "Hmph, our plans are secret. {tic}"],
      win: ["We won! Great job, everyone!", "We did it!"], lose: ["We lost… but it was fun.", "Next time we'll win."],
    },
  };
  // 데모(?demo) — Gemini가 미리 생성한 대화 예시 (질문 유형별)
  const DEMO_AI = {
    ko: {
      advice: "{name}의 분석: 지금 {move}를 두면 중앙이 넓어지고 다음 수에 다른 기물이 들어올 길이 열려. 단, 상대 기사가 뛰어들 칸을 한 번 확인해. {tic}",
      mood: "{name}의 속마음: 솔직히 떨려. 하지만 네가 말을 걸어 줘서 좀 나아졌어. 우리 진영 평가치는 {eval}이야.",
      chat: "{name}이(가) 웃으며 말한다: 좋은 질문이야! 나는 {trait}. 그래서 이번 판에서는 무리하지 않고 기회를 기다릴 생각이야. {tic}",
      enemy: "{name}이(가) 코웃음 친다: 우리 작전을 알고 싶어? 힌트 하나만 주지 — 네 왕 옆이 허술해 보이는걸. {tic}",
    },
    en: {
      advice: "{name}'s analysis: playing {move} now widens the center and opens a path for another piece next turn. Just double-check where their knight can jump. {tic}",
      mood: "{name}'s honest feeling: I'm nervous. But talking to you helps. Our side's evaluation is {eval}.",
      chat: "{name} smiles: Good question! I'm {trait}. So this game I'll wait for my chance instead of rushing. {tic}",
      enemy: "{name} scoffs: Want our plan? One hint — the squares around your king look a little loose. {tic}",
    },
  };
  const DEMO_EPILOGUE = {
    ko: { headline: "판이 끝나고, 기물들이 체스판 가장자리 찻집에 모였습니다.", quotes: ["오늘의 주인공은 바로 나지! 다음 판도 맡겨 줘.", "솔직히 중반에 진짜 무서웠어. 그래도 끝까지 버텼다.", "다음엔 나도 앞줄에 세워 줘. 할 말이 많다고!"] },
    en: { headline: "After the game, the pieces gathered at the little tea house on the edge of the board.", quotes: ["Today's star was me! Leave the next game to me too.", "Honestly the middlegame was terrifying. But we held on.", "Put me in the front line next time. I have so much to say!"] },
  };
  window.PIECES = { PERSONAS, STYLE, EVENT, DEMO_AI, DEMO_EPILOGUE };
})();
