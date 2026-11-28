// Speech-to-text adapter. Expo Go can't load native iOS speech recognition,
// so the MVP uploads short clips here. Swap the provider without touching the app.

export async function transcribe(audio: File): Promise<string> {
  const provider = Deno.env.get("STT_PROVIDER") ?? "openai";
  if (provider === "openai") return openaiTranscribe(audio);
  throw new Error(`Unknown STT_PROVIDER: ${provider}`);
}

async function openaiTranscribe(audio: File): Promise<string> {
  const form = new FormData();
  form.append("file", audio, audio.name || "speech.m4a");
  form.append("model", Deno.env.get("OPENAI_STT_MODEL") ?? "gpt-4o-mini-transcribe");
  form.append("language", "en");
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${Deno.env.get("OPENAI_API_KEY")}` },
    body: form,
  });
  if (!res.ok) throw new Error(`STT failed: ${res.status} ${await res.text()}`);
  const data = await res.json() as { text?: string };
  return (data.text ?? "").trim();
}
