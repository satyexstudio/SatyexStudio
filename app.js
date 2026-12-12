import {
  AGENCY,
  CHAT_QUICK_REPLIES,
  EDITING_SUBFILTERS,
  LOGO_PRESETS,
  PORTFOLIO_ITEMS,
  PRICING_PACKAGES,
  REEL_VIBES,
  TYPEWRITER_ROLES,
  WEB_SERVICES,
  WHY_US_ITEMS
} from './catalog.js';
import {
  SQL_SCHEMA_NOTES,
  deleteSavedLogo,
  fetchSavedLogos,
  fetchUserOrders,
  getSavedWebhookUrl,
  insertOrder,
  saveChatbotLead,
  saveLogoToVault,
  saveWebhookUrl,
  supabase
} from './supabase-service.js';
import {
  askSatyexBot,
  composeLogoCanvas,
  generateLogoArtwork,
  generateReelIdeas,
  runSiteOrThumbAudit
} from './gemini-service.js';

const PAGES = [
  { id: 'home', label: 'Home', icon: 'fa-house' },
  { id: 'web', label: 'Web & Agency', icon: 'fa-code' },
  { id: 'free', label: 'Free Services', icon: 'fa-wand-magic-sparkles' },
  { id: 'editing', label: 'Editing & Design', icon: 'fa-film' },
  { id: 'orders', label: 'My Orders', icon: 'fa-receipt' },
  { id: 'why', label: 'Why Us', icon: 'fa-shield-halved' },
  { id: 'contact', label: 'Contact', icon: 'fa-envelope' }
];

const CONTACT_SERVICE_OPTIONS = [
  ...PRICING_PACKAGES.map((p) => `${p.id} • ${p.name} (${p.priceInr})`),
  'Custom / Bulk Requirement'
];

const state = {
  page: parseHashPage(),
  session: null,
  orders: [],
  ordersLoading: false,
  ordersError: '',
  ordersFilter: 'All',
  savedLogos: [],
  webhookUrl: getSavedWebhookUrl(),
  // Free tools
  activeTool: 'logo',
  logoBrand: 'SatyexStudio',
  logoTagline: 'Creative Digital Agency',
  logoPrompt: LOGO_PRESETS[0],
  logoOverlayMode: 'brand_and_watermark',
  logoLoading: false,
  logoError: '',
  logoRawImageUrl: '',
  logoFinalDataUrl: '',
  logoNote: '',
  reelNiche: 'YouTube Video Editing',
  reelVibe: REEL_VIBES[0],
  reelLoading: false,
  reelError: '',
  reelResult: null,
  auditInput: 'https://satyexstudio.com',
  auditType: 'Website Check',
  auditLoading: false,
  auditError: '',
  auditResult: null,
  // Editing & Design
  editingCategory: 'Video Editing',
  editingSubFilter: 'All',
  // Contact & SatyexBot
  chatHistory: [],
  chatMessages: [
    {
      isBot: true,
      text: 'Hi! I am SatyexBot powered by Gemini AI. Ask about our 12 packages (from ₹49), turnaround times, or tap a quick topic below!',
      time: 'Now'
    }
  ],
  chatInput: '',
  chatLoading: false,
  inquiryName: '',
  inquiryPhone: '',
  inquiryService: CONTACT_SERVICE_OPTIONS[0],
  inquiryDetails: '',
  inquiryLoading: false,
  inquiryFeedback: '',
  inquiryIsError: false,
  whatsappSaving: false,
  // Modals
  modal: null, // { type: 'auth' | 'vault' | 'preview', ... }
  authSignUp: false,
  authPrompt: '',
  authError: '',
  authLoading: false,
  vaultTab: 'logos'
};

let toastTimer = null;
let typewriterInterval = null;

// Safe DOM helper (prevents XSS by using textContent for all text nodes)
function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'className') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
    else if (k.startsWith('on') && typeof v === 'function') {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else if (k === 'value') {
      node.value = v;
    } else if (k === 'disabled') {
      node.disabled = Boolean(v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  const list = Array.isArray(children) ? children : [children];
  for (const child of list) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else {
      node.appendChild(child);
    }
  }
  return node;
}

function faIcon(cls, extraStyle = {}) {
  return el('i', { className: cls, style: extraStyle, 'aria-hidden': 'true' });
}

function showToast(message) {
  const banner = document.getElementById('toastBanner');
  banner.textContent = message;
  banner.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => banner.classList.add('hidden'), 3600);
}

function parseHashPage() {
  const raw = (window.location.hash || '#home').replace('#', '').toLowerCase();
  return PAGES.some((p) => p.id === raw) ? raw : 'home';
}

function navigateTo(pageId) {
  if (!PAGES.some((p) => p.id === pageId)) return;
  state.page = pageId;
  if (window.location.hash !== `#${pageId}`) {
    window.location.hash = `#${pageId}`;
  }
  closeDrawer();
  render();
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (pageId === 'orders' && state.session) {
    refreshMemberData();
  }
}

