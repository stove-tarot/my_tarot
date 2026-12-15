/**
 * タロット全78枚 統合デッキ定義（Tarot Deck）
 *
 * 【HTMLでの読み込み順序】
 * 1. major_cards.js     (MAJOR_CARDS)
 * 2. wands_cards.js     (WANDS_CARDS)
 * 3. cups_cards.js      (CUPS_CARDS)
 * 4. swords_cards.js    (SWORDS_CARDS)
 * 5. pentacles_cards.js (PENTACLES_CARDS)
 * 6. tarot_deck.js      (本ファイル：TAROT_CARDS を生成)
 * 7. アプリ本体JS        (shuffle(TAROT_CARDS) 等)
 *
 * ※ 文言修正は各スートファイル側のみ編集すれば自動的に全デッキへ反映されます。
 */

const RAW_TAROT_DECK = [
  ...(typeof MAJOR_CARDS !== "undefined" ? MAJOR_CARDS : []),
  ...(typeof WANDS_CARDS !== "undefined" ? WANDS_CARDS : []),
  ...(typeof CUPS_CARDS !== "undefined" ? CUPS_CARDS : []),
  ...(typeof SWORDS_CARDS !== "undefined" ? SWORDS_CARDS : []),
  ...(typeof PENTACLES_CARDS !== "undefined" ? PENTACLES_CARDS : [])
];

/**
 * カード表面（.roman）に表示するラベルを生成する
 * 大アルカナ: "0" 〜 "XXI" / 小アルカナ: "ACE", "2"〜"10", "PAGE", "KNIGHT", "QUEEN", "KING"
 */
function formatCardRomanLabel(card) {
  if (card.roman) return card.roman;
  if (card.suit === "major") return String(card.rank);
  return String(card.rank).toUpperCase();
}

/**
 * アプリ互換プロパティ（roman 等）と管理用メタデータを自動付与した全78枚配列
 * @type {Array<Object>}
 */
const TAROT_CARDS = RAW_TAROT_DECK.map((card, index) => ({
  id: `${card.suit}_${String(card.rank).toLowerCase()}`,
  index,
  arcana: card.suit === "major" ? "major" : "minor",
  roman: formatCardRomanLabel(card),
  ...card
}));

// エイリアス（別名参照用）
const TAROT_DECK = TAROT_CARDS;

/**
 * ID指定でカードを取得するヘルパー関数
 * @param {string} id - 例: "major_0", "wands_ace", "cups_2"
 * @returns {Object|undefined}
 */
function getCardById(id) {
  return TAROT_CARDS.find((card) => card.id === id);
}

/**
 * スート・アルカナ指定でカードを絞り込むヘルパー関数
 * @param {"all"|"major"|"minor"|"wands"|"cups"|"swords"|"pentacles"} filter
 * @returns {Array<Object>}
 */
function getCardsByFilter(filter = "all") {
  if (filter === "all") return TAROT_CARDS;
  if (filter === "major" || filter === "minor") {
    return TAROT_CARDS.filter((card) => card.arcana === filter);
  }
  return TAROT_CARDS.filter((card) => card.suit === filter);
}
