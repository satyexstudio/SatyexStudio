export const AGENCY = {
  name: 'SatyexStudio',
  email: 'satyexstudio@gmail.com',
  phoneDisplay: '+91 9424482069',
  whatsappNumber: '919424482069',
  location: 'Nateran, Vidisha, MP, India',
  privacyUrl: 'https://satyexstudio-privacy.vercel.app',
  instagramUrl: 'https://www.instagram.com/satyexstudio?hvrq=MTdmcGFzZmk0dGZ3cg==',
  facebookUrl: 'https://www.facebook.com/share/1C5XBy1CXN/'
};

export const TYPEWRITER_ROLES = [
  'Web Development • From ₹149',
  'Video Editing • From ₹99',
  'YouTube Thumbnails • From ₹49',
  'Brand Logo & Identity • From ₹299'
];

export const PRICING_PACKAGES = [
  {
    id: 'VID-01',
    category: 'Video Editing',
    name: 'Trial / Single Short Pack',
    priceInr: '₹99',
    quantity: '1 Video',
    scope: 'Up to 2 minutes',
    details: 'Basic cuts, transitions, background music, text overlay. Ideal for quick reels, shorts, or trial clients.',
    delivery: '24 Hours'
  },
  {
    id: 'VID-02',
    category: 'Video Editing',
    name: 'Starter 3-Video Pack',
    priceInr: '₹200',
    quantity: '3 Videos',
    scope: 'Up to 2 mins / video',
    details: 'Smooth cuts, beat sync, basic color correction, text animations, background audio & SFX, 1080p HD export.',
    delivery: '2 - 3 Days',
    popular: true
  },
  {
    id: 'VID-03',
    category: 'Video Editing',
    name: 'Creator Long-Form Pack',
    priceInr: '₹500',
    quantity: '3 Videos',
    scope: 'Up to 30 mins / video',
    details: 'Full YouTube/vlog/explainer editing, cuts, zooms, B-roll integration, audio cleanup, music, lower thirds, 1080p.',
    delivery: '3 - 5 Days'
  },
  {
    id: 'VID-04',
    category: 'Video Editing',
    name: 'Gaming Montage / VFX Pack',
    priceInr: '₹350',
    quantity: '1 Video',
    scope: 'Up to 3 minutes',
    details: 'Velocity & time-remapping, beat-synced shakes, glow/blur VFX, color grading, custom sound effects for highlights.',
    delivery: '2 - 3 Days'
  },
  {
    id: 'VID-05',
    category: 'Video Editing',
    name: 'Cinema & Film Editing Pack',
    priceInr: '₹1,000',
    quantity: '1 Project',
    scope: 'Up to 4 hours',
    details: 'Full-length movie, doc, or event assembly, multi-scene storytelling, color grading, sound design & mixing, titles/credits.',
    delivery: '7 - 10 Days'
  },
  {
    id: 'WEB-01',
    category: 'Web Development',
    name: 'Single-Page Portfolio Pack',
    priceInr: '₹149',
    quantity: '1 Page',
    scope: 'Frontend + Hosting',
    details: 'High-converting personal portfolio or product landing page with smooth scroll, social links, and free hosting.',
    delivery: '24 - 48 Hours'
  },
  {
    id: 'WEB-02',
    category: 'Web Development',
    name: 'Basic Web Pack',
    priceInr: '₹199',
    quantity: 'Up to 5 Pages',
    scope: 'Frontend + Hosting',
    details: 'Responsive HTML/CSS/JS design, mobile-friendly layout, contact links, free deployment/hosting (Vercel/Netlify).',
    delivery: '2 - 3 Days'
  },
  {
    id: 'WEB-03',
    category: 'Web Development',
    name: 'Pro / VIP Web Pack',
    priceInr: '₹499',
    quantity: 'Up to 15 Pages',
    scope: 'VIP Frontend + Backend',
    details: 'Modern dark/light UI, user login/auth, database integration, working contact forms, bonus 1-page portfolio, free hosting.',
    delivery: '4 - 6 Days',
    popular: true
  },
  {
    id: 'WEB-04',
    category: 'Web Development',
    name: 'Ultimate Business Web Pack',
    priceInr: '₹2,999',
    quantity: 'Up to 30 Pages',
    scope: 'Fullstack + Domain + Host',
    details: 'Premium custom UI/UX animations, full backend & DB, admin dashboard, dedicated portfolio, custom domain & SSL setup.',
    delivery: '7 - 14 Days'
  },
  {
    id: 'DSN-01',
    category: 'Graphic & Thumbnail',
    name: 'Single YouTube Thumbnail',
    priceInr: '₹49',
    quantity: '1 Thumbnail',
    scope: 'HD Custom Thumbnail',
    details: 'High-CTR layout, subject cutout, glow/lighting effects, bold typography, 1280x720 / 1920x1080 resolution.',
    delivery: '12 - 24 Hours'
  },
  {
    id: 'DSN-02',
    category: 'Graphic & Thumbnail',
    name: 'Creator 5-Thumbnail Combo',
    priceInr: '₹199',
    quantity: '5 Thumbnails',
    scope: '5 Custom Thumbnails',
    details: 'Consistent channel branding, custom color grading, click-worthy text & graphics, 2 revisions per thumbnail.',
    delivery: '2 - 3 Days',
    popular: true
  },
  {
    id: 'DSN-03',
    category: 'Graphic & Thumbnail',
    name: 'Brand Logo & Identity Pack',
    priceInr: '₹299',
    quantity: '1 Logo + Social Kit',
    scope: 'Vector Logo + Banner',
    details: 'Custom vector logo design (transparent PNG + high-res JPG), matching YouTube/Instagram profile & banner graphics.',
    delivery: '2 - 4 Days'
  }
];

