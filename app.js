const positions = ["過去", "現在", "未来"];
let deck = [];
let selected = [null, null, null];
let nextSlot = 0;
let deckMode = "all"; // "all" (78枚) | "major" (大アルカナ22枚)

const shuffleBtn = document.getElementById("shuffleBtn");
const instruction = document.getElementById("instruction");
const stageTitle = document.getElementById("stageTitle");
const progress = document.getElementById("progress");
const slots = [...document.querySelectorAll(".card-slot")];

// --- UI自動生成（HTMLを書き換えずにそのまま動作する安全設計） ---
function injectEnhancedStyles() {
  if (document.getElementById("my-tarot-enhanced-styles")) return;
  const style = document.createElement("style");
  style.id = "my-tarot-enhanced-styles";
  style.textContent = `
    .deck-switcher {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 12px auto 16px;
      padding: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.06);
      border: 1px solid rgba(255, 255, 255, 0.14);
    }
    .deck-mode-btn {
      appearance: none;
      border: none;
      background: transparent;
      color: inherit;
      font: inherit;
      font-size: 0.85rem;
      padding: 6px 14px;
      border-radius: 999px;
      cursor: pointer;
      opacity: 0.72;
      transition: background 0.2s ease, opacity 0.2s ease, transform 0.15s ease;
    }
    .deck-mode-btn:hover {
      opacity: 1;
    }
    .deck-mode-btn.active {
      background: rgba(255, 255, 255, 0.18);
      opacity: 1;
      font-weight: 600;
    }
    .copy-result-wrap {
      display: flex;
      justify-content: center;
      margin: 20px 0 8px;
    }
    .copy-result-btn {
      appearance: none;
      border: 1px solid rgba(255, 255, 255, 0.25);
      background: rgba(255, 255, 255, 0.08);
      color: inherit;
      font: inherit;
      font-size: 0.9rem;
      padding: 10px 20px;
      border-radius: 999px;
      cursor: pointer;
      transition: background 0.2s ease, border-color 0.2s ease;
    }
    .copy-result-btn:hover {
      background: rgba(255, 255, 255, 0.16);
      border-color: rgba(255, 255, 255, 0.4);
    }
    .copy-result-btn.copied {
      border-color: rgba(160, 230, 180, 0.7);
      background: rgba(160, 230, 180, 0.16);
    }
  `;
  document.head.appendChild(style);
}

function setupDeckSwitcher() {
  if (document.getElementById("deckSwitcher")) return;
  const switcher = document.createElement("div");
  switcher.id = "deckSwitcher";
  switcher.className = "deck-switcher";
  switcher.setAttribute("role", "group");
  switcher.setAttribute("aria-label", "使用デッキの切り替え");

  const options = [
    { mode: "all", label: "全78枚（フルデッキ）" },
    { mode: "major", label: "大アルカナのみ（22枚）" }
  ];

  options.forEach(({ mode, label }) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "deck-mode-btn" + (deckMode === mode ? " active" : "");
    btn.dataset.mode = mode;
    btn.textContent = label;
    btn.addEventListener("click", () => {
      if (deckMode === mode) return;
      deckMode = mode;
      switcher.querySelectorAll(".deck-mode-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.mode === deckMode);
      });
      resetReading();
    });
    switcher.appendChild(btn);
  });

  if (shuffleBtn && shuffleBtn.parentNode) {
    shuffleBtn.parentNode.insertBefore(switcher, shuffleBtn);
  }
}

function setupCopyButton() {
  if (document.getElementById("copyResultBtn")) return;
  const resultEl = document.getElementById("result");
  if (!resultEl) return;

  const wrap = document.createElement("div");
  wrap.className = "copy-result-wrap";

  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.id = "copyResultBtn";
  copyBtn.className = "copy-result-btn";
  copyBtn.textContent = "📋 リーディング結果をコピー";

  copyBtn.addEventListener("click", async () => {
    const text = formatReadingForCopy();
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
    copyBtn.textContent = "✓ コピーしました";
    copyBtn.classList.add("copied");
    window.setTimeout(() => {
      copyBtn.textContent = "📋 リーディング結果をコピー";
      copyBtn.classList.remove("copied");
    }, 2200);
  });

  wrap.appendChild(copyBtn);

  const againBtn = document.getElementById("againBtn");
  if (againBtn && againBtn.parentNode) {
    againBtn.parentNode.insertBefore(wrap, againBtn);
  } else {
    resultEl.appendChild(wrap);
  }
}

function getActiveSourceDeck() {
  if (deckMode === "major") {
    if (typeof getCardsByFilter === "function") {
      return getCardsByFilter("major");
    }
    return TAROT_CARDS.filter((c) => c.suit === "major");
  }
  return TAROT_CARDS;
}


