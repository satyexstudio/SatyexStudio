# SatyexStudio Web App (Zero-Investment Vercel Edition)

This `/web` directory is a complete, deploy-ready web version of **SatyexStudio** designed for **₹0 hosting on Vercel** while sharing the exact same **Supabase** database (`public."Orders"`, `chatbot_leads`, `saved_logos`) as the Android app.

## Free Deployment Steps on Vercel (₹0)

1. Push this project to GitHub (or import with Vercel CLI: `npx vercel` inside `/web`).
2. In the **Vercel Dashboard → Add New Project**:
   - Set **Root Directory** to `web`.
   - Framework Preset: **Other** (no build command needed).
3. In **Vercel Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your free API key from Google AI Studio.
4. Click **Deploy**. Your site will go live with free HTTPS on `*.vercel.app` and `/api/gemini` will keep your Gemini key strictly server-side.