export const WEB_SERVICES = [
  {
    id: 'web_dev',
    title: 'Web Development',
    badge: 'FROM ₹149',
    icon: 'fa-code',
    description: 'Responsive portfolios (₹149), 5-page sites (₹199), fullstack VIP auth/DB portals (₹499), and 30-page business apps (₹2,999).',
    highlights: ['Free Vercel/Netlify Host', 'Supabase Auth & DB', '24h - 14d Delivery'],
    serviceOption: 'WEB-01 • Single-Page Portfolio Pack (₹149)'
  },
  {
    id: 'ui_ux',
    title: 'UI/UX Design',
    badge: 'VIP DARK/LIGHT',
    icon: 'fa-wand-magic-sparkles',
    description: 'Distinctive dark and light user interfaces, glassmorphic product flows, and interactive mobile-first systems.',
    highlights: ['Modern Dark/Light UI', 'Smooth Scroll & Motion', 'Conversion-Focused'],
    serviceOption: 'WEB-03 • Pro / VIP Web Pack (₹499)'
  },
  {
    id: 'seo_growth',
    title: 'SEO & Growth',
    badge: 'DOMAIN + SSL',
    icon: 'fa-chart-line',
    description: 'Custom domain & SSL setup, technical SEO structure, fast loading optimization, and working lead capture funnels.',
    highlights: ['Custom Domain & SSL', 'Admin Dashboard', 'Lead Funnel Setup'],
    serviceOption: 'WEB-04 • Ultimate Business Web Pack (₹2,999)'
  },
  {
    id: 'brand_identity',
    title: 'Brand Identity',
    badge: '₹299 PACK',
    icon: 'fa-palette',
    description: 'Custom vector logo design (transparent PNG + high-res JPG) plus matching YouTube and Instagram profile & banner graphics.',
    highlights: ['Vector Logo Suite', 'YT & IG Banner Kit', '2 - 4 Days Delivery'],
    serviceOption: 'DSN-03 • Brand Logo & Identity Pack (₹299)'
  }
];