function formatReadingForCopy() {
  if (selected.some((c) => !c)) return "";

  const questionInput = document.getElementById("question");
  const question = questionInput ? questionInput.value.trim() : "";
  const deckLabel =
    deckMode === "major" ? "大アルカナのみ（22枚）" : "全78枚（フルデッキ）";

  const lines = [
    "【My Tarot — 3枚引きリーディング結果】",
    `使用デッキ：${deckLabel}`
  ];

  if (question) {
    lines.push(`今日の問い：「${question}」`);
  }

  lines.push("", "■ 引いたカード");

  selected.forEach((card, i) => {
    const pos = card.reversed ? "逆位置" : "正位置";
    lines.push(
      `・${positions[i]}：${card.name}（${pos}）［テーマ：${card.theme}］`
    );
  });

  lines.push("", "■ カード別の深い読み解き");

  selected.forEach((card, i) => {
    const isRev = card.reversed;
    const pos = isRev ? "逆位置" : "正位置";

    const meaning =
      isRev && card.reversedMeaning
        ? card.reversedMeaning
        : cardInterpretation(card);

    const symbolism =
      isRev && card.reversedSymbolism
        ? card.reversedSymbolism
        : card.symbolism;

    const psychology =
      isRev && card.reversedPsychology
        ? card.reversedPsychology
        : card.psychology;

    const spiritual =
      isRev && card.reversedSpiritual
        ? card.reversedSpiritual
        : card.spiritual;

    const reflection =
      isRev && card.reversedReflection
        ? card.reversedReflection
        : card.reflection;

    const action =
      isRev && card.reversedAction
        ? card.reversedAction
        : card.action;

    lines.push(
      `【${positions[i]}：${card.name}（${pos}）】`,
      `■ 基本の意味\n${meaning || ""}`,
      `■ 象徴の読み解き\n${symbolism || ""}`,
      `■ 心理的な意味\n${psychology || ""}`,
      `■ 精神的な意味\n${spiritual || ""}`,
      `■ 自分への問いかけ\n${reflection || ""}`,
      `■ 行動のヒント\n${action || ""}`,
      ""
    );
  });

  const connectionText =
    document.getElementById("connectionText")?.textContent || "";

  const actionText =
    document.getElementById("actionText")?.textContent || "";

  lines.push(
    "■ 3枚のつながり",
    connectionText,
    "",
    "■ 今日の行動のヒント",
    actionText
  );

  return lines.join("\n");
}


