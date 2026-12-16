# Rust Duel 仕様

## 目的

Rust のコンパイル挙動を短時間で予測する能力を鍛える学習サイト。コードを読んで「コンパイルが通るか / どのエラーか / なぜか / どう直すか」を推論する。

## 画面

| 画面 | 役割 |
| --- | --- |
| タイトル | 既定条件のまま 1 クリックでラウンド開始。出題条件の変更は任意で畳む。復習画面へ。全体成績と表示・音の設定 |
| プレイ | 問題コード表示、回答（2択または4択）、回答後に解説・rustc 診断・図解・参照リンクを表示。回答の正誤に応じた画面の反応と効果音 |
| 結果 | 得点、正答率、最大連続正解、平均回答時間、正答率のランク（S/A/B/C）と次のランクまでの目安、誤答一覧。同じ形式で再挑戦・誤答だけ復習・タイトルへ |
| 復習 | 学習記録の集計、カテゴリ別成績、ラウンド履歴、復習待ち問題から復習開始、記録の初期化 |
| 遊び方（ダイアログ） | タイトル画面とプレイ中から開ける任意の説明。開閉しても進行や回答状態を変えない |

## ゲーム進行（`src/lib/game.ts`）

- 1 ラウンドは 10 問（`QUESTIONS_PER_ROUND`）。
- 形式は `round`（カテゴリ・難易度・形式の絞り込み）と `review`（復習待ちの ID）。復習は最大 10 問（`REVIEW_MAX_QUESTIONS`）。
- 抽選 `pickWithHistory` は直近の出題（`recentQuestionIds`、最大 80 件）を避ける。候補が足りない場合は重複許容ではなく別途フォールバックする。
- 回答は 1 問の 1 回きり。回答後に「次の問題へ」。最後の回答では `finished` になり結果画面へ。
- 回答時間は `withDuration` で `durationMs` に記録され、平均回答時間の表示に使う。
- 結果のランクは `src/lib/rank.ts` の `rankForAccuracy`（S: 90% 以上、A: 75% 以上、B: 50% 以上、C: それ未満）で判定し、`nextRankGoal` が次のランクと必要な正解数を返す。
- 回答の正誤は `src/lib/sound.ts` の `playFeedback` で短い効果音を鳴らす（設定 `sound` が true のときのみ）。

## 問題データ（`schema/question.schema.json`）

- `id`（一意な kebab-case）、`category`、`difficulty`（beginner / intermediate / advanced）、`kind`（compile / error-cause / fix-choice / output）
- `code`（独立して検証できる完全なプログラム。`crateType: "lib"` も可）
- `compiles`（bool）、`errorCode`（`EXXXX` または null）、`diagnostic`（rustc の主要診断。検証スクリプトが実測から生成）
- `prompt`、`choices`（`id` / `label{ja,en}` / `code` 任意）、`answer`（正解の choice id）
- `explanation` / `why` / `pitfall`（日英）、`fix`（修正後のコード、任意）、`references`（公式 URL）
- `diagram`（行と状態の対応。`states` の値は alive / moved / borrowed / borrowed_mut / dropped / uninit）
- `expectedOutput`（kind: output の標準出力期待値）

`kind: compile` は二択（コンパイル可否）で、`choices` / `answer` を持たない。`error-cause` / `fix-choice` / `output` は `choices` / `answer` 必須。失敗例（`compiles: false`）は `errorCode` 必須、成功例は `errorCode: null`。

## 問題検証（`scripts/verify-questions.mjs`）

- 問題ごとに独立した一時ディレクトリで `rustc --edition=2024 --error-format=json` を実行する。
- 成功例は終了コード 0、失敗例は非 0 かつ期待の主要エラーコード一致を要求する。無関係な構文エラーでの誤合格を防ぐ。
- タイムアウト・コンパイラクラッシュ・診断なしは「想定エラー」として扱わない。
- 固定 toolchain は `scripts/rust-toolchain.json`（現在 rustc 1.100.0 / edition 2024）。`rust-toolchain.toml` と CI workflow も同じ値に揃える。
- `kind: output` の決定的な問題だけ、コンパイル後に実行して `expectedOutput` と標準出力を比較する。
- JSON Schema、ID 重複、日英翻訳、選択肢具合、参照 URL 形式（`https://doc.rust-lang.org/`）、図解の行範囲をチェックする。

## 保存（`src/lib/storage.ts`）

- localStorage のキー接頭辞は `rust-duel:v1`、スキーマ版は `STORAGE_SCHEMA_VERSION = 1`。
- 保存項目は設定（言語・テーマ・効果音）、問題ごとの回答記録（正解数・不正解数・連続正解・最終回答時刻など）、カテゴリ集計、ラウンド履歴（最大 50 件、新しい順）、直近の出題 ID（最大 80 件）。
- 壊れたデータやスキーマ版違いは安全に捨てて空の状態から始める。
- 目標は「復習待ち」= 直近で不正解または連続正解が 2 回未満の問題（`REVIEW_MASTERED_STREAK = 2`）。

## アクセシビリティ

- 全画面でスキップリンク（本文へスキップ）。
- ボタン・選択肢は `aria-pressed`、選択肢の正誤は色だけでなく文字ラベル（正解 / 不正解）で示す。
- コード行の図解は行番号で対応し、選択行を `aria-pressed` で示す。
- キーボード: 数字キーで回答、Enter で次へ、Esc でやめる、`?` または `H` で遊び方ダイアログを開く。ダイアログは Esc で閉じる。
- `prefers-color-scheme` と `data-theme` でライト/ダーク切替（タイトル画面の設定からも変更可能）、`prefers-reduced-motion` でアニメーションとトランジションを無効化。
- レスポンシブ: 640px 以下で選択肢と結果統計を 1〜2 列に。

## ビルドと公開

- Vite。開発時はルート配信、ビルドと preview は `/rust-duel/`（GitHub Pages のサブパス）。
- 静的サイトのみで、外部 API・バックエンド・認証は不使用。
- CI（`.github/workflows/`）で問題検証・フロントテスト・ビルド後に GitHub Pages へデプロイする。