function openWhatsAppUrl(message) {
  const url = `https://wa.me/${AGENCY.whatsappNumber}?text=${encodeURIComponent(message)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

function openAuthModal(signUp = false, promptMessage = '') {
  state.authSignUp = signUp;
  state.authPrompt = promptMessage;
  state.authError = '';
  state.modal = { type: 'auth' };
  renderModal();
}

function openVaultOrLogin() {
  if (!state.session) {
    openAuthModal(false, 'Sign in to access saved logos, My Orders & Cloud Vault.');
    return;
  }
  state.modal = { type: 'vault' };
  renderModal();
  refreshMemberData();
}

function closeModal() {
  state.modal = null;
  renderModal();
}

async function refreshMemberData() {
  if (!state.session) return;
  state.ordersLoading = true;
  state.ordersError = '';
  if (state.page === 'orders' || state.modal?.type === 'vault') render();

  const [ordersRes, logosRes] = await Promise.all([
    fetchUserOrders(state.session),
    fetchSavedLogos(state.session)
  ]);

  state.ordersLoading = false;
  if (ordersRes.ok) {
    state.orders = ordersRes.data;
  } else {
    state.ordersError = ordersRes.error || 'Could not refresh orders.';
  }
  if (logosRes.ok) {
    state.savedLogos = logosRes.data;
  }
  render();
  if (state.modal?.type === 'vault') renderModal();
}

async function handleWhatsAppBooking({ service, details, whatsappText, useFormFields = false }) {
  if (!state.session?.user) {
    if (useFormFields) {
      state.inquiryFeedback = 'Login required: please sign in first before booking via WhatsApp.';
      state.inquiryIsError = true;
      render();
    }
    openAuthModal(false, 'First log in or sign up to book & track your order in My Orders.');
    showToast('Login required! Please sign in first to place an order.');
    return;
  }

  if (state.whatsappSaving) return;
  state.whatsappSaving = true;
  render();

  const fallbackName = state.session.user.user_metadata?.full_name || state.session.user.email?.split('@')[0] || 'WhatsApp Client';
  const name = useFormFields ? (state.inquiryName.trim() || fallbackName) : fallbackName;
  const phone = useFormFields ? (state.inquiryPhone.trim() || 'Via WhatsApp') : 'Via WhatsApp';
  const finalDetails = (useFormFields && state.inquiryDetails.trim()) ? state.inquiryDetails.trim() : details;

  const res = await insertOrder({
    session: state.session,
    name,
    phone,
    service,
    details: finalDetails
  });

  state.whatsappSaving = false;
  if (res.ok) {
    state.orders = [res.data, ...state.orders];
    if (useFormFields) {
      state.inquiryFeedback = 'Order saved to Supabase Orders & opening WhatsApp...';
      state.inquiryIsError = false;
    }
    showToast('Order saved to Supabase Orders!');
  } else {
    if (useFormFields) {
      state.inquiryFeedback = res.error;
      state.inquiryIsError = true;
    }
    showToast(`Orders sync note: ${res.error}`);
  }
  render();
  openWhatsAppUrl(whatsappText);
}

// --- Navigation Shell Rendering ---
function renderNavbar() {
  const pills = document.getElementById('desktopNavPills');
  const drawerList = document.getElementById('drawerNavList');
  pills.replaceChildren();
  drawerList.replaceChildren();

  for (const p of PAGES) {
    const active = state.page === p.id;
    pills.appendChild(
      el('button', {
        className: `nav-pill ${active ? 'active' : ''}`,
        onClick: () => navigateTo(p.id),
        text: p.label
      })
    );

    drawerList.appendChild(
      el('button', {
        className: `btn ${active ? 'btn-primary' : 'btn-outline'}`,
        style: { justifyContent: 'flex-start', width: '100%' },
        onClick: () => navigateTo(p.id)
      }, [faIcon(`fa-solid ${p.icon}`), el('span', { text: p.label })])
    );
  }

  drawerList.appendChild(el('hr', { style: { borderColor: 'var(--glass-border)', margin: '8px 0' } }));
  drawerList.appendChild(
    el('button', {
      className: 'btn btn-outline',
      style: { justifyContent: 'flex-start', width: '100%' },
      onClick: () => {
        closeDrawer();
        openVaultOrLogin();
      }
    }, [
      faIcon('fa-solid fa-user-shield'),
      el('span', { text: state.session ? 'My Account & Vault' : 'Member Login / Sign Up' })
    ])
  );
  drawerList.appendChild(
    el('a', {
      href: AGENCY.privacyUrl,
      target: '_blank',
      rel: 'noopener noreferrer',
      className: 'btn btn-outline',
      style: { justifyContent: 'flex-start', width: '100%', textDecoration: 'none' }
    }, [faIcon('fa-solid fa-shield-halved'), el('span', { text: 'Privacy Policy' })])
  );

  const authBtn = document.getElementById('navAuthBtn');
  authBtn.replaceChildren();
  if (state.session?.user) {
    const name = state.session.user.user_metadata?.full_name || state.session.user.email || 'S';
    const initial = name.trim().charAt(0).toUpperCase() || 'S';
    authBtn.appendChild(el('span', { className: 'avatar-badge', text: initial }));
    authBtn.appendChild(el('span', { text: 'Vault' }));
  } else {
    authBtn.appendChild(faIcon('fa-solid fa-right-to-bracket'));
    authBtn.appendChild(el('span', { text: 'Login' }));
  }
}

// --- View Renderers ---
function renderHome() {
  const roleEl = el('span', { className: 'gradient-text', id: 'typewriterRoleText', text: TYPEWRITER_ROLES[0] });
  startTypewriter(roleEl);

  const heroCard = el('section', { className: 'glass-card highlight stack-md' }, [
    el('div', { className: 'row-wrap' }, [
      el('img', { src: '/assets/satyex-logo.jpg', alt: 'SatyexStudio Logo', className: 'official-logo', style: { width: '54px', height: '54px' } }),
      el('div', { className: 'stack-sm', style: { gap: '4px' } }, [
        el('span', { className: 'eyebrow-pill', text: 'Nateran, Vidisha, MP • Creative Agency' }),
        el('span', { style: { fontSize: '0.82rem', color: 'var(--emerald)', fontWeight: '700' }, text: '12 Transparent Packages • Starting at ₹49' })
      ])
    ]),
    el('h1', { className: 'hero-title' }, [
      'Digital Craft That Commands ',
      el('span', { className: 'gradient-text', text: 'Attention & Growth.' })
    ]),
    el('div', {
      style: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '10px',
        padding: '10px 14px',
        borderRadius: '12px',
        background: 'rgba(255,255,255,0.05)',
        fontWeight: '700'
      }
    }, [faIcon('fa-solid fa-sparkles', { color: 'var(--cyan)' }), roleEl]),
    el('p', {
      className: 'muted',
      text: 'SatyexStudio blends custom web development (from ₹149), video editing (from ₹99), and YouTube thumbnail & brand design (from ₹49) with real-time order tracking.'
    }),
    el('div', { className: 'row-wrap' }, [
      el('button', {
        className: 'btn btn-primary',
        onClick: () => {
          state.activeTool = 'logo';
          navigateTo('free');
        }
      }, [faIcon('fa-solid fa-paintbrush'), 'Try Free AI Logo Tool']),
      el('button', {
        className: 'btn btn-outline',
        onClick: () => navigateTo('editing')
      }, [faIcon('fa-solid fa-film'), 'Explore Editing & Pricing'])
    ])
  ]);

  const statsRow = el('section', { className: 'grid-3' }, [
    statTile('12', 'Official Packages', 'var(--cyan)'),
    statTile('₹49', 'Starting At', 'var(--emerald)'),
    statTile('24/7', 'Direct Support', 'var(--purple)')
  ]);

  const modulesGrid = el('section', { className: 'grid-2' }, [
    previewCard('Web Development (₹149–₹2,999)', 'Portfolios (₹149), 5-page sites (₹199), VIP Auth/DB (₹499) & Fullstack Business (₹2,999).', 'fa-code', 'var(--blue)', () => navigateTo('web')),
    previewCard('Video Editing & Thumbnails (₹49+)', 'Trial Short (₹99), 3-Video Packs (₹200–₹500), Gaming VFX (₹350) & Thumbnails (₹49).', 'fa-film', 'var(--purple)', () => navigateTo('editing')),
    previewCard('Gemini AI Logo & Free Tools', 'Prompt-driven 512x512 Canvas logos with PNG export, Reel hooks & site/thumbnail audits.', 'fa-wand-magic-sparkles', 'var(--cyan)', () => navigateTo('free')),
    previewCard('Track My Orders & Status', 'Login-secured portal showing Pending, Accepted, In Progress & Completed updates live.', 'fa-receipt', 'var(--emerald)', () => navigateTo('orders'))
  ]);

  return el('div', { className: 'stack-lg' }, [heroCard, statsRow, modulesGrid]);
}

function statTile(val, label, color) {
  return el('div', { className: 'glass-card', style: { textAlign: 'center' } }, [
    el('div', { className: 'font-display', style: { fontSize: '2rem', fontWeight: '800', color }, text: val }),
    el('div', { className: 'muted', style: { fontSize: '0.84rem' }, text: label })
  ]);
}

function previewCard(title, subtitle, iconCls, color, onClick) {
  return el('div', {
    className: 'glass-card',
    style: { cursor: 'pointer' },
    onClick
  }, [
    el('div', { className: 'row-wrap', style: { justifyContent: 'space-between', flexWrap: 'nowrap' } }, [
      el('div', { className: 'row-wrap', style: { flexWrap: 'nowrap', alignItems: 'flex-start' } }, [
        el('div', {
          style: {
            width: '44px',
            height: '44px',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color,
            flexShrink: '0'
          }
        }, faIcon(`fa-solid ${iconCls}`)),
        el('div', { className: 'stack-sm', style: { gap: '4px' } }, [
          el('h3', { style: { fontSize: '1.05rem' }, text: title }),
          el('p', { className: 'muted', style: { fontSize: '0.86rem' }, text: subtitle })
        ])
      ]),
      faIcon('fa-solid fa-arrow-right', { color })
    ])
  ]);
}

function packageCard(pkg, accent = 'var(--cyan)') {
  return el('div', { className: `glass-card ${pkg.popular ? 'highlight' : ''} stack-sm` }, [
    el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
      el('div', { className: 'row-wrap' }, [
        el('span', { className: 'badge', style: { background: 'rgba(34,211,238,0.16)', color: accent }, text: pkg.id }),
        el('h3', { style: { fontSize: '1.08rem' }, text: pkg.name })
      ]),
      el('div', { className: 'font-display', style: { fontSize: '1.35rem', fontWeight: '800', color: 'var(--emerald)' }, text: pkg.priceInr })
    ]),
    el('div', { className: 'row-wrap' }, [
      el('span', { className: 'chip', text: `${pkg.quantity} • ${pkg.scope}` }),
      el('span', { className: 'chip', style: { color: 'var(--cyan)' }, text: `Delivery: ${pkg.delivery}` })
    ]),
    el('p', { className: 'muted', style: { fontSize: '0.88rem' }, text: pkg.details }),
    el('div', { className: 'grid-2', style: { marginTop: '4px' } }, [
      el('button', {
        className: 'btn btn-primary',
        onClick: () => {
          state.inquiryService = `${pkg.id} • ${pkg.name} (${pkg.priceInr})`;
          navigateTo('contact');
        }
      }, `Book (${pkg.priceInr})`),
      el('button', {
        className: 'btn btn-outline',
        onClick: () => handleWhatsAppBooking({
          service: `${pkg.id} • ${pkg.name} (${pkg.priceInr})`,
          details: `WhatsApp package booking: ${pkg.name} (${pkg.quantity}, Delivery: ${pkg.delivery})`,
          whatsappText: `Hi SatyexStudio! I want to book ${pkg.id} (${pkg.name} - ${pkg.priceInr}, Delivery: ${pkg.delivery}).`
        })
      }, [faIcon('fa-brands fa-whatsapp', { color: 'var(--whatsapp)' }), 'WhatsApp'])
    ])
  ]);
}

function renderWebAgency() {
  const webPackages = PRICING_PACKAGES.filter((p) => p.category === 'Web Development');
  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-sm' }, [
      el('span', { className: 'eyebrow-pill', text: 'Web & Agency Solutions • From ₹149' }),
      el('h2', { className: 'section-title gradient-text', text: 'Custom Engineering & Pricing Packs' }),
      el('p', { className: 'muted', text: 'Transparent web packages from ₹149 single-page portfolios to ₹2,999 fullstack platforms with domain & SSL.' })
    ]),
    el('div', { className: 'grid-2' }, webPackages.map((pkg) => packageCard(pkg, 'var(--blue)'))),
    el('h3', { className: 'section-title', style: { fontSize: '1.35rem' }, text: 'Core Agency Capabilities' }),
    el('div', { className: 'grid-2' }, WEB_SERVICES.map((svc, idx) =>
      el('div', { className: `glass-card ${idx === 0 ? 'highlight' : ''} stack-sm` }, [
        el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
          el('div', { className: 'row-wrap' }, [
            faIcon(`fa-solid ${svc.icon}`, { color: 'var(--cyan)', fontSize: '1.2rem' }),
            el('h3', { text: svc.title })
          ]),
          el('span', { className: 'badge', style: { background: 'rgba(34,211,238,0.16)', color: 'var(--cyan)' }, text: svc.badge })
        ]),
        el('p', { className: 'muted', style: { fontSize: '0.88rem' }, text: svc.description }),
        el('div', { className: 'row-wrap' }, svc.highlights.map((h) => el('span', { className: 'chip', text: h }))),
        el('button', {
          className: 'btn btn-primary',
          onClick: () => {
            state.inquiryService = svc.serviceOption;
            navigateTo('contact');
          }
        }, `Get a Quote for ${svc.title}`)
      ])
    ))
  ]);
}

function renderFreeServices() {
  const switcher = el('div', { className: 'row-wrap' }, [
    toolChip('logo', 'AI Prompt Logo Designer', 'fa-paintbrush'),
    toolChip('reels', 'Reel Hook & Caption Idea', 'fa-bolt'),
    toolChip('audit', 'Website & Thumbnail Check', 'fa-magnifying-glass-chart')
  ]);

  let toolBody;
  if (state.activeTool === 'logo') toolBody = renderLogoTool();
  else if (state.activeTool === 'reels') toolBody = renderReelTool();
  else toolBody = renderAuditTool();

  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-sm' }, [
      el('span', { className: 'eyebrow-pill', text: 'Free Creator Tools • Gemini AI Powered' }),
      el('h2', { className: 'section-title gradient-text', text: 'AI Logo Studio, Reel Hooks & Audits' }),
      el('p', { className: 'muted', text: 'Generate real prompt-driven 512x512 logos with PNG export, viral Reel hooks, and instant conversion checks free.' })
    ]),
    switcher,
    toolBody
  ]);
}

function toolChip(id, label, icon) {
  return el('button', {
    className: `chip ${state.activeTool === id ? 'active' : ''}`,
    onClick: () => {
      state.activeTool = id;
      render();
    }
  }, [faIcon(`fa-solid ${icon}`), label]);
}

function renderLogoTool() {
  const canvas = el('canvas', { id: 'logoCanvas', className: 'logo-canvas' });
  const container = el('div', { className: 'glass-card highlight stack-md' }, [
    el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
      el('h3', { text: '512x512 Gemini AI Logo Designer' }),
      el('span', { className: 'badge', style: { background: 'rgba(16,185,129,0.16)', color: 'var(--emerald)' }, text: 'Free + Watermark' })
    ]),
    el('div', { className: 'grid-2' }, [
      el('div', { className: 'field-group' }, [
        el('label', { className: 'field-label', text: 'Brand Name' }),
        el('input', {
          className: 'input',
          value: state.logoBrand,
          onInput: (e) => {
            state.logoBrand = e.target.value;
            recompositeLogoCanvasIfPresent();
          }
        })
      ]),
      el('div', { className: 'field-group' }, [
        el('label', { className: 'field-label', text: 'Tagline (Optional)' }),
        el('input', {
          className: 'input',
          value: state.logoTagline,
          onInput: (e) => {
            state.logoTagline = e.target.value;
            recompositeLogoCanvasIfPresent();
          }
        })
      ])
    ]),
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'AI Logo Prompt' }),
      el('textarea', {
        className: 'textarea',
        value: state.logoPrompt,
        onInput: (e) => { state.logoPrompt = e.target.value; }
      })
    ]),
    el('div', { className: 'row-wrap' }, LOGO_PRESETS.map((preset, idx) =>
      el('button', {
        className: 'chip',
        onClick: () => {
          state.logoPrompt = preset;
          render();
        },
        text: `Preset ${idx + 1}`
      })
    )),
    el('div', { className: 'row-wrap' }, [
      el('button', {
        className: `chip ${state.logoOverlayMode === 'brand_and_watermark' ? 'active' : ''}`,
        onClick: () => {
          state.logoOverlayMode = 'brand_and_watermark';
          recompositeLogoCanvasIfPresent();
          render();
        },
        text: 'Brand + Watermark'
      }),
      el('button', {
        className: `chip ${state.logoOverlayMode === 'watermark_only' ? 'active' : ''}`,
        onClick: () => {
          state.logoOverlayMode = 'watermark_only';
          recompositeLogoCanvasIfPresent();
          render();
        },
        text: 'Icon + Watermark Only'
      })
    ]),
    state.logoError ? el('div', { className: 'alert alert-error' }, [faIcon('fa-solid fa-circle-exclamation'), el('span', { text: state.logoError })]) : null,
    el('button', {
      className: 'btn btn-primary',
      disabled: state.logoLoading,
      onClick: runLogoGeneration
    }, [faIcon('fa-solid fa-wand-magic-sparkles'), state.logoLoading ? 'Generating with Gemini AI...' : 'Generate AI Logo (512x512)']),
    el('div', { className: 'logo-canvas-wrap' }, canvas),
    state.logoNote ? el('div', { style: { fontSize: '0.82rem', color: 'var(--cyan)' }, text: state.logoNote }) : null,
    el('div', { className: 'grid-2' }, [
      el('button', {
        className: 'btn btn-primary',
        disabled: !state.logoFinalDataUrl,
        onClick: () => {
          if (!state.logoFinalDataUrl) return;
          const a = document.createElement('a');
          a.href = state.logoFinalDataUrl;
          a.download = `${(state.logoBrand || 'satyex-logo').replace(/[^a-z0-9]/gi, '_').toLowerCase()}_512.png`;
          a.click();
        }
      }, [faIcon('fa-solid fa-download'), 'Download PNG']),
      el('button', {
        className: 'btn btn-outline',
        onClick: async () => {
          if (!state.session) {
            openAuthModal(false, 'Sign in to save logos to your Cloud Vault.');
            return;
          }
          const res = await saveLogoToVault({
            session: state.session,
            brandName: state.logoBrand,
            tagline: state.logoTagline,
            prompt: state.logoPrompt,
            styleSummary: `Gemini AI • ${state.logoOverlayMode}`
          });
          if (res.ok) {
            state.savedLogos = [res.data, ...state.savedLogos];
            showToast(res.message);
          } else {
            showToast(res.error);
          }
        }
      }, [faIcon('fa-solid fa-cloud-arrow-up'), 'Save to Cloud Vault'])
    ])
  ]);

  queueMicrotask(() => {
    const c = document.getElementById('logoCanvas');
    if (c && state.logoRawImageUrl) {
      composeLogoCanvas(c, state.logoRawImageUrl, {
        brandName: state.logoBrand,
        tagline: state.logoTagline,
        overlayMode: state.logoOverlayMode
      }).then((url) => { state.logoFinalDataUrl = url; }).catch(() => {});
    } else if (c) {
      const ctx = c.getContext('2d');
      c.width = 512;
      c.height = 512;
      ctx.fillStyle = '#070B14';
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '600 18px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Tap "Generate AI Logo" to create artwork', 256, 250);
      ctx.fillStyle = '#22D3EE';
      ctx.font = '600 13px "Inter", sans-serif';
      ctx.fillText('Watermark • SatyexStudio', 256, 476);
    }
  });

  return container;
}

async function recompositeLogoCanvasIfPresent() {
  const c = document.getElementById('logoCanvas');
  if (!c || !state.logoRawImageUrl) return;
  try {
    state.logoFinalDataUrl = await composeLogoCanvas(c, state.logoRawImageUrl, {
      brandName: state.logoBrand,
      tagline: state.logoTagline,
      overlayMode: state.logoOverlayMode
    });
  } catch {
    // ignore canvas recomposite error
  }
}

async function runLogoGeneration() {
  state.logoLoading = true;
  state.logoError = '';
  render();
  try {
    const data = await generateLogoArtwork({
      brandName: state.logoBrand,
      tagline: state.logoTagline,
      prompt: state.logoPrompt,
      cleanIconOnly: state.logoOverlayMode === 'brand_and_watermark'
    });
    state.logoRawImageUrl = data.imageDataUrl;
    state.logoNote = data.note || 'Generated with Gemini AI';
    state.logoLoading = false;
    render();
  } catch (err) {
    state.logoLoading = false;
    state.logoError = err.message || 'Logo generation failed.';
    render();
  }
}

function renderReelTool() {
  return el('div', { className: 'glass-card stack-md' }, [
    el('h3', { text: 'Gemini Reel Hook & Caption Generator' }),
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'Your Niche or Topic' }),
      el('input', {
        className: 'input',
        value: state.reelNiche,
        onInput: (e) => { state.reelNiche = e.target.value; }
      })
    ]),
    el('div', { className: 'row-wrap' }, REEL_VIBES.map((vibe) =>
      el('button', {
        className: `chip ${state.reelVibe === vibe ? 'active' : ''}`,
        onClick: () => {
          state.reelVibe = vibe;
          render();
        },
        text: vibe
      })
    )),
    state.reelError ? el('div', { className: 'alert alert-error', text: state.reelError }) : null,
    el('button', {
      className: 'btn btn-primary',
      disabled: state.reelLoading,
      onClick: async () => {
        state.reelLoading = true;
        state.reelError = '';
        render();
        try {
          state.reelResult = await generateReelIdeas(state.reelNiche, state.reelVibe);
        } catch (err) {
          state.reelError = err.message;
        } finally {
          state.reelLoading = false;
          render();
        }
      }
    }, [faIcon('fa-solid fa-bolt'), state.reelLoading ? 'Generating Hooks...' : 'Generate Viral Hooks & Captions']),
    state.reelResult ? el('div', { className: 'glass-card stack-sm', style: { background: 'rgba(5,7,14,0.65)' } }, [
      el('h4', { style: { color: 'var(--cyan)' }, text: '3-Second Opening Hooks' }),
      ...(state.reelResult.hooks || []).map((h, i) => el('p', { text: `${i + 1}. ${h}` })),
      el('h4', { style: { color: 'var(--cyan)', marginTop: '6px' }, text: 'Caption' }),
      el('p', { className: 'muted', text: state.reelResult.caption || '' }),
      el('div', { className: 'row-wrap' }, (state.reelResult.hashtags || []).map((t) => el('span', { className: 'chip', text: t })))
    ]) : null
  ]);
}

function renderAuditTool() {
  return el('div', { className: 'glass-card stack-md' }, [
    el('h3', { text: 'Website & Thumbnail Conversion Audit' }),
    el('div', { className: 'row-wrap' }, ['Website Check', 'Thumbnail Check'].map((m) =>
      el('button', {
        className: `chip ${state.auditType === m ? 'active' : ''}`,
        onClick: () => {
          state.auditType = m;
          render();
        },
        text: m
      })
    )),
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'Website URL or Video/Thumbnail Title' }),
      el('input', {
        className: 'input',
        value: state.auditInput,
        onInput: (e) => { state.auditInput = e.target.value; }
      })
    ]),
    state.auditError ? el('div', { className: 'alert alert-error', text: state.auditError }) : null,
    el('button', {
      className: 'btn btn-primary',
      disabled: state.auditLoading,
      onClick: async () => {
        state.auditLoading = true;
        state.auditError = '';
        render();
        try {
          state.auditResult = await runSiteOrThumbAudit(state.auditInput, state.auditType);
        } catch (err) {
          state.auditError = err.message;
        } finally {
          state.auditLoading = false;
          render();
        }
      }
    }, [faIcon('fa-solid fa-magnifying-glass-chart'), state.auditLoading ? 'Running Audit...' : 'Run Free Audit']),
    state.auditResult ? el('div', { className: 'glass-card stack-sm', style: { background: 'rgba(5,7,14,0.65)' } }, [
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('strong', { text: 'Audit Score' }),
        el('span', { className: 'badge', style: { background: 'rgba(16,185,129,0.18)', color: 'var(--emerald)', fontSize: '0.95rem' }, text: `${state.auditResult.score || 82}/100` })
      ]),
      el('p', { className: 'muted', text: state.auditResult.summary || '' }),
      el('h4', { style: { color: 'var(--emerald)' }, text: 'Strengths' }),
      ...(state.auditResult.strengths || []).map((s) => el('p', { text: `• ${s}` })),
      el('h4', { style: { color: 'var(--amber)' }, text: 'Actionable Fixes' }),
      ...(state.auditResult.fixes || []).map((f) => el('p', { text: `→ ${f}` }))
    ]) : null
  ]);
}

function renderEditingDesign() {
  const categories = ['Video Editing', 'Thumbnail Design', 'Graphic Design'];
  const subFilters = EDITING_SUBFILTERS[state.editingCategory] || ['All'];
  const items = PORTFOLIO_ITEMS.filter(
    (item) => item.category === state.editingCategory &&
      (state.editingSubFilter === 'All' || item.subFilter === state.editingSubFilter)
  );
  const matchingPackages = state.editingCategory === 'Video Editing'
    ? PRICING_PACKAGES.filter((p) => p.category === 'Video Editing')
    : state.editingCategory === 'Thumbnail Design'
      ? PRICING_PACKAGES.filter((p) => p.id === 'DSN-01' || p.id === 'DSN-02')
      : PRICING_PACKAGES.filter((p) => p.category === 'Graphic & Thumbnail');

  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-sm' }, [
      el('span', { className: 'eyebrow-pill', text: 'Editing, Design & Packages • From ₹49' }),
      el('h2', { className: 'section-title gradient-text', text: 'Video Editing, Thumbnails & Design' }),
      el('p', { className: 'muted', text: 'Explore high-retention demos and transparent INR packages—from ₹49 thumbnails and ₹99 trial reels to ₹1,000 film projects.' })
    ]),
    el('div', { className: 'row-wrap' }, categories.map((cat) =>
      el('button', {
        className: `chip ${state.editingCategory === cat ? 'active' : ''}`,
        onClick: () => {
          state.editingCategory = cat;
          state.editingSubFilter = 'All';
          render();
        },
        text: cat
      })
    )),
    el('div', { className: 'row-wrap' }, subFilters.map((sub) =>
      el('button', {
        className: `chip ${state.editingSubFilter === sub ? 'active' : ''}`,
        onClick: () => {
          state.editingSubFilter = sub;
          render();
        },
        text: sub
      })
    )),
    el('div', { className: 'grid-2' }, items.map((item) =>
      el('div', { className: 'glass-card stack-sm' }, [
        el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
          el('span', { className: 'badge', style: { background: 'rgba(139,92,246,0.18)', color: 'var(--purple)' }, text: item.subFilter }),
          el('span', { className: 'badge', style: { background: 'rgba(34,211,238,0.16)', color: 'var(--cyan)' }, text: item.metric })
        ]),
        el('h3', { text: item.title }),
        el('p', { className: 'muted', style: { fontSize: '0.88rem' }, text: item.description }),
        el('div', { className: 'row-wrap' }, item.deliverables.map((d) => el('span', { className: 'chip', text: d }))),
        el('div', { style: { fontSize: '0.8rem', color: 'var(--cyan)' }, text: `Delivery: ${item.turnaround}` }),
        el('div', { className: 'grid-2' }, [
          el('button', {
            className: 'btn btn-outline',
            onClick: () => {
              state.modal = { type: 'preview', item };
              renderModal();
            }
          }, [faIcon(item.youtubeId ? 'fa-solid fa-play' : 'fa-solid fa-eye'), item.youtubeId ? 'Watch Demo' : 'Preview']),
          el('button', {
            className: 'btn btn-primary',
            onClick: () => handleWhatsAppBooking({
              service: `${item.category} • ${item.title}`,
              details: `Portfolio style booking via WhatsApp: ${item.title} (${item.metric})`,
              whatsappText: `Hi SatyexStudio! I want to book '${item.title}' (${item.metric}).`
            })
          }, [faIcon('fa-brands fa-whatsapp'), 'Book on WhatsApp'])
        ])
      ])
    )),
    el('h3', { className: 'section-title', style: { fontSize: '1.35rem' }, text: `${state.editingCategory} Packages` }),
    el('div', { className: 'grid-2' }, matchingPackages.map((pkg) => packageCard(pkg, 'var(--purple)')))
  ]);
}

function mapOrderStage(rawStatus) {
  const s = String(rawStatus || '').toLowerCase();
  if (s.includes('cancel') || s.includes('reject') || s.includes('declin')) {
    return { step: -1, label: 'Cancelled', color: 'var(--rose)', note: 'This order was cancelled or declined.' };
  }
  if (s.includes('complet') || s.includes('done') || s.includes('deliver') || s.includes('finish')) {
    return { step: 3, label: 'Completed', color: 'var(--emerald)', note: 'Order completed and ready for delivery!' };
  }
  if (s.includes('progress') || s.includes('work') || s.includes('edit') || s.includes('build') || s.includes('process')) {
    return { step: 2, label: 'In Progress', color: 'var(--purple)', note: 'Your project is actively being crafted.' };
  }
  if (s.includes('accept') || s.includes('approv') || s.includes('confirm')) {
    return { step: 1, label: 'Accepted', color: 'var(--blue)', note: 'Order accepted! Team is preparing your project.' };
  }
  return { step: 0, label: 'Pending Approval', color: 'var(--amber)', note: 'Order received! Waiting for SatyexStudio approval.' };
}

function formatDate(raw) {
  if (!raw) return 'Just now';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 16);
  return d.toLocaleString(undefined, { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function renderMyOrders() {
  const header = el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
    el('div', { className: 'stack-sm' }, [
      el('span', { className: 'eyebrow-pill', text: 'Track My Orders • Live Status' }),
      el('h2', { className: 'section-title gradient-text', text: 'My Orders & Approval Status' }),
      el('p', { className: 'muted', text: 'Track whether your order is Pending, Accepted, In Progress, or Completed in real time.' })
    ]),
    state.session ? el('button', {
      className: 'btn btn-outline',
      onClick: refreshMemberData,
      disabled: state.ordersLoading
    }, [faIcon('fa-solid fa-rotate'), state.ordersLoading ? 'Refreshing...' : 'Refresh Status']) : null
  ]);

  if (!state.session) {
    return el('div', { className: 'stack-lg' }, [
      header,
      el('div', { className: 'glass-card highlight stack-md' }, [
        el('div', { className: 'row-wrap' }, [
          faIcon('fa-solid fa-lock', { fontSize: '1.6rem', color: 'var(--cyan)' }),
          el('div', { className: 'stack-sm', style: { gap: '4px' } }, [
            el('h3', { text: 'Login Required to Place & Track Orders' }),
            el('p', { className: 'muted', text: 'First log in to your account so every order is linked privately to you and synced with the Android app.' })
          ])
        ]),
        el('button', {
          className: 'btn btn-primary',
          onClick: () => openAuthModal(false, 'Sign in to view your orders & live approval status.')
        }, [faIcon('fa-solid fa-right-to-bracket'), 'Log In / Sign Up Now'])
      ])
    ]);
  }

  const completedCount = state.orders.filter((o) => mapOrderStage(o.status).step === 3).length;
  const activeCount = state.orders.filter((o) => {
    const st = mapOrderStage(o.status).step;
    return st !== 3 && st !== -1;
  }).length;

  const filtered = state.orders.filter((o) => {
    const st = mapOrderStage(o.status).step;
    if (state.ordersFilter === 'Active') return st !== 3 && st !== -1;
    if (state.ordersFilter === 'Completed') return st === 3;
    return true;
  });

  const stats = el('div', { className: 'grid-3' }, [
    statTile(String(state.orders.length), 'Total Orders', 'var(--cyan)'),
    statTile(String(activeCount), 'Active', 'var(--blue)'),
    statTile(String(completedCount), 'Completed', 'var(--emerald)')
  ]);

  const filters = el('div', { className: 'row-wrap' }, ['All', 'Active', 'Completed'].map((f) =>
    el('button', {
      className: `chip ${state.ordersFilter === f ? 'active' : ''}`,
      onClick: () => {
        state.ordersFilter = f;
        render();
      },
      text: f
    })
  ));

  const listNode = filtered.length === 0
    ? el('div', { className: 'glass-card stack-md', style: { textAlign: 'center' } }, [
        el('h3', { text: state.orders.length === 0 ? 'No Orders Placed Yet' : `No ${state.ordersFilter} Orders` }),
        el('p', { className: 'muted', text: 'Book any package or submit an inquiry on Contact to track live agency approval & delivery status here.' }),
        el('div', { className: 'row-wrap', style: { justifyContent: 'center' } }, [
          el('button', { className: 'btn btn-primary', onClick: () => navigateTo('contact') }, 'Place an Order'),
          el('button', { className: 'btn btn-outline', onClick: () => navigateTo('web') }, 'Browse Packages')
        ])
      ])
    : el('div', { className: 'stack-md' }, filtered.map((order) => {
        const stage = mapOrderStage(order.status);
        const stepLabels = ['Placed', 'Accepted', 'Working', 'Done'];
        const pipeline = stage.step === -1 ? null : el('div', { className: 'pipeline' }, stepLabels.flatMap((lbl, idx) => {
          const reached = idx <= stage.step;
          const stepNode = el('div', { className: 'pipeline-step' }, [
            el('div', {
              className: 'pipeline-dot',
              style: reached ? { background: stage.color, borderColor: stage.color } : {}
            }, reached ? faIcon('fa-solid fa-check') : null),
            el('span', { style: { fontSize: '0.7rem', color: reached ? 'var(--text-primary)' : 'var(--text-muted)' }, text: lbl })
          ]);
          if (idx < stepLabels.length - 1) {
            return [stepNode, el('div', {
              className: 'pipeline-line',
              style: idx < stage.step ? { background: stage.color } : {}
            })];
          }
          return [stepNode];
        }));

        return el('div', { className: `glass-card ${stage.step === 1 || stage.step === 2 ? 'highlight' : ''} stack-sm` }, [
          el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
            el('div', { className: 'stack-sm', style: { gap: '2px' } }, [
              el('span', { style: { fontSize: '0.76rem', color: 'var(--text-muted)' }, text: `Order #${order.id ?? 'New'} • ${formatDate(order.created_at)}` }),
              el('h3', { text: order.service })
            ]),
            el('span', {
              className: 'badge',
              style: { background: 'rgba(255,255,255,0.08)', color: stage.color, border: `1px solid ${stage.color}` },
              text: order.status || stage.label
            })
          ]),
          pipeline,
          el('div', { style: { fontSize: '0.84rem', color: stage.color, fontWeight: '600' }, text: stage.note }),
          el('div', { className: 'glass-card stack-sm', style: { background: 'rgba(5,7,14,0.6)', padding: '12px' } }, [
            el('p', { text: order.details }),
            el('div', { className: 'muted', style: { fontSize: '0.8rem' }, text: `${order.name} • ${order.phone}` })
          ]),
          el('button', {
            className: 'btn btn-outline',
            onClick: () => openWhatsAppUrl(`Hi SatyexStudio! Checking status on my order #${order.id ?? ''} (${order.service}) - Status: ${order.status || 'New'}.`)
          }, [faIcon('fa-brands fa-whatsapp', { color: 'var(--whatsapp)' }), 'Chat About This Order'])
        ]);
      }));

  return el('div', { className: 'stack-lg' }, [
    header,
    stats,
    filters,
    state.ordersError ? el('div', { className: 'alert alert-error', text: state.ordersError }) : null,
    listNode
  ]);
}

