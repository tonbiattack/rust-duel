# Contribution Guide

Rust Duel へのコントリビュート手順です。

## 開発環境

- Node.js 22 以上
- Rust（問題データを検証する場合）: `rustup install 1.100.0`

```bash
npm install
npm run dev
```

## 変更の確認

作業前に次を実行し、すべて成功する状態にしてください。

```bash
npm run verify          # typecheck + lint + test + build
npm run format:check
```

問題データを追加・変更した場合は、rustc で全件を検証します。

```bash
rustup install 1.100.0
node scripts/verify-questions.mjs                 # 全件
node scripts/verify-questions.mjs --file src/data/questions/lifetime.json
node scripts/verify-questions.mjs --file src/data/questions/lifetime.json --update-diagnostics
```

`--update-diagnostics` は失敗例の `diagnostic`（rustc の主要診断メッセージ）を実測値で書き戻します。コードを変えたら必ず実行してください。

E2E テスト（Playwright）:

```bash
npx playwright install chromium
npm run test:e2e
```

## 問題の追加

1. `src/data/questions/<category>.json` に問題を追加（`schema/question.schema.json` 準拠）。
2. 独立してコンパイルできるコードにする（`crateType: "lib"` も可）。
3. `compiles`、`errorCode`、`kind`、`explanation` / `why` / `pitfall`（日英）、`references` を埋める。
4. `node scripts/verify-questions.mjs --file <path>` が通ることを確認する。
5. `npm run verify` と `npm run format:check` を通す。

足し方の詳細は [README.md](README.md) と [docs/SPEC.md](docs/SPEC.md) を参照してください。

## プルリクエスト

- 変更の目的と確認したコマンドを書く。
- 失敗した検証があれば隠さず書く。
- 既存のライセンス（MIT）と、Type Duel 由来コードの MIT 著作権表示を保持する。
