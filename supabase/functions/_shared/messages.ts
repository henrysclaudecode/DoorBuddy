import type { ChatMessage } from "./gemini.ts";
import { RECENT_TURNS, type Turn } from "./homeowner.ts";

const DOOR_OPENS = "(The rep knocks. You open the door.)";

/**
 * Turns alternate homeowner, rep, homeowner, ... and the last one is the rep's
 * new line. Long knocks send only the recent turns plus the rolling summary.
 */
export function buildMessages(turns: Turn[], summary: string, note: string): ChatMessage[] {
  let start = Math.max(0, turns.length - RECENT_TURNS);
  if (turns[start]?.speaker !== "homeowner") start = Math.max(0, start - 1);
  const preface = start > 0 && summary
    ? `${DOOR_OPENS}\n(Summary of the conversation so far: ${summary})`
    : DOOR_OPENS;

  const messages: ChatMessage[] = [{ role: "user", content: preface }];
  const recent = turns.slice(start);
  recent.forEach((t, i) => {
    const last = i === recent.length - 1;
    if (t.speaker === "homeowner") messages.push({ role: "assistant", content: t.text });
    else messages.push({ role: "user", content: last ? `Rep: ${t.text}\n\n${note}` : `Rep: ${t.text}` });
  });
  return messages;
}