function renderWhyUs() {
  return el('div', { className: 'stack-lg' }, [
    el('div', { className: 'stack-sm' }, [
      el('span', { className: 'eyebrow-pill', text: 'Why SatyexStudio' }),
      el('h2', { className: 'section-title gradient-text', text: 'Speed, Transparency & Craft' }),
      el('p', { className: 'muted', text: 'Built in Nateran, Vidisha, MP for creators and startups across India and worldwide.' })
    ]),
    el('div', { className: 'grid-2' }, WHY_US_ITEMS.map((item) =>
      el('div', { className: 'glass-card stack-sm' }, [
        el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
          el('div', { className: 'row-wrap' }, [
            faIcon(`fa-solid ${item.icon}`, { color: 'var(--cyan)', fontSize: '1.2rem' }),
            el('h3', { text: item.title })
          ]),
          el('span', { className: 'badge', style: { background: 'rgba(34,211,238,0.16)', color: 'var(--cyan)' }, text: item.metric })
        ]),
        el('p', { className: 'muted', text: item.description })
      ])
    ))
  ]);
}

function renderContact() {
  const botCard = el('div', { className: 'glass-card highlight stack-md' }, [
    el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
      el('div', { className: 'row-wrap' }, [
        faIcon('fa-solid fa-robot', { color: 'var(--cyan)', fontSize: '1.3rem' }),
        el('div', {}, [
          el('h3', { text: 'SatyexBot Assistant' }),
          el('div', { style: { fontSize: '0.76rem', color: 'var(--cyan)' }, text: 'Gemini AI • Logs leads to chatbot_leads' })
        ])
      ])
    ]),
    el('div', { id: 'chatThread', className: 'chat-thread' }, state.chatMessages.map((m) =>
      el('div', { className: `chat-bubble ${m.isBot ? 'bot' : 'user'}` }, [
        el('div', { text: m.text }),
        el('div', { style: { fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '4px' }, text: m.time })
      ])
    )),
    el('div', { className: 'row-wrap' }, CHAT_QUICK_REPLIES.map((chip) =>
      el('button', {
        className: 'chip',
        onClick: () => sendChat(chip),
        text: chip
      })
    )),
    el('div', { className: 'row-wrap', style: { flexWrap: 'nowrap' } }, [
      el('input', {
        className: 'input',
        placeholder: 'Ask SatyexBot about pricing or turnaround...',
        value: state.chatInput,
        onInput: (e) => { state.chatInput = e.target.value; },
        onKeydown: (e) => { if (e.key === 'Enter') sendChat(); }
      }),
      el('button', {
        className: 'btn btn-primary',
        disabled: state.chatLoading,
        onClick: () => sendChat(),
        ariaLabel: 'Send message'
      }, faIcon('fa-solid fa-paper-plane'))
    ])
  ]);

  const loginBanner = !state.session
    ? el('div', {
        className: 'alert alert-info',
        style: { justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' },
        onClick: () => openAuthModal(false, 'First log in or sign up to place your order & track status.')
      }, [
        el('div', { className: 'row-wrap' }, [
          faIcon('fa-solid fa-lock', { color: 'var(--cyan)' }),
          el('div', {}, [
            el('strong', { text: 'Login Required First' }),
            el('div', { style: { fontSize: '0.82rem', color: 'var(--text-secondary)' }, text: 'Sign in first to place an order & track approval status.' })
          ])
        ]),
        el('button', { className: 'btn btn-primary btn-sm', text: 'Login' })
      ])
    : el('div', {
        className: 'alert alert-success',
        style: { justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' },
        onClick: () => navigateTo('orders')
      }, [
        el('span', { text: `Signed in as ${state.session.user.user_metadata?.full_name || state.session.user.email}` }),
        el('span', { style: { color: 'var(--cyan)', fontWeight: '700' }, text: 'Track Orders →' })
      ]);

  const selectEl = el('select', {
    className: 'select',
    onChange: (e) => { state.inquiryService = e.target.value; }
  }, CONTACT_SERVICE_OPTIONS.map((opt) =>
    el('option', { value: opt, selected: state.inquiryService === opt ? 'selected' : null, text: opt })
  ));

  const formCard = el('div', { className: 'glass-card stack-md' }, [
    el('h3', { text: 'Project Order & Inquiry Form' }),
    el('p', { className: 'muted', text: 'Saves directly to Supabase Orders table with live approval & status tracking.' }),
    loginBanner,
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'Your Name' }),
      el('input', {
        className: 'input',
        placeholder: 'e.g., Aarav Sharma',
        value: state.inquiryName,
        onInput: (e) => { state.inquiryName = e.target.value; }
      })
    ]),
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'Phone / WhatsApp Number' }),
      el('input', {
        className: 'input',
        placeholder: 'e.g., +91 9876543210',
        value: state.inquiryPhone,
        onInput: (e) => { state.inquiryPhone = e.target.value; }
      })
    ]),
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'Service Needed' }),
      selectEl
    ]),
    el('div', { className: 'field-group' }, [
      el('label', { className: 'field-label', text: 'Project Details' }),
      el('textarea', {
        className: 'textarea',
        placeholder: 'Describe your website, video style, or design goals...',
        value: state.inquiryDetails,
        onInput: (e) => { state.inquiryDetails = e.target.value; }
      })
    ]),
    state.inquiryFeedback
      ? el('div', { className: `alert ${state.inquiryIsError ? 'alert-error' : 'alert-success'}`, text: state.inquiryFeedback })
      : null,
    el('button', {
      className: 'btn btn-primary',
      disabled: state.inquiryLoading,
      onClick: submitOnlineOrder
    }, [faIcon('fa-solid fa-paper-plane'), state.inquiryLoading ? 'Submitting Order...' : 'Submit Online']),
    el('button', {
      className: 'btn btn-outline',
      disabled: state.whatsappSaving,
      onClick: () => handleWhatsAppBooking({
        service: state.inquiryService,
        details: `WhatsApp inquiry: ${state.inquiryService}`,
        useFormFields: true,
        whatsappText: `Hi SatyexStudio! New Project Inquiry:\n• Name: ${state.inquiryName || 'Client'}\n• Phone: ${state.inquiryPhone || 'Not provided'}\n• Service: ${state.inquiryService}\n• Details: ${state.inquiryDetails || 'Looking for a quote'}`
      })
    }, [faIcon('fa-brands fa-whatsapp', { color: 'var(--whatsapp)' }), state.whatsappSaving ? 'Saving Order...' : 'Send via WhatsApp'])
  ]);

  return el('div', { className: 'stack-lg' }, [botCard, formCard]);
}

