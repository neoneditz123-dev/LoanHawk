module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST.' });
  const origin = req.headers.origin;
  if (origin && origin.replace(/^https?:\/\//, '') !== req.headers.host) return res.status(403).json({ error: 'Request blocked.' });
  if (!process.env.GROQ_API_KEY) return res.status(500).json({ error: 'GROQ_API_KEY is not set in Vercel.' });
  const { content, json, vision } = req.body || {};
  if (!content || JSON.stringify(content).length > 4e6) return res.status(413).json({ error: 'Request is empty or too large.' });
  const body = { model: vision ? 'qwen/qwen3.8-27b' : 'openai/gpt-oss-120b', messages: [{ role: 'user', content }], temperature: 0.1 };
  if (!vision) Object.assign(body, { reasoning_effort: 'low', include_reasoning: false });
  if (json) body.response_format = { type: 'json_object' };
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const d = await r.json();
    if (!r.ok) {
      const wait = r.headers.get('retry-after');
      if (wait) res.setHeader('retry-after', wait);
      return res.status(r.status).json({ error: d.error?.message || 'Groq error' });
    }
    res.status(200).json({ text: d.choices[0].message.content });
  } catch {
    res.status(502).json({ error: 'Could not reach Groq.' });
  }
};
