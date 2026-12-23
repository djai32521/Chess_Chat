# ♞ 수다 체스 (Chess Chat)

> **Google AI Studio · Gemini API + 자체 체스 엔진**으로 만든 무료 "말하는 체스" 웹 게임
> 겁 많은 왕, 허세 기사, 시 읊는 주교, 여왕을 꿈꾸는 졸… 32개 기물 모두에게 이름과 성격이 있습니다. 수를 두면 기물들이 떠들고, 아무 기물에게나 말을 걸어 작전을 물어볼 수 있어요. 대사·조언·후일담은 Gemini가 만듭니다.

**🔗 바로 플레이:** https://djai32521.github.io/Chess_Chat/
**🧪 데모 모드(API 키 없이 모든 기능):** https://djai32521.github.io/Chess_Chat/?demo

![수다 체스 게임 화면](docs/game_ko.png)

## 주요 기능

| 기능 | 설명 |
|---|---|
| ♟️ 진짜 체스 | 자체 엔진: 합법 수 생성, 캐슬링·앙파상·승급, 체크메이트·스테일메이트·50수·3회 반복·기물 부족 판정 |
| 🤖 AI 상대 | 알파베타 탐색 + 정지 탐색(quiescence) 엔진, 쉬움/보통/어려움 3단계 |
| 👥 2인 플레이 | 같은 기기에서 번갈아 두는 로컬 2인 모드 |
| 🎭 32개 캐릭터 | 기물마다 이름·성격·말버릇(예: 갤럽 경 "내 전설을 들어 보게.") |
| 💬 기물과 대화 | 아무 기물이나 클릭 → 채팅. "어디로 갈까?"를 물으면 엔진이 계산한 그 기물의 최선 수 + 설명, **▶ 이 수 두기** 버튼 |
| 🗨️ 체스판 수다 | 수를 둘 때마다 움직인 기물·잡힌 기물·체크당한 왕이 말풍선으로 한마디 (AI 수다 켜면 Gemini가 실시간 생성) |
| 📰 대국 후일담 | 대국이 끝나면 Gemini가 기보를 읽고 MVP와 기물 인터뷰를 **구조화 출력(JSON)**으로 작성 |
| 🧊 3D 보기 | CSS 3D 원근 회전으로 기물이 서 있는 입체 보드 |
| 🔊 효과음 | 음원 파일 없이 WebAudio로 직접 합성 |
| 📱 모바일 | 터치로 기물 선택·이동, 반응형 레이아웃 |
| 🌐 한국어 / English | 기본 한국어, 상단 버튼으로 전환 (`?lang=en`) |
| 🔒 개인정보 | 서버 없음. API 키는 브라우저 localStorage에만 저장 |

## 사용 방법

1. 키 없이도 **♟️ 대국 시작**을 눌러 바로 플레이할 수 있습니다(기본 대사 사용).
2. AI 대사를 쓰려면 [Google AI Studio](https://aistudio.google.com/apikey)에서 **Get API key**로 무료 키를 발급합니다.
3. 오른쪽 위 **API 키** 버튼에 붙여넣고 저장합니다. 기본 모델은 `gemini-4-neon`(빠름)이며 `gemini-4-carbon`(최고 성능), `gemini-helium`(가벼움), 직접 입력 중에서 고를 수 있습니다.
4. 내 기물을 클릭하면 초록 점이 뜨고, 그 칸을 누르면 이동합니다. 클릭한 기물은 오른쪽 채팅의 대화 상대가 됩니다.
5. 대화창의 빠른 질문(어디로 갈까? · 기분 어때? · 넌 누구야? · 상대 약점은?)이나 직접 입력으로 말을 걸어 보세요.

## 핵심 코드 — 기물 캐릭터의 대답을 구조화 출력으로 받기

```js
const CHAT_SCHEMA = {
  type: "OBJECT",
  properties: {
    reply: { type: "STRING" },                       // 성격·말버릇을 살린 대답
    mood:  { type: "STRING", enum: ["happy", "nervous", "proud", "angry", "sleepy", "thoughtful"] },
    move:  { type: "STRING" }                        // 제공된 합법 수(SAN) 중 하나 또는 ""
  },
  required: ["reply", "mood", "move"]
};
const res = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-4-neon:generateContent", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
  body: JSON.stringify({
    contents: [{ role: "user", parts: [{ text: "당신은 허세 가득한 기사 '갤럽 경'... 현재 FEN, 이 기물의 합법 수: Nf3, Nh3 ..." }] }],
    generationConfig: { responseMimeType: "application/json", responseSchema: CHAT_SCHEMA }
  })
});
// move는 엔진의 합법 수 목록과 다시 대조한 뒤에만 '이 수 두기' 버튼으로 보여 줍니다.
```

## 로컬 실행

빌드 과정이 없는 순수 HTML/CSS/JS 앱입니다. ES 모듈을 쓰므로 `file://`로 열지 말고 로컬 서버로 실행하세요.

```bash
git clone https://github.com/djai32521/Chess_Chat.git
cd Chess_Chat
npx serve .        # 또는 python -m http.server 8080
```

## 파일 구조

```
index.html   화면 구조 + SEO 메타태그 + JSON-LD
app.js       보드 렌더·입력, 기물 id 추적, 말풍선·채팅, Gemini 호출(대화·수다·후일담), 효과음
engine.js    자체 체스 엔진 (합법 수·SAN·판정·알파베타 탐색)
pieces.js    32개 기물의 이름·성격·말버릇 + 기본 대사 + 데모용 Gemini 예시
i18n.js      한국어/영어 UI 문구
styles.css   스타일 (반응형, 3D 보기)
```

## 시리즈: AI Studio 게임 31선

25번째 게임입니다. 전체 목록과 다른 게임은 블로그와 [GitHub 프로필](https://github.com/djai32521)에서 확인하세요.

## 라이선스

MIT

---

### English

**Chess Chat** — a free talking-chess web game built with Google AI Studio (Gemini API) and a hand-written chess engine. All 32 pieces have names, personalities and catchphrases. They chatter after every move, and you can click any piece to talk with it: ask "Where should I go?" and the piece explains the engine's best move for itself, with a one-click **Play this move** button. After the game Gemini writes post-game interviews (structured JSON). Play vs. an alpha-beta AI (3 levels) or two players on one device, with a CSS 3D board view. Playable without an API key (`?demo` shows every feature). Default model `gemini-4-neon`. Korean by default, English via the top-right toggle.