export const PORTFOLIO_ITEMS = [
  {
    id: 'vid_reels_1',
    title: 'Kinetic Fast-Paced Tech Reel',
    category: 'Video Editing',
    subFilter: 'Reels & Shorts',
    metric: 'From ₹99 • VID-01',
    description: 'Punchy 3-second visual hook, kinetic typography, SFX risers, and beat-synced cuts crafted for reels & shorts.',
    youtubeId: 'aqz-KE-bpKQ',
    deliverables: ['1080p HD Vertical Export', 'Beat Sync & SFX', 'Animated Text Overlay'],
    turnaround: '24 Hours (VID-01) / 2-3 Days (VID-02 ₹200)'
  },
  {
    id: 'vid_yt_1',
    title: 'Documentary Story YouTube Edit',
    category: 'Video Editing',
    subFilter: 'YouTube Long-form',
    metric: '₹500 • 3 Videos (VID-03)',
    description: 'Full YouTube/vlog/explainer editing with cuts, zooms, B-roll integration, audio cleanup, music, and lower thirds.',
    youtubeId: 'LXb3EKWsInQ',
    deliverables: ['Up to 30 mins / video', 'B-Roll & Audio Cleanup', 'Lower Thirds 1080p'],
    turnaround: '3 - 5 Days'
  },
  {
    id: 'vid_motion_1',
    title: 'Gaming Montage & VFX / Cinema',
    category: 'Video Editing',
    subFilter: 'Motion Graphics',
    metric: '₹350 VFX • ₹1,000 Film',
    description: 'Velocity time-remapping, beat-synced shakes, glow/blur VFX (VID-04 ₹350), or full 4-hour cinema assembly (VID-05 ₹1,000).',
    youtubeId: 'ScMzIvxBSi4',
    deliverables: ['Velocity & Glow VFX', 'Custom Color Grade', 'Sound Mixing & Titles'],
    turnaround: '2 - 3 Days (VID-04) / 7 - 10 Days (VID-05)'
  },
  {
    id: 'thumb_tech_1',
    title: 'AI & SaaS High-CTR Thumbnail',
    category: 'Thumbnail Design',
    subFilter: 'Tech & AI',
    metric: '₹49 Single • DSN-01',
    description: 'High-CTR layout, subject cutout, glow/lighting effects, and bold typography at 1280x720 / 1920x1080 resolution.',
    youtubeId: null,
    deliverables: ['1280x720 / 1920x1080 HD', 'Subject Cutout & Glow', 'Mobile Preview Check'],
    turnaround: '12 - 24 Hours'
  },
  {
    id: 'thumb_gaming_1',
    title: 'Creator 5-Thumbnail Combo',
    category: 'Thumbnail Design',
    subFilter: 'Gaming',
    metric: '₹199 (5 Pack) • DSN-02',
    description: 'Consistent channel branding across 5 custom thumbnails with custom color grading, bold text, and 2 revisions each.',
    youtubeId: null,
    deliverables: ['5 Custom Thumbnails', '2 Revisions Each', 'Channel Branding Consistency'],
    turnaround: '2 - 3 Days'
  },
  {
    id: 'thumb_fin_1',
    title: 'Finance & Creator Story Cover',
    category: 'Thumbnail Design',
    subFilter: 'Vlog & Finance',
    metric: '₹49 • 12-24h',
    description: 'Clean editorial portrait grading, subtle chart tension arrow, and trustworthy minimal contrast framing.',
    youtubeId: null,
    deliverables: ['Portrait Retouch', 'Color-Matched Backdrop', '1920x1080 Export'],
    turnaround: '12 - 24 Hours'
  },
  {
    id: 'gfx_logo_1',
    title: 'Brand Logo & Identity Pack',
    category: 'Graphic Design',
    subFilter: 'Logos',
    metric: '₹299 • DSN-03',
    description: 'Custom vector logo design (transparent PNG + high-res JPG) paired with matching YouTube & Instagram profile/banner art.',
    youtubeId: null,
    deliverables: ['Transparent PNG + Hi-Res JPG', 'YT & IG Profile + Banner', 'Vector Identity'],
    turnaround: '2 - 4 Days'
  },
  {
    id: 'gfx_poster_1',
    title: 'Event & Product Launch Poster',
    category: 'Graphic Design',
    subFilter: 'Posters',
    metric: 'Custom Quote',
    description: 'Bold typographic hierarchy with glassmorphic depth layers tailored for Instagram carousels and event promotions.',
    youtubeId: null,
    deliverables: ['1080x1350 Feed + Story', 'Print Ready', 'Brand Matched'],
    turnaround: '24 - 48 Hours'
  },
  {
    id: 'gfx_kit_1',
    title: 'Creator Complete Social Brand Kit',
    category: 'Graphic Design',
    subFilter: 'Brand Kits',
    metric: 'Included in DSN-03 ₹299',
    description: 'Cohesive YouTube banner, Instagram profile avatar, and brand graphics built around your custom logo.',
    youtubeId: null,
    deliverables: ['Vector Logo + Banner', 'Social Profile Graphics', 'Transparent PNG + JPG'],
    turnaround: '2 - 4 Days'
  }
];

export const EDITING_SUBFILTERS = {
  'Video Editing': ['All', 'Reels & Shorts', 'YouTube Long-form', 'Motion Graphics'],
  'Thumbnail Design': ['All', 'Tech & AI', 'Gaming', 'Vlog & Finance'],
  'Graphic Design': ['All', 'Logos', 'Posters', 'Brand Kits']
};

