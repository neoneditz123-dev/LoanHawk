module.exports = async (req, res) => {
  const key = process.env.GROQ_API_KEY, { audio, type } = req.body || {};
  if (req.method !== 'POST' || !key || typeof audio !== 'string' || !audio || audio.length > 4e6) return res.status(400).json({ error: 'Voice request failed. Check GROQ_API_KEY and record a shorter clip.' });
  try {
    const f = new FormData(), ext = /mp4/.test(type) ? 'mp4' : /ogg/.test(type) ? 'ogg' : 'webm';
    f.append('file', new Blob([Buffer.from(audio, 'base64')], { type }), 'voice.' + ext);
    f.append('model', 'whisper-large-v3');
    f.append('prompt', 'Loan question in English or Tamil. கடன் வட்டி EMI processing fee.');
    const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', { method: 'POST', headers: { Authorization: 'Bearer ' + key.trim() }, body: f });
    const d = await r.json();
    if (!r.ok) return res.status(r.status).json({ error: d.error?.message || 'Could not understand the audio.' });
    res.status(200).json({ text: d.text || '' });
  } catch {
    res.status(502).json({ error: 'Could not reach Groq. Try again.' });
  }
};
