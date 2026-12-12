async function postGeminiProxy(payload) {
  let resp;
  try {
    resp = await fetch('/api/gemini', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
  } catch {
    throw new Error('Could not reach /api/gemini. Deploy on Vercel with GEMINI_API_KEY configured.');
  }
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    throw new Error(data.error || `Gemini proxy error (${resp.status}).`);
  }
  return data;
}

export async function askSatyexBot(history, message) {
  return postGeminiProxy({ mode: 'chat', history, message });
}

export async function generateReelIdeas(niche, vibe) {
  return postGeminiProxy({ mode: 'reels', niche, vibe });
}

export async function runSiteOrThumbAudit(target, auditType) {
  return postGeminiProxy({ mode: 'audit', target, auditType });
}

export async function generateLogoArtwork({ brandName, tagline, prompt, cleanIconOnly }) {
  return postGeminiProxy({
    mode: 'logo',
    brandName,
    tagline,
    prompt,
    cleanIconOnly
  });
}

export function composeLogoCanvas(canvas, imageDataUrl, { brandName, tagline, overlayMode }) {
  return new Promise((resolve, reject) => {
    const ctx = canvas.getContext('2d');
    const size = 512;
    canvas.width = size;
    canvas.height = size;

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, size, size);
      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, size, size);

      if (overlayMode === 'brand_and_watermark') {
        // Leave subtle breathing room for brand typography at the bottom
        const iconSize = 336;
        const x = (size - iconSize) / 2;
        const y = 32;
        ctx.save();
        roundRectPath(ctx, x, y, iconSize, iconSize, 36);
        ctx.clip();
        ctx.drawImage(img, x, y, iconSize, iconSize);
        ctx.restore();

        const grad = ctx.createLinearGradient(0, 310, 0, size);
        grad.addColorStop(0, 'rgba(7, 11, 20, 0)');
        grad.addColorStop(0.55, 'rgba(7, 11, 20, 0.88)');
        grad.addColorStop(1, 'rgba(7, 11, 20, 0.98)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 310, size, size - 310);

        const brand = (brandName || 'SatyexStudio').trim().slice(0, 26);
        const tag = (tagline || '').trim().slice(0, 42);

        ctx.textAlign = 'center';
        ctx.fillStyle = '#F8FAFC';
        ctx.font = '800 32px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(brand, size / 2, 412);

        if (tag) {
          ctx.fillStyle = '#22D3EE';
          ctx.font = '600 15px "Inter", sans-serif';
          ctx.fillText(tag.toUpperCase(), size / 2, 442);
        }
      } else {
        ctx.drawImage(img, 0, 0, size, size);
        const grad = ctx.createLinearGradient(0, 430, 0, size);
        grad.addColorStop(0, 'rgba(7, 11, 20, 0)');
        grad.addColorStop(1, 'rgba(7, 11, 20, 0.72)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 430, size, size - 430);
      }

      // Mandatory SatyexStudio watermark pill stamp
      const wmText = 'Watermark • SatyexStudio';
      ctx.font = '600 12px "Inter", sans-serif';
      const textWidth = ctx.measureText(wmText).width;
      const pillW = textWidth + 28;
      const pillH = 26;
      const pillX = (size - pillW) / 2;
      const pillY = size - 40;

      ctx.save();
      roundRectPath(ctx, pillX, pillY, pillW, pillH, 13);
      ctx.fillStyle = 'rgba(10, 15, 28, 0.86)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.50)';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(wmText, size / 2, pillY + pillH / 2 + 0.5);
      ctx.textBaseline = 'alphabetic';

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => reject(new Error('Could not decode generated logo image.'));
    img.src = imageDataUrl;
  });
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
