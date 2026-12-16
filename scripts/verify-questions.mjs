#!/usr/bin/env node
/**
 * 全問題を実際の rustc で検証する品質ゲート。
 *
 * 使い方:
 *   node scripts/verify-questions.mjs                 # 全件を JSON Schema + rustc で検証
 *   node scripts/verify-questions.mjs --file <json>   # 1 ファイルだけ検証
 *   node scripts/verify-questions.mjs --lint-only     # rustc は実行せず schema/整合性のみ
 *   node scripts/verify-questions.mjs --id <id>       # 1 問だけ rustc 検証（デバッグ用）
 *   node scripts/verify-questions.mjs --update-diagnostics  # 診断文を実測値で更新
 *
 * 設計:
 * - 問題ごとに独立した一時ディレクトリで `rustc --edition=2024 --error-format=json` を実行。
 *   作業ディレクトリと出力先は問題ごとに新規作成し、別問題の生成物を混ぜない。
 * - 成功例: 終了コード 0 を要求。
 * - 失敗例: 終了コード非 0 かつ期待する主要エラーコード（error[EXXXX]）が出ることを要求。
 *   構文エラー等の無関係な診断で「失敗したから合格」になるのを防ぐ。
 * - 固定版の toolchain と、実行した rustc のバージョンが一致しない場合は失敗する。
 * - タイムアウト・コンパイラのクラッシュは「想定エラー」として扱わない。
 * - 標準ライブラリのみ。生成したバイナリはテスト用に実行する場合でも
 *   `kind: output` の決定的な例に限る（ユーザー入力コードは実行しない）。
 */
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const QUESTIONS_DIR = join(ROOT, "src", "data", "questions");
const SCHEMA_PATH = join(ROOT, "schema", "question.schema.json");
const TOOLCHAIN_PATH = join(ROOT, "scripts", "rust-toolchain.json");
const TIMEOUT_MS = 60_000;

const args = process.argv.slice(2);
const hasFlag = (name) => args.includes(name);
const argValue = (name) => {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
};

const fileArg = argValue("--file");
const idArg = argValue("--id");
const lintOnly = hasFlag("--lint-only");
const updateDiagnostics = hasFlag("--update-diagnostics");

function log(message) {
  process.stdout.write(`${message}\n`);
}
function fail(message) {
  process.stderr.write(`${message}\n`);
}

/** 固定 toolchain を読み、ローカル rustc が一致することを確認する。 */
async function loadToolchain() {
  const pinned = JSON.parse(await readFile(TOOLCHAIN_PATH, "utf8"));
  const rustcVersion = await run("rustc", ["--version"]).catch(() => null);
  return { pinned, localRustc: rustcVersion?.stdout.trim() ?? null };
}

