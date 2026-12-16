/**
 * 回答時の効果音（Web Audio API）。
 *
 * 正解は短く明るい 2 音、誤答は低く短い 1 音。アタックを強くして
 * 残響は引っ張らない（手応えを即返す）。AudioContext がない環境や
 * 再生に失敗しても、ゲームは止めずに続行する。
 */

export type FeedbackKind = "correct" | "wrong";

type AudioContextCtor = typeof AudioContext;

let sharedContext: AudioContext | null = null;

function getAudioContextCtor(): AudioContextCtor | null {
  if (typeof window === "undefined") {
    return null;
  }
  const legacy = window as Window & { webkitAudioContext?: AudioContextCtor };
  const ctor = window.AudioContext ?? legacy.webkitAudioContext;
  return ctor ?? null;
}

function getSharedContext(): AudioContext | null {
  if (sharedContext !== null) {
    if (sharedContext.state === "suspended") {
      void sharedContext.resume();
    }
    return sharedContext;
  }
  const ctor = getAudioContextCtor();
  if (ctor === null) {
    return null;
  }
  try {
    sharedContext = new ctor();
  } catch {
    return null;
  }
  if (sharedContext.state === "suspended") {
    void sharedContext.resume();
  }
  return sharedContext;
}

/** 正解・誤答のフィードバック音を鳴らす（鳴らせなくても何もしない）。 */
export function playFeedback(kind: FeedbackKind): void {
  const context = getSharedContext();
  if (context === null) {
    return;
  }
  try {
    const master = context.createGain();
    master.gain.value = 0.22;
    master.connect(context.destination);

    const notes = kind === "correct" ? [523.25, 783.99] : [196, 130.81];
    const noteDuration = kind === "correct" ? 0.09 : 0.16;
    const startBase = context.currentTime + 0.005;

    notes.forEach((frequency, index) => {
      const start = startBase + index * noteDuration * 0.9;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = kind === "correct" ? "triangle" : "sawtooth";
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.9, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + noteDuration);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(start);
      oscillator.stop(start + noteDuration + 0.02);
    });
  } catch {
    // 音が鳴らせない環境でもゲームは続ける。
  }
}
