import type { ValueState } from "../types/question";

/** 図解の状態チップに付ける CSS クラス。 */
export const STATE_CLASSES: Record<ValueState, string> = {
  alive: "state-alive",
  moved: "state-moved",
  borrowed: "state-borrowed",
  borrowed_mut: "state-borrowed-mut",
  dropped: "state-dropped",
  uninit: "state-uninit",
};
