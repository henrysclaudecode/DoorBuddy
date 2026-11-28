// Speech-to-text adapter. Expo Go can't load native iOS speech recognition,
// so the MVP uploads short clips here. Swap the provider without touching the app.

//   STT_PROVIDER=groq    free tier Whisper, for testing (default)
//   STT_PROVIDER=openai  OpenAI transcription
const PROVIDERS = {
  groq: { url: "https://api.groq.com/openai/v1/audio/transcriptions", key: "GROQ_API_KEY", model: () => Deno.env.get("GROQ_STT_MODEL") ?? "whisper-large-v3-turbo" },
  openai: { url: "https://api.openai.com/v1/audio/transcriptions", key: "OPENAI_API_KEY", model: () => Deno.env.get("OPENAI_STT_MODEL") ?? "gpt-4o-mini-transcribe" },
};

export async function transcribe(audio: File): Promise<string> {
  const name = (Deno.env.get("STT_PROVIDER") ?? "groq") as keyof typeof PROVIDERS;
  const p = PROVIDERS[name];
  if (!p) throw new Error(`Unknown STT_PROVIDER: ${name}`);
  const key = Deno.env.get(p.key);
  if (!key) throw new Error(`${p.key} is not set`);
  // Both providers speak the same OpenAI-style multipart API.
  const form = new FormData();
  form.append("file", audio, audio.name || "speech.m4a");
  form.append("model", p.model());
  form.append("language", "en");
  const res = await fetch(p.url, {
    method: "POST",
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!res.ok) throw new Error(`STT failed: ${res.status} ${await res.text()}`);
  const data = await res.json() as { text?: string };
  return (data.text ?? "").trim();
}
