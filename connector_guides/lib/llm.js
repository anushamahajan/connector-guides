// Optional synthesis step. Off unless LLM_API_KEY is set. Works with any
// OpenAI-compatible /chat/completions endpoint (LLM_BASE_URL, LLM_MODEL).
// The model only sees quoted evidence we already collected and is told to say
// "unknown" instead of filling gaps. Its output is stored apart from the
// rule-based fields and labelled as model-written.
export async function llmRefine(guide, pages) {
  const base = process.env.LLM_BASE_URL || 'https://api.openai.com/v1';
  const model = process.env.LLM_MODEL || 'gpt-4o-mini';
  const evidence = guide.evidence.map((e, i) => `[${i + 1}] (${e.topic}) ${e.quote} <${e.url}>`).join('\n');
  const prompt = `You help developers who must create and get approved an OAuth app with "${guide.name}".
Using ONLY the quoted evidence below, write: (1) two sentences on how hard this is and why, (2) a bullet list of what could block approval, (3) a bullet list of open questions. Cite evidence as [n]. If the evidence does not say, write "unknown". Do not add facts.\n\nEVIDENCE:\n${evidence || '(none found)'}`;
  try {
    const res = await fetch(`${base}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.LLM_API_KEY}` },
      body: JSON.stringify({ model, temperature: 0, messages: [{ role: 'user', content: prompt }] }),
    });
    const j = await res.json();
    return { model, text: j.choices?.[0]?.message?.content ?? null, note: 'Written by a model from the quoted evidence only. Not hand-checked.' };
  } catch (e) {
    return { model, text: null, note: `LLM step failed: ${e.message}` };
  }
}
