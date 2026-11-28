import { HttpError, serve } from "../_shared/http.ts";
import { corsHeaders } from "../_shared/http.ts";
import { z } from "../_shared/deps.ts";

// Hosted text-to-speech behind one adapter. The MVP app defaults to on-device
// voices; set TTS_PROVIDER=openai (plus OPENAI_API_KEY) and the app setting
// "Hosted voices" to use this instead.
const Body = z.object({ text: z.string().min(1).max(600), voiceId: z.number().int().min(0).max(7) });
const OPENAI_VOICES = ["coral", "onyx", "nova", "ash", "shimmer", "echo", "sage", "ballad"];

serve(async ({ req }) => {
  const body = Body.safeParse(await req.json().catch(() => ({})));
  if (!body.success) throw new HttpError(400, "Invalid request");
  if ((Deno.env.get("TTS_PROVIDER") ?? "") !== "openai") throw new HttpError(501, "Hosted voices are not enabled");

  const res = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: Deno.env.get("OPENAI_TTS_MODEL") ?? "gpt-4o-mini-tts",
      voice: OPENAI_VOICES[body.data.voiceId],
      input: body.data.text,
      response_format: "mp3",
    }),
  });
  if (!res.ok) throw new Error(`TTS failed: ${res.status} ${await res.text()}`);
  return new Response(res.body, { headers: { ...corsHeaders, "Content-Type": "audio/mpeg" } });
});
