const REASONS = [
  "microphone-ended",
  "gateway-audio-timeout",
  "gateway-audio-error",
  "relay-error",
  "stop-or-retire-requested",
  "startup-superseded",
] as const;
export type TalkCloseReason = (typeof REASONS)[number];
const STORAGE_KEY = "openclaw.talk.close-diagnostics.v1";
const MAX_ENTRIES = 20;

// Diagnostic metadata only. Never persist errors, session IDs, or media.
export function recordTalkClose(reason: TalkCloseReason): void {
  if (!REASONS.includes(reason)) {
    return;
  }
  try {
    const storage = globalThis.localStorage;
    const history: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? "[]");
    const safe = Array.isArray(history)
      ? history
          .filter(
            (entry) =>
              entry &&
              typeof entry.time === "string" &&
              /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/.test(entry.time) &&
              REASONS.includes(entry.reason),
          )
          .slice(1 - MAX_ENTRIES)
          .map(({ time, reason }) => ({ time, reason }))
      : [];
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify([...safe, { time: new Date().toISOString(), reason }]),
    );
  } catch {
    // A storage failure must never prevent the close request.
  }
}
