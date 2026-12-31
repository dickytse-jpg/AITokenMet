let FX_HKD = 7.80;
let PLANS = [];
let API_MODELS = [];
let PLAN_USECASE_TAGS = {};
let SITE_META = {};
let PROVIDER_META = {};
let API_CHANNELS = [];
let AI_AGENTS = [];
let ACTIVE_PROMOS = [];
let agentCatFilter = 'all';
let agentHkFilter = 'all';
let HK_REPORTS = {};
let CHANGELOG_ITEMS = [];
const DEFAULT_API_BASE = 'https://api.aitokenmet.com';
const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
const watchedItems = new Set();
const alertProviders = new Set(["全部平台"]);
const alertTypes = new Set(["月費限時減價 / 首月優惠", "API Token 降價 / 免費額度"]);
let calcScenario = 'mid';
let calcTrackTimer = null;
let lastB2bRecommendedPlan = '';
let utmParams = {};

function captureUtmParams() {
  let stored = {};
  try {
    const raw = sessionStorage.getItem('aitokenmet_utm');
    if (raw) stored = JSON.parse(raw) || {};
  } catch (_) {}
  try {
    const params = new URLSearchParams(window.location.search);
    UTM_KEYS.forEach(k => {
      const v = params.get(k);
      if (v && v.trim()) stored[k] = v.trim().slice(0, 120);
    });
    sessionStorage.setItem('aitokenmet_utm', JSON.stringify(stored));
  } catch (_) {}
  utmParams = stored;
}

function getApiBase() {
  if (SITE_META && SITE_META.alertFormEndpoint) {
    try {
      const u = new URL(SITE_META.alertFormEndpoint);
      return u.origin;
    } catch (_) {}
  }
  return DEFAULT_API_BASE;
}

function getProviderMeta(provider) {
  return (PROVIDER_META && PROVIDER_META[provider]) || {
    officialPricingUrl: '',
    hkSupportUrl: '',
    verifiedDate: (SITE_META && SITE_META.lastUpdated) || '2026-12-24',
    hkScope: { signup: 'limited', payment: 'limited', webApp: 'limited', api: 'limited', enterpriseCloud: 'limited' },
    hkNoteShort: ''
  };
}

function getTodayKey() {
  return new Date().toISOString().slice(0, 10);
}

function getLocalVotes() {
  try {
    const raw = localStorage.getItem('th_hk_votes_' + getTodayKey());
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function setLocalVote(planId, voteType) {
  try {
    const votes = getLocalVotes();
    votes[planId + ':' + voteType] = true;
    localStorage.setItem('th_hk_votes_' + getTodayKey(), JSON.stringify(votes));
  } catch (_) {}
}

function fetchWithTimeout(url, options, timeoutMs) {
  const ms = timeoutMs || 8000;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  const opts = Object.assign({}, options || {}, { signal: ctrl.signal });
  return fetch(url, opts).finally(() => clearTimeout(timer));
}

function trackClick(planId, placement, targetUrl) {
  if (!planId) return;
  const endpoint = getApiBase() + '/api/click';
  const body = JSON.stringify({
    planId: String(planId).slice(0, 80),
    placement: String(placement || 'web').slice(0, 60),
    targetUrl: targetUrl ? String(targetUrl).slice(0, 500) : ''
  });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(endpoint, blob)) return;
    }
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true
    }).catch(() => {});
  } catch (_) {}
}

function trackEvent(eventName, extra) {
  const info = extra || {};
  const endpoint = (SITE_META && SITE_META.eventEndpoint) || (getApiBase() + '/api/event');
  const body = JSON.stringify({
    eventName: String(eventName),
    planId: info.planId ? String(info.planId).slice(0, 80) : '',
    pagePath: window.location.pathname || '/',
    utm_source: utmParams.utm_source || '',
    utm_medium: utmParams.utm_medium || '',
    utm_campaign: utmParams.utm_campaign || '',
    utm_content: utmParams.utm_content || '',
    metadata: info.metadata || {}
  });
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon(endpoint, blob)) return;
    }
    fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true
    }).catch(() => {});
  } catch (_) {}
}

function getTrackedGoUrl(planId, placement) {
  return getApiBase() + '/go/' + encodeURIComponent(planId) + '?pos=' + encodeURIComponent(placement || 'card');
}

const I18N = window.AITOKENMET_I18N;
function t() {
  return I18N.getUI(state.lang);
}
function locPlan(plan) {
  return I18N.localizePlan(plan, state.lang);
}
function locModel(m) {
  return I18N.localizeApiModel(m, state.lang);
}
function locPromo(pr) {
  return I18N.localizePromo(pr, state.lang);
}
function locChangelog(item) {
  return I18N.localizeChangelogItem(item, state.lang);
}

function getPlanLinkType(plan) {
  if (plan.affiliateUrl && plan.affiliateUrl.trim()) return 'partner';
  if (plan.categories && plan.categories.includes('team')) return 'b2b';
  return 'official';
}

function makeLinkTypeBadge(type) {
  const span = document.createElement('span');
  if (type === 'partner') {
    span.className = 'link-type-badge link-badge-partner';
    span.textContent = t().linkBadgePartner;
  } else if (type === 'b2b') {
    span.className = 'link-type-badge link-badge-b2b';
    span.textContent = t().linkBadgeB2b;
  } else {
    span.className = 'link-type-badge link-badge-official';
    span.textContent = t().linkBadgeOfficial;
  }
  return span;
}

function makeInlineDisclosure() {
  const note = document.createElement('div');
  note.className = 'inline-aff-disclosure';
  note.textContent = t().inlineAffDisclosure;
  return note;
}

function buildHkEvidenceElement(provider) {
  const pm = getProviderMeta(provider);
  const vDate = pm.verifiedDate || (SITE_META && SITE_META.lastUpdated) || '2026-12-24';
  const details = document.createElement('details');
  details.className = 'hk-evidence';

  const summary = document.createElement('summary');
  summary.textContent = t().hkEvSummary(vDate);
  details.appendChild(summary);

  const body = document.createElement('div');
  body.className = 'hk-evidence-body';

  const scopeGrid = document.createElement('div');
  scopeGrid.className = 'hk-scope-grid';
  const scopeOrder = ['signup', 'payment', 'webApp', 'api', 'enterpriseCloud'];
  scopeOrder.forEach(k => {
    const val = (pm.hkScope && pm.hkScope[k]) || 'limited';
    const pill = document.createElement('span');
    pill.className = 'hk-scope-pill hk-scope-' + val;
    const icon = val === 'ok' ? '✓' : (val === 'blocked' ? '✕' : '△');
    const lbl = (t().hkScopeLabels && t().hkScopeLabels[k]) || k;
    const valLbl = (t().hkScopeValLabels && t().hkScopeValLabels[val]) || val;
    pill.textContent = icon + ' ' + lbl + '：' + valLbl;
    scopeGrid.appendChild(pill);
  });
  body.appendChild(scopeGrid);

  const metaRow = document.createElement('div');
  metaRow.className = 'hk-evidence-meta';
  const vSpan = document.createElement('span');
  vSpan.textContent = t().verifiedPrefix + vDate;
  metaRow.appendChild(vSpan);
  if (pm.hkSupportUrl) {
    const link = document.createElement('a');
    link.href = pm.hkSupportUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = t().hkOfficialSupportLink;
    link.addEventListener('click', () => {
      trackEvent('click_official_link', { planId: provider, metadata: { kind: 'hk_support', url: pm.hkSupportUrl } });
    });
    metaRow.appendChild(link);
  }
  body.appendChild(metaRow);

  const disc = document.createElement('div');
  disc.className = 'hk-evidence-disclaimer';
  disc.textContent = t().hkEvDisclaimer;
  body.appendChild(disc);

  details.appendChild(body);
  return details;
}

function setLanguage(lang) {
  state.lang = I18N.normalizeLang(lang);
  try { localStorage.setItem('aitokenmet_lang', state.lang); } catch (_) {}
  I18N.applyStaticTranslations(state.lang);
  const badge = document.getElementById('hero-updated');
  if (badge && SITE_META.lastUpdated) {
    badge.textContent = t().heroUpdated(SITE_META.lastUpdated, FX_HKD);
  }
  if (PLANS.length) {
    refreshAll();
    renderChangelog();
  }
  syncUrlFromState();
}

function syncUrlFromState() {
  try {
    const params = new URLSearchParams();
    if (state.lang && state.lang !== 'zh-HK') params.set('lang', state.lang);
    if (state.tab && state.tab !== 'plans') params.set('tab', state.tab);
    if (state.currency !== 'HKD') params.set('curr', state.currency);
    if (state.billing !== 'monthly') params.set('bill', state.billing);
    if (state.category !== 'all') params.set('cat', state.category);
    if (state.hkFilter !== 'all') params.set('hk', state.hkFilter);
    if (state.provider !== 'all') params.set('prov', state.provider);
    if (state.sort !== 'featured') params.set('sort', state.sort);
    if (state.search.trim()) params.set('q', state.search.trim());
    if (state.compareIds.length > 0) params.set('compare', state.compareIds.join(','));
    // Always preserve UTM attribution parameters across navigation/state updates
    UTM_KEYS.forEach(k => {
      if (utmParams[k]) params.set(k, utmParams[k]);
    });
    const qs = params.toString();
    const newUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
    window.history.replaceState(null, '', newUrl);
  } catch (_) {}
}

function applyStateFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    let storedLang = 'zh-HK';
    try { storedLang = localStorage.getItem('aitokenmet_lang') || 'zh-HK'; } catch (_) {}
    state.lang = I18N.normalizeLang(params.get('lang') || storedLang);
    I18N.applyStaticTranslations(state.lang);
    const tab = params.get('tab');
    if (tab && ['plans', 'calc', 'api', 'agents'].includes(tab)) state.tab = tab;
    const curr = params.get('curr');
    if (curr === 'USD' || curr === 'HKD') state.currency = curr;
    const bill = params.get('bill');
    if (bill === 'annual' || bill === 'monthly') state.billing = bill;
    const cat = params.get('cat');
    if (cat) state.category = cat;
    const hk = params.get('hk');
    if (hk === 'yes' || hk === 'no' || hk === 'all') state.hkFilter = hk;
    const prov = params.get('prov');
    if (prov) state.provider = prov;
    const sort = params.get('sort');
    if (sort) state.sort = sort;
    const q = params.get('q');
    if (q) state.search = q;
    const compare = params.get('compare');
    if (compare) {
      const validIds = compare
        .split(',')
        .map(s => s.trim())
        .filter(id => PLANS.some(p => p.id === id))
        .slice(0, 3);
      state.compareIds = Array.from(new Set(validIds));
    }
    const focusPlan = params.get('plan');
    if (focusPlan && PLANS.some(p => p.id === focusPlan)) {
      state.expandedIds.add(focusPlan);
    }

    // Sync UI toggles
    ['plans', 'calc', 'api', 'agents'].forEach(tb => {
      const btn = document.getElementById('tab-' + tb);
      const vw = document.getElementById('view-' + tb);
      if (btn) btn.classList.toggle('active', tb === state.tab);
      if (vw) vw.classList.toggle('active', tb === state.tab);
    });
    document.getElementById('curr-hkd').classList.toggle('active', state.currency === 'HKD');
    document.getElementById('curr-usd').classList.toggle('active', state.currency === 'USD');
    document.getElementById('bill-monthly').classList.toggle('active', state.billing === 'monthly');
    document.getElementById('bill-annual').classList.toggle('active', state.billing === 'annual');
    document.querySelectorAll('#category-pills .cat-pill').forEach(b => b.classList.toggle('active', b.dataset.cat === state.category));
    document.querySelectorAll('#hk-pills .prov-pill').forEach(b => b.classList.toggle('active', b.dataset.hk === state.hkFilter));
    document.querySelectorAll('#provider-pills .prov-pill').forEach(b => b.classList.toggle('active', b.dataset.prov === state.provider));
    const searchEl = document.getElementById('plan-search');
    if (searchEl) searchEl.value = state.search;
    const sortEl = document.getElementById('plan-sort');
    if (sortEl) sortEl.value = state.sort;

    if (params.get('openCompare') === '1' && state.compareIds.length > 0) {
      setTimeout(() => openCompareModal(), 80);
    }
    if (params.get('openB2b') === '1') {
      setTimeout(() => openB2bModal(params.get('b2bPlan') || ''), 120);
    }
  } catch (_) {}
}