function shuffle(array) {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function getCardAction(card) {
  const raw =
    card.reversed && card.reversedAction ? card.reversedAction : card.action;
  return raw ? raw.replace(/。+$/, "") : "";
}

function buildConnectionText(selectedCards) {
  const [past, present, future] = selectedCards;
  const themes = selectedCards.map((c) => c.theme);
  const same = themes.every((t) => t === themes[0]);
  const pattern = selectedCards.map((c) => (c.reversed ? "R" : "U")).join("");

  if (same) {
    if (pattern === "UUU") {
      return (
        `3枚すべてに「${themes[0]}」という共通のテーマが力強く流れています。` +
        "過去から未来まで一貫している大切な主題であり、今の歩みを信じてそのまま深めていくタイミングです。"
      );
    }
    if (pattern === "RRR") {
      return (
        `3枚すべてが逆位置で、「${themes[0]}」という共通のテーマを示しています。` +
        "同じ課題に何度も立ち返っているサインかもしれません。外へ急ぐよりも、このテーマに対する前提や力の入れ方を静かに見直してみましょう。"
      );
    }
    return (
      `3枚すべてに「${themes[0]}」という共通のテーマが流れています。` +
      "正位置と逆位置が混ざり合っているのは、この主題を自分らしく扱い直す過渡期にあるからこそ。" +
      "引っかかりを感じる部分ほど、丁寧に整える価値があります。"
    );
  }

  const p = `「${past.theme}」`;
  const c = `「${present.theme}」`;
  const f = `「${future.theme}」`;

  const narratives = {
    UUU:
      `過去の${p}を土台に、現在の${c}が花開き、未来の${f}へとまっすぐにつながっています。` +
      "これまでの経験が無理なく次のステージを押し上げていく、穏やかで前向きな流れです。",
    RUU:
      `過去にあった${p}の揺らぎや未消化の思いを経て、現在の${c}で流れが整い、未来の${f}へと開かれていきます。` +
      "かつての遠回りや迷いも、今のあなたを支える大切な糧に変わり始めています。",
    URU:
      `過去の${p}から受け取った流れの中で、現在は${c}を見直し、立ち止まって整える局面にあります。` +
      `ここで丁寧に軌道修正を行うことで、未来の${f}がより確かな形で実を結んでいきます。`,
    UUR:
      `過去の${p}と現在の${c}は自然な流れで育っていますが、未来の${f}には少し慎重さや調整のサインが表れています。` +
      "今のうちに無理のないペース配分や前提を見直しておくことで、先の展開を軽やかに迎えられます。",
    RRU:
      `過去の${p}から続く停滞や見直しのテーマを、現在の${c}でまさに解きほぐしている最中です。` +
      `今抱えている違和感と丁寧に向き合うことが、未来の${f}へと抜ける確かな扉になります。`,
    RUR:
      `過去の${p}での試行錯誤を乗り越え、現在の${c}では確かな手応えを掴んでいます。` +
      `未来の${f}に向けては、焦らず足元を固めながら進むことで、せっかくの芽を無理なく育てていけます。`,
    URR:
      `過去の${p}で芽生えた流れに対し、現在の${c}から未来の${f}にかけては、一度立ち止まって内面を整える時期に入っています。` +
      "すぐに答えを出そうとせず、本音や優先順位を静かに選び直す時間を大切にしてみてください。",
    RRR:
      `過去の${p}、現在の${c}、未来の${f}のすべてが逆位置で現れています。` +
      "今は外に向かって大きく動くよりも、これまで背負ってきた思い込みや力みを手放し、内側を静かに整える再調整のタイミングです。"
  };

  return narratives[pattern];
}


function buildActionText(selectedCards) {
  const [past, present, future] = selectedCards;

  const pastAction = getCardAction(past);
  const presentAction = getCardAction(present);
  const futureAction = getCardAction(future);

  const pastMessage = past.reversed
    ? `過去のカードは「${pastAction}」という見直しを促しています。`
    : `過去のカードは「${pastAction}」という経験を振り返るヒントです。`;

  const presentMessage = present.reversed
    ? `今は「${presentAction}」ことを意識して、心や状況を整えてみましょう。`
    : `現在のカードが示す「${presentAction}」ことを、今日の中心にしてみましょう。`;

  const futureMessage = future.reversed
    ? `未来に向けては「${futureAction}」という視点を持ち、焦らず準備することが大切です。`
    : `その一歩が、未来の「${futureAction}」という可能性につながっていきます。`;

  return (
    "【過去から受け取るもの】" + pastMessage +
    "\n\n【今、大切にしたいこと】" + presentMessage +
    "\n\n【未来へつなぐもの】" + futureMessage +
    "\n\n【今日の小さな一歩】" +
    "3枚のメッセージから、今の自分が無理なくできることを一つ選んでみましょう。" +
    "まずは10分でできる行動から始めてみてください。"
  );
}


function updateProgress() {
  const count = selected.filter(Boolean).length;
  progress.textContent = `${count} / 3 枚`;
  if (count === 3) {
    stageTitle.textContent = "3枚のカードがそろいました";
    instruction.textContent = "カードのつながりを読み解いてみましょう。";
    showReading();
  } else {
    stageTitle.textContent = "直感でカードを選んでください";
    instruction.textContent = `${positions[nextSlot]}のカードを選んでください。残り${3 - count}枚です。`;
  }
}

function resetReading() {
  selected = [null, null, null];
  nextSlot = 0;
  deck = [];
  slots.forEach((slot) => {
    slot.classList.remove("flipped", "ready");
    slot.querySelector(".card-back").hidden = false;
    slot.querySelector(".revealed-card").hidden = true;
    slot.querySelector(".revealed-card").innerHTML = "";
    slot.disabled = true;
  });
  document.getElementById("result").hidden = true;
  progress.textContent = "0 / 3 枚";
  stageTitle.textContent = "カードをシャッフルしましょう";
  const countLabel = deckMode === "major" ? "大アルカナ22枚" : "全78枚";
  instruction.textContent = `${countLabel}をシャッフルすると、カードを選べるようになります。`;
  shuffleBtn.disabled = false;
  shuffleBtn.textContent = "✧　カードをシャッフル";
}

function startShuffle() {
  resetReading();
  const sourceDeck = getActiveSourceDeck();
  deck = shuffle(sourceDeck).map((card) => ({
    ...card,
    reversed: Math.random() < 0.35
  }));
  slots.forEach((slot) => {
    slot.disabled = false;
    slot.classList.add("ready");
  });
  shuffleBtn.textContent = "シャッフル済み";
  shuffleBtn.disabled = true;
  stageTitle.textContent = "直感でカードを選んでください";
  instruction.textContent = "過去の位置から、カードを1枚ずつ選びます。";
}

function reveal(slotIndex) {
  if (!deck.length || selected[slotIndex] || nextSlot !== slotIndex || nextSlot > 2) return;
  const card = deck[nextSlot];
  selected[slotIndex] = card;
  const slot = slots[slotIndex];
  const face = slot.querySelector(".revealed-card");
  const isReversed = card.reversed;
  face.className = "revealed-card" + (isReversed ? " reversed" : "");
  face.innerHTML = `
    <span class="roman">${card.roman}</span>
    <span class="symbol">${card.symbol}</span>
    <span class="card-title">${card.name}</span>
    <span class="orientation">${isReversed ? "逆位置" : "正位置"}</span>`;
  slot.classList.add("flipped");
  window.setTimeout(() => {
    slot.querySelector(".card-back").hidden = true;
    face.hidden = false;
    slot.classList.remove("ready");
    slot.disabled = true;
  }, 220);
  nextSlot++;
  updateProgress();
}

function cardInterpretation(card) {
  if (!card.reversed) {
    return `${card.meaning} この位置では「${card.keywords}」というテーマが、自然に表れていた／表れている／育っていく可能性を示します。`;
  }
  return `このカードのテーマ「${card.keywords}」が、内側に向いていたり、過剰になっていたり、まだ十分に活かされていない可能性があります。${card.meaning} 逆位置は否定ではなく、見直しや調整の視点として受け取ってください。`;
}

function showReading() {
  const result = document.getElementById("result");

  const question = document.getElementById("question").value.trim();
  const deckSuffix = deckMode === "major" ? "（大アルカナ22枚使用）" : "";
  document.getElementById("questionEcho").textContent =
    question
      ? `あなたの問い：「${question}」${deckSuffix}`
      : `問いを限定せず、今の自分へのメッセージとして読みます。${deckSuffix}`;

  const list = document.getElementById("cardMeanings");
  list.innerHTML = "";

  selected.forEach((card, i) => {
    const article = document.createElement("article");
    article.className = "meaning-card";

    const title = document.createElement("div");
    title.className = "meaning-card-head";

    const symbol = document.createElement("span");
    symbol.className = "mini-symbol";
    symbol.textContent = card.symbol;

    const heading = document.createElement("h3");
    heading.textContent = `${positions[i]}：${card.name}`;

    const tag = document.createElement("span");
    tag.className = card.reversed ? "position-tag reversed" : "position-tag";
    tag.textContent = card.reversed ? "逆位置" : "正位置";

    title.append(symbol, heading, tag);
    article.append(title);

    function addSection(label, content) {
      const section = document.createElement("section");
      section.className = "deep-reading-section";

      const h4 = document.createElement("h4");
      h4.textContent = label;

      const p = document.createElement("p");
      p.textContent = content || "このカードの詳しい解説は、今後追加します。";

      section.append(h4, p);
      article.append(section);
    }

    const isReversed = card.reversed;

    addSection(
      "基本の意味",
      isReversed && card.reversedMeaning
        ? card.reversedMeaning
        : cardInterpretation(card)
    );

    addSection(
      "① 象徴の読み解き",
      isReversed && card.reversedSymbolism
        ? card.reversedSymbolism
        : card.symbolism
    );

    addSection(
      "② 心理的な意味",
      isReversed && card.reversedPsychology
        ? card.reversedPsychology
        : card.psychology
    );

    addSection(
      "③ 精神的な意味",
      isReversed && card.reversedSpiritual
        ? card.reversedSpiritual
        : card.spiritual
    );

    addSection(
      "④ 自分への問いかけ",
      isReversed && card.reversedReflection
        ? card.reversedReflection
        : card.reflection
    );

    addSection(
      "⑤ 行動のヒント",
      isReversed && card.reversedAction ? card.reversedAction : card.action
    );

    list.append(article);
  });

  document.getElementById("connectionText").textContent =
    buildConnectionText(selected);
  document.getElementById("actionText").textContent =
    buildActionText(selected);

  result.hidden = false;
  result.scrollIntoView({ behavior: "smooth", block: "start" });
}

injectEnhancedStyles();
setupDeckSwitcher();
setupCopyButton();

slots.forEach((slot, index) =>
  slot.addEventListener("click", () => reveal(index))
);
shuffleBtn.addEventListener("click", startShuffle);
document.getElementById("resetBtn").addEventListener("click", resetReading);
document.getElementById("againBtn").addEventListener("click", () => {
  resetReading();
  window.scrollTo({ top: 0, behavior: "smooth" });
});
resetReading();
