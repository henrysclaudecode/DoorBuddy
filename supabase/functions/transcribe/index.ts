import { HttpError, json, serve } from "../_shared/http.ts";
import { transcribe } from "../_shared/stt.ts";

const MAX_BYTES = 5 * 1024 * 1024; // ~5 min of low-quality m4a; one turn is far less

serve(async ({ req }) => {
  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof File)) throw new HttpError(400, "No audio received");
  if (audio.size > MAX_BYTES) throw new HttpError(413, "That clip is too long");
  const text = await transcribe(audio);
  return json({ text });
});