/** 同期風に結果を返すコマンド実行ヘルパー。 */
function run(command, commandArgs, options = {}) {
  return new Promise((resolvePromise) => {
    const child = spawn(command, commandArgs, {
      cwd: options.cwd,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    const stdout = [];
    const stderr = [];
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, options.timeoutMs ?? TIMEOUT_MS);
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.on("error", (error) => {
      clearTimeout(timer);
      resolvePromise({ error, code: -1, stdout: "", stderr: String(error) });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolvePromise({
        code,
        timedOut,
        stdout: Buffer.concat(stdout).toString("utf8"),
        stderr: Buffer.concat(stderr).toString("utf8"),
      });
    });
  });
}

/** 問題ファイルを読み込む。 */
async function loadQuestionFiles() {
  let names;
  if (fileArg !== undefined) {
    names = [resolve(ROOT, fileArg)];
  } else {
    names = (await readdir(QUESTIONS_DIR))
      .filter((name) => name.endsWith(".json"))
      .sort()
      .map((name) => join(QUESTIONS_DIR, name));
  }
  const files = [];
  for (const path of names) {
    const raw = await readFile(path, "utf8");
    files.push({ path, questions: JSON.parse(raw) });
  }
  return files;
}

/** JSON Schema と横断チェック（ID 重複・カテゴリ・翻訳・選択肢・URL 形式）。 */
async function lintQuestions(files) {
  const schema = JSON.parse(await readFile(SCHEMA_PATH, "utf8"));
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  const validate = ajv.compile(schema);

  const errors = [];
  const all = [];
  const seenIds = new Map();

  for (const file of files) {
    if (!Array.isArray(file.questions)) {
      errors.push(`${file.path}: JSON array ではない`);
      continue;
    }
    for (const [index, question] of file.questions.entries()) {
      const label = question?.id ?? `${file.path}#${index}`;
      if (!validate(question)) {
        for (const err of validate.errors ?? []) {
          errors.push(`${label} ${err.instancePath || "(root)"}: ${err.message}`);
        }
      }
      if (seenIds.has(question.id)) {
        errors.push(`${label}: ID 重複（${seenIds.get(question.id)} と ${file.path}）`);
      }
      seenIds.set(question.id, file.path);
      all.push({ file: file.path, question });
    }
  }

  // 横断チェック: 選択肢・翻訳・URL 形式・図解の行範囲
  for (const { question } of all) {
    const label = question.id;
    if (question.choices !== undefined) {
      const ids = question.choices.map((choice) => choice.id);
      if (new Set(ids).size !== ids.length) {
        errors.push(`${label}: 選択肢 ID が重複している`);
      }
      if (question.answer !== undefined && !ids.includes(question.answer)) {
        errors.push(`${label}: answer "${question.answer}" が選択肢にない`);
      }
      if (question.kind === "fix-choice") {
        for (const choice of question.choices) {
          if (typeof choice.code !== "string" || choice.code.length === 0) {
            errors.push(`${label}: fix-choice の選択肢 ${choice.id} に code がない`);
          }
        }
      }
    }
    for (const field of ["prompt", "explanation", "why", "pitfall"]) {
      const value = question[field];
      if (value === undefined) {
        continue;
      }
      for (const lang of ["ja", "en"]) {
        if (typeof value[lang] !== "string" || value[lang].trim().length === 0) {
          errors.push(`${label}: ${field}.${lang} が空`);
        }
      }
    }
    for (const reference of question.references ?? []) {
      if (!/^https:\/\/doc\.rust-lang\.org\/.+/.test(reference.url)) {
        errors.push(`${label}: 参照 URL が doc.rust-lang.org ではない: ${reference.url}`);
      }
    }
    if (question.diagram !== undefined) {
      const lineCount = question.code.split("\n").length;
      for (const step of question.diagram.steps) {
        if (step.line < 1 || step.line > lineCount) {
          errors.push(`${label}: diagram step line ${step.line} が範囲外 (1..${lineCount})`);
        }
      }
    }
  }

  // 配分と網羅性（Issue #2 / #4 の完了条件）
  const categories = new Map();
  const difficulties = new Map();
  const kinds = new Map();
  const diagrams = [];
  for (const { question } of all) {
    categories.set(question.category, (categories.get(question.category) ?? 0) + 1);
    difficulties.set(question.difficulty, (difficulties.get(question.difficulty) ?? 0) + 1);
    kinds.set(question.kind, (kinds.get(question.kind) ?? 0) + 1);
    if (question.diagram !== undefined) {
      diagrams.push(question);
    }
  }

  return { errors, all, counts: { categories, difficulties, kinds, diagrams } };
}

/** 1 問を rustc で検証する。 */
async function verifyQuestion(question) {
  const workDir = await mkdtemp(join(tmpdir(), "rust-duel-"));
  const isLib = question.crateType === "lib";
  const sourceName = isLib ? "lib.rs" : "main.rs";
  const sourcePath = join(workDir, sourceName);
  const outputPath = join(workDir, isLib ? "libquestion.rlib" : "question.exe");
  await writeFile(sourcePath, question.code, "utf8");

  // 依存ファイルを混ぜないよう、問題ごとに独立したディレクトリで実行する。
  const compileArgs = [
    "--edition=2024",
    "--error-format=json",
    "--crate-name=question",
    "-o",
    outputPath,
    sourcePath,
  ];
  if (isLib) {
    compileArgs.push("--crate-type=lib");
  }
  const compile = await run("rustc", compileArgs, { cwd: workDir, timeoutMs: TIMEOUT_MS });

  const diagnostics = [];
  for (const line of compile.stderr.split(/\r?\n/)) {
    if (!line.trim().startsWith("{")) {
      continue;
    }
    try {
      const parsed = JSON.parse(line);
      if (parsed.level === "error" || parsed.level === "error: internal compiler error") {
        diagnostics.push({
          code: parsed.code?.code ?? null,
          message: parsed.message ?? "",
        });
      }
    } catch {
      // JSON でない行は無視
    }
  }

  let execution = null;
  if (
    !isLib &&
    question.kind === "output" &&
    compile.code === 0 &&
    question.expectedOutput !== undefined
  ) {
    const runResult = await run(outputPath, [], { cwd: workDir, timeoutMs: 15_000 });
    execution = { code: runResult.code, stdout: runResult.stdout, stderr: runResult.stderr };
  }

  await rm(workDir, { recursive: true, force: true });

  const issues = [];
  const errorCodes = diagnostics.map((d) => d.code).filter((code) => typeof code === "string");
  const primary = diagnostics.find((d) => typeof d.code === "string" && d.code.startsWith("E"));

  if (compile.error !== undefined) {
    issues.push(`rustc 起動失敗: ${String(compile.error)}`);
  } else if (compile.timedOut) {
    issues.push(`rustc タイムアウト（${TIMEOUT_MS}ms）`);
  } else if (compile.code === 0 && question.compiles !== true) {
    issues.push(`コンパイルが成功したが compiles=false を期待していた`);
  } else if (compile.code !== 0 && question.compiles !== false) {
    const firstMessage = diagnostics[0]?.message ?? compile.stderr.slice(0, 200);
    issues.push(
      `コンパイルが失敗した（exit ${compile.code}）が compiles=true を期待していた: ${firstMessage}`,
    );
  }
  if (compile.code !== 0 && question.compiles === false) {
    if (primary === undefined) {
      issues.push(`コンパイラクラッシュ等、コード付きのエラー診断がない`);
    } else if (primary.code !== question.errorCode) {
      issues.push(
        `主要エラーコード一致せず: 期待 ${question.errorCode} / 実際 ${primary.code}（全体: ${errorCodes.join(",")}）`,
      );
    }
    if (question.diagnostic !== undefined) {
      if (question.diagnostic.code !== primary?.code) {
        issues.push(
          `diagnostic.code が一致せず: 期待 ${question.diagnostic.code} / 実際 ${primary?.code ?? "なし"}`,
        );
      }
      if (question.diagnostic.message !== (primary?.message ?? "")) {
        issues.push(`diagnostic.message が rustc の出力と一致しない`);
      }
    }
  }
  if (question.kind === "output" && execution !== null) {
    if (execution.code !== 0) {
      issues.push(`実行が失敗（exit ${execution.code}）: ${execution.stderr.slice(0, 200)}`);
    } else if (
      question.expectedOutput !== undefined &&
      execution.stdout !== question.expectedOutput
    ) {
      issues.push(
        `出力が一致せず: 期待 ${JSON.stringify(question.expectedOutput)} / 実際 ${JSON.stringify(execution.stdout)}`,
      );
    }
  }

  return {
    issues,
    diagnostics,
    primary,
    errorCodes,
    execution,
  };
}

async function main() {
  const files = await loadQuestionFiles();

  // --update-diagnostics は rustc で実測した主要診断をファイルへ書き戻す補助。
  if (updateDiagnostics) {
    await updateDiagnosticsMode(files);
    return;
  }

  const lint = await lintQuestions(files);
  for (const message of lint.errors) {
    fail(`LINT ${message}`);
  }
  const selected =
    idArg === undefined ? lint.all : lint.all.filter(({ question }) => question.id === idArg);

  if (lintOnly) {
    log(`OK: lint ${lint.all.length} 問 (エラー ${lint.errors.length} 件)`);
    summarize(lint.counts, lint.all.length);
    process.exitCode = lint.errors.length > 0 ? 1 : 0;
    return;
  }

  const toolchain = await loadToolchain();
  if (toolchain.localRustc === null) {
    fail(`rustc が見つからない。rustup で ${toolchain.pinned.channel} を入れてください。`);
    process.exitCode = 1;
    return;
  }
  if (!sameRustcVersion(toolchain.localRustc, toolchain.pinned.rustc)) {
    fail(
      `rustc バージョンが固定版と違う: 固定 ${JSON.stringify(toolchain.pinned.rustc)} / 実際 ${JSON.stringify(toolchain.localRustc)}`,
    );
    process.exitCode = 1;
    return;
  }

  let failed = 0;
  for (const { question } of selected) {
    const started = Date.now();
    const result = await verifyQuestion(question);
    const ms = Date.now() - started;
    if (result.issues.length > 0) {
      failed += 1;
      for (const issue of result.issues) {
        fail(`FAIL ${question.id} (${question.category}): ${issue}`);
      }
    } else {
      const code = result.primary?.code ?? "ok";
      log(`OK   ${question.id} [${question.kind}] ${code} (${ms}ms)`);
    }
  }

  // 問題ファイルのソースハッシュを記録（再現性の確認用）
  const digest = createHash("sha256")
    .update(files.map((file) => JSON.stringify(file.questions)).join(""))
    .digest("hex")
    .slice(0, 12);
  log(
    `\n検証完了: ${selected.length - failed}/${selected.length} 問通過（rustc ${toolchain.localRustc} / edition 2024 / sha256 ${digest}）`,
  );
  process.exitCode = failed > 0 || lint.errors.length > 0 ? 1 : 0;
}

function summarize(counts, total) {
  log(`合計: ${[...counts.categories.values()].reduce((a, b) => a + b, 0)} 問 / 選択 ${total} 問`);
  log(`カテゴリ: ${[...counts.categories.entries()].map(([k, v]) => `${k}=${v}`).join(", ")}`);
  log(`難易度: ${[...counts.difficulties.entries()].map(([k, v]) => `${k}=${v}`).join(", ")}`);
  log(`形式: ${[...counts.kinds.entries()].map(([k, v]) => `${k}=${v}`).join(", ")}`);
  log(`図解付き: ${counts.diagrams.length} 問`);
}

/** `rustc --version` の出力と固定値の比較（先頭の "rustc " は省略可）。 */
function sameRustcVersion(actual, pinned) {
  const normalize = (value) =>
    String(value ?? "")
      .replace(/^rustc\s+/, "")
      .trim();
  return normalize(actual) === normalize(pinned);
}

async function updateDiagnosticsMode(files) {
  const toolchain = await loadToolchain();
  if (!sameRustcVersion(toolchain.localRustc, toolchain.pinned.rustc)) {
    fail(`rustc バージョンが固定版と違う。`);
    process.exitCode = 1;
    return;
  }
  for (const file of files) {
    let changed = false;
    for (const question of file.questions) {
      if (question.compiles !== false) {
        continue;
      }
      const result = await verifyQuestion({ ...question, diagnostic: undefined });
      const primary = result.primary;
      if (primary === undefined) {
        fail(`FAIL ${question.id}: エラー診断なし`);
        process.exitCode = 1;
        continue;
      }
      const diagnostic = { code: primary.code ?? question.errorCode, message: primary.message };
      if (question.errorCode !== diagnostic.code) {
        fail(`${question.id}: errorCode ${question.errorCode} != 実測 ${primary.code}`);
        process.exitCode = 1;
      }
      if (
        question.diagnostic === undefined ||
        question.diagnostic.code !== diagnostic.code ||
        question.diagnostic.message !== diagnostic.message
      ) {
        question.diagnostic = diagnostic;
        changed = true;
      }
    }
    if (changed) {
      await writeFile(file.path, `${JSON.stringify(file.questions, null, 2)}\n`, "utf8");
      log(`更新: ${file.path}`);
    }
  }
}

main().catch((error) => {
  fail(error instanceof Error ? (error.stack ?? error.message) : String(error));
  process.exitCode = 1;
});