async function sendChat(overrideText) {
  const msg = String(overrideText ?? state.chatInput).trim();
  if (!msg || state.chatLoading) return;
  if (!overrideText) state.chatInput = '';

  state.chatMessages.push({ isBot: false, text: msg, time: 'Just now' });
  state.chatLoading = true;
  render();

  let botReply;
  try {
    const res = await askSatyexBot(state.chatHistory, msg);
    botReply = res.reply;
    state.chatHistory.push({ role: 'user', text: msg }, { role: 'model', text: botReply });
  } catch (err) {
    botReply = `Gemini note: ${err.message}`;
  }

  state.chatMessages.push({ isBot: true, text: botReply, time: 'Gemini AI' });
  state.chatLoading = false;
  render();

  const thread = document.getElementById('chatThread');
  if (thread) thread.scrollTop = thread.scrollHeight;

  await saveChatbotLead({
    session: state.session,
    userMessage: msg,
    botReply,
    topic: state.inquiryService || 'General'
  });
}

async function submitOnlineOrder() {
  if (!state.session?.user) {
    state.inquiryFeedback = 'Login required: please sign in first to place and track your order.';
    state.inquiryIsError = true;
    render();
    openAuthModal(false, 'First log in or sign up to place your order & track approval status.');
    showToast('Please log in first to place an order.');
    return;
  }

  if (!state.inquiryName.trim()) {
    state.inquiryFeedback = 'Please enter your name.';
    state.inquiryIsError = true;
    return render();
  }
  if (state.inquiryPhone.trim().length < 7) {
    state.inquiryFeedback = 'Please enter a valid Phone or WhatsApp number.';
    state.inquiryIsError = true;
    return render();
  }
  if (!state.inquiryDetails.trim()) {
    state.inquiryFeedback = 'Please tell us briefly about your project.';
    state.inquiryIsError = true;
    return render();
  }

  state.inquiryLoading = true;
  state.inquiryFeedback = '';
  render();

  const res = await insertOrder({
    session: state.session,
    name: state.inquiryName,
    phone: state.inquiryPhone,
    service: state.inquiryService,
    details: state.inquiryDetails
  });

  state.inquiryLoading = false;
  if (res.ok) {
    state.orders = [res.data, ...state.orders];
    state.inquiryName = '';
    state.inquiryPhone = '';
    state.inquiryDetails = '';
    state.inquiryFeedback = res.message;
    state.inquiryIsError = false;
    showToast(res.message);
  } else {
    state.inquiryFeedback = res.error;
    state.inquiryIsError = true;
  }
  render();
}