function switchTab(tab, scrollTarget) {
  state.tab = tab;
  ['plans', 'calc', 'api', 'agents'].forEach(tb => {
    const btn = document.getElementById('tab-' + tb);
    const vw = document.getElementById('view-' + tb);
    if (btn) btn.classList.toggle('active', tb === tab);
    if (vw) vw.classList.toggle('active', tb === tab);
  });
  syncUrlFromState();
  if (scrollTarget) {
    const el = document.getElementById(scrollTarget);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function copyCompareLink(btnEl, openModalFlag) {
  syncUrlFromState();
  const u = new URL(window.location.href);
  if (openModalFlag && state.compareIds.length > 0) {
    u.searchParams.set('openCompare', '1');
  }
  const shareUrl = u.toString();
  try {
    await navigator.clipboard.writeText(shareUrl);
  } catch (_) {
    const tmp = document.createElement('textarea');
    tmp.value = shareUrl;
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    try { document.execCommand('copy'); } catch (__) {}
    document.body.removeChild(tmp);
  }
  if (btnEl) {
    const orig = btnEl.dataset.origLabel || btnEl.textContent;
    btnEl.dataset.origLabel = orig;
    btnEl.textContent = t().cmpCopied;
    setTimeout(() => { btnEl.textContent = btnEl.id === 'btn-modal-share-compare' ? t().cmpModalShare : t().cmpShare; }, 2200);
  }
}

async function fetchHkReports() {
  try {
    const res = await fetchWithTimeout(getApiBase() + '/api/hk-reports', { cache: 'no-cache' }, 8000);
    if (!res.ok) return;
    const json = await res.json();
    if (json && json.ok && json.reports) {
      HK_REPORTS = json.reports;
      if (PLANS.length) renderPlans();
    }
  } catch (_) {}
}

async function submitHkVote(planId, voteType, feedbackEl) {
  if (feedbackEl) feedbackEl.textContent = t().voteSubmitting;
  try {
    const res = await fetchWithTimeout(getApiBase() + '/api/hk-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ planId, voteType })
    }, 8000);
    const json = await res.json();
    if (json && json.ok && json.counts) {
      HK_REPORTS[planId] = json.counts;
      setLocalVote(planId, voteType);
      renderPlans();
      const updatedFeedback = document.querySelector('[data-hk-fb="' + planId + '"]');
      if (updatedFeedback) {
        updatedFeedback.textContent = json.alreadyVoted ? t().voteAlready : t().voteThanks;
      }
    } else if (feedbackEl) {
      feedbackEl.textContent = (json && json.error) || t().voteFail;
    }
  } catch (_) {
    if (feedbackEl) feedbackEl.textContent = t().voteNetErr;
  }
}

function renderChangelog() {
  const box = document.getElementById('changelog-list');
  if (!box || !CHANGELOG_ITEMS.length) return;
  box.innerHTML = '';
  CHANGELOG_ITEMS.slice(0, 8).forEach(rawItem => {
    const item = locChangelog(rawItem);
    const card = document.createElement('div');
    card.className = 'changelog-item';

    const meta = document.createElement('div');
    meta.className = 'changelog-meta';
    const prov = document.createElement('span');
    prov.className = 'changelog-prov';
    prov.textContent = item.provider;
    const tag = document.createElement('span');
    tag.className = 'changelog-tag';
    tag.textContent = item.category_label;
    const date = document.createElement('span');
    date.className = 'changelog-date';
    date.textContent = String(item.detected_at || '').slice(0, 10);
    meta.appendChild(prov);
    meta.appendChild(tag);
    meta.appendChild(date);

    const title = document.createElement('div');
    title.className = 'changelog-title';
    title.textContent = item.title;

    const summary = document.createElement('div');
    summary.className = 'changelog-summary';
    summary.textContent = item.summary;

    card.appendChild(meta);
    card.appendChild(title);
    card.appendChild(summary);
    if (item.expires) {
      const exp = document.createElement('div');
      exp.className = 'changelog-exp';
      exp.textContent = t().changelogExpiry(item.expires);
      card.appendChild(exp);
    }
    box.appendChild(card);
  });
}

async function fetchChangelog() {
  try {
    const res = await fetchWithTimeout(getApiBase() + '/api/changelog', { cache: 'no-cache' }, 8000);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const json = await res.json();
    if (json && json.ok && Array.isArray(json.items) && json.items.length > 0) {
      CHANGELOG_ITEMS = json.items;
      renderChangelog();
    }
  } catch (_) {
    // Preserve static fallback changelog already in index.html
    const box = document.getElementById('changelog-list');
    if (box && !box.querySelector('.changelog-err-hint')) {
      const hint = document.createElement('div');
      hint.className = 'changelog-empty changelog-err-hint';
      hint.style.fontSize = '11.5px';
      hint.textContent = t().changelogErrHint;
      box.appendChild(hint);
    }
  }
}

function updateTelegramLinks() {
  const tgUrl = (SITE_META && SITE_META.telegramChannelUrl) ? String(SITE_META.telegramChannelUrl).trim() : '';
  const tickerTg = document.getElementById('btn-ticker-tg');
  const alertTg = document.getElementById('alert-tg-link');
  [tickerTg, alertTg].forEach(el => {
    if (!el) return;
    if (tgUrl) {
      el.href = tgUrl;
      el.style.display = el === alertTg ? 'block' : 'inline-flex';
    } else {
      el.style.display = 'none';
    }
  });
}

function getPlanHkStatus(plan) {
  return I18N.getLocalizedHkStatus(plan, state.lang, PROVIDER_META);
}

const state = {
  lang: 'zh-HK',
  tab: 'plans',
  currency: 'HKD',
  billing: 'monthly',
  category: 'all',
  hkFilter: 'all',
  provider: 'all',
  search: '',
  sort: 'featured',
  compareIds: [],
  expandedIds: new Set()
};

const advisorState = {
  usecases: new Set(['office']),
  budget: 'mid',
  region: 'hk',
  strictPrivacy: false,
  lastTopIds: []
};

function fmtMoney(usd, decimals) {
  if (usd === null || usd === undefined) return '—';
  const val = state.currency === 'HKD' ? usd * FX_HKD : usd;
  const sym = state.currency === 'HKD' ? 'HK$' : 'US$';
  const d = decimals !== undefined ? decimals : (state.currency === 'HKD' ? 0 : (val % 1 === 0 ? 0 : 2));
  return sym + val.toFixed(d);
}

function getEffectiveUSD(plan) {
  if (state.billing === 'annual' && plan.annualUSD !== null) {
    return plan.annualUSD;
  }
  return plan.monthlyUSD;
}

function updateHeroStats() {
  const c = document.getElementById('stat-cheapest');
  const s = document.getElementById('stat-standard');
  if (c) c.textContent = fmtMoney(4.99) + t().perMonth;
  if (s) s.textContent = fmtMoney(20) + t().perMonth;
}

function renderPlans() {
  if (!PLANS.length) return;
  const list = document.getElementById('plans-list');
  list.innerHTML = '';

  let filtered = PLANS.filter(p => {
    const hk = getPlanHkStatus(p);
    if (state.category !== 'all') {
      const inCat = p.categories.includes(state.category);
      const inStudentTags = state.category === 'student' && (PLAN_USECASE_TAGS[p.id] || []).includes('student');
      if (!inCat && !inStudentTags) return false;
    }
    if (state.hkFilter === 'yes' && !hk.available) return false;
    if (state.hkFilter === 'no' && hk.available) return false;
    if (state.provider !== 'all' && p.provider !== state.provider) return false;
    if (state.search.trim()) {
      const q = state.search.trim().toLowerCase();
      const lp = locPlan(p);
      const hay = (p.name + ' ' + lp.name + ' ' + p.provider + ' ' + p.models + ' ' + lp.models + ' ' + p.extras + ' ' + lp.extras + ' ' + p.perk + ' ' + lp.perk + ' ' + p.bestFor + ' ' + lp.bestFor + ' ' + hk.label).toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (state.sort === 'price-asc') {
    filtered.sort((a, b) => getEffectiveUSD(a) - getEffectiveUSD(b));
  } else if (state.sort === 'price-desc') {
    filtered.sort((a, b) => getEffectiveUSD(b) - getEffectiveUSD(a));
  } else if (state.sort === 'rating-desc') {
    filtered.sort((a, b) => b.rating - a.rating);
  }

  document.getElementById('results-count').textContent = t().resultsCount(filtered.length);

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.style.textAlign = 'center';
    empty.style.padding = '40px';
    empty.textContent = t().plansEmpty;
    list.appendChild(empty);
    return;
  }

  const verifiedDate = (SITE_META && SITE_META.lastUpdated) || '2026-12-24';

  filtered.forEach(rawPlan => {
    const plan = locPlan(rawPlan);
    const pm = getProviderMeta(rawPlan.provider);
    const isCompare = state.compareIds.includes(plan.id);
    const isExpanded = state.expandedIds.has(plan.id);
    const effUSD = getEffectiveUSD(plan);
    const hk = getPlanHkStatus(rawPlan);
    const linkType = getPlanLinkType(rawPlan);

    const card = document.createElement('article');
    card.className = 'plan-card' + (!hk.available ? ' hk-blocked' : '') + (isCompare ? ' selected-compare' : '');

    // Ribbon
    const ribbon = document.createElement('div');
    ribbon.className = 'plan-card-ribbon';
    const rLeft = document.createElement('div');
    rLeft.className = 'ribbon-left';

    const hkBadge = document.createElement('span');
    hkBadge.className = 'badge ' + (hk.available ? 'badge-hk-ok' : 'badge-danger');
    hkBadge.textContent = hk.available ? '✓ ' + hk.label : '✕ ' + hk.label;
    rLeft.appendChild(hkBadge);

    rLeft.appendChild(makeLinkTypeBadge(linkType));

    const badge = document.createElement('span');
    badge.className = 'badge badge-' + plan.badgeType;
    badge.textContent = plan.badge;
    rLeft.appendChild(badge);

    const perk = document.createElement('span');
    perk.className = 'ribbon-perk';
    perk.textContent = plan.perk;
    if (!hk.available) perk.style.color = '#991B1B';
    rLeft.appendChild(perk);

    const matchedPromoRaw = ACTIVE_PROMOS.find(pr => pr.targetId === plan.id);
    if (matchedPromoRaw) {
      const matchedPromo = locPromo(matchedPromoRaw);
      const pTag = document.createElement('span');
      pTag.className = 'badge badge-hot';
      pTag.textContent = '🔥 ' + matchedPromo.tag;
      rLeft.appendChild(pTag);
    }
    ribbon.appendChild(rLeft);

    const vStamp = document.createElement('span');
    vStamp.className = 'verified-stamp';
    vStamp.textContent = t().verifiedPrefix + (rawPlan.verifiedAt || pm.verifiedDate || verifiedDate);
    ribbon.appendChild(vStamp);

    card.appendChild(ribbon);

    // Body
    const body = document.createElement('div');
    body.className = 'plan-card-body';

    // Col 1: Identity
    const idCol = document.createElement('div');
    idCol.className = 'plan-identity';

    const provTag = document.createElement('div');
    provTag.className = 'provider-tag';
    const dot = document.createElement('span');
    dot.className = 'provider-dot';
    dot.style.background = hk.available ? plan.color : '#DC2626';
    provTag.appendChild(dot);
    provTag.appendChild(document.createTextNode(plan.provider));
    idCol.appendChild(provTag);

    const title = document.createElement('div');
    title.className = 'plan-name';
    title.textContent = plan.name;
    idCol.appendChild(title);

    if (!hk.available) {
      const hkWarn = document.createElement('div');
      hkWarn.className = 'hk-warning-note';
      hkWarn.textContent = '⚠ ' + hk.note;
      idCol.appendChild(hkWarn);
    }

    const rating = document.createElement('div');
    rating.className = 'plan-rating';
    const stars = document.createElement('span');
    stars.className = 'stars';
    stars.textContent = '★ ' + plan.rating.toFixed(1);
    rating.appendChild(stars);
    rating.appendChild(document.createTextNode(t().ratingLabel));
    idCol.appendChild(rating);

    const bestFor = document.createElement('div');
    bestFor.className = 'plan-bestfor';
    bestFor.textContent = t().bestForPrefix + plan.bestFor;
    idCol.appendChild(bestFor);

    // Granular HK Evidence Matrix
    idCol.appendChild(buildHkEvidenceElement(rawPlan.provider));
    body.appendChild(idCol);

    // Col 2: Metrics
    const metrics = document.createElement('div');
    metrics.className = 'plan-metrics';
    [
      { label: t().metricModels, val: plan.models },
      { label: t().metricLimits, val: plan.limits },
      { label: t().metricExtras, val: plan.extras }
    ].forEach(m => {
      const box = document.createElement('div');
      box.className = 'metric-box';
      const lbl = document.createElement('div');
      lbl.className = 'metric-label';
      lbl.textContent = m.label;
      const val = document.createElement('div');
      val.className = 'metric-value';
      val.textContent = m.val;
      box.appendChild(lbl);
      box.appendChild(val);
      metrics.appendChild(box);
    });
    body.appendChild(metrics);

    // Col 3: Pricing & CTA
    const ctaCol = document.createElement('div');
    ctaCol.className = 'plan-pricing-cta';

    const priceBlock = document.createElement('div');
    priceBlock.className = 'price-block';

    const pMain = document.createElement('div');
    pMain.className = 'price-main';
    pMain.textContent = fmtMoney(effUSD);
    const pUnit = document.createElement('span');
    pUnit.className = 'price-unit';
    pUnit.textContent = plan.categories.includes('team') ? t().perSeatMonth : t().perMonthShort;
    pMain.appendChild(pUnit);
    priceBlock.appendChild(pMain);

    const pNote = document.createElement('div');
    pNote.className = 'price-note';
    if (state.billing === 'annual' && plan.annualUSD !== null) {
      const savePct = Math.round((1 - plan.annualUSD / plan.monthlyUSD) * 100);
      pNote.textContent = t().annualSavedNote(savePct);
    } else if (plan.annualUSD !== null) {
      pNote.textContent = t().annualHintNote(fmtMoney(plan.annualUSD));
    } else {
      pNote.textContent = t().monthlyOnlyNote;
      pNote.style.color = '#64748B';
    }
    priceBlock.appendChild(pNote);
    ctaCol.appendChild(priceBlock);

    const ctaGroup = document.createElement('div');
    ctaGroup.className = 'cta-group';

    if (linkType === 'partner') {
      const affLink = document.createElement('a');
      affLink.className = 'btn-affiliate';
      affLink.href = getTrackedGoUrl(plan.id, 'card');
      affLink.target = '_blank';
      affLink.rel = 'noopener noreferrer sponsored';
      affLink.textContent = (state.lang === 'zh-HK' && plan.promoCta) ? plan.promoCta : t().btnAffiliateDefault;
      affLink.addEventListener('click', () => {
        trackEvent('click_partner_link', { planId: plan.id, metadata: { placement: 'card', provider: rawPlan.provider } });
      });
      ctaGroup.appendChild(affLink);
      ctaGroup.appendChild(makeInlineDisclosure());
    } else if (linkType === 'b2b') {
      const quoteBtn = document.createElement('button');
      quoteBtn.type = 'button';
      quoteBtn.className = 'btn btn-amber';
      quoteBtn.textContent = t().btnQuote;
      quoteBtn.addEventListener('click', () => {
        trackClick(plan.id, 'b2b_card', '');
        trackEvent('select_use_case', { planId: plan.id, metadata: { choice: 'b2b_card' } });
        openB2bModal(plan.name);
      });
      ctaGroup.appendChild(quoteBtn);
      if (rawPlan.officialUrl || pm.officialPricingUrl) {
        const offSmall = document.createElement('a');
        offSmall.className = 'btn-official';
        offSmall.style.padding = '6px 10px';
        offSmall.style.fontSize = '11.5px';
        offSmall.href = getTrackedGoUrl(plan.id, 'card_b2b_official');
        offSmall.target = '_blank';
        offSmall.rel = 'noopener noreferrer';
        offSmall.textContent = t().btnOfficialPricingSmall;
        offSmall.addEventListener('click', () => {
          trackEvent('click_official_link', { planId: plan.id, metadata: { placement: 'card_b2b_official', provider: rawPlan.provider } });
        });
        ctaGroup.appendChild(offSmall);
      }
    } else if (rawPlan.officialUrl || pm.officialPricingUrl) {
      const offLink = document.createElement('a');
      offLink.className = 'btn-official-primary';
      offLink.href = getTrackedGoUrl(plan.id, 'card_official');
      offLink.target = '_blank';
      offLink.rel = 'noopener noreferrer';
      offLink.textContent = t().btnGoOfficialSub;
      offLink.addEventListener('click', () => {
        trackEvent('click_official_link', { planId: plan.id, metadata: { placement: 'card_official', provider: rawPlan.provider } });
      });
      ctaGroup.appendChild(offLink);
    }

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'btn btn-primary';
    if (!hk.available) detailBtn.style.background = '#DC2626';
    detailBtn.textContent = isExpanded ? t().btnCollapseDetails : t().btnExpandDetails;
    detailBtn.addEventListener('click', () => {
      if (state.expandedIds.has(plan.id)) state.expandedIds.delete(plan.id);
      else state.expandedIds.add(plan.id);
      renderPlans();
    });
    ctaGroup.appendChild(detailBtn);

    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    cmpBtn.className = 'btn btn-outline' + (isCompare ? ' active' : '');
    cmpBtn.textContent = isCompare ? t().btnInCompare : t().btnAddCompare;
    cmpBtn.addEventListener('click', () => toggleCompare(plan.id));
    ctaGroup.appendChild(cmpBtn);

    const watchBtn = document.createElement('button');
    watchBtn.type = 'button';
    const isWatching = watchedItems.has(rawPlan.name);
    watchBtn.className = 'btn-watch' + (isWatching ? ' watching' : '');
    watchBtn.textContent = isWatching ? t().btnWatching : t().btnWatch;
    watchBtn.addEventListener('click', () => openAlertModal(rawPlan.provider, plan.name));
    ctaGroup.appendChild(watchBtn);

    ctaCol.appendChild(ctaGroup);
    body.appendChild(ctaCol);
    card.appendChild(body);

    // Details Drawer
    const details = document.createElement('div');
    details.className = 'plan-details' + (isExpanded ? ' open' : '');
    const dGrid = document.createElement('div');
    dGrid.className = 'details-grid';

    const proCol = document.createElement('div');
    proCol.className = 'detail-col';
    const proH = document.createElement('h4');
    proH.textContent = t().prosHeading;
    proCol.appendChild(proH);
    const proUl = document.createElement('ul');
    proUl.className = 'detail-list';
    plan.pros.forEach(txt => {
      const li = document.createElement('li');
      li.textContent = txt;
      proUl.appendChild(li);
    });
    proCol.appendChild(proUl);
    dGrid.appendChild(proCol);

    const conCol = document.createElement('div');
    conCol.className = 'detail-col';
    const conH = document.createElement('h4');
    conH.textContent = t().consHeading;
    conCol.appendChild(conH);
    const conUl = document.createElement('ul');
    conUl.className = 'detail-list cons';
    if (!hk.available) {
      const hkLi = document.createElement('li');
      hkLi.style.color = '#DC2626';
      hkLi.style.fontWeight = '700';
      hkLi.textContent = hk.note;
      conUl.appendChild(hkLi);
    }
    plan.cons.forEach(txt => {
      const li = document.createElement('li');
      li.textContent = txt;
      conUl.appendChild(li);
    });
    conCol.appendChild(conUl);
    dGrid.appendChild(conCol);

    details.appendChild(dGrid);
    card.appendChild(details);

    // HK Community Real-World Status Voting Bar
    const planCounts = HK_REPORTS[plan.id] || { direct_ok: 0, vpn_needed: 0, hk_card_ok: 0 };
    const totalVotes = (planCounts.direct_ok || 0) + (planCounts.vpn_needed || 0) + (planCounts.hk_card_ok || 0);
    const voteBar = document.createElement('div');
    voteBar.className = 'hk-vote-bar';
    const voteLabel = document.createElement('span');
    voteLabel.className = 'hk-vote-label';
    voteLabel.textContent = totalVotes > 0 ? t().hkVoteLabel : t().hkVotePromptZero;
    voteBar.appendChild(voteLabel);

    const localVotes = getLocalVotes();
    const feedback = document.createElement('span');
    feedback.className = 'hk-vote-feedback';
    feedback.dataset.hkFb = plan.id;

    [
      { key: 'direct_ok', label: t().voteDirectOk, cls: '' },
      { key: 'vpn_needed', label: t().voteVpnNeeded, cls: ' danger' },
      { key: 'hk_card_ok', label: t().voteCardOk, cls: '' }
    ].forEach(opt => {
      const vBtn = document.createElement('button');
      vBtn.type = 'button';
      const hasVoted = Boolean(localVotes[plan.id + ':' + opt.key]);
      const cnt = planCounts[opt.key] || 0;
      vBtn.className = 'hk-vote-btn' + opt.cls + (hasVoted ? ' voted' : '');
      vBtn.textContent = cnt > 0 ? opt.label + ' (' + cnt + ')' : opt.label;
      vBtn.addEventListener('click', () => submitHkVote(plan.id, opt.key, feedback));
      voteBar.appendChild(vBtn);
    });
    voteBar.appendChild(feedback);
    card.appendChild(voteBar);

    list.appendChild(card);
  });
}

function toggleCompare(id) {
  const idx = state.compareIds.indexOf(id);
  if (idx >= 0) {
    state.compareIds.splice(idx, 1);
  } else {
    if (state.compareIds.length >= 3) state.compareIds.shift();
    state.compareIds.push(id);
    trackEvent('run_comparison', { planId: id, metadata: { action: 'add_compare', count: state.compareIds.length } });
  }
  renderPlans();
  renderCompareBar();
  renderAdvisor();
  syncUrlFromState();
}

function renderCompareBar() {
  const bar = document.getElementById('compare-bar');
  const chips = document.getElementById('compare-chips');
  chips.innerHTML = '';

  if (state.compareIds.length === 0) {
    bar.classList.remove('visible');
    return;
  }

  bar.classList.add('visible');
  const label = document.createElement('span');
  label.style.fontSize = '13px';
  label.style.fontWeight = '700';
  label.textContent = t().cmpSelected(state.compareIds.length);
  chips.appendChild(label);

  state.compareIds.forEach(id => {
    const rawPlan = PLANS.find(p => p.id === id);
    if (!rawPlan) return;
    const plan = locPlan(rawPlan);
    const hk = getPlanHkStatus(rawPlan);
    const chip = document.createElement('span');
    chip.className = 'compare-chip';
    if (!hk.available) chip.style.background = 'rgba(220, 38, 38, 0.85)';
    chip.appendChild(document.createTextNode((!hk.available ? '✕ ' : '') + plan.name + ' (' + fmtMoney(getEffectiveUSD(plan)) + ')'));
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.textContent = '×';
    rm.addEventListener('click', () => toggleCompare(id));
    chip.appendChild(rm);
    chips.appendChild(chip);
  });
}

function openCompareModal() {
  if (state.compareIds.length < 1) return;
  trackEvent('run_comparison', { metadata: { action: 'open_modal', ids: state.compareIds.join(',') } });
  const body = document.getElementById('compare-modal-body');
  body.innerHTML = '';

  const selected = state.compareIds.map(id => PLANS.find(p => p.id === id)).filter(Boolean);
  const tbl = document.createElement('table');

  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  const th0 = document.createElement('th');
  th0.textContent = t().cmpItemCol;
  hr.appendChild(th0);
  selected.forEach(rawP => {
    const p = locPlan(rawP);
    const hk = getPlanHkStatus(rawP);
    const th = document.createElement('th');
    th.textContent = p.name;
    th.style.fontSize = '14px';
    th.style.color = hk.available ? '#0B2545' : '#DC2626';
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  const rl = t().cmpRows;
  const rows = [
    { label: rl[0], fn: rawP => { const hk = getPlanHkStatus(rawP); return hk.available ? '✓ ' + hk.label : '✕ ' + hk.label; }, isHk: true },
    { label: rl[1], fn: rawP => rawP.provider },
    { label: rl[2], fn: rawP => fmtMoney(getEffectiveUSD(rawP)) + t().perMonthShort },
    { label: rl[3], fn: rawP => rawP.annualUSD !== null ? fmtMoney(rawP.annualUSD) + t().perMonthShort : t().cmpNoAnnual },
    { label: rl[4], fn: rawP => locPlan(rawP).badge },
    { label: rl[5], fn: rawP => '★ ' + rawP.rating.toFixed(1) + ' / 5.0' },
    { label: rl[6], fn: rawP => locPlan(rawP).models },
    { label: rl[7], fn: rawP => locPlan(rawP).limits },
    { label: rl[8], fn: rawP => locPlan(rawP).extras },
    { label: rl[9], fn: rawP => locPlan(rawP).bestFor }
  ];

  rows.forEach(r => {
    const tr = document.createElement('tr');
    const td0 = document.createElement('td');
    td0.style.fontWeight = '700';
    td0.style.color = '#475569';
    td0.textContent = r.label;
    tr.appendChild(td0);
    selected.forEach(p => {
      const td = document.createElement('td');
      td.textContent = r.fn(p);
      if (r.isHk) {
        const hk = getPlanHkStatus(p);
        td.style.fontWeight = '700';
        td.style.color = hk.available ? '#166534' : '#DC2626';
        td.style.background = hk.available ? '#F0FDF4' : '#FEF2F2';
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  tbl.appendChild(tbody);
  body.appendChild(tbl);
  document.getElementById('compare-modal').classList.add('open');
}

function getScenarioMultiplier() {
  if (calcScenario === 'low') return 0.7;
  if (calcScenario === 'high') return 1.6;
  return 1.0;
}

function scheduleCalcEvent(midUSD, lowUSD, highUSD) {
  if (calcTrackTimer) clearTimeout(calcTrackTimer);
  calcTrackTimer = setTimeout(() => {
    trackEvent('use_cost_calculator', {
      metadata: {
        scenario: calcScenario,
        midUSD: Number(midUSD.toFixed(2)),
        lowUSD: Number(lowUSD.toFixed(2)),
        highUSD: Number(highUSD.toFixed(2))
      }
    });
  }, 1500);
}

function updateCalculator(shouldTrack) {
  if (!API_MODELS.length) return;
  const reqsPerDay = Number(document.getElementById('in-reqs').value);
  const inTok = Number(document.getElementById('in-input').value);
  const outTok = Number(document.getElementById('in-output').value);
  const cachePct = Number(document.getElementById('in-cache').value) / 100;
  const ioRatioEl = document.getElementById('in-io-ratio');
  const ratioPct = Math.round((outTok / Math.max(1, inTok + outTok)) * 100);
  if (ioRatioEl && document.activeElement !== ioRatioEl) {
    ioRatioEl.value = String(Math.max(10, Math.min(80, ratioPct)));
  }

  const extraImg = Boolean(document.getElementById('extra-image') && document.getElementById('extra-image').checked);
  const extraAudio = Boolean(document.getElementById('extra-audio') && document.getElementById('extra-audio').checked);
  const extraTools = Boolean(document.getElementById('extra-tools') && document.getElementById('extra-tools').checked);
  const extraEmbed = Boolean(document.getElementById('extra-embed') && document.getElementById('extra-embed').checked);
  const toolFactor = extraTools ? 1.25 : 1.0;
  const extraFixedUSD = (extraImg ? 3.0 : 0) + (extraAudio ? 2.5 : 0) + (extraEmbed ? 0.8 : 0);
  const scMult = getScenarioMultiplier();

  document.getElementById('val-reqs').textContent = t().sliderReqsVal(reqsPerDay);
  document.getElementById('val-input').textContent = inTok.toLocaleString() + ' tokens';
  document.getElementById('val-output').textContent = outTok.toLocaleString() + ' tokens';
  document.getElementById('val-cache').textContent = Math.round(cachePct * 100) + '%';
  const valIo = document.getElementById('val-io-ratio');
  if (valIo) valIo.textContent = (ioRatioEl ? ioRatioEl.value : ratioPct) + '%';
  const hintIo = document.getElementById('hint-io-ratio');
  if (hintIo) hintIo.textContent = t().sliderIoRatioHint(ioRatioEl ? Number(ioRatioEl.value) : ratioPct);

  const reqsHint = document.getElementById('hint-reqs');
  if (reqsHint) reqsHint.textContent = t().sliderReqsHint(reqsPerDay);
  document.getElementById('hint-input').textContent = t().tokHint(Math.round(inTok * 0.65), Math.round(inTok * 0.75));
  document.getElementById('hint-output').textContent = t().tokHint(Math.round(outTok * 0.65), Math.round(outTok * 0.75));

  const monthlyReqs = reqsPerDay * 30;
  const totalInM = ((monthlyReqs * inTok) / 1e6) * toolFactor;
  const totalOutM = ((monthlyReqs * outTok) / 1e6) * toolFactor;

  document.getElementById('sum-input').textContent = (totalInM * scMult).toFixed(2) + 'M';
  document.getElementById('sum-output').textContent = (totalOutM * scMult).toFixed(2) + 'M';
  document.getElementById('sum-sub-ref').textContent = fmtMoney(20);

  const results = API_MODELS.map(m => {
    const uncachedInCost = totalInM * (1 - cachePct) * m.input;
    const cachedInCost = totalInM * cachePct * m.cached;
    const outCost = totalOutM * m.output;
    const baseUSD = uncachedInCost + cachedInCost + outCost + extraFixedUSD;
    const totalUSD = baseUSD * scMult;
    const lowUSD = baseUSD * 0.7;
    const highUSD = baseUSD * 1.6;
    return { ...m, baseUSD, totalUSD, lowUSD, highUSD };
  }).sort((a, b) => a.totalUSD - b.totalUSD);

  const midModel = results.find(r => r.model.includes('Sonnet 5.6')) || results[Math.min(4, results.length - 1)];
  const flagshipModel = results.find(r => r.model.includes('GPT-6.3 Astra')) || results[results.length - 1];
  const cheapestHk = results.find(r => r.hkAvailable) || results[0];

  const vTitle = document.getElementById('calc-verdict-title');
  const vSub = document.getElementById('calc-verdict-sub');
  const vCta = document.getElementById('calc-verdict-cta');

  const midRangeStr = fmtMoney(midModel.lowUSD, 1) + '–' + fmtMoney(midModel.highUSD, 1);
  const cheapRangeStr = fmtMoney(cheapestHk.lowUSD, 1) + '–' + fmtMoney(cheapestHk.highUSD, 1);

  if (midModel.totalUSD < 15) {
    const save = 20 - midModel.totalUSD;
    vTitle.textContent = t().verdictApiTitle(fmtMoney(save, 1));
    vSub.textContent = t().verdictApiSub(midRangeStr, cheapestHk.model, cheapRangeStr);
  } else if (midModel.totalUSD <= 80) {
    vTitle.textContent = t().verdictSubTitle;
    vSub.textContent = t().verdictSubSub(midRangeStr, fmtMoney(flagshipModel.totalUSD, 1), fmtMoney(20));
  } else {
    vTitle.textContent = t().verdictHeavyTitle;
    vSub.textContent = t().verdictHeavySub(midRangeStr, cheapestHk.model, cheapRangeStr);
  }

  if (vCta && cheapestHk && cheapestHk.id) {
    const hasAff = Boolean(cheapestHk.affiliateUrl && cheapestHk.affiliateUrl.trim());
    vCta.href = getTrackedGoUrl(cheapestHk.id, 'calc_verdict');
    vCta.textContent = hasAff ? t().btnPartnerApi : t().btnCalcBuyApi + ' (' + cheapestHk.model + ')';
    vCta.style.display = 'inline-flex';
  }

  // Monthly budget cap alert
  const capInput = document.getElementById('in-budget-cap');
  const capAlert = document.getElementById('calc-budget-alert');
  if (capInput && capAlert) {
    const capSym = document.getElementById('budget-cap-currency');
    if (capSym) capSym.textContent = state.currency === 'HKD' ? 'HK$' : 'US$';
    const rawCap = Math.max(0, Number(capInput.value) || 0);
    const capUSD = state.currency === 'HKD' ? rawCap / FX_HKD : rawCap;
    const isOver = cheapestHk.highUSD > capUSD && capUSD > 0;
    capAlert.classList.toggle('over', isOver);
    capAlert.textContent = isOver
      ? t().calcBudgetOver(fmtMoney(capUSD, 0), fmtMoney(cheapestHk.lowUSD, 1), fmtMoney(cheapestHk.highUSD, 1))
      : t().calcBudgetWithin(fmtMoney(capUSD, 0), fmtMoney(cheapestHk.lowUSD, 1), fmtMoney(cheapestHk.highUSD, 1));
  }

  const maxCost = Math.max(25, results[results.length - 1].highUSD);
  const bars = document.getElementById('calc-bars');
  bars.innerHTML = '';

  results.forEach(rawR => {
    const r = locModel(rawR);
    const row = document.createElement('div');
    row.className = 'calc-bar-row' + (!r.hkAvailable ? ' hk-blocked' : '');

    const nameBox = document.createElement('div');
    const nm = document.createElement('span');
    nm.className = 'calc-model-name';
    nm.textContent = (!r.hkAvailable ? '✕ ' : '✓ ') + r.model;
    const tr = document.createElement('span');
    tr.className = 'calc-model-tier';
    tr.textContent = r.provider + ' · ' + r.hkNote;
    if (!r.hkAvailable) tr.style.color = '#DC2626';
    nameBox.appendChild(nm);
    nameBox.appendChild(tr);

    const track = document.createElement('div');
    track.className = 'bar-track';
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = Math.max(3, Math.min(100, (rawR.totalUSD / maxCost) * 100)) + '%';
    fill.style.background = !r.hkAvailable ? '#DC2626' : '#00A878';
    track.appendChild(fill);

    const cost = document.createElement('div');
    cost.className = 'calc-cost';
    cost.style.minWidth = '150px';
    cost.style.display = 'flex';
    cost.style.alignItems = 'center';
    cost.style.justifyContent = 'flex-end';
    cost.style.gap = '6px';
    cost.appendChild(document.createTextNode(fmtMoney(rawR.lowUSD, 1) + '–' + fmtMoney(rawR.highUSD, 1) + t().perMonthShort));
    if (rawR.id) {
      const buyMini = document.createElement('a');
      buyMini.href = getTrackedGoUrl(rawR.id, 'calc_row');
      buyMini.target = '_blank';
      buyMini.rel = rawR.affiliateUrl ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
      buyMini.className = 'promo-item-link';
      buyMini.style.fontSize = '10.5px';
      buyMini.style.padding = '2px 6px';
      buyMini.textContent = t().btnCalcBuyShort;
      buyMini.addEventListener('click', () => {
        trackEvent(rawR.affiliateUrl ? 'click_partner_link' : 'click_official_link', { planId: rawR.id, metadata: { placement: 'calc_row' } });
      });
      cost.appendChild(buyMini);
    }

    row.appendChild(nameBox);
    row.appendChild(track);
    row.appendChild(cost);
    bars.appendChild(row);
  });

  if (shouldTrack) {
    scheduleCalcEvent(midModel.totalUSD, midModel.lowUSD, midModel.highUSD);
  }
}

function renderApiChannels() {
  const tbody = document.getElementById('api-channels-body');
  if (!tbody || !API_CHANNELS.length) return;
  tbody.innerHTML = '';
  API_CHANNELS.forEach(ch => {
    const loc = (state.lang === 'en' && ch.en) ? Object.assign({}, ch, ch.en) : (state.lang === 'zh-CN' ? {
      name: I18N.toZhCN(ch.name),
      models: I18N.toZhCN(ch.models),
      hkAccess: I18N.toZhCN(ch.hkAccess),
      billing: I18N.toZhCN(ch.billing),
      invoice: I18N.toZhCN(ch.invoice),
      latency: ch.latency,
      bestFor: I18N.toZhCN(ch.bestFor),
      id: ch.id,
      affiliateUrl: ch.affiliateUrl
    } : ch);

    const tr = document.createElement('tr');
    [loc.name, loc.models, loc.hkAccess, loc.billing + ' / ' + loc.invoice, loc.latency, loc.bestFor].forEach((val, idx) => {
      const td = document.createElement('td');
      if (idx === 0) td.style.fontWeight = '700';
      td.textContent = val;
      tr.appendChild(td);
    });
    const tdAct = document.createElement('td');
    const isPartner = Boolean(ch.affiliateUrl && ch.affiliateUrl.trim());
    const link = document.createElement('a');
    link.href = getTrackedGoUrl(ch.id, 'channel_matrix');
    link.target = '_blank';
    link.rel = isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
    link.className = isPartner ? 'btn-affiliate' : 'btn-official-primary';
    link.style.padding = '5px 10px';
    link.style.fontSize = '11.5px';
    link.style.whiteSpace = 'nowrap';
    link.textContent = isPartner ? t().btnPartnerApi : t().btnOpenApi;
    link.addEventListener('click', () => {
      trackEvent(isPartner ? 'click_partner_link' : 'click_official_link', { planId: ch.id, metadata: { placement: 'channel_matrix' } });
    });
    tdAct.appendChild(link);
    if (isPartner) tdAct.appendChild(makeInlineDisclosure());
    tr.appendChild(tdAct);
    tbody.appendChild(tr);
  });
}

function renderAiAgents() {
  const tbody = document.getElementById('ai-agents-body');
  if (!tbody || !AI_AGENTS.length) return;
  tbody.innerHTML = '';

  const filtered = AI_AGENTS.filter(a => {
    if (agentCatFilter !== 'all' && a.category !== agentCatFilter) return false;
    if (agentHkFilter === 'hk' && !a.hkAvailable) return false;
    if (agentHkFilter === 'selfhost' && !a.selfHost) return false;
    return true;
  });

  if (!filtered.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 8;
    td.style.textAlign = 'center';
    td.style.color = '#64748B';
    td.style.padding = '20px';
    td.textContent = t().agentsEmpty || '沒有符合條件的 AI Agent 平台。';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }

  filtered.forEach(a => {
    const loc = (state.lang === 'en' && a.en) ? Object.assign({}, a, a.en) : (state.lang === 'zh-CN' ? {
      id: a.id,
      provider: I18N.toZhCN(a.provider),
      name: I18N.toZhCN(a.name),
      category: a.category,
      categoryLabel: I18N.toZhCN(a.categoryLabel),
      hkAvailable: a.hkAvailable,
      hkNote: I18N.toZhCN(a.hkNote),
      freeTier: I18N.toZhCN(a.freeTier),
      billingUnit: I18N.toZhCN(a.billingUnit),
      dataPrivacy: I18N.toZhCN(a.dataPrivacy),
      bestFor: I18N.toZhCN(a.bestFor),
      monthlyUSD: a.monthlyUSD,
      annualUSD: a.annualUSD,
      selfHost: a.selfHost,
      affiliateUrl: a.affiliateUrl,
      buyUrl: a.buyUrl,
      verifiedAt: a.verifiedAt
    } : a);

    const tr = document.createElement('tr');
    if (!loc.hkAvailable) tr.className = 'api-row-blocked';

    // Category + Self-host
    const tdCat = document.createElement('td');
    const catSpan = document.createElement('span');
    catSpan.className = 'agent-cat-badge agent-cat-' + loc.category;
    catSpan.textContent = loc.categoryLabel;
    tdCat.appendChild(catSpan);
    if (loc.selfHost) {
      const shSpan = document.createElement('span');
      shSpan.className = 'badge badge-value';
      shSpan.style.marginTop = '4px';
      shSpan.style.display = 'inline-block';
      shSpan.textContent = t().agentSelfHostTag || '可自架';
      tdCat.appendChild(document.createElement('br'));
      tdCat.appendChild(shSpan);
    }
    tr.appendChild(tdCat);

    // Name + Provider
    const tdName = document.createElement('td');
    tdName.style.fontWeight = '700';
    tdName.appendChild(document.createTextNode(loc.name));
    tdName.appendChild(document.createElement('br'));
    const provSpan = document.createElement('span');
    provSpan.style.fontSize = '11px';
    provSpan.style.color = '#64748B';
    provSpan.style.fontWeight = '500';
    provSpan.textContent = loc.provider;
    tdName.appendChild(provSpan);
    tr.appendChild(tdName);

    // HK Availability
    const tdHk = document.createElement('td');
    const hkWrap = document.createElement('div');
    hkWrap.className = 'api-hk-inline';
    const hkBadge = document.createElement('span');
    hkBadge.className = 'badge ' + (loc.hkAvailable ? 'badge-hk-ok' : 'badge-danger');
    hkBadge.textContent = (loc.hkAvailable ? '✓ ' : '✕ ') + loc.hkNote;
    hkWrap.appendChild(hkBadge);
    const vMeta = document.createElement('span');
    vMeta.className = 'api-hk-meta';
    vMeta.textContent = (t().verifiedPrefix || '核實：') + (loc.verifiedAt || SITE_META.lastUpdated || '');
    hkWrap.appendChild(vMeta);
    tdHk.appendChild(hkWrap);
    tr.appendChild(tdHk);

    // Price
    const tdPrice = document.createElement('td');
    tdPrice.className = 'num';
    if (loc.monthlyUSD > 0) {
      const strong = document.createElement('strong');
      strong.textContent = formatMoney(loc.monthlyUSD);
      tdPrice.appendChild(strong);
      tdPrice.appendChild(document.createTextNode(t().perMonthShort || ' /月'));
      tdPrice.appendChild(document.createElement('br'));
      const sub = document.createElement('span');
      sub.style.fontSize = '11px';
      sub.style.color = '#64748B';
      sub.textContent = (state.currency === 'HKD' ? ('US$' + loc.monthlyUSD) : ('HK$' + Math.round(loc.monthlyUSD * FX_HKD))) +
        (loc.annualUSD ? (' · ' + (state.lang === 'en' ? 'Annual ' : '年繳 ') + formatMoney(loc.annualUSD)) : '');
      tdPrice.appendChild(sub);
    } else if (a.id === 'agent-runpod') {
      const strong = document.createElement('strong');
      strong.textContent = state.lang === 'en' ? 'Per GPU-sec' : (state.lang === 'zh-CN' ? '按秒计费' : '按秒計費');
      tdPrice.appendChild(strong);
      tdPrice.appendChild(document.createElement('br'));
      const sub = document.createElement('span');
      sub.style.fontSize = '11px';
      sub.style.color = '#64748B';
      sub.textContent = state.lang === 'en' ? 'No monthly min.' : (state.lang === 'zh-CN' ? '无月费最低消费' : '無月費最低消費');
      tdPrice.appendChild(sub);
    } else {
      tdPrice.textContent = state.lang === 'en' ? 'Custom / Usage' : (state.lang === 'zh-CN' ? '按量／企业报价' : '按量／企業報價');
    }
    tr.appendChild(tdPrice);

    // Free Tier + Billing Unit
    const tdUnit = document.createElement('td');
    tdUnit.appendChild(document.createTextNode(loc.freeTier || '—'));
    tdUnit.appendChild(document.createElement('br'));
    const unitSub = document.createElement('span');
    unitSub.style.fontSize = '11px';
    unitSub.style.color = '#64748B';
    unitSub.textContent = loc.billingUnit || '';
    tdUnit.appendChild(unitSub);
    tr.appendChild(tdUnit);

    // Privacy
    const tdPriv = document.createElement('td');
    tdPriv.textContent = loc.dataPrivacy || '';
    tr.appendChild(tdPriv);

    // Best For
    const tdBest = document.createElement('td');
    tdBest.textContent = loc.bestFor || '';
    tr.appendChild(tdBest);

    // CTA
    const tdAct = document.createElement('td');
    const isPartner = Boolean(a.affiliateUrl && a.affiliateUrl.trim());
    const link = document.createElement('a');
    link.href = isPartner ? getTrackedGoUrl(a.id, 'agent_table') : (a.buyUrl || getTrackedGoUrl(a.id, 'agent_table'));
    link.target = '_blank';
    link.rel = isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
    link.className = isPartner ? 'btn-affiliate' : 'btn-official-primary';
    link.style.padding = '5px 10px';
    link.style.fontSize = '11.5px';
    link.style.whiteSpace = 'nowrap';
    link.textContent = isPartner ? (t().agentBtnPartner || '合作優惠 →') : (t().agentBtnOfficial || '官方了解 →');
    link.addEventListener('click', () => {
      trackEvent(isPartner ? 'click_partner_link' : 'click_official_link', { planId: a.id, metadata: { placement: 'agent_table' } });
    });
    tdAct.appendChild(link);
    if (isPartner) tdAct.appendChild(makeInlineDisclosure());
    tr.appendChild(tdAct);

    tbody.appendChild(tr);
  });
}

function renderApiTable() {
  if (!API_MODELS.length) return;
  const tbody = document.getElementById('api-table-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  API_MODELS.forEach(rawM => {
    const m = locModel(rawM);
    const pm = getProviderMeta(rawM.provider);
    const tr = document.createElement('tr');
    if (!m.hkAvailable) tr.className = 'api-row-blocked';

    const perfText = [
      rawM.hkLatency ? 'HK ' + rawM.hkLatency : '',
      rawM.ttft ? 'TTFT ' + rawM.ttft : '',
      rawM.tps || ''
    ].filter(Boolean).join(' · ') + (rawM.benchmarkDate ? '\n(' + (state.lang === 'en' ? 'Measured ' : '實測 ') + rawM.benchmarkDate + ')' : '');
    const cacheBatchText = fmtMoney(m.cached, 4) + (rawM.batchDiscount ? '\n(' + rawM.batchDiscount + ')' : '');
    const notesText = (rawM.invoiceSupport ? rawM.invoiceSupport + ' · ' : '') + m.note;

    const cells = [m.provider, m.model, m.hkNote, perfText, fmtMoney(m.input, 2), fmtMoney(m.output, 2), cacheBatchText, notesText];
    cells.forEach((c, idx) => {
      const td = document.createElement('td');
      if (idx === 1) td.style.fontWeight = '700';
      if (idx === 2) {
        const wrap = document.createElement('div');
        wrap.className = 'api-hk-inline';
        const b = document.createElement('span');
        b.className = 'badge ' + (m.hkAvailable ? 'badge-hk-ok' : 'badge-danger');
        b.textContent = m.hkAvailable ? '✓ ' + c : '✕ ' + c;
        wrap.appendChild(b);
        if (rawM.partnerChannel) {
          const pc = document.createElement('span');
          pc.className = 'api-hk-meta';
          pc.textContent = rawM.partnerChannel;
          wrap.appendChild(pc);
        }
        const meta = document.createElement('span');
        meta.className = 'api-hk-meta';
        meta.appendChild(document.createTextNode(t().verifiedPrefix + (rawM.verifiedAt || pm.verifiedDate || '2026-12-24') + ' · '));
        if (pm.hkSupportUrl) {
          const sl = document.createElement('a');
          sl.href = pm.hkSupportUrl;
          sl.target = '_blank';
          sl.rel = 'noopener noreferrer';
          sl.textContent = t().hkOfficialSupportLink;
          sl.addEventListener('click', () => {
            trackEvent('click_official_link', { planId: rawM.id || rawM.model, metadata: { kind: 'api_hk_support' } });
          });
          meta.appendChild(sl);
        }
        wrap.appendChild(meta);
        td.appendChild(wrap);
      } else {
        if (idx >= 4 && idx <= 6) td.className = 'num';
        td.style.whiteSpace = 'pre-line';
        td.textContent = c;
      }
      tr.appendChild(td);
    });
    const tdAct = document.createElement('td');
    const actWrap = document.createElement('div');
    actWrap.style.display = 'flex';
    actWrap.style.flexDirection = 'column';
    actWrap.style.gap = '4px';
    actWrap.style.minWidth = '115px';

    if (rawM.id) {
      const isPartner = Boolean(rawM.affiliateUrl && rawM.affiliateUrl.trim());
      const openBtn = document.createElement('a');
      openBtn.href = getTrackedGoUrl(rawM.id, 'api_table');
      openBtn.target = '_blank';
      openBtn.rel = isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer';
      openBtn.className = isPartner ? 'btn-affiliate' : 'btn-official-primary';
      openBtn.style.padding = '5px 8px';
      openBtn.style.fontSize = '11px';
      openBtn.textContent = isPartner ? t().btnPartnerApi : t().btnOpenApi;
      openBtn.addEventListener('click', () => {
        trackEvent(isPartner ? 'click_partner_link' : 'click_official_link', { planId: rawM.id, metadata: { placement: 'api_table' } });
      });
      actWrap.appendChild(openBtn);
      if (isPartner) actWrap.appendChild(makeInlineDisclosure());
    }

    const aBtn = document.createElement('button');
    aBtn.type = 'button';
    const wApi = watchedItems.has(rawM.model);
    aBtn.className = 'btn-watch' + (wApi ? ' watching' : '');
    aBtn.style.padding = '4px 8px';
    aBtn.style.fontSize = '11px';
    aBtn.textContent = wApi ? t().apiTracked : t().apiTrack + ' ' + (state.lang === 'en' ? 'Alert' : '通知');
    aBtn.addEventListener('click', () => openAlertModal(m.provider, m.model + ' API'));
    actWrap.appendChild(aBtn);

    tdAct.appendChild(actWrap);
    tr.appendChild(tdAct);

    tbody.appendChild(tr);
  });
}

function buildReason(plan, matchedUcs, hk) {
  const sep = state.lang === 'en' ? ', ' : '、';
  const ucText = matchedUcs.length > 0
    ? t().recReasonMatched(matchedUcs.map(u => t().usecaseShort[u]).join(sep))
    : t().recReasonBalanced;
  const extra = plan.perk ? plan.perk + (state.lang === 'en' ? '.' : '。') : '';
  const hkTail = !hk.available ? t().recReasonHkWarn : '';
  return t().recReason(ucText, extra, hkTail);
}

function renderAdvisor() {
  if (!PLANS.length) return;
  const ucs = Array.from(advisorState.usecases);
  const scored = [];

  PLANS.forEach(p => {
    const hk = getPlanHkStatus(p);
    if (advisorState.region === 'hk' && !hk.available) return;
    if (advisorState.strictPrivacy && (p.provider === 'DeepSeek' || p.provider === '豆包')) return;

    const price = getEffectiveUSD(p);
    let score = p.rating * 10;

    if (advisorState.budget === 'free') {
      if (price > 0) return;
      score += 30;
    } else if (advisorState.budget === 'low') {
      if (price > 12) return;
      score += (price === 0 ? 10 : 22);
    } else if (advisorState.budget === 'mid') {
      if (price > 42) return;
      if (price >= 10 && price <= 32) score += 24;
      else if (price > 0 && price < 10) score += 14;
      else score += 6;
    } else if (advisorState.budget === 'high') {
      if (price >= 75) score += 22;
      else if (price >= 19) score += 12;
    }

    const tags = PLAN_USECASE_TAGS[p.id] || [];
    const matchedUcs = ucs.filter(u => tags.includes(u));
    score += matchedUcs.length * 25;

    if (advisorState.usecases.has('student')) {
      if (p.id === 'perplexity-edu') score += 35;
      if (p.id === 'gemini-plus' || p.id === 'deepseek-free' || p.id === 'qwen-free' || p.id === 'kimi-plus') score += 16;
      if (p.id === 'gemini-pro') score += 12;
    }
    if (advisorState.usecases.has('m365') && p.provider === 'Microsoft') score += 35;
    if (advisorState.usecases.has('team') && p.categories.includes('team')) score += 25;
    if (advisorState.usecases.has('coding') && (p.id === 'x-premium' || p.id === 'claude-pro' || p.id === 'claude-max' || p.id === 'workbuddy-pro' || p.id === 'kimi-plus')) score += 12;
    if (advisorState.usecases.has('research') && (p.provider === 'Perplexity' || p.id === 'gemini-pro' || p.id === 'kimi-plus')) score += 12;
    if (advisorState.usecases.has('creative') && (p.id === 'doubao-pro' || p.id === 'gemini-pro' || p.id === 'gemini-ultra-100')) score += 12;
    if (advisorState.strictPrivacy && (p.provider === 'Microsoft' || p.id === 'chatgpt-business' || p.id === 'claude-team' || p.id === 'perplexity-ent')) score += 15;

    scored.push({ plan: p, score, matchedUcs, hk });
  });

  scored.sort((a, b) => b.score - a.score);
  const top3 = scored.slice(0, 3);
  advisorState.lastTopIds = top3.map(x => x.plan.id);

  const container = document.getElementById('rec-cards');
  container.innerHTML = '';

  const titleEl = document.getElementById('rec-summary-title');
  const ucNames = ucs.length ? ucs.map(u => t().usecaseShort[u]).join(' + ') : t().usecaseShort.office;
  titleEl.textContent = t().recSummary(ucNames);

  const compareTopBtn = document.getElementById('btn-compare-top3');
  compareTopBtn.style.display = top3.length >= 2 ? 'inline-block' : 'none';

  const verifiedDate = (SITE_META && SITE_META.lastUpdated) || '2026-12-24';

  if (top3.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'rec-card';
    empty.style.gridColumn = '1 / -1';
    empty.textContent = t().recEmpty;
    container.appendChild(empty);
  } else {
    const ranks = t().ranks;
    top3.forEach((item, idx) => {
      const p = locPlan(item.plan);
      const pm = getProviderMeta(item.plan.provider);
      const hk = item.hk;
      const linkType = getPlanLinkType(item.plan);
      const isCmp = state.compareIds.includes(p.id);

      const card = document.createElement('div');
      card.className = 'rec-card' + (idx === 0 ? ' rank-1' : '') + (!hk.available ? ' hk-blocked' : '');

      const topPart = document.createElement('div');
      const rankRow = document.createElement('div');
      rankRow.className = 'rec-rank-row';
      const rBadge = document.createElement('span');
      rBadge.className = 'rec-rank-badge';
      rBadge.textContent = ranks[idx] || ranks[0];
      rankRow.appendChild(rBadge);

      const hBadge = document.createElement('span');
      hBadge.className = 'badge ' + (hk.available ? 'badge-hk-ok' : 'badge-danger');
      hBadge.textContent = hk.available ? '✓ ' + hk.label : '✕ ' + hk.label;
      rankRow.appendChild(hBadge);

      rankRow.appendChild(makeLinkTypeBadge(linkType));
      topPart.appendChild(rankRow);

      const name = document.createElement('div');
      name.className = 'rec-name';
      name.textContent = p.name;
      topPart.appendChild(name);

      const price = document.createElement('div');
      price.className = 'rec-price';
      price.textContent = fmtMoney(getEffectiveUSD(p)) + (p.categories.includes('team') ? t().perSeatMonth : t().perMonthShort);
      topPart.appendChild(price);

      const reason = document.createElement('p');
      reason.className = 'rec-reason';
      reason.textContent = buildReason(p, item.matchedUcs, hk);
      topPart.appendChild(reason);

      const facts = document.createElement('div');
      facts.className = 'rec-facts';
      const fitRow = document.createElement('div');
      fitRow.className = 'rec-fact-row';
      const fitB = document.createElement('strong');
      fitB.textContent = t().recFitLabel;
      fitRow.appendChild(fitB);
      fitRow.appendChild(document.createTextNode(p.bestFor));
      facts.appendChild(fitRow);

      if (p.cons && p.cons[0]) {
        const limRow = document.createElement('div');
        limRow.className = 'rec-fact-row';
        const limB = document.createElement('strong');
        limB.textContent = t().recLimitLabel;
        limRow.appendChild(limB);
        limRow.appendChild(document.createTextNode(p.cons[0]));
        facts.appendChild(limRow);
      }

      const verRow = document.createElement('div');
      verRow.className = 'rec-fact-row';
      const verB = document.createElement('strong');
      verB.textContent = t().recVerifiedLabel;
      verRow.appendChild(verB);
      verRow.appendChild(document.createTextNode(item.plan.verifiedAt || pm.verifiedDate || verifiedDate));
      facts.appendChild(verRow);
      topPart.appendChild(facts);

      card.appendChild(topPart);

      const actWrap = document.createElement('div');
      const actions = document.createElement('div');
      actions.className = 'rec-actions';

      if (linkType === 'partner') {
        const aLink = document.createElement('a');
        aLink.className = 'btn-affiliate';
        aLink.style.flex = '1.3';
        aLink.style.padding = '7px 10px';
        aLink.style.fontSize = '12px';
        aLink.href = getTrackedGoUrl(p.id, 'top3');
        aLink.target = '_blank';
        aLink.rel = 'noopener noreferrer sponsored';
        aLink.textContent = t().recGoPromo;
        aLink.addEventListener('click', () => {
          trackEvent('click_partner_link', { planId: p.id, metadata: { placement: 'top3', provider: item.plan.provider } });
        });
        actions.appendChild(aLink);
      } else if (linkType === 'b2b') {
        const qBtn = document.createElement('button');
        qBtn.type = 'button';
        qBtn.className = 'btn btn-amber';
        qBtn.style.flex = '1.3';
        qBtn.textContent = t().btnQuote;
        qBtn.addEventListener('click', () => {
          trackEvent('select_use_case', { planId: p.id, metadata: { choice: 'top3_b2b' } });
          openB2bModal(p.name);
        });
        actions.appendChild(qBtn);
      } else if (item.plan.officialUrl || pm.officialPricingUrl) {
        const oLink = document.createElement('a');
        oLink.className = 'btn-official-primary';
        oLink.style.flex = '1.3';
        oLink.style.padding = '7px 10px';
        oLink.style.fontSize = '12px';
        oLink.href = getTrackedGoUrl(p.id, 'top3_official');
        oLink.target = '_blank';
        oLink.rel = 'noopener noreferrer';
        oLink.textContent = t().btnGoOfficialSub;
        oLink.addEventListener('click', () => {
          trackEvent('click_official_link', { planId: p.id, metadata: { placement: 'top3_official', provider: item.plan.provider } });
        });
        actions.appendChild(oLink);
      }

      const cmpBtn = document.createElement('button');
      cmpBtn.type = 'button';
      cmpBtn.className = 'btn ' + (isCmp ? 'btn-primary' : 'btn-outline');
      cmpBtn.style.flex = '0.8';
      cmpBtn.textContent = isCmp ? t().recInCompare : t().recAddCompare;
      cmpBtn.addEventListener('click', () => toggleCompare(p.id));
      actions.appendChild(cmpBtn);

      actWrap.appendChild(actions);
      if (linkType === 'partner') {
        actWrap.appendChild(makeInlineDisclosure());
      }
      card.appendChild(actWrap);
      container.appendChild(card);
    });
  }

  const tipBox = document.getElementById('rec-api-tip');
  tipBox.innerHTML = '';
  const tipText = document.createElement('span');
  if (advisorState.usecases.has('student')) tipText.textContent = t().tips.student;
  else if (advisorState.usecases.has('team') || advisorState.usecases.has('m365')) tipText.textContent = t().tips.team;
  else if (advisorState.budget === 'free' || advisorState.budget === 'low') tipText.textContent = t().tips.low;
  else if (advisorState.usecases.has('coding')) tipText.textContent = t().tips.coding;
  else tipText.textContent = t().tips.default;
  tipBox.appendChild(tipText);

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.className = 'btn btn-outline';
  actionBtn.style.padding = '5px 11px';
  actionBtn.style.fontSize = '12px';
  if (advisorState.usecases.has('team') || advisorState.usecases.has('m365')) {
    actionBtn.textContent = t().tipBtnB2b;
    actionBtn.addEventListener('click', () => openB2bModal('Microsoft 365 Copilot / Enterprise AI'));
  } else {
    actionBtn.textContent = t().tipBtnCalc;
    actionBtn.addEventListener('click', () => switchTab('calc', 'view-calc'));
  }
  tipBox.appendChild(actionBtn);
}

function renderPromoTicker() {
  if (!ACTIVE_PROMOS.length) return;
  const box = document.getElementById('promo-items');
  const dot = document.getElementById('promo-count-dot');
  if (!box) return;
  box.innerHTML = '';
  if (dot) dot.textContent = String(ACTIVE_PROMOS.length);

  ACTIVE_PROMOS.forEach(rawPr => {
    const pr = locPromo(rawPr);
    const item = document.createElement('div');
    item.className = 'promo-item';

    const head = document.createElement('div');
    head.className = 'promo-item-head';
    const tag = document.createElement('span');
    tag.className = 'promo-item-tag';
    tag.textContent = '🔥 ' + pr.tag;
    const exp = document.createElement('span');
    exp.className = 'promo-item-exp';
    exp.textContent = t().promoExpiry(pr.expires);
    head.appendChild(tag);
    head.appendChild(exp);

    const txt = document.createElement('div');
    txt.className = 'promo-item-text';
    txt.textContent = pr.title;

    const actions = document.createElement('div');
    actions.className = 'promo-item-actions';

    const pm = getProviderMeta(rawPr.provider);
    const goHref = rawPr.targetId && PLANS.some(pl => pl.id === rawPr.targetId)
      ? getTrackedGoUrl(rawPr.targetId, 'promo_ticker')
      : (pm.officialPricingUrl || '');
    if (goHref) {
      const goLink = document.createElement('a');
      goLink.className = 'promo-item-link';
      goLink.href = goHref;
      goLink.target = '_blank';
      goLink.rel = 'noopener noreferrer';
      goLink.textContent = t().promoGoOfficial;
      goLink.addEventListener('click', () => {
        trackEvent('click_official_link', { planId: rawPr.targetId || rawPr.provider, metadata: { placement: 'promo_ticker' } });
      });
      actions.appendChild(goLink);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'promo-item-btn';
    btn.textContent = t().promoWatchBtn(pr.provider);
    btn.addEventListener('click', () => {
      trackClick(rawPr.targetId || rawPr.id || rawPr.provider, 'promo_ticker', '');
      openAlertModal(rawPr.provider, pr.title);
    });
    actions.appendChild(btn);

    item.appendChild(head);
    item.appendChild(txt);
    item.appendChild(actions);
    box.appendChild(item);
  });
}

function openAlertModal(provider, targetName) {
  const modal = document.getElementById('alert-modal');
  const form = document.getElementById('alert-form');
  const ok = document.getElementById('alert-success');
  form.style.display = 'block';
  ok.style.display = 'none';

  if (provider) {
    alertProviders.clear();
    alertProviders.add(provider);
    document.querySelectorAll('#alert-providers .alert-chip').forEach(b => {
      b.classList.toggle('active', b.dataset.ap === provider);
    });
  }
  if (targetName) {
    document.getElementById('alert-target').value = targetName;
  }
  modal.classList.add('open');
}

function openB2bModal(preselectPlan) {
  const modal = document.getElementById('b2b-modal');
  const form = document.getElementById('b2b-form');
  const success = document.getElementById('b2b-success');
  form.style.display = 'block';
  success.style.display = 'none';
  if (preselectPlan) {
    document.getElementById('b2b-interest').value = preselectPlan;
    lastB2bRecommendedPlan = preselectPlan;
  }
  modal.classList.add('open');
}

function showLoadErrorBanner() {
  const list = document.getElementById('plans-list');
  if (!list || document.getElementById('data-error-banner')) return;
  const banner = document.createElement('div');
  banner.id = 'data-error-banner';
  banner.className = 'load-error-banner';
  const msg = document.createElement('span');
  msg.textContent = t().dataErr;
  const btn = document.createElement('button');
  btn.id = 'btn-retry-data';
  btn.type = 'button';
  btn.className = 'btn btn-primary';
  btn.style.padding = '6px 12px';
  btn.style.fontSize = '12px';
  btn.textContent = t().retryBtn;
  btn.addEventListener('click', () => {
    banner.remove();
    loadData();
  });
  banner.appendChild(msg);
  banner.appendChild(btn);
  list.parentNode.insertBefore(banner, list);
}

function refreshAll() {
  updateHeroStats();
  renderPromoTicker();
  renderAdvisor();
  renderPlans();
  renderCompareBar();
  updateCalculator(false);
  renderApiChannels();
  renderApiTable();
  renderAiAgents();
}

function bindEvents() {
  ['zh-HK', 'zh-CN', 'en'].forEach(l => {
    const btn = document.getElementById('lang-' + l.toLowerCase());
    if (btn) btn.addEventListener('click', () => setLanguage(l));
  });

  // Hero Dual-Axis CTA: Buy Token / Open API
  const heroTokenBtn = document.getElementById('hero-cta-token');
  if (heroTokenBtn) {
    heroTokenBtn.addEventListener('click', (e) => {
      e.preventDefault();
      trackEvent('select_use_case', { metadata: { entry: 'hero_buy_token' } });
      switchTab('api', 'view-api');
    });
  }

  // Hero 3-Path Intent Router
  const intentSubBtn = document.querySelector('#intent-sub .intent-main-btn');
  if (intentSubBtn) {
    intentSubBtn.addEventListener('click', () => {
      trackEvent('select_use_case', { metadata: { entry: 'hero_personal_subscription' } });
      switchTab('plans', 'advisor-panel');
    });
  }
  const intentApiBtn = document.querySelector('#intent-api .intent-main-btn');
  if (intentApiBtn) {
    intentApiBtn.addEventListener('click', () => {
      trackEvent('select_use_case', { metadata: { entry: 'hero_api_payg' } });
      switchTab('calc', 'view-calc');
    });
  }
  const intentB2bBtn = document.querySelector('#intent-b2b .intent-main-btn');
  if (intentB2bBtn) {
    intentB2bBtn.addEventListener('click', () => {
      trackEvent('select_use_case', { metadata: { entry: 'hero_enterprise_quote' } });
      state.category = 'team';
      document.querySelectorAll('#category-pills .cat-pill').forEach(b => b.classList.toggle('active', b.dataset.cat === 'team'));
      renderPlans();
      openB2bModal('Microsoft 365 Copilot / Azure OpenAI / Vertex AI');
    });
  }

  document.querySelectorAll('#advisor-usecases .usecase-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      const uc = btn.dataset.uc;
      if (advisorState.usecases.has(uc)) {
        if (advisorState.usecases.size > 1) {
          advisorState.usecases.delete(uc);
          btn.classList.remove('active');
        }
      } else {
        advisorState.usecases.add(uc);
        btn.classList.add('active');
      }
      trackEvent('select_use_case', { metadata: { usecases: Array.from(advisorState.usecases).join(',') } });
      renderAdvisor();
    });
  });

  document.querySelectorAll('#advisor-budget .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      advisorState.budget = btn.dataset.budget;
      document.querySelectorAll('#advisor-budget .prov-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      trackEvent('select_use_case', { metadata: { budget: advisorState.budget } });
      renderAdvisor();
    });
  });

  document.querySelectorAll('#advisor-region .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      advisorState.region = btn.dataset.region;
      document.querySelectorAll('#advisor-region .prov-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      trackEvent('select_use_case', { metadata: { region: advisorState.region } });
      renderAdvisor();
    });
  });

  document.getElementById('adv-strict-privacy').addEventListener('change', e => {
    advisorState.strictPrivacy = e.target.checked;
    renderAdvisor();
  });

  document.getElementById('btn-compare-top3').addEventListener('click', () => {
    state.compareIds = advisorState.lastTopIds.slice(0, 3);
    renderPlans();
    renderCompareBar();
    renderAdvisor();
    openCompareModal();
  });

  document.getElementById('btn-reset-advisor').addEventListener('click', () => {
    advisorState.usecases = new Set(['office']);
    advisorState.budget = 'mid';
    advisorState.region = 'hk';
    advisorState.strictPrivacy = false;
    document.querySelectorAll('#advisor-usecases .usecase-pill').forEach(b => b.classList.toggle('active', b.dataset.uc === 'office'));
    document.querySelectorAll('#advisor-budget .prov-pill').forEach(b => b.classList.toggle('active', b.dataset.budget === 'mid'));
    document.querySelectorAll('#advisor-region .prov-pill').forEach(b => b.classList.toggle('active', b.dataset.region === 'hk'));
    document.getElementById('adv-strict-privacy').checked = false;
    renderAdvisor();
  });

  const heroAgentsBtn = document.getElementById('hero-cta-agents');
  if (heroAgentsBtn) {
    heroAgentsBtn.addEventListener('click', (e) => {
      e.preventDefault();
      trackEvent('select_use_case', { metadata: { entry: 'hero_ai_agents' } });
      switchTab('agents', 'view-agents');
    });
  }

  document.querySelectorAll('#agent-cat-pills .cat-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      agentCatFilter = btn.dataset.acat || 'all';
      document.querySelectorAll('#agent-cat-pills .cat-pill').forEach(b => b.classList.toggle('active', b === btn));
      trackEvent('run_comparison', { metadata: { tab: 'agents', cat: agentCatFilter } });
      renderAiAgents();
    });
  });

  document.querySelectorAll('#agent-hk-pills .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      agentHkFilter = btn.dataset.ahk || 'all';
      document.querySelectorAll('#agent-hk-pills .prov-pill').forEach(b => b.classList.toggle('active', b === btn));
      renderAiAgents();
    });
  });

  ['plans', 'calc', 'api', 'agents'].forEach(tab => {
    const el = document.getElementById('tab-' + tab);
    if (el) el.addEventListener('click', () => switchTab(tab));
  });

  document.getElementById('curr-hkd').addEventListener('click', () => {
    const capEl = document.getElementById('in-budget-cap');
    if (state.currency === 'USD' && capEl) {
      capEl.value = String(Math.round((Number(capEl.value) || 20) * FX_HKD));
    }
    state.currency = 'HKD';
    document.getElementById('curr-hkd').classList.add('active');
    document.getElementById('curr-usd').classList.remove('active');
    refreshAll();
    syncUrlFromState();
  });
  document.getElementById('curr-usd').addEventListener('click', () => {
    const capEl = document.getElementById('in-budget-cap');
    if (state.currency === 'HKD' && capEl) {
      capEl.value = String(Math.max(1, Math.round((Number(capEl.value) || 156) / FX_HKD)));
    }
    state.currency = 'USD';
    document.getElementById('curr-usd').classList.add('active');
    document.getElementById('curr-hkd').classList.remove('active');
    refreshAll();
    syncUrlFromState();
  });
  document.getElementById('bill-monthly').addEventListener('click', () => {
    state.billing = 'monthly';
    document.getElementById('bill-monthly').classList.add('active');
    document.getElementById('bill-annual').classList.remove('active');
    refreshAll();
    syncUrlFromState();
  });
  document.getElementById('bill-annual').addEventListener('click', () => {
    state.billing = 'annual';
    document.getElementById('bill-annual').classList.add('active');
    document.getElementById('bill-monthly').classList.remove('active');
    refreshAll();
    syncUrlFromState();
  });

  document.querySelectorAll('#category-pills .cat-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.category = btn.dataset.cat;
      document.querySelectorAll('#category-pills .cat-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderPlans();
      syncUrlFromState();
    });
  });

  document.querySelectorAll('#hk-pills .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.hkFilter = btn.dataset.hk;
      document.querySelectorAll('#hk-pills .prov-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderPlans();
      syncUrlFromState();
    });
  });

  document.querySelectorAll('#provider-pills .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      state.provider = btn.dataset.prov;
      document.querySelectorAll('#provider-pills .prov-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderPlans();
      syncUrlFromState();
    });
  });

  document.getElementById('plan-search').addEventListener('input', e => {
    state.search = e.target.value;
    renderPlans();
    syncUrlFromState();
  });
  document.getElementById('plan-sort').addEventListener('change', e => {
    state.sort = e.target.value;
    trackEvent('run_comparison', { metadata: { sort: state.sort } });
    renderPlans();
    syncUrlFromState();
  });

  document.getElementById('btn-share-compare').addEventListener('click', e => {
    copyCompareLink(e.currentTarget, true);
  });
  document.getElementById('btn-modal-share-compare').addEventListener('click', e => {
    copyCompareLink(e.currentTarget, true);
  });
  document.getElementById('btn-clear-compare').addEventListener('click', () => {
    state.compareIds = [];
    renderPlans();
    renderCompareBar();
    renderAdvisor();
    syncUrlFromState();
  });
  document.getElementById('btn-open-compare').addEventListener('click', openCompareModal);
  document.getElementById('btn-close-modal').addEventListener('click', () => {
    document.getElementById('compare-modal').classList.remove('open');
  });
  document.getElementById('compare-modal').addEventListener('click', e => {
    if (e.target.id === 'compare-modal') document.getElementById('compare-modal').classList.remove('open');
  });

  // Promo Alert modal controls
  document.getElementById('btn-open-alerts').addEventListener('click', () => openAlertModal('', ''));
  document.getElementById('btn-ticker-alert').addEventListener('click', () => openAlertModal('', ''));
  document.getElementById('btn-changelog-alert').addEventListener('click', () => openAlertModal('', ''));
  document.getElementById('btn-close-alert').addEventListener('click', () => {
    document.getElementById('alert-modal').classList.remove('open');
  });
  document.getElementById('alert-modal').addEventListener('click', e => {
    if (e.target.id === 'alert-modal') document.getElementById('alert-modal').classList.remove('open');
  });

  document.querySelectorAll('#alert-providers .alert-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.ap;
      if (val === '全部平台') {
        alertProviders.clear();
        alertProviders.add('全部平台');
        document.querySelectorAll('#alert-providers .alert-chip').forEach(b => b.classList.toggle('active', b.dataset.ap === '全部平台'));
      } else {
        alertProviders.delete('全部平台');
        if (alertProviders.has(val) && alertProviders.size > 1) alertProviders.delete(val);
        else alertProviders.add(val);
        document.querySelectorAll('#alert-providers .alert-chip').forEach(b => b.classList.toggle('active', alertProviders.has(b.dataset.ap)));
      }
    });
  });

  document.querySelectorAll('#alert-types .alert-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.at;
      if (alertTypes.has(val) && alertTypes.size > 1) alertTypes.delete(val);
      else alertTypes.add(val);
      btn.classList.toggle('active', alertTypes.has(val));
    });
  });

  document.getElementById('alert-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    const errEl = document.getElementById('alert-error');
    const submitBtn = form.querySelector('button[type="submit"]');
    const origBtnText = submitBtn ? submitBtn.textContent : '';
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    const email = document.getElementById('alert-email').value.trim();
    const channel = document.getElementById('alert-channel').value;
    const target = document.getElementById('alert-target').value.trim();
    const payload = {
      email,
      channel,
      lang: state.lang,
      providers: Array.from(alertProviders),
      types: Array.from(alertTypes),
      target,
      privacyConsent: true,
      subscribedAt: new Date().toISOString()
    };

    const endpoint = SITE_META.alertFormEndpoint || (getApiBase() + '/api/subscribe');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = t().formSubmitting; }
    let succeeded = false;
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }, 10000);
      let json = null;
      try { json = await res.json(); } catch (_) {}
      if (!res.ok || !json || json.ok !== true) {
        if (errEl) {
          errEl.textContent = t().alertErrServer(json && json.error);
          errEl.style.display = 'block';
        }
      } else {
        succeeded = true;
      }
    } catch (_) {
      if (errEl) {
        errEl.textContent = t().alertErrNet;
        errEl.style.display = 'block';
      }
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origBtnText; }
    }

    if (!succeeded) return;

    trackEvent('subscribe_alert', { metadata: { providers: payload.providers.join(','), channel } });

    if (target) watchedItems.add(target.replace(/ API$/, ''));
    renderPlans();
    renderApiTable();

    form.style.display = 'none';
    const ok = document.getElementById('alert-success');
    ok.style.display = 'block';
    const dispProvs = payload.providers.map(p => t().alertChipProviders[p] || p).join(state.lang === 'en' ? ', ' : '、');
    ok.textContent = t().alertSuccess(email, dispProvs);
  });

  // B2B modal controls
  document.getElementById('btn-open-b2b').addEventListener('click', () => openB2bModal(''));
  document.getElementById('btn-close-b2b').addEventListener('click', () => {
    document.getElementById('b2b-modal').classList.remove('open');
  });
  document.getElementById('b2b-modal').addEventListener('click', e => {
    if (e.target.id === 'b2b-modal') document.getElementById('b2b-modal').classList.remove('open');
  });

  document.getElementById('b2b-form').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target;
    const errEl = document.getElementById('b2b-error');
    const submitBtn = form.querySelector('button[type="submit"]');
    const origBtnText = submitBtn ? submitBtn.textContent : '';
    if (errEl) { errEl.style.display = 'none'; errEl.textContent = ''; }

    const complianceChecked = Array.from(document.querySelectorAll('#b2b-compliance input:checked')).map(el => el.value);
    const interest = document.getElementById('b2b-interest').value.trim();
    const payload = {
      company: document.getElementById('b2b-company').value.trim(),
      contact: document.getElementById('b2b-contact').value.trim(),
      email: document.getElementById('b2b-email').value.trim(),
      seats: document.getElementById('b2b-seats').value,
      interest,
      monthlyUsage: (document.getElementById('b2b-usage') || {}).value || '',
      workflow: (document.getElementById('b2b-workflow') || {}).value || '',
      compliance: complianceChecked.join(', '),
      budgetRange: (document.getElementById('b2b-budget') || {}).value || '',
      contactTime: (document.getElementById('b2b-contact-time') || {}).value || '',
      partnerConsent: Boolean((document.getElementById('b2b-partner-consent') || {}).checked) ? 'true' : 'false',
      privacyConsent: true,
      sourcePage: window.location.pathname || '/',
      recommendedPlan: lastB2bRecommendedPlan || interest,
      utm_source: utmParams.utm_source || '',
      utm_medium: utmParams.utm_medium || '',
      utm_campaign: utmParams.utm_campaign || '',
      utm_content: utmParams.utm_content || '',
      notes: document.getElementById('b2b-notes').value.trim(),
      lang: state.lang
    };

    const endpoint = SITE_META.b2bFormEndpoint || (getApiBase() + '/api/b2b');
    if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = t().formSubmitting; }
    let succeeded = false;
    try {
      const res = await fetchWithTimeout(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify(payload)
      }, 10000);
      let json = null;
      try { json = await res.json(); } catch (_) {}
      if (!res.ok || !json || json.ok !== true) {
        if (errEl) {
          errEl.textContent = t().b2bErrServer(json && json.error);
          errEl.style.display = 'block';
        }
      } else {
        succeeded = true;
      }
    } catch (_) {
      if (errEl) {
        errEl.textContent = t().b2bErrNet;
        errEl.style.display = 'block';
      }
    } finally {
      if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = origBtnText; }
    }

    if (!succeeded) return;

    trackEvent('submit_business_quote', {
      planId: payload.recommendedPlan,
      metadata: { seats: payload.seats, budget: payload.budgetRange, partnerConsent: payload.partnerConsent }
    });

    form.style.display = 'none';
    const ok = document.getElementById('b2b-success');
    ok.style.display = 'block';
    ok.textContent = t().b2bSuccess(payload.company, payload.email);
  });

  // Calculator bindings
  ['in-reqs', 'in-input', 'in-output', 'in-cache'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('input', () => updateCalculator(true));
  });
  const ioRatioEl = document.getElementById('in-io-ratio');
  if (ioRatioEl) {
    ioRatioEl.addEventListener('input', () => {
      const inEl = document.getElementById('in-input');
      const outEl = document.getElementById('in-output');
      const total = Math.max(400, Number(inEl.value) + Number(outEl.value));
      const r = Number(ioRatioEl.value) / 100;
      const newOut = Math.max(100, Math.min(6000, Math.round((total * r) / 100) * 100));
      const newIn = Math.max(200, Math.min(30000, Math.round((total - newOut) / 200) * 200));
      inEl.value = String(newIn);
      outEl.value = String(newOut);
      updateCalculator(true);
    });
  }
  ['extra-image', 'extra-audio', 'extra-tools', 'extra-embed'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => updateCalculator(true));
  });
  const budgetCapEl = document.getElementById('in-budget-cap');
  if (budgetCapEl) budgetCapEl.addEventListener('input', () => updateCalculator(false));

  document.querySelectorAll('#calc-scenario .calc-scenario-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      calcScenario = btn.dataset.sc || 'mid';
      document.querySelectorAll('#calc-scenario .calc-scenario-btn').forEach(b => b.classList.toggle('active', b === btn));
      updateCalculator(true);
    });
  });

  const PRESETS = {
    'preset-light': { reqs: 15, input: 1200, output: 600, cache: 20 },
    'preset-daily': { reqs: 40, input: 3000, output: 1200, cache: 35 },
    'preset-coder': { reqs: 80, input: 10000, output: 2000, cache: 60 },
    'preset-heavy': { reqs: 160, input: 18000, output: 3000, cache: 70 }
  };

  Object.keys(PRESETS).forEach(pid => {
    document.getElementById(pid).addEventListener('click', () => {
      const p = PRESETS[pid];
      document.getElementById('in-reqs').value = p.reqs;
      document.getElementById('in-input').value = p.input;
      document.getElementById('in-output').value = p.output;
      document.getElementById('in-cache').value = p.cache;
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('active'));
      document.getElementById(pid).classList.add('active');
      updateCalculator(true);
    });
  });
}

