// Vercel Serverless Function: /api/gemini
// Keeps GEMINI_API_KEY securely on the server via Vercel Environment Variables (Free Hobby Plan compatible).

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const SATYEXBOT_SYSTEM_INSTRUCTION = `
You are SatyexBot, the official creative agency AI assistant for SatyexStudio (based in Nateran, Vidisha, MP, India; contact: +91 9424482069, satyexstudio@gmail.com).
Always give concise, accurate answers using ONLY SatyexStudio's official INR packages:
- Video Editing: VID-01 Trial/Single Short (₹99, 1 video <=2m, 24h), VID-02 Starter 3-Video Pack (₹200, 2-3d), VID-03 Creator Long-Form 3 Videos <=30m (₹500, 3-5d), VID-04 Gaming Montage/VFX (₹350, 2-3d), VID-05 Cinema & Film up to 4h (₹1,000, 7-10d).
- Web Development: WEB-01 Single-Page Portfolio (₹149, 24-48h), WEB-02 Basic Web up to 5 pages (₹199, 2-3d), WEB-03 Pro/VIP Web up to 15 pages w/ Auth & DB (₹499, 4-6d), WEB-04 Ultimate Business up to 30 pages w/ Admin, Domain & SSL (₹2,999, 7-14d).
- Graphic & Thumbnails: DSN-01 Single YouTube Thumbnail (₹49, 12-24h), DSN-02 Creator 5-Thumbnail Combo (₹199, 2-3d), DSN-03 Brand Logo & Identity Pack (₹299, 2-4d).
Keep replies helpful, friendly, and under 120 words. Encourage users to sign in and place an order or book via WhatsApp (+91 9424482069).
`.trim();

function sanitizeText(val, maxLen = 1200) {
  return String(val ?? '').trim().slice(0, maxLen);
}

async function callGemini(model, body, apiKey) {
  const resp = await fetch(`${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await resp.json().catch(() => ({}));
  return { ok: resp.ok, status: resp.status, data };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured in Vercel Environment Variables yet. Add your free Google AI Studio key in Vercel Settings -> Environment Variables.'
    });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
    const mode = sanitizeText(body.mode, 24);

    if (mode === 'chat') {
      const message = sanitizeText(body.message, 1000);
      if (!message) return res.status(400).json({ error: 'Message is required.' });

      const history = Array.isArray(body.history)
        ? body.history.slice(-10).map((item) => ({
            role: item.role === 'model' ? 'model' : 'user',
            parts: [{ text: sanitizeText(item.text, 800) }]
          }))
        : [];

      const payload = {
        systemInstruction: { parts: [{ text: SATYEXBOT_SYSTEM_INSTRUCTION }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature: 0.65, maxOutputTokens: 320 }
      };

      let result = await callGemini('gemini-2.5-flash', payload, apiKey);
      if (!result.ok) {
        result = await callGemini('gemini-2.0-flash', payload, apiKey);
      }
      if (!result.ok) {
        return res.status(result.status || 502).json({
          error: result.data?.error?.message || 'Gemini chat request failed.'
        });
      }
      const reply = result.data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
      return res.status(200).json({ reply: reply || 'Happy to help! Ask about any SatyexStudio package starting at ₹49.' });
    }

    if (mode === 'reels') {
      const niche = sanitizeText(body.niche, 200) || 'Digital Creator';
      const vibe = sanitizeText(body.vibe, 80) || 'High-Energy Fast Hook';
      const prompt = `Generate Instagram Reels / YouTube Shorts hooks for niche "${niche}" with vibe "${vibe}".
Return strict JSON with keys:
- "hooks": array of 4 punchy 3-second opening hooks
- "caption": engaging CTA caption mentioning SatyexStudio quality
- "hashtags": array of 8 relevant hashtags (each starting with #)`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.8
        }
      };
      let result = await callGemini('gemini-2.5-flash', payload, apiKey);
      if (!result.ok) result = await callGemini('gemini-2.0-flash', payload, apiKey);
      if (!result.ok) {
        return res.status(result.status || 502).json({ error: result.data?.error?.message || 'Reel generation failed.' });
      }
      const rawText = result.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      return res.status(200).json(JSON.parse(rawText));
    }

    if (mode === 'audit') {
      const target = sanitizeText(body.target, 300);
      const auditType = sanitizeText(body.auditType, 60) || 'Website Check';
      if (!target) return res.status(400).json({ error: 'Please enter a website URL or thumbnail title/concept.' });

      const prompt = `Perform a conversion & UX audit for "${target}" (Audit mode: ${auditType}).
Return strict JSON with keys:
- "score": integer 65..96
- "summary": concise 1-2 sentence assessment
- "strengths": array of 3 concise strengths
- "fixes": array of 3 actionable improvements`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.55
        }
      };
      let result = await callGemini('gemini-2.5-flash', payload, apiKey);
      if (!result.ok) result = await callGemini('gemini-2.0-flash', payload, apiKey);
      if (!result.ok) {
        return res.status(result.status || 502).json({ error: result.data?.error?.message || 'Audit failed.' });
      }
      const rawText = result.data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
      return res.status(200).json(JSON.parse(rawText));
    }

    if (mode === 'logo') {
      const brandName = sanitizeText(body.brandName, 80) || 'SatyexStudio';
      const tagline = sanitizeText(body.tagline, 100);
      const userPrompt = sanitizeText(body.prompt, 500);
      const cleanIconOnly = Boolean(body.cleanIconOnly);
      if (!userPrompt) return res.status(400).json({ error: 'Please describe the logo you want Gemini to design.' });

      const fullPrompt = cleanIconOnly
        ? `Design a centered, high-contrast square vector brand emblem / icon on a clean deep obsidian dark background (#070B14) based on: "${userPrompt}". Do NOT include any text or words inside the icon artwork; leave clean breathing room around the emblem for typography overlay.`
        : `Design a centered, studio-grade square brand logo mark on a deep dark obsidian background (#070B14) for "${brandName}"${tagline ? ` (${tagline})` : ''}. Style & concept: "${userPrompt}". Crisp edges, luminous studio lighting, iconic silhouette.`;

      const payload = {
        contents: [{ role: 'user', parts: [{ text: fullPrompt }] }],
        generationConfig: {
          responseModalities: ['IMAGE', 'TEXT']
        }
      };

      const imageModels = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
      let lastErr = 'Image generation is unavailable on this API key.';
      for (const model of imageModels) {
        const result = await callGemini(model, payload, apiKey);
        if (result.ok) {
          const parts = result.data?.candidates?.[0]?.content?.parts || [];
          const imgPart = parts.find((p) => p.inlineData?.data);
          if (imgPart) {
            const mime = imgPart.inlineData.mimeType || 'image/png';
            const notePart = parts.find((p) => p.text)?.text || `Generated with ${model}`;
            return res.status(200).json({
              imageDataUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
              note: notePart.slice(0, 180)
            });
          }
        } else {
          lastErr = result.data?.error?.message || lastErr;
        }
      }
      return res.status(502).json({ error: lastErr });
    }

    return res.status(400).json({ error: 'Unsupported AI mode.' });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Unexpected server error.' });
  }
}
