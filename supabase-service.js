import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1';
import { AGENCY } from './catalog.js';

export const SUPABASE_URL = 'https://iamkfwhojdpncowdmyqm.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_XZSbsCCk0lYJGyWVMOw7Tw_-nHQldXr';
const WEBHOOK_STORAGE_KEY = 'satyex_webhook_url_v1';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  }
});

/**
 * Computes the exact same deterministic 52-bit positive integer as the Android app's
 * AuthSession.numericOrderUserId so Web and Android share identical `Orders.user_id` ownership.
 */
export async function deriveNumericOrderUserId(userId) {
  if (/^\d+$/.test(String(userId))) return Number(userId);
  const bytes = new TextEncoder().encode(String(userId));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const view = new Uint8Array(digest);
  let raw = 0n;
  for (let i = 0; i < 7; i++) {
    raw = (raw << 8n) | BigInt(view[i]);
  }
  const masked = raw & 0x000FFFFFFFFFFFFFn;
  return Number(masked === 0n ? 1n : masked);
}

export function getSavedWebhookUrl() {
  return localStorage.getItem(WEBHOOK_STORAGE_KEY) || '';
}

export function saveWebhookUrl(url) {
  const trimmed = String(url || '').trim();
  if (!trimmed) {
    localStorage.removeItem(WEBHOOK_STORAGE_KEY);
    return { ok: true, url: '', message: 'Notification webhook cleared.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return { ok: false, message: 'Webhook URL must start with https://' };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1' || host === '::1') {
      return { ok: false, message: 'Webhook URL must be a public HTTPS endpoint.' };
    }
    localStorage.setItem(WEBHOOK_STORAGE_KEY, trimmed);
    return { ok: true, url: trimmed, message: 'Notification webhook saved!' };
  } catch {
    return { ok: false, message: 'Invalid HTTPS URL.' };
  }
}

async function triggerWebhook(order) {
  const url = getSavedWebhookUrl();
  if (!url) return false;
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event: 'satyexstudio.order.created',
        agency: AGENCY.name,
        order_id: order.id,
        name: order.name,
        phone: order.phone,
        service: order.service,
        details: order.details,
        status: order.status,
        created_at: order.created_at
      })
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function insertOrder({ session, name, phone, service, details }) {
  if (!session?.user) {
    return { ok: false, error: 'Login required: please sign in before placing an order.' };
  }
  const numericUserId = await deriveNumericOrderUserId(session.user.id);
  const payload = {
    user_id: numericUserId,
    created_at: new Date().toISOString(),
    name: String(name).trim(),
    phone: String(phone).trim(),
    service: String(service).trim(),
    details: String(details).trim(),
    status: 'New'
  };

  let lastErr = null;
  const workingPayload = { ...payload };
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase
      .from('Orders')
      .insert(workingPayload)
      .select()
      .maybeSingle();

    if (!error) {
      const record = data || workingPayload;
      const webhookSent = await triggerWebhook(record);
      return {
        ok: true,
        data: record,
        message: webhookSent
          ? 'Order saved to Supabase Orders & webhook notified!'
          : 'Order saved to SatyexStudio Orders! Track live status in My Orders.'
      };
    }

    lastErr = error.message;
    const missingCol = error.message?.match(/Could not find the '([^']+)' column/)?.[1];
    if (missingCol && missingCol in workingPayload && ['status', 'user_id', 'created_at'].includes(missingCol)) {
      delete workingPayload[missingCol];
      continue;
    }
    if (error.code === '23503' && 'user_id' in workingPayload) {
      delete workingPayload.user_id;
      continue;
    }
    break;
  }

  return { ok: false, error: lastErr || 'Could not save order to Supabase Orders.' };
}

export async function fetchUserOrders(session) {
  if (!session?.user) return { ok: false, error: 'Sign in to view your orders.', data: [] };
  const numericUserId = await deriveNumericOrderUserId(session.user.id);
  const { data, error } = await supabase
    .from('Orders')
    .select('*')
    .eq('user_id', numericUserId)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message, data: [] };
  return { ok: true, data: data || [] };
}

export async function saveChatbotLead({ session, userMessage, botReply, topic }) {
  const payload = {
    user_message: String(userMessage).trim(),
    bot_reply: String(botReply).trim(),
    topic: topic || 'General'
  };
  if (session?.user) {
    payload.user_id = session.user.id;
    payload.sender_email = session.user.email;
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const { error } = await supabase.from('chatbot_leads').insert(payload);
    if (!error) return { ok: true };
    const missingCol = error.message?.match(/Could not find the '([^']+)' column/)?.[1];
    if (missingCol && missingCol in payload && ['topic', 'user_id', 'sender_email'].includes(missingCol)) {
      delete payload[missingCol];
      continue;
    }
    return { ok: false, error: error.message };
  }
  return { ok: false, error: 'Could not sync chatbot lead.' };
}

export async function saveLogoToVault({ session, brandName, tagline, prompt, styleSummary }) {
  if (!session?.user) {
    return { ok: false, error: 'Please sign in to save logos to your Cloud Vault.' };
  }
  const { data, error } = await supabase
    .from('saved_logos')
    .insert({
      user_id: session.user.id,
      brand_name: (brandName || 'Satyex Brand').trim(),
      tagline: (tagline || '').trim(),
      prompt: (prompt || '').trim(),
      style_summary: styleSummary || 'Gemini AI • 512x512'
    })
    .select()
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  return { ok: true, data, message: 'Logo saved to your SatyexStudio Cloud Vault!' };
}

export async function fetchSavedLogos(session) {
  if (!session?.user) return { ok: false, data: [] };
  const { data, error } = await supabase
    .from('saved_logos')
    .select('*')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false });

  if (error) return { ok: false, error: error.message, data: [] };
  return { ok: true, data: data || [] };
}

export async function deleteSavedLogo(session, logoId) {
  if (!session?.user) return { ok: false, error: 'Not signed in.' };
  const { error } = await supabase
    .from('saved_logos')
    .delete()
    .eq('id', logoId)
    .eq('user_id', session.user.id);
  if (error) return { ok: false, error: error.message };
  return { ok: true, message: 'Logo removed from Cloud Vault.' };
}

export const SQL_SCHEMA_NOTES = `
-- 1. ORDERS TABLE (Shared across Web & Android with int8 user_id ownership)
CREATE TABLE IF NOT EXISTS public."Orders" (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  user_id INT8,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  service TEXT NOT NULL,
  details TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New'
);

ALTER TABLE public."Orders" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow authenticated order inserts" ON public."Orders";
CREATE POLICY "Allow authenticated order inserts"
  ON public."Orders" FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow authenticated order reads" ON public."Orders";
CREATE POLICY "Allow authenticated order reads"
  ON public."Orders" FOR SELECT TO authenticated USING (true);

-- 2. CHATBOT LEADS TABLE
CREATE TABLE IF NOT EXISTS public.chatbot_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  sender_email TEXT,
  topic TEXT NOT NULL DEFAULT 'General',
  user_message TEXT NOT NULL,
  bot_reply TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.chatbot_leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public chatbot lead inserts" ON public.chatbot_leads;
CREATE POLICY "Allow public chatbot lead inserts" ON public.chatbot_leads FOR INSERT WITH CHECK (true);

-- 3. SAVED LOGOS TABLE
CREATE TABLE IF NOT EXISTS public.saved_logos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  prompt TEXT NOT NULL,
  style_summary TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.saved_logos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can manage own saved logos" ON public.saved_logos;
CREATE POLICY "Members can manage own saved logos"
  ON public.saved_logos FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
`.trim();