function renderFooter() {
  return el('footer', { className: 'footer glass-card stack-md' }, [
    el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
      el('div', { className: 'row-wrap' }, [
        el('img', { src: '/assets/satyex-logo.jpg', alt: 'SatyexStudio', className: 'official-logo' }),
        el('div', {}, [
          el('strong', { text: AGENCY.name }),
          el('div', { style: { fontSize: '0.78rem', color: 'var(--cyan)' }, text: 'Web • Video • Thumbnails • Creative Design' })
        ])
      ]),
      el('div', { className: 'muted', style: { fontSize: '0.84rem' }, text: `${AGENCY.location} • ${AGENCY.phoneDisplay} • ${AGENCY.email}` })
    ]),
    el('div', { className: 'row-wrap' }, [
      ...PAGES.map((p) => el('button', { className: 'chip', onClick: () => navigateTo(p.id), text: p.label })),
      el('a', { href: AGENCY.privacyUrl, target: '_blank', rel: 'noopener noreferrer', className: 'chip', style: { textDecoration: 'none' }, text: 'Privacy Policy' }),
      el('a', { href: AGENCY.instagramUrl, target: '_blank', rel: 'noopener noreferrer', className: 'chip', style: { textDecoration: 'none', color: 'var(--purple)' }, text: 'Instagram' }),
      el('a', { href: AGENCY.facebookUrl, target: '_blank', rel: 'noopener noreferrer', className: 'chip', style: { textDecoration: 'none', color: 'var(--blue)' }, text: 'Facebook' })
    ])
  ]);
}

