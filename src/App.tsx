import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HelpDialog } from "./components/HelpDialog";
import { PlayScreen } from "./components/PlayScreen";
import { ResultScreen } from "./components/ResultScreen";
import { ReviewScreen } from "./components/ReviewScreen";
import { TitleScreen } from "./components/TitleScreen";
import {
  answer,
  currentQuestion,
  getChoices,
  missedQuestionIds,
  next,
  pickWithHistory,
  startGame,
  summarize,
  withDuration,
  type GameFormat,
  type GameState,
  type QuestionFilter,
} from "./lib/game";
import { t, type UiLang } from "./lib/i18n";
import { playFeedback } from "./lib/sound";
import { allQuestions, categoryIndex, filterQuestions, getQuestionsByIds } from "./lib/questions";
import {
  aggregateCategoryStats,
  clearProgress,
  createEmptyProgress,
  createDefaultSettings,
  getStrugglingQuestionIds,
  loadProgress,
  loadSettings,
  recordAnswer,
  recordRecentQuestions,
  recordRound,
  saveProgress,
  saveSettings,
  type Progress,
  type Settings,
} from "./lib/storage";
import type { Category, Difficulty, QuestionKind } from "./types/question";
import { QUESTIONS_PER_ROUND, REVIEW_MAX_QUESTIONS } from "./lib/config";

type Screen = "title" | "play" | "result" | "review";

/** ポータル。掲載しているWebアプリは、ここへ戻れるリンクを1つ持つ。 */
const PORTFOLIO_URL = "https://tonbiattack.github.io/";

/** 進捗全体の集計。回答済み（正解+不正解の合計）が 0 なら正答率は null。 */
function overallStats(progress: Progress): {
  total: number;
  correct: number;
  accuracy: number | null;
} {
  let total = 0;
  let correct = 0;
  for (const record of Object.values(progress.questions)) {
    total += record.correct + record.wrong;
    correct += record.correct;
  }
  return {
    total,
    correct,
    accuracy: total === 0 ? null : correct / total,
  };
}

