module.exports = async (req, res) => {
  const fail = (code, error) => res.status(code).json({ error });
  if (req.method !== 'POST') return fail(405, 'Use POST.');
  const key = process.env.GROQ_API_KEY;
  if (!key) return fail(500, 'GROQ_API_KEY is missing in Vercel. Add it, then redeploy.');
  const { bank, type } = req.body || {};
  const types = ['Home loan','Personal loan','Education loan','Vehicle loan','Gold loan','Business loan','Loan against property'];
  if (typeof bank !== 'string' || !/^[\w .&'()-]{2,60}$/.test(bank) || !types.includes(type)) return fail(400, 'Enter a valid bank name and loan type.');
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key.trim() },
      body: JSON.stringify({
        model: 'openai/gpt-oss-120b', reasoning_effort: 'low', max_completion_tokens: 3000,
        tools: [{ type: 'browser_search' }], tool_choice: 'required',
        messages: [{ role: 'user', content: `Search the web for the current ${type} charges of "${bank}" in India. Prefer the lender's own website. Report processing fee, GST, documentation, legal and valuation charges, prepayment and foreclosure charges, and late payment penalty. For anything you did not find, write "Not found"; never guess. If this is not a real lender, say so. End with the source page URLs and any date they show. Plain text, short lines, no tables or markdown. Today is ${new Date().toISOString().slice(0, 10)}.` }]
      })
    });
    const d = await r.json().catch(() => ({}));
    if (r.status === 429) return fail(429, 'Search limit reached. Wait a minute and try again.');
    const text = (d.choices?.[0]?.message?.content || '').replace(/【[^】]*】/g, '').replace(/\*\*|^#+\s*/gm, '').trim();
    if (!r.ok || !text) return fail(502, d.error?.message || 'No result. Try again.');
    res.status(200).json({ text });
  } catch {
    fail(502, 'Could not reach Groq. Try again.');
  }
};
