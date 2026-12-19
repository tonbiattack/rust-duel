/**
 * UI 文字列の日英切替。
 *
 * 問題データは `Localized`（ja/en の両方）を必ず持つが、UI の固定文言は
 * このファイルに集約する。`lang` は localStorage に保存し、問題文と同じく
 * 日英を切り替えられる。
 */
import { DEFAULT_LANG } from "./config";

export type UiLang = "ja" | "en";

type Dict = Record<string, { ja: string; en: string }>;

export const strings: Dict = {
  appTitle: { ja: "Rust Duel", en: "Rust Duel" },
  skipToContent: { ja: "本文へスキップ", en: "Skip to content" },
  portfolioLink: { ja: "他のアプリを見る", en: "See other apps" },
  portfolioLinkLabel: {
    ja: "他のアプリを見る（新しいタブで開きます）",
    en: "See other apps (opens in a new tab)",
  },
  appTagline: {
    ja: "Rust のコンパイル挙動を、短時間で予測する。",
    en: "Predict what rustc does, fast.",
  },
  appTagline2: {
    ja: "所有権・借用・ライフタイムから async まで。1 ラウンド 10 問。",
    en: "Ownership, borrowing, lifetimes, and async. 10 questions per round.",
  },
  language: { ja: "言語", en: "Language" },
  switchToEnglish: { ja: "English", en: "English" },
  switchToJapanese: { ja: "日本語", en: "日本語" },
  start: { ja: "開始", en: "Start" },
  category: { ja: "カテゴリ", en: "Category" },
  difficulty: { ja: "難易度", en: "Difficulty" },
  kind: { ja: "形式", en: "Format" },
  allCategories: { ja: "すべて", en: "All" },
  allDifficulties: { ja: "すべて", en: "All" },
  allKinds: { ja: "すべて", en: "All" },
  codeLabel: { ja: "Rust コード", en: "Rust code" },
  round: { ja: "ラウンド", en: "Round" },
  review: { ja: "復習", en: "Review" },
  chooseMode: { ja: "出題条件を選ぶ", en: "Choose what to practice" },
  chooseModeHelp: {
    ja: "カテゴリ・難易度・形式を選び、10 問のラウンドを始める。",
    en: "Pick a category, difficulty, and format, then start a 10-question round.",
  },
  startRound: { ja: "ラウンドを始める", en: "Start round" },
  startReview: { ja: "復習を始める", en: "Start review" },
  reviewEmpty: {
    ja: "復習できる問題はまだありません。",
    en: "No questions to review yet.",
  },
  reviewHelp: {
    ja: "間違えた問題を解き直す。正解を続けると復習対象から外れる。",
    en: "Redo questions you got wrong. Correct answers remove them from review.",
  },
  progress: { ja: "進捗", en: "Progress" },
  progressSolved: { ja: "回答済み", en: "Answered" },
  progressCorrect: { ja: "正解", en: "Correct" },
  accuracy: { ja: "正解率", en: "Accuracy" },
  accuracyOverall: { ja: "全体の正解率", en: "Overall accuracy" },
  accuracyPerQuestion: { ja: "問題ごとの正解率", en: "Accuracy by question" },
  reviewQueue: { ja: "復習待ち", en: "To review" },
  question: { ja: "問題", en: "Question" },
  of: { ja: "/", en: "/" },
  score: { ja: "スコア", en: "Score" },
  canCompile: { ja: "コンパイルできる", en: "Compiles" },
  cannotCompile: { ja: "コンパイルできない", en: "Does not compile" },
  choiceCompiles: { ja: "コンパイルできる", en: "Compiles" },
  choiceDoesNotCompile: { ja: "コンパイルできない", en: "Does not compile" },
  answer: { ja: "回答", en: "Answer" },
  verify: { ja: "判定", en: "Check" },
  next: { ja: "次へ", en: "Next" },
  lastQuestion: { ja: "結果を見る", en: "See results" },
  correct: { ja: "正解", en: "Correct" },
  incorrect: { ja: "不正解", en: "Incorrect" },
  explanation: { ja: "解説", en: "Explanation" },
  why: { ja: "なぜそうなるか", en: "Why" },
  fix: { ja: "修正例", en: "Fix" },
  pitfall: { ja: "誤解しやすい点", en: "Common pitfall" },
  references: { ja: "公式資料", en: "Official references" },
  rustcDiagnostic: { ja: "rustc の診断", en: "rustc diagnostic" },
  diagram: { ja: "所有権の図解", en: "Ownership diagram" },
  line: { ja: "行", en: "Line" },
  keyHint: {
    ja: "1〜{count} キーで回答、Enter で次へ",
    en: "Press 1–{count} to answer, Enter for next",
  },
  keyHintCompile: {
    ja: "1 = コンパイルできる / 2 = コンパイルできない",
    en: "1 = compiles / 2 = does not compile",
  },
  resultTitle: { ja: "結果", en: "Results" },
  resultCorrectOf: { ja: "{correct} / {total} 問正解", en: "{correct} / {total} correct" },
  retry: { ja: "もう一度", en: "Try again" },
  maxStreakLabel: { ja: "最大連続正解", en: "Best streak" },
  consecutiveUnit: { ja: "連続", en: "in a row" },
  averageAnswerTime: { ja: "平均回答時間", en: "Average answer time" },
  secondsUnit: { ja: "秒", en: "s" },
  backToTitle: { ja: "条件を選び直す", en: "Change options" },
  reviewMissed: { ja: "間違えた問題を復習", en: "Review missed questions" },
  resultsByQuestion: { ja: "問題ごとの結果", en: "Per-question results" },
  statusCorrect: { ja: "正解", en: "Correct" },
  statusIncorrect: { ja: "不正解", en: "Incorrect" },
  statusUnanswered: { ja: "未回答", en: "Unanswered" },
  clearProgress: { ja: "学習記録を消す", en: "Clear progress" },
  clearProgressConfirm: {
    ja: "学習記録と設定を消しますか？",
    en: "Clear saved progress and settings?",
  },
  yes: { ja: "はい", en: "Yes" },
  cancel: { ja: "やめる", en: "Cancel" },
  quit: { ja: "やめる", en: "Quit" },
  footerApps: { ja: "他のアプリを見る", en: "More apps" },
  savedLocally: {
    ja: "進捗はこのブラウザに保存される。",
    en: "Progress is saved in this browser.",
  },
  notEnoughQuestions: {
    ja: "条件に合う問題がありません。条件を変えてください。",
    en: "No questions match these options.",
  },
  errorCodeLine: { ja: "主要エラーコード: {code}", en: "Main error code: {code}" },
  noErrorCode: { ja: "エラーなし", en: "No error" },
  compileStatus: { ja: "このコードはコンパイルできる", en: "This code compiles" },
  compileStatusFail: {
    ja: "このコードはコンパイルできない",
    en: "This code does not compile",
  },
  output: { ja: "出力", en: "Output" },
  expectedOutput: { ja: "期待される出力", en: "Expected output" },
  questionKindErrorCause: {
    ja: "このコードがコンパイルできない原因は？",
    en: "Why does this code fail to compile?",
  },
  questionKindFixChoice: {
    ja: "コンパイルが通るように直すには？",
    en: "Which change makes this compile?",
  },
  questionKindOutput: {
    ja: "このプログラムの標準出力は？",
    en: "What does this program print to stdout?",
  },
  yourAnswer: { ja: "あなたの回答", en: "Your answer" },
  correctAnswer: { ja: "正解", en: "Correct answer" },
  reviewTitle: { ja: "復習と進捗", en: "Review & progress" },
  categoryBreakdown: { ja: "カテゴリ別の成績", en: "By category" },
  difficultyBreakdown: { ja: "難易度別の成績", en: "By difficulty" },
  allCategoriesButton: { ja: "すべてのカテゴリ", en: "All categories" },
  lastRound: { ja: "直前のラウンド", en: "Last round" },
  answered: { ja: "回答済み", en: "answered" },
  notStarted: { ja: "まだ回答がありません", en: "No answers yet" },
  howToPlay: { ja: "操作方法", en: "How to play" },
  selectOne: { ja: "1 つ選ぶ", en: "Pick one" },
  summary: { ja: "集計", en: "Summary" },
  expandAllSteps: { ja: "全ステップを表示", en: "Show all steps" },
  layout: { ja: "レイアウト", en: "Layout" },
  reviewSession: { ja: "復習", en: "Review" },
  standardSession: { ja: "ラウンド", en: "Round" },
  reviewSessionDone: {
    ja: "復習完了。間違えた問題が残っている場合は復習で再挑戦できる。",
    en: "Review done. Questions you missed stay in the review queue.",
  },
  toggleTheme: { ja: "テーマ", en: "Theme" },
  themeDark: { ja: "ダーク", en: "Dark" },
  themeLight: { ja: "ライト", en: "Light" },
  themeSystem: { ja: "端末に合わせる", en: "System" },
  questionCount: { ja: "{count} 問", en: "{count} questions" },
  changeOptions: { ja: "出題条件を変更する（任意）", en: "Change the options (optional)" },
  resetOptions: { ja: "条件をリセット", en: "Reset options" },
  openHelp: { ja: "遊び方", en: "How to play" },
  close: { ja: "閉じる", en: "Close" },
  soundOn: { ja: "効果音: オン", en: "Sound: on" },
  soundOff: { ja: "効果音: オフ", en: "Sound: off" },
  displayAndSound: { ja: "表示と音", en: "Display & sound" },
  rankLabel: { ja: "ランク", en: "Rank" },
  rankS: { ja: "完璧！", en: "Flawless!" },
  rankA: { ja: "あと一歩！", en: "Almost there!" },
  rankB: { ja: "いい調子！", en: "Nice momentum!" },
  rankC: { ja: "次はきっと！", en: "Next time for sure!" },
  rankGoal: {
    ja: "次のランク {rank} まで、あと {needed} 問正解",
    en: "{needed} more correct for rank {rank}",
  },
  rankTop: { ja: "最高ランクに到達！", en: "Top rank reached!" },
  helpTitle: { ja: "遊び方", en: "How to play" },
  helpRuleTitle: { ja: "ルール", en: "The rules" },
  helpRuleText: {
    ja: "短い Rust コードを見て、コンパイルできるか・エラーの原因は何か・出力は何かを予想して答える。1 ラウンドは 10 問。答えると、その場で理由・直し方・rustc の診断を確認できる。",
    en: "Read a short Rust snippet and predict whether it compiles, what the error is, or what it prints. A round is 10 questions. Each answer shows the reason, the fix, and the rustc diagnostic right away.",
  },
  helpControlsTitle: { ja: "操作", en: "Controls" },
  helpControlsText: {
    ja: "1〜9: 回答を選ぶ / Enter: 次の問題へ / Esc: やめる / ? または H: この説明を開く。ボタンを押しても同じことができる。",
    en: "1–9: pick an answer / Enter: next question / Esc: quit / ? or H: open this help. Buttons do the same thing.",
  },
  helpExampleTitle: { ja: "例", en: "Example" },
  helpExampleText: {
    ja: "`String` を代入して元の変数を使うと、コンパイルエラーになる。「コンパイルできない」を選び、解説でムーブの理由を確認する。",
    en: 'Assign a `String` and use the original variable: it fails to compile. Pick "Does not compile" and read why it moved.',
  },
  helpTipsTitle: { ja: "コツ", en: "Tips" },
  helpTipsText: {
    ja: "間違えた問題は「復習」からやり直せる。正解を 2 回続けると復習対象から外れる。進捗はこのブラウザに保存される。",
    en: "Redo missed questions from Review. Two correct answers in a row remove them from review. Progress is saved in this browser.",
  },
};

/** 対応言語。 */
export function isUiLang(value: unknown): value is UiLang {
  return value === "ja" || value === "en";
}

export function normalizeUiLang(value: unknown): UiLang {
  return isUiLang(value) ? value : DEFAULT_LANG;
}

/** 文字列を取得し、`{name}` プレースホルダを展開する。 */
export function t(lang: UiLang, key: string, params?: Record<string, string | number>): string {
  const entry = strings[key];
  let value = entry === undefined ? key : entry[lang];
  if (params !== undefined) {
    for (const [name, replacement] of Object.entries(params)) {
      value = value.replaceAll(`{${name}}`, String(replacement));
    }
  }
  return value;
}

/** 辞書キーの存在確認（テスト用）。 */
export function hasKey(key: string): boolean {
  return strings[key] !== undefined;
}

/** 全キー一覧（テスト用）。 */
export function allKeys(): string[] {
  return Object.keys(strings);
}
