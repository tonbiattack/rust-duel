# Rust Duel

Rust のコンパイル挙動を短時間で予測する学習クイズです。短いコードを見て、コンパイルが通るか、失敗するならどのエラーかを当てます。回答すると、rustc が実際に出力する診断、なぜそうなるか、修正方法、誤解しやすい点をその場で日英で確認できます。

A Rust quiz focused on predicting compiler behavior. Read a short snippet, decide whether it compiles, and when it fails identify the compiler error. After every answer you can read the real rustc diagnostic, why it happens, how to fix it, and the usual trap in Japanese and English.

- 公開 URL: https://tonbiattack.github.io/rust-duel/
- リポジトリ: https://github.com/tonbiattack/rust-duel

## 特徴

- **100 問の独自問題**（所有権・借用・ライフタイム・型・Trait・パターン・Option/Result・スマートポインタ・並行性・async）
- **実際の rustc で検証済み**：すべての期待結果（コンパイル可否・エラーコード・標準出力）を固定版 rustc で検証しています
- **4 つの出題形式**：コンパイル可否、エラー原因、修正案、出力予測
- **所有権の可視化**：図解付き問題では行ごとの moves / borrows / drops を表示
- **日英切替**、キーボード操作、モバイル対応、色覚に依存しない表示
- **1 クリックで開始**：既定の条件のまますぐ始められ、出題条件の変更は任意で畳んでいます
- **手応えのあるフィードバック**：正誤に合わせた画面の反応と効果音（設定でオフにできます）
- **結果のランク**：正答率から S / A / B / C を判定し、次のランクまでに必要な正解数を表示
- **遊び方は任意**：タイトル画面とプレイ中の「遊び方」からいつでも開け、閉じると元の状態に戻ります
- **表示と音の設定**：テーマ（端末に合わせる / ダーク / ライト）と効果音を切り替え可能
- **学習記録**：正答率・連続正解・復習待ち・ラウンド履歴を localStorage に保存（スキーマはバージョン管理）
- **静的サイト**：バックエンド・外部 API・認証なし。

## クイックスタート

Node.js 22 以上が必要です。

```bash
npm install
npm run dev        # http://localhost:5173/ で開発サーバー
npm run test       # ユニットテスト (Vitest)
npm run typecheck  # 型チェック
npm run lint       # ESLint
npm run build      # dist/ を生成
npm run preview    # 本番ビルドを http://localhost:4173/rust-duel/ で確認
```

問題データを rustc で検証するには Rust が必要です。

```bash
rustup install 1.100.0
npm run verify:questions
```

## 問題の追加

問題は `src/data/questions/<category>.json` に JSON の配列として置きます。スキーマは `schema/question.schema.json` です。

1. 短く独立した完全なプログラム（または `crateType: "lib"` のライブラリ）を書く。
2. `id` は一意な kebab-case、`category` / `difficulty` / `kind` を設定する。
3. `compiles` / `errorCode`（失敗時）を書く。`kind` が `compile` 以外なら `choices` と `answer` も必要。
4. 解説は `explanation` / `why` / `pitfall` を日英で書く。既存教材の文章や問題をコピーしない。
5. `references` に公式資料（`https://doc.rust-lang.org/...`）を付ける。
6. `node scripts/verify-questions.mjs --file src/data/questions/<category>.json --update-diagnostics` で診断文を実測値に更新し、同ファイルを再検証する。
7. `node scripts/verify-questions.mjs` で全体を検証し、`npm run verify` を通す。

図解付き問題（Issue #4）は `diagram` に `steps`（コード行・状態・注記）を書きます。詳しくは `docs/SPEC.md` を参照してください。

## アーキテクチャ

| ディレクトリ          | 役割                                           |
| --------------------- | ---------------------------------------------- |
| `src/components/`     | 画面と部品（タイトル・プレイ・結果・復習）     |
| `src/data/questions/` | カテゴリ別の問題データ（UI と分離）            |
| `src/lib/`            | ゲーム進行・保存・多言語・ハイライト・問題索引 |
| `src/types/`          | 問題と状態の型                                 |
| `schema/`             | 問題データの JSON Schema                       |
| `scripts/`            | rustc 検証スクリプトと toolchain 固定          |
| `tests/`              | Vitest（ロジック・データ・DOM）                |
| `e2e/`                | Playwright（開始→回答→結果→復習→言語切替）     |

## GitHub Pages への公開

`.github/workflows/` の CI がスクリーンを検証し、`main` への push で GitHub Pages にデプロイします。公開 URL はサブパス `/rust-duel/` です（`vite.config.ts` の `base` を参照）。

ローカルで公開ビルドを確認するには:

```bash
npm run build
npm run preview -- --port 4173
# http://localhost:4173/rust-duel/
```

## 開発手順

```bash
npm run format:check
npm run verify           # typecheck + lint + test + build
npm run test:e2e         # 要: npx playwright install chromium
```

詳細は [CONTRIBUTING.md](CONTRIBUTING.md) と [docs/SPEC.md](docs/SPEC.md) を参照してください。

## ライセンス

[MIT](LICENSE) — Copyright (c) 2026 tonbiattack

## 謝辞

UI の構成とテストの方針は [Type Duel](https://github.com/tonbiattack/type-duel)（MIT License）を参考にしています。Type Duel 由来のコードを再利用する場合は、その著作権表示とライセンス本文を保持してください。

---

## English

### Quick start

```bash
npm install
npm run dev
```

`npm install` with Node.js 22 or newer. `npm run preview` serves the production build at `/rust-duel/` to match GitHub Pages.

### Adding questions

Questions live in `src/data/questions/<category>.json` and follow `schema/question.schema.json`. Every question must compile or fail for the reason it claims; verify with:

```bash
node scripts/verify-questions.mjs --file src/data/questions/<category>.json
```

The checker uses a pinned rustc toolchain (`scripts/rust-toolchain.json`), rejection-tests every question in its own temporary directory, and compares the primary error code. See [docs/SPEC.md](docs/SPEC.md) for the full field reference.

### License

MIT — see [LICENSE](LICENSE).