// --- Modals ---
function renderModal() {
  const backdrop = document.getElementById('modalBackdrop');
  const content = document.getElementById('modalContent');
  if (!state.modal) {
    backdrop.classList.add('hidden');
    content.replaceChildren();
    return;
  }
  backdrop.classList.remove('hidden');
  content.replaceChildren();

  if (state.modal.type === 'auth') {
    let fullName = '';
    let email = '';
    let password = '';

    content.appendChild(el('div', { className: 'stack-md' }, [
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('h3', { text: state.authSignUp ? 'Create Member Account' : 'SatyexStudio Login' }),
        el('button', { className: 'btn btn-outline btn-sm', onClick: closeModal }, faIcon('fa-solid fa-xmark'))
      ]),
      state.authPrompt ? el('div', { className: 'alert alert-info', text: state.authPrompt }) : null,
      state.authSignUp ? el('div', { className: 'field-group' }, [
        el('label', { className: 'field-label', text: 'Full Name' }),
        el('input', { className: 'input', placeholder: 'e.g., Satyam Kushwah', onInput: (e) => { fullName = e.target.value; } })
      ]) : null,
      el('div', { className: 'field-group' }, [
        el('label', { className: 'field-label', text: 'Email Address' }),
        el('input', { className: 'input', type: 'email', placeholder: 'you@example.com', onInput: (e) => { email = e.target.value; } })
      ]),
      el('div', { className: 'field-group' }, [
        el('label', { className: 'field-label', text: 'Password' }),
        el('input', { className: 'input', type: 'password', placeholder: 'Minimum 6 characters', onInput: (e) => { password = e.target.value; } })
      ]),
      state.authError ? el('div', { className: 'alert alert-error', text: state.authError }) : null,
      el('button', {
        className: 'btn btn-primary',
        disabled: state.authLoading,
        onClick: async () => {
          state.authLoading = true;
          state.authError = '';
          renderModal();
          const res = state.authSignUp
            ? await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: { data: { full_name: fullName.trim() || email.split('@')[0] } }
              })
            : await supabase.auth.signInWithPassword({ email: email.trim(), password });

          state.authLoading = false;
          if (res.error) {
            state.authError = res.error.message;
            renderModal();
            return;
          }
          if (state.authSignUp && !res.data.session) {
            state.authPrompt = `Account created! Check ${email.trim()} to confirm, then log in.`;
            state.authSignUp = false;
            renderModal();
            return;
          }
          closeModal();
          showToast('Signed in to SatyexStudio!');
        },
        text: state.authLoading ? 'Authenticating...' : (state.authSignUp ? 'Sign Up' : 'Log In')
      }),
      el('button', {
        className: 'btn btn-outline',
        onClick: () => {
          state.authSignUp = !state.authSignUp;
          state.authError = '';
          renderModal();
        },
        text: state.authSignUp ? 'Already a member? Log In' : 'New here? Create Member Account'
      })
    ]));
  } else if (state.modal.type === 'vault' && state.session) {
    let webhookVal = state.webhookUrl;
    const body = state.vaultTab === 'logos'
      ? el('div', { className: 'stack-sm' }, state.savedLogos.length === 0
          ? [el('p', { className: 'muted', text: 'No saved logos yet. Generate a logo in Free Services and click Save to Cloud Vault!' })]
          : state.savedLogos.map((logo) => el('div', { className: 'glass-card stack-sm' }, [
              el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
                el('strong', { text: logo.brand_name }),
                el('button', {
                  className: 'btn btn-danger btn-sm',
                  onClick: async () => {
                    const r = await deleteSavedLogo(state.session, logo.id);
                    if (r.ok) {
                      state.savedLogos = state.savedLogos.filter((x) => x.id !== logo.id);
                      showToast(r.message);
                      renderModal();
                    }
                  }
                }, faIcon('fa-solid fa-trash'))
              ]),
              el('p', { className: 'muted', style: { fontSize: '0.84rem' }, text: logo.prompt }),
              el('button', {
                className: 'btn btn-outline btn-sm',
                onClick: () => {
                  state.logoBrand = logo.brand_name;
                  state.logoTagline = logo.tagline || '';
                  state.logoPrompt = logo.prompt;
                  state.activeTool = 'logo';
                  closeModal();
                  navigateTo('free');
                },
                text: 'Open in Logo Designer'
              })
            ])))
      : state.vaultTab === 'orders'
        ? el('div', { className: 'stack-sm' }, [
            el('button', {
              className: 'btn btn-primary',
              onClick: () => {
                closeModal();
                navigateTo('orders');
              },
              text: 'Open Full My Orders Tracker'
            }),
            ...state.orders.slice(0, 6).map((o) => el('div', { className: 'glass-card stack-sm' }, [
              el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
                el('strong', { text: o.service }),
                el('span', { className: 'badge', style: { background: 'rgba(16,185,129,0.16)', color: 'var(--emerald)' }, text: o.status || 'New' })
              ]),
              el('p', { className: 'muted', style: { fontSize: '0.84rem' }, text: o.details })
            ]))
          ])
        : el('div', { className: 'stack-md' }, [
            el('div', { className: 'field-group' }, [
              el('label', { className: 'field-label', text: 'Optional HTTPS Inquiry Webhook' }),
              el('input', {
                className: 'input',
                placeholder: 'https://your-webhook.com/notify',
                value: webhookVal,
                onInput: (e) => { webhookVal = e.target.value; }
              })
            ]),
            el('button', {
              className: 'btn btn-primary',
              onClick: () => {
                const res = saveWebhookUrl(webhookVal);
                if (res.ok) state.webhookUrl = res.url;
                showToast(res.message);
              },
              text: 'Save Webhook Endpoint'
            }),
            el('div', { className: 'glass-card stack-sm' }, [
              el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
                el('strong', { text: 'Supabase SQL & RLS Schema' }),
                el('button', {
                  className: 'btn btn-outline btn-sm',
                  onClick: () => {
                    navigator.clipboard?.writeText(SQL_SCHEMA_NOTES);
                    showToast('SQL schema copied!');
                  },
                  text: 'Copy SQL'
                })
              ]),
              el('pre', { style: { fontSize: '0.72rem', color: 'var(--text-secondary)', whiteSpace: 'pre-wrap', overflowX: 'auto' }, text: SQL_SCHEMA_NOTES })
            ])
          ]);

    content.appendChild(el('div', { className: 'stack-md' }, [
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('div', {}, [
          el('h3', { text: state.session.user.user_metadata?.full_name || 'Member Vault' }),
          el('div', { className: 'muted', style: { fontSize: '0.8rem' }, text: state.session.user.email })
        ]),
        el('div', { className: 'row-wrap' }, [
          el('button', { className: 'btn btn-outline btn-sm', onClick: refreshMemberData }, faIcon('fa-solid fa-rotate')),
          el('button', { className: 'btn btn-outline btn-sm', onClick: closeModal }, faIcon('fa-solid fa-xmark'))
        ])
      ]),
      el('div', { className: 'row-wrap' }, [
        el('button', { className: `chip ${state.vaultTab === 'logos' ? 'active' : ''}`, onClick: () => { state.vaultTab = 'logos'; renderModal(); }, text: `Logos (${state.savedLogos.length})` }),
        el('button', { className: `chip ${state.vaultTab === 'orders' ? 'active' : ''}`, onClick: () => { state.vaultTab = 'orders'; renderModal(); }, text: `Orders (${state.orders.length})` }),
        el('button', { className: `chip ${state.vaultTab === 'sql' ? 'active' : ''}`, onClick: () => { state.vaultTab = 'sql'; renderModal(); }, text: 'Setup & SQL' })
      ]),
      body,
      el('button', {
        className: 'btn btn-danger',
        onClick: async () => {
          await supabase.auth.signOut();
          closeModal();
          showToast('Logged out cleanly.');
        },
        text: 'Log Out'
      })
    ]));
  } else if (state.modal.type === 'preview') {
    const item = state.modal.item;
    const safeYt = item.youtubeId && /^[a-zA-Z0-9_-]{6,20}$/.test(item.youtubeId) ? item.youtubeId : null;
    content.appendChild(el('div', { className: 'stack-md' }, [
      el('div', { className: 'row-wrap', style: { justifyContent: 'space-between' } }, [
        el('div', {}, [
          el('span', { style: { fontSize: '0.78rem', color: 'var(--cyan)' }, text: item.subFilter }),
          el('h3', { text: item.title })
        ]),
        el('button', { className: 'btn btn-outline btn-sm', onClick: closeModal }, faIcon('fa-solid fa-xmark'))
      ]),
      safeYt
        ? el('iframe', {
            src: `https://www.youtube.com/embed/${safeYt}?rel=0`,
            title: item.title,
            allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
            allowfullscreen: 'true',
            style: { width: '100%', aspectRatio: '16 / 9', borderRadius: '14px', border: '1px solid var(--glass-border)' }
          })
        : el('div', { className: 'glass-card', style: { textAlign: 'center', padding: '28px' } }, [
            el('div', { className: 'font-display gradient-text', style: { fontSize: '1.6rem', fontWeight: '800' }, text: item.metric }),
            el('div', { className: 'muted', text: `${item.category} • ${item.turnaround}` })
          ]),
      el('p', { className: 'muted', text: item.description }),
      el('div', { className: 'row-wrap' }, item.deliverables.map((d) => el('span', { className: 'chip', text: d }))),
      el('button', {
        className: 'btn btn-primary',
        onClick: () => handleWhatsAppBooking({
          service: `${item.category} • ${item.title}`,
          details: `Portfolio preview booking via WhatsApp: ${item.title} (${item.metric})`,
          whatsappText: `Hi SatyexStudio! I'd like to book '${item.title}' (${item.category}).`
        })
      }, [faIcon('fa-brands fa-whatsapp'), 'Book This Style on WhatsApp'])
    ]));
  }
}