/** 画面の状態と localStorage を一括管理するルートコンポーネント。 */
export function App(): React.JSX.Element {
  const [settings, setSettings] = useState<Settings>(() => loadSettings());
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [screen, setScreen] = useState<Screen>("title");
  const [filter, setFilter] = useState<QuestionFilter>({ category: "all", difficulty: "all" });
  const [kind, setKind] = useState<QuestionKind | "all">("all");
  const [game, setGame] = useState<GameState | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const questionStartedAt = useRef<number>(0);

  const lang = settings.language;

  /** 進捗を保存し、画面の状態も更新する。失敗しても例外にしない。 */
  const persistProgress = useCallback((nextProgress: Progress) => {
    setProgress(nextProgress);
    saveProgress(nextProgress);
  }, []);

  /** 設定を保存する。 */
  const updateSettings = useCallback((nextSettings: Partial<Settings>) => {
    setSettings((current) => {
      const merged = { ...current, ...nextSettings };
      saveSettings(merged);
      return merged;
    });
  }, []);

  // テーマの適用（system は OS の設定に追従する）。
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", settings.theme);
    }
  }, [settings.theme]);

  const filtered = useMemo(() => filterQuestions({ ...filter, kind }), [filter, kind]);

  const strugglingIds = useMemo(() => {
    const known = new Set(allQuestions.map((question) => question.id));
    return getStrugglingQuestionIds(progress).filter((id) => known.has(id));
  }, [progress]);

  const stats = useMemo(() => overallStats(progress), [progress]);

  const categoryStats = useMemo(() => aggregateCategoryStats(progress, categoryIndex), [progress]);

  /**
   * ラウンド・復習を開始する。
   * 標準ラウンドは条件に合う問題から、復習は復習待ちの ID（または指定した問題）から
   * 直近に出題した問題を避けて抽選する。
   */
  const startRound = useCallback(
    (format: GameFormat, questionIds?: readonly string[]) => {
      let candidates;
      if (questionIds !== undefined) {
        candidates = getQuestionsByIds(questionIds);
      } else if (format === "review") {
        candidates = getQuestionsByIds(strugglingIds);
      } else {
        candidates = filterQuestions({ ...filter, kind });
      }

      const count = format === "review" ? REVIEW_MAX_QUESTIONS : QUESTIONS_PER_ROUND;
      const questions = pickWithHistory(candidates, count, progress.recentQuestionIds);
      if (questions.length === 0) {
        return;
      }

      const started = startGame({ format, filter, questions });
      persistProgress(
        recordRecentQuestions(
          progress,
          questions.map((q) => q.id),
        ),
      );
      setGame(started);
      setScreen("play");
      questionStartedAt.current = Date.now();
    },
    [filter, kind, progress, strugglingIds, persistProgress],
  );

  /** タイトル画面からラウンド開始。問題が無ければ何もしない。 */
  const handleStartRound = useCallback(() => {
    if (filtered.length === 0) {
      return;
    }
    startRound("round");
  }, [filtered.length, startRound]);

  /** 復習待ちの問題から復習を開始。 */
  const handleStartReview = useCallback(() => {
    if (strugglingIds.length === 0) {
      return;
    }
    startRound("review");
  }, [strugglingIds.length, startRound]);

  /** 現在の回答を確定する。 */
  const handleAnswer = useCallback(
    (choiceId: string) => {
      if (game === null || game.phase !== "answering") {
        return;
      }
      const question = currentQuestion(game);
      const elapsed = Math.max(0, Date.now() - questionStartedAt.current);
      const answered = withDuration(answer(game, choiceId), elapsed);
      if (answered === game) {
        return;
      }
      const lastResult = answered.results[answered.results.length - 1];
      const nextProgress =
        lastResult !== undefined
          ? recordAnswer(progress, question.id, lastResult.correct)
          : progress;
      if (lastResult !== undefined && settings.sound) {
        playFeedback(lastResult.correct ? "correct" : "wrong");
      }
      persistProgress(nextProgress);
      setGame(answered);
    },
    [game, progress, persistProgress, settings.sound],
  );

  /** 回答後、次の問題へ進む（最後なら結果画面へ）。 */
  const handleNext = useCallback(() => {
    if (game === null) {
      return;
    }
    const advanced = next(game);
    if (advanced.phase === "finished") {
      const summary = summarize(advanced);
      persistProgress(
        recordRound(progress, {
          kind: advanced.format,
          category: advanced.filter.category,
          difficulty: advanced.filter.difficulty,
          total: summary.total,
          correct: summary.correctCount,
          finishedAt: Date.now(),
        }),
      );
      setGame(advanced);
      setScreen("result");
      return;
    }
    setGame(advanced);
    questionStartedAt.current = Date.now();
  }, [game, progress, persistProgress]);

  /** ラウンドをやめてタイトルへ戻る。ここまでの回答は保存済み。 */
  const handleQuit = useCallback(() => {
    setGame(null);
    setScreen("title");
  }, []);

  /** 結果画面から同じ形式でもう一度。 */
  const handleRetry = useCallback(() => {
    if (game === null) {
      return;
    }
    startRound(game.format);
  }, [game, startRound]);

  /** 結果画面で間違えた問題だけを復習する。 */
  const handleReviewMissed = useCallback(() => {
    if (game === null) {
      return;
    }
    const ids = missedQuestionIds(game);
    if (ids.length === 0) {
      return;
    }
    startRound("review", ids);
  }, [game, startRound]);

  /** タイトルへ戻る。 */
  const handleBackToTitle = useCallback(() => {
    setGame(null);
    setScreen("title");
  }, []);

  /** 学習記録を消す。 */
  const handleClearProgress = useCallback(() => {
    const empty = createEmptyProgress();
    const defaults = createDefaultSettings();
    clearProgress();
    persistProgress(empty);
    setSettings(defaults);
    saveSettings(defaults);
  }, [persistProgress]);

  const missedIds = useMemo(() => (game === null ? [] : missedQuestionIds(game)), [game]);

  // キーボード操作（数字で回答、回答後の Enter で次へ、Esc でやめる）。
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      if (helpOpen) {
        // ヘルプ表示中はダイアログ側が Esc を処理する。
        return;
      }
      if (event.key === "?" || event.key === "h" || event.key === "H") {
        event.preventDefault();
        setHelpOpen(true);
        return;
      }
      if (screen === "play" && game !== null) {
        const question = currentQuestion(game);
        if (game.phase === "answering") {
          if (event.key >= "1" && event.key <= "9") {
            const choice = getChoices(question)[Number(event.key) - 1];
            if (choice !== undefined) {
              event.preventDefault();
              handleAnswer(choice.id);
            }
          }
        } else if (game.phase === "revealed" && event.key === "Enter") {
          event.preventDefault();
          handleNext();
        }
        if (event.key === "Escape") {
          event.preventDefault();
          handleQuit();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [screen, game, helpOpen, handleAnswer, handleNext, handleQuit]);

  return (
    <div className="app">
      <a className="skip-link" href="#content">
        {t(lang, "skipToContent")}
      </a>
      <div id="content" className="app-content">
        {screen === "title" ? (
          <TitleScreen
            lang={lang}
            onLangChange={(nextLang: UiLang) => updateSettings({ language: nextLang })}
            selectedCategory={filter.category}
            selectedDifficulty={filter.difficulty}
            selectedKind={kind}
            onCategoryChange={(category: Category | "all") =>
              setFilter((current) => ({ ...current, category }))
            }
            onDifficultyChange={(difficulty: Difficulty | "all") =>
              setFilter((current) => ({ ...current, difficulty }))
            }
            onKindChange={setKind}
            onResetOptions={() => {
              setFilter({ category: "all", difficulty: "all" });
              setKind("all");
            }}
            availableCount={filtered.length}
            onStart={handleStartRound}
            onOpenReview={() => setScreen("review")}
            reviewCount={strugglingIds.length}
            overallAccuracy={stats.accuracy}
            overallTotal={stats.total}
            overallCorrect={stats.correct}
            theme={settings.theme}
            onThemeChange={(theme) => updateSettings({ theme })}
            sound={settings.sound}
            onSoundToggle={() => updateSettings({ sound: !settings.sound })}
            onOpenHelp={() => setHelpOpen(true)}
            roundsPlayed={progress.rounds.length}
          />
        ) : null}

        {screen === "play" && game !== null ? (
          <PlayScreen
            state={game}
            lang={lang}
            onAnswer={handleAnswer}
            onNext={handleNext}
            onQuit={handleQuit}
            onOpenHelp={() => setHelpOpen(true)}
          />
        ) : null}

        {screen === "result" && game !== null ? (
          <ResultScreen
            state={game}
            lang={lang}
            onRetry={handleRetry}
            onBackToTitle={handleBackToTitle}
            onReviewMissed={handleReviewMissed}
            canReviewMissed={missedIds.length > 0}
          />
        ) : null}

        {screen === "review" ? (
          <ReviewScreen
            lang={lang}
            progress={progress}
            categoryStats={categoryStats}
            rounds={progress.rounds}
            reviewCount={strugglingIds.length}
            onStartReview={handleStartReview}
            onClearProgress={handleClearProgress}
            onBack={handleBackToTitle}
          />
        ) : null}

        <footer className="app-footer">
          <a
            className="app-footer-link"
            href={PORTFOLIO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={t(lang, "portfolioLinkLabel")}
          >
            {t(lang, "portfolioLink")}
            <span aria-hidden="true"> ↗</span>
          </a>
        </footer>

        {helpOpen ? <HelpDialog lang={lang} onClose={() => setHelpOpen(false)} /> : null}
      </div>
    </div>
  );
}

export default App;