async function loadData() {
  try {
    const res = await fetchWithTimeout('./data.json', { cache: 'no-cache' }, 8000);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    SITE_META = data.meta || {};
    PROVIDER_META = data.providerMeta || {};
    FX_HKD = SITE_META.fxHkd || 7.80;
    PLANS = data.plans || [];
    API_MODELS = data.apiModels || [];
    API_CHANNELS = data.apiChannels || [];
    AI_AGENTS = data.aiAgents || [];
    ACTIVE_PROMOS = data.activePromos || [];
    PLAN_USECASE_TAGS = {};
    PLANS.forEach(p => { PLAN_USECASE_TAGS[p.id] = p.usecaseTags || ['office']; });
    updateTelegramLinks();
    applyStateFromUrl();
    const badge = document.getElementById('hero-updated');
    if (badge && SITE_META.lastUpdated) {
      badge.textContent = t().heroUpdated(SITE_META.lastUpdated, FX_HKD);
    }
    refreshAll();
    fetchChangelog();
    fetchHkReports();
  } catch (err) {
    applyStateFromUrl();
    showLoadErrorBanner();
  }
}

function init() {
  captureUtmParams();
  bindEvents();
  loadData();
  if (navigator.doNotTrack !== '1') {
    let referrerHost = '';
    try { if (document.referrer) referrerHost = new URL(document.referrer).hostname; } catch (_) {}
    trackEvent('page_view', { metadata: { referrerHost } });
  }
}

init();