function startTypewriter(targetNode) {
  clearInterval(typewriterInterval);
  let roleIdx = 0;
  let charIdx = TYPEWRITER_ROLES[0].length;
  let deleting = true;

  typewriterInterval = setInterval(() => {
    if (!document.body.contains(targetNode)) {
      clearInterval(typewriterInterval);
      return;
    }
    const word = TYPEWRITER_ROLES[roleIdx];
    if (!deleting) {
      charIdx++;
      targetNode.textContent = word.slice(0, charIdx);
      if (charIdx >= word.length) {
        deleting = true;
      }
    } else {
      charIdx--;
      targetNode.textContent = word.slice(0, Math.max(0, charIdx));
      if (charIdx <= 0) {
        deleting = false;
        roleIdx = (roleIdx + 1) % TYPEWRITER_ROLES.length;
      }
    }
  }, 65);
}

function closeDrawer() {
  document.getElementById('mobileDrawer').classList.add('hidden');
}

function render() {
  renderNavbar();
  const main = document.getElementById('appMain');
  main.replaceChildren();

  let pageView;
  if (state.page === 'home') pageView = renderHome();
  else if (state.page === 'web') pageView = renderWebAgency();
  else if (state.page === 'free') pageView = renderFreeServices();
  else if (state.page === 'editing') pageView = renderEditingDesign();
  else if (state.page === 'orders') pageView = renderMyOrders();
  else if (state.page === 'why') pageView = renderWhyUs();
  else pageView = renderContact();

  main.appendChild(pageView);
  main.appendChild(renderFooter());
}

// --- Bootstrap ---
document.getElementById('brandHomeBtn').addEventListener('click', () => navigateTo('home'));
document.getElementById('navAuthBtn').addEventListener('click', openVaultOrLogin);
document.getElementById('drawerToggleBtn').addEventListener('click', () => {
  document.getElementById('mobileDrawer').classList.remove('hidden');
});
document.getElementById('closeDrawerBtn').addEventListener('click', closeDrawer);
document.getElementById('mobileDrawer').addEventListener('click', (e) => {
  if (e.target.id === 'mobileDrawer') closeDrawer();
});
document.getElementById('modalBackdrop').addEventListener('click', (e) => {
  if (e.target.id === 'modalBackdrop') closeModal();
});
document.getElementById('whatsappFab').addEventListener('click', () => {
  openWhatsAppUrl('Hi SatyexStudio! I visited your web app and want to discuss a project.');
});
window.addEventListener('hashchange', () => {
  state.page = parseHashPage();
  render();
});

supabase.auth.onAuthStateChange((_event, session) => {
  state.session = session || null;
  if (state.session) {
    refreshMemberData();
  } else {
    state.orders = [];
    state.savedLogos = [];
    state.ordersError = '';
  }
  render();
});

render();