export const WHY_US_ITEMS = [
  {
    id: 'fast',
    title: 'Fast Turnaround',
    metric: '12h–48h',
    icon: 'fa-bolt',
    description: 'Thumbnails in 12–24 hours (₹49), trial reels & 1-page portfolios in 24–48 hours, and fullstack web sprints in 4–14 days.'
  },
  {
    id: 'retention',
    title: 'Transparent Pricing',
    metric: 'From ₹49',
    icon: 'fa-tags',
    description: '12 clear packages across Video Editing (₹99–₹1,000), Web Development (₹149–₹2,999), and Graphic & Thumbnails (₹49–₹299).'
  },
  {
    id: 'custom_code',
    title: '100% Custom Code',
    metric: 'Zero Bloat',
    icon: 'fa-code',
    description: 'Handcrafted responsive websites, Vercel/Netlify deployment, Supabase auth & databases, and custom domain + SSL setup.'
  },
  {
    id: 'founder_support',
    title: 'Direct Founder Support',
    metric: '24/7 Direct',
    icon: 'fa-headset',
    description: 'Collaborate directly with SatyexStudio in Nateran, Vidisha (MP) via WhatsApp (+91 9424482069) or satyexstudio@gmail.com.'
  }
];

export const LOGO_PRESETS = [
  '3D glowing neon cyber lion prism emblem with cyan and purple rim light on obsidian background',
  'Minimal orbital ring geometric crystal monogram with electric blue neon shine',
  'Royal gold & cyan armored shield esports emblem with metallic bevels',
  'Gaming crimson diamond phoenix crest with sharp cybernetic wings',
  'Futuristic studio prism wave badge with liquid chrome and cyan gradient glow'
];

export const REEL_VIBES = [
  'High-Energy Fast Hook',
  'Storytelling & Curiosity',
  'Bold Contrarian Take',
  'Tutorial / Step-by-Step'
];

export const CHAT_QUICK_REPLIES = [
  'Web Development Pricing',
  'Video Editing Packages',
  'Thumbnail Rates (₹49)',
  'Brand Logo Pack (₹299)',
  'Talk to Founder'
];

export function localSatyexBotFallback(input) {
  const q = String(input || '').toLowerCase();
  if (q.includes('web') || q.includes('site') || q.includes('portfolio')) {
    return {
      reply: 'Our Web Development packages start at ₹149 (WEB-01 Single-Page Portfolio, 24-48h), ₹199 (WEB-02 up to 5 pages), ₹499 (WEB-03 Pro/VIP with login & DB), and ₹2,999 (WEB-04 Ultimate Fullstack with admin & domain/SSL).',
      topic: 'Web Development'
    };
  }
  if (q.includes('reel') || q.includes('video') || q.includes('edit') || q.includes('montage')) {
    return {
      reply: 'Video Editing starts at ₹99 (VID-01 Trial Short, 24h), ₹200 (VID-02 Starter 3-Video Pack), ₹350 (VID-04 Gaming Montage/VFX), ₹500 (VID-03 Creator 3 Long-Form up to 30m), and ₹1,000 (VID-05 Cinema & Film up to 4h).',
      topic: 'Video Editing'
    };
  }
  if (q.includes('thumb') || q.includes('ctr') || q.includes('49')) {
    return {
      reply: 'YouTube Thumbnails start at ₹49 (DSN-01 Single HD Thumbnail in 12–24h) or ₹199 for the DSN-02 Creator 5-Thumbnail Combo with 2 revisions per thumbnail!',
      topic: 'Thumbnail Design'
    };
  }
  if (q.includes('logo') || q.includes('brand') || q.includes('299')) {
    return {
      reply: 'Try our free AI Logo Designer in Free Services, or book our DSN-03 Brand Logo & Identity Pack for ₹299 (vector logo PNG/JPG + YouTube & Instagram banners in 2–4 days).',
      topic: 'Graphic Design'
    };
  }
  return {
    reply: 'SatyexStudio offers 12 transparent packages starting at ₹49 (Thumbnails ₹49+, Video Editing ₹99+, Web Development ₹149+). Log in and submit the inquiry form or tap WhatsApp (+91 9424482069)!',
    topic: 'General Inquiry'
  };
}
