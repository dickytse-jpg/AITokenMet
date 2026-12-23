let FX_HKD = 7.80;
let PLANS = [];
let API_MODELS = [];
let PLAN_USECASE_TAGS = {};
let SITE_META = {};
let ACTIVE_PROMOS = [];
let HK_REPORTS = {};
let CHANGELOG_ITEMS = [];
const DEFAULT_API_BASE = 'https://aitokenmet-api.tokenhero-api.workers.dev';
const watchedItems = new Set();
const alertProviders = new Set(["全部平台"]);
const alertTypes = new Set(["月費限時減價 / 首月優惠", "API Token 降價 / 免費額度"]);

function getApiBase() {
  if (SITE_META && SITE_META.alertFormEndpoint) {
    try {
      const u = new URL(SITE_META.alertFormEndpoint);
      return u.origin;
    } catch (_) {}
  }
  return DEFAULT_API_BASE;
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

function getTrackedGoUrl(planId, placement) {
  return getApiBase() + '/go/' + encodeURIComponent(planId) + '?pos=' + encodeURIComponent(placement || 'card');
}

function syncUrlFromState() {
  try {
    const params = new URLSearchParams();
    if (state.tab && state.tab !== 'plans') params.set('tab', state.tab);
    if (state.currency !== 'HKD') params.set('curr', state.currency);
    if (state.billing !== 'monthly') params.set('bill', state.billing);
    if (state.category !== 'all') params.set('cat', state.category);
    if (state.hkFilter !== 'all') params.set('hk', state.hkFilter);
    if (state.provider !== 'all') params.set('prov', state.provider);
    if (state.sort !== 'featured') params.set('sort', state.sort);
    if (state.search.trim()) params.set('q', state.search.trim());
    if (state.compareIds.length > 0) params.set('compare', state.compareIds.join(','));
    const qs = params.toString();
    const newUrl = window.location.pathname + (qs ? '?' + qs : '') + window.location.hash;
    window.history.replaceState(null, '', newUrl);
  } catch (_) {}
}

function applyStateFromUrl() {
  try {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get('tab');
    if (tab && ['plans', 'calc', 'api'].includes(tab)) state.tab = tab;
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
    ['plans', 'calc', 'api'].forEach(t => {
      document.getElementById('tab-' + t).classList.toggle('active', t === state.tab);
      document.getElementById('view-' + t).classList.toggle('active', t === state.tab);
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
  } catch (_) {}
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
    btnEl.textContent = '✓ 已複製分享連結！';
    setTimeout(() => { btnEl.textContent = orig; }, 2200);
  }
}

async function fetchHkReports() {
  try {
    const res = await fetch(getApiBase() + '/api/hk-reports', { cache: 'no-cache' });
    if (!res.ok) return;
    const json = await res.json();
    if (json && json.ok && json.reports) {
      HK_REPORTS = json.reports;
      renderPlans();
    }
  } catch (_) {}
}

async function submitHkVote(planId, voteType, feedbackEl) {
  if (feedbackEl) feedbackEl.textContent = '提交中...';
  try {
    const res = await fetch(getApiBase() + '/api/hk-reports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify({ planId, voteType })
    });
    const json = await res.json();
    if (json && json.ok && json.counts) {
      HK_REPORTS[planId] = json.counts;
      setLocalVote(planId, voteType);
      renderPlans();
      const updatedFeedback = document.querySelector('[data-hk-fb="' + planId + '"]');
      if (updatedFeedback) {
        updatedFeedback.textContent = json.alreadyVoted ? '今日已回報過此項目' : '✓ 感謝香港實測回報！';
      }
    } else if (feedbackEl) {
      feedbackEl.textContent = (json && json.error) || '暫時未能提交，請稍後再試';
    }
  } catch (_) {
    if (feedbackEl) feedbackEl.textContent = '網絡連線異常，請稍後再試';
  }
}

function renderChangelog() {
  const box = document.getElementById('changelog-list');
  if (!box) return;
  box.innerHTML = '';
  if (!CHANGELOG_ITEMS.length) {
    const empty = document.createElement('div');
    empty.className = 'changelog-empty';
    empty.textContent = '暫時未有新的變動紀錄。';
    box.appendChild(empty);
    return;
  }
  CHANGELOG_ITEMS.slice(0, 8).forEach(item => {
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
      exp.textContent = '截止：' + item.expires;
      card.appendChild(exp);
    }
    box.appendChild(card);
  });
}

async function fetchChangelog() {
  try {
    const res = await fetch(getApiBase() + '/api/changelog', { cache: 'no-cache' });
    if (!res.ok) return;
    const json = await res.json();
    if (json && json.ok && Array.isArray(json.items)) {
      CHANGELOG_ITEMS = json.items;
      renderChangelog();
    }
  } catch (_) {}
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
  if (plan.provider === 'OpenAI') {
    return { available: false, label: '香港無法直連', note: '官方不支援香港地區（VPN 及非支援地區付款有封號風險）' };
  }
  if (plan.provider === 'Anthropic') {
    return { available: false, label: '香港無法直連', note: '官方不支援香港（2026年10月起嚴打 VPN 封號，且限制香港控股企業）' };
  }
  if (plan.provider === 'Google') {
    return { available: true, label: '香港免 VPN 可用', note: '2026年3月起官方全面支援香港網頁版、App 及港幣訂閱' };
  }
  if (plan.provider === 'Microsoft') {
    return { available: true, label: '香港官方商用支援', note: '香港企業全面支援直連，數據受企業合約保障' };
  }
  if (plan.provider === 'DeepSeek' || plan.provider === '豆包') {
    return { available: true, label: '香港免 VPN 可用', note: '香港可直接免 VPN 使用（注意：雲端數據存於內地，勿輸入敏感機密）' };
  }
  if (plan.provider === 'Qwen') {
    return { available: true, label: '香港免 VPN 可用', note: '支援香港免 VPN 直連及阿里雲香港/新加坡節點' };
  }
  if (plan.provider === 'Kimi' || plan.provider === 'WorkBuddy') {
    return { available: true, label: '香港免 VPN 可用', note: '國際版支援香港直接連線及美元訂閱' };
  }
  return { available: true, label: '香港免 VPN 可用', note: '香港可直接連線及訂閱使用' };
}

const state = {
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

const USECASE_LABELS = {
  office: '日常文書／翻譯',
  student: '學生溫書／寫論文',
  coding: '寫程式／AI Coding',
  research: '搜尋／讀長文件',
  m365: 'Office 辦公整合',
  creative: '多模態生圖／文案',
  team: '團隊／公司合規'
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
  document.getElementById('stat-cheapest').textContent = fmtMoney(4.99) + ' / 月';
  document.getElementById('stat-standard').textContent = fmtMoney(20) + ' / 月';
}

function renderPlans() {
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
      const hay = (p.name + ' ' + p.provider + ' ' + p.models + ' ' + p.extras + ' ' + p.perk + ' ' + p.bestFor + ' ' + hk.label).toLowerCase();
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

  document.getElementById('results-count').textContent = '顯示 ' + filtered.length + ' 個 AI 訂閱方案';

  if (filtered.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'card';
    empty.style.textAlign = 'center';
    empty.style.padding = '40px';
    empty.textContent = '找不到符合條件的方案，請嘗試放寬篩選條件或清除搜尋關鍵字。';
    list.appendChild(empty);
    return;
  }

  filtered.forEach(plan => {
    const isCompare = state.compareIds.includes(plan.id);
    const isExpanded = state.expandedIds.has(plan.id);
    const effUSD = getEffectiveUSD(plan);
    const hk = getPlanHkStatus(plan);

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

    const badge = document.createElement('span');
    badge.className = 'badge badge-' + plan.badgeType;
    badge.textContent = plan.badge;
    rLeft.appendChild(badge);

    const perk = document.createElement('span');
    perk.className = 'ribbon-perk';
    perk.textContent = plan.perk;
    if (!hk.available) perk.style.color = '#991B1B';
    rLeft.appendChild(perk);

    const matchedPromo = ACTIVE_PROMOS.find(pr => pr.targetId === plan.id);
    if (matchedPromo) {
      const pTag = document.createElement('span');
      pTag.className = 'badge badge-hot';
      pTag.textContent = '🔥 ' + matchedPromo.tag;
      rLeft.appendChild(pTag);
    }
    ribbon.appendChild(rLeft);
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
    rating.appendChild(document.createTextNode('綜合評分'));
    idCol.appendChild(rating);

    const bestFor = document.createElement('div');
    bestFor.className = 'plan-bestfor';
    bestFor.textContent = '適合：' + plan.bestFor;
    idCol.appendChild(bestFor);
    body.appendChild(idCol);

    // Col 2: Metrics
    const metrics = document.createElement('div');
    metrics.className = 'plan-metrics';
    [
      { label: '主力模型', val: plan.models },
      { label: '使用額度 / 上限', val: plan.limits },
      { label: '額外著數 / 配套', val: plan.extras }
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
    pUnit.textContent = plan.categories.includes('team') ? ' /人/月' : ' /月';
    pMain.appendChild(pUnit);
    priceBlock.appendChild(pMain);

    const pNote = document.createElement('div');
    pNote.className = 'price-note';
    if (state.billing === 'annual' && plan.annualUSD !== null) {
      const savePct = Math.round((1 - plan.annualUSD / plan.monthlyUSD) * 100);
      pNote.textContent = '年繳折實價（慳約 ' + savePct + '%）';
    } else if (plan.annualUSD !== null) {
      pNote.textContent = '轉年繳低至 ' + fmtMoney(plan.annualUSD) + '/月';
    } else {
      pNote.textContent = '僅提供月繳（無年繳折扣）';
      pNote.style.color = '#64748B';
    }
    priceBlock.appendChild(pNote);
    ctaCol.appendChild(priceBlock);

    const ctaGroup = document.createElement('div');
    ctaGroup.className = 'cta-group';

    if (plan.affiliateUrl && plan.affiliateUrl.trim()) {
      const affLink = document.createElement('a');
      affLink.className = 'btn-affiliate';
      affLink.href = getTrackedGoUrl(plan.id, 'card');
      affLink.target = '_blank';
      affLink.rel = 'noopener noreferrer sponsored';
      affLink.textContent = plan.promoCta || '前往申請 / 領取優惠 →';
      ctaGroup.appendChild(affLink);
    } else if (plan.categories.includes('team')) {
      const quoteBtn = document.createElement('button');
      quoteBtn.type = 'button';
      quoteBtn.className = 'btn btn-amber';
      quoteBtn.textContent = '索取企業報價 →';
      quoteBtn.addEventListener('click', () => {
        trackClick(plan.id, 'b2b_card', '');
        openB2bModal(plan.name);
      });
      ctaGroup.appendChild(quoteBtn);
    }

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'btn btn-primary';
    if (!hk.available) detailBtn.style.background = '#DC2626';
    detailBtn.textContent = isExpanded ? '收起優缺點評測 ▲' : '查看優缺點詳情 ▼';
    detailBtn.addEventListener('click', () => {
      if (state.expandedIds.has(plan.id)) state.expandedIds.delete(plan.id);
      else state.expandedIds.add(plan.id);
      renderPlans();
    });
    ctaGroup.appendChild(detailBtn);

    const cmpBtn = document.createElement('button');
    cmpBtn.type = 'button';
    cmpBtn.className = 'btn btn-outline' + (isCompare ? ' active' : '');
    cmpBtn.textContent = isCompare ? '✓ 已加入比較' : '+ 加入並列比較';
    cmpBtn.addEventListener('click', () => toggleCompare(plan.id));
    ctaGroup.appendChild(cmpBtn);

    const watchBtn = document.createElement('button');
    watchBtn.type = 'button';
    const isWatching = watchedItems.has(plan.name);
    watchBtn.className = 'btn-watch' + (isWatching ? ' watching' : '');
    watchBtn.textContent = isWatching ? '✓ 已訂閱優惠通知' : '🔔 有優惠通知我';
    watchBtn.addEventListener('click', () => openAlertModal(plan.provider, plan.name));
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
    proH.textContent = '主要優點';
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
    conH.textContent = '留意事項 / 限制';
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
    const voteBar = document.createElement('div');
    voteBar.className = 'hk-vote-bar';
    const voteLabel = document.createElement('span');
    voteLabel.className = 'hk-vote-label';
    voteLabel.textContent = '香港實測回報：';
    voteBar.appendChild(voteLabel);

    const planCounts = HK_REPORTS[plan.id] || { direct_ok: 0, vpn_needed: 0, hk_card_ok: 0 };
    const localVotes = getLocalVotes();
    const feedback = document.createElement('span');
    feedback.className = 'hk-vote-feedback';
    feedback.dataset.hkFb = plan.id;

    [
      { key: 'direct_ok', label: '🟢 免 VPN 正常', cls: '' },
      { key: 'vpn_needed', label: '🔴 需 VPN / 受阻', cls: ' danger' },
      { key: 'hk_card_ok', label: '💳 香港卡可扣款', cls: '' }
    ].forEach(opt => {
      const vBtn = document.createElement('button');
      vBtn.type = 'button';
      const hasVoted = Boolean(localVotes[plan.id + ':' + opt.key]);
      vBtn.className = 'hk-vote-btn' + opt.cls + (hasVoted ? ' voted' : '');
      vBtn.textContent = opt.label + ' (' + (planCounts[opt.key] || 0) + ')';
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
  label.textContent = '已選比較 (' + state.compareIds.length + '/3)：';
  chips.appendChild(label);

  state.compareIds.forEach(id => {
    const plan = PLANS.find(p => p.id === id);
    if (!plan) return;
    const hk = getPlanHkStatus(plan);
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
  const body = document.getElementById('compare-modal-body');
  body.innerHTML = '';

  const selected = state.compareIds.map(id => PLANS.find(p => p.id === id)).filter(Boolean);
  const tbl = document.createElement('table');

  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  const th0 = document.createElement('th');
  th0.textContent = '比較項目';
  hr.appendChild(th0);
  selected.forEach(p => {
    const hk = getPlanHkStatus(p);
    const th = document.createElement('th');
    th.textContent = p.name;
    th.style.fontSize = '14px';
    th.style.color = hk.available ? '#0B2545' : '#DC2626';
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  tbl.appendChild(thead);

  const tbody = document.createElement('tbody');
  const rows = [
    { label: '香港可用性', fn: p => { const hk = getPlanHkStatus(p); return hk.available ? '✓ ' + hk.label : '✕ ' + hk.label; }, isHk: true },
    { label: '供應商', fn: p => p.provider },
    { label: '折實月費', fn: p => fmtMoney(getEffectiveUSD(p)) + '/月' },
    { label: '年繳方案', fn: p => p.annualUSD !== null ? fmtMoney(p.annualUSD) + '/月' : '不設年繳折扣' },
    { label: '編輯標籤', fn: p => p.badge },
    { label: '綜合評分', fn: p => '★ ' + p.rating.toFixed(1) + ' / 5.0' },
    { label: '主力模型', fn: p => p.models },
    { label: '使用額度與限制', fn: p => p.limits },
    { label: '附贈著數 / API Credits', fn: p => p.extras },
    { label: '最適合人群', fn: p => p.bestFor }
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

function updateCalculator() {
  if (!API_MODELS.length) return;
  const reqsPerDay = Number(document.getElementById('in-reqs').value);
  const inTok = Number(document.getElementById('in-input').value);
  const outTok = Number(document.getElementById('in-output').value);
  const cachePct = Number(document.getElementById('in-cache').value) / 100;

  document.getElementById('val-reqs').textContent = reqsPerDay + ' 次 / 日';
  document.getElementById('val-input').textContent = inTok.toLocaleString() + ' tokens';
  document.getElementById('val-output').textContent = outTok.toLocaleString() + ' tokens';
  document.getElementById('val-cache').textContent = Math.round(cachePct * 100) + '%';

  document.getElementById('hint-input').textContent = '約 ' + Math.round(inTok * 0.65).toLocaleString() + ' 中文字 / ' + Math.round(inTok * 0.75).toLocaleString() + ' 英文字';
  document.getElementById('hint-output').textContent = '約 ' + Math.round(outTok * 0.65).toLocaleString() + ' 中文字 / ' + Math.round(outTok * 0.75).toLocaleString() + ' 英文字';

  const monthlyReqs = reqsPerDay * 30;
  const totalInM = (monthlyReqs * inTok) / 1e6;
  const totalOutM = (monthlyReqs * outTok) / 1e6;

  document.getElementById('sum-input').textContent = totalInM.toFixed(2) + 'M';
  document.getElementById('sum-output').textContent = totalOutM.toFixed(2) + 'M';
  document.getElementById('sum-sub-ref').textContent = fmtMoney(20);

  const results = API_MODELS.map(m => {
    const uncachedInCost = totalInM * (1 - cachePct) * m.input;
    const cachedInCost = totalInM * cachePct * m.cached;
    const outCost = totalOutM * m.output;
    const totalUSD = uncachedInCost + cachedInCost + outCost;
    return { ...m, totalUSD };
  }).sort((a, b) => a.totalUSD - b.totalUSD);

  const midModel = results.find(r => r.model.includes('Sonnet 5.6')) || results[Math.min(4, results.length - 1)];
  const flagshipModel = results.find(r => r.model.includes('GPT-6.3 Astra')) || results[results.length - 1];
  const cheapestModel = results[0];

  const vTitle = document.getElementById('calc-verdict-title');
  const vSub = document.getElementById('calc-verdict-sub');

  if (midModel.totalUSD < 15) {
    const save = 20 - midModel.totalUSD;
    vTitle.textContent = '用 API 按量付費更抵！每月可慳約 ' + fmtMoney(save, 1);
    vSub.textContent = '按你目前用量，主力模型 API 每月僅需約 ' + fmtMoney(midModel.totalUSD, 2) + '，低於主流 US$20 月費；香港免 VPN 直連的 ' + cheapestModel.model + ' 更低至 ' + fmtMoney(cheapestModel.totalUSD, 2) + '/月。';
  } else if (midModel.totalUSD <= 80) {
    vTitle.textContent = '直接買 US$20 主流月費最划算！';
    vSub.textContent = '你的用量若全用主力模型 API 每月需約 ' + fmtMoney(midModel.totalUSD, 1) + '（旗艦模型高達 ' + fmtMoney(flagshipModel.totalUSD, 1) + '），香港用戶直接訂閱免 VPN 的 Google AI Pro / Perplexity Pro (' + fmtMoney(20) + '/月) 更慳錢省心。';
  } else {
    vTitle.textContent = '屬於重度用戶！建議 US$100 重度月費或混搭 DeepSeek / Qwen API';
    vSub.textContent = '按量調用主力 API 每月已達 ' + fmtMoney(midModel.totalUSD, 0) + '，香港用戶可考慮 Google AI Ultra (5x) 或將高量任務分流至香港免 VPN 的 ' + cheapestModel.model + ' (' + fmtMoney(cheapestModel.totalUSD, 1) + '/月)。';
  }

  const maxCost = Math.max(25, results[results.length - 1].totalUSD);
  const bars = document.getElementById('calc-bars');
  bars.innerHTML = '';

  results.forEach(r => {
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
    fill.style.width = Math.max(3, Math.min(100, (r.totalUSD / maxCost) * 100)) + '%';
    fill.style.background = !r.hkAvailable ? '#DC2626' : '#00A878';
    track.appendChild(fill);

    const cost = document.createElement('div');
    cost.className = 'calc-cost';
    cost.textContent = fmtMoney(r.totalUSD, 2) + '/月';

    row.appendChild(nameBox);
    row.appendChild(track);
    row.appendChild(cost);
    bars.appendChild(row);
  });
}

function renderApiTable() {
  const tbody = document.getElementById('api-table-body');
  tbody.innerHTML = '';
  API_MODELS.forEach(m => {
    const tr = document.createElement('tr');
    if (!m.hkAvailable) tr.className = 'api-row-blocked';

    const cells = [m.provider, m.model, m.hkNote, m.tier, fmtMoney(m.input, 2), fmtMoney(m.output, 2), fmtMoney(m.cached, 4), m.note];
    cells.forEach((c, idx) => {
      const td = document.createElement('td');
      if (idx === 1) td.style.fontWeight = '700';
      if (idx === 2) {
        const b = document.createElement('span');
        b.className = 'badge ' + (m.hkAvailable ? 'badge-hk-ok' : 'badge-danger');
        b.textContent = m.hkAvailable ? '✓ ' + c : '✕ ' + c;
        td.appendChild(b);
      } else {
        if (idx >= 4 && idx <= 6) td.className = 'num';
        td.textContent = c;
      }
      tr.appendChild(td);
    });
    const tdAlert = document.createElement('td');
    const aBtn = document.createElement('button');
    aBtn.type = 'button';
    const wApi = watchedItems.has(m.model);
    aBtn.className = 'btn-watch' + (wApi ? ' watching' : '');
    aBtn.textContent = wApi ? '✓ 已追蹤' : '🔔 降價通知';
    aBtn.addEventListener('click', () => openAlertModal(m.provider, m.model + ' API'));
    tdAlert.appendChild(aBtn);
    tr.appendChild(tdAlert);

    tbody.appendChild(tr);
  });
}

function buildReason(plan, matchedUcs, hk) {
  const ucText = matchedUcs.length > 0
    ? '切合「' + matchedUcs.map(u => USECASE_LABELS[u]).join('、') + '」需求。'
    : '綜合表現均衡。';
  const extra = plan.perk ? plan.perk + '。' : '';
  const hkTail = !hk.available ? '（注意：香港需海外帳戶／VPN，有封號風險）' : '';
  return ucText + extra + hkTail;
}

function renderAdvisor() {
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
  const ucNames = ucs.length ? ucs.map(u => USECASE_LABELS[u]).join(' + ') : '一般用途';
  titleEl.textContent = '根據你的條件（' + ucNames + '），為你推薦以下方案：';

  const compareTopBtn = document.getElementById('btn-compare-top3');
  compareTopBtn.style.display = top3.length >= 2 ? 'inline-block' : 'none';

  if (top3.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'rec-card';
    empty.style.gridColumn = '1 / -1';
    empty.textContent = '目前條件組合較嚴格（例如「免費」同時「排除內地數據」），建議將預算放寬至「平價 (<HK$90)」以查看 Google AI Plus (HK$39/月) 或 WorkBuddy Pro。';
    container.appendChild(empty);
  } else {
    const ranks = ['🥇 最佳首選', '🥈 進階 / 性價比之選', '🥉 備選方案'];
    top3.forEach((item, idx) => {
      const p = item.plan;
      const hk = item.hk;
      const isCmp = state.compareIds.includes(p.id);

      const card = document.createElement('div');
      card.className = 'rec-card' + (idx === 0 ? ' rank-1' : '') + (!hk.available ? ' hk-blocked' : '');

      const topPart = document.createElement('div');
      const rankRow = document.createElement('div');
      rankRow.className = 'rec-rank-row';
      const rBadge = document.createElement('span');
      rBadge.className = 'rec-rank-badge';
      rBadge.textContent = ranks[idx] || '推薦';
      rankRow.appendChild(rBadge);

      const hBadge = document.createElement('span');
      hBadge.className = 'badge ' + (hk.available ? 'badge-hk-ok' : 'badge-danger');
      hBadge.textContent = hk.available ? '✓ ' + hk.label : '✕ ' + hk.label;
      rankRow.appendChild(hBadge);
      topPart.appendChild(rankRow);

      const name = document.createElement('div');
      name.className = 'rec-name';
      name.textContent = p.name;
      topPart.appendChild(name);

      const price = document.createElement('div');
      price.className = 'rec-price';
      price.textContent = fmtMoney(getEffectiveUSD(p)) + (p.categories.includes('team') ? ' /人/月' : ' /月');
      topPart.appendChild(price);

      const reason = document.createElement('p');
      reason.className = 'rec-reason';
      reason.textContent = buildReason(p, item.matchedUcs, hk);
      topPart.appendChild(reason);
      card.appendChild(topPart);

      const actions = document.createElement('div');
      actions.className = 'rec-actions';

      const cmpBtn = document.createElement('button');
      cmpBtn.type = 'button';
      cmpBtn.className = 'btn ' + (isCmp ? 'btn-primary' : 'btn-outline');
      cmpBtn.textContent = isCmp ? '✓ 已在比較列' : '+ 加入比較';
      cmpBtn.addEventListener('click', () => toggleCompare(p.id));
      actions.appendChild(cmpBtn);

      if (p.affiliateUrl && p.affiliateUrl.trim()) {
        const aLink = document.createElement('a');
        aLink.className = 'btn-affiliate';
        aLink.style.flex = '1';
        aLink.style.padding = '7px 10px';
        aLink.style.fontSize = '12px';
        aLink.href = getTrackedGoUrl(p.id, 'top3');
        aLink.target = '_blank';
        aLink.rel = 'noopener noreferrer sponsored';
        aLink.textContent = '前往優惠 →';
        actions.appendChild(aLink);
      } else {
        const filterBtn = document.createElement('button');
        filterBtn.type = 'button';
        filterBtn.className = 'btn btn-outline';
        filterBtn.textContent = '睇 ' + p.provider + ' 全線';
        filterBtn.addEventListener('click', () => {
          state.provider = p.provider;
          state.category = 'all';
          document.querySelectorAll('#category-pills .cat-pill').forEach(b => b.classList.toggle('active', b.dataset.cat === 'all'));
          document.querySelectorAll('#provider-pills .prov-pill').forEach(b => b.classList.toggle('active', b.dataset.prov === p.provider));
          renderPlans();
        });
        actions.appendChild(filterBtn);
      }

      card.appendChild(actions);
      container.appendChild(card);
    });
  }

  const tipBox = document.getElementById('rec-api-tip');
  tipBox.innerHTML = '';
  const tipText = document.createElement('span');
  if (advisorState.usecases.has('student')) {
    tipText.textContent = '🎓 學生慳錢貼士：用學校電郵 (.edu.hk) 認證可享 Perplexity Education Pro 半價（US$10/月，包 Learn Mode 及論文引用）；零預算則可免費配搭 DeepSeek + Qwen 網頁版！';
  } else if (advisorState.usecases.has('team') || advisorState.usecases.has('m365')) {
    tipText.textContent = '🏢 企業採購貼士：5 人以上香港公司購買 Microsoft 365 Copilot 或雲端 AI 授權，可免費預約香港合作夥伴提供合規報價及試用。';
  } else if (advisorState.budget === 'free' || advisorState.budget === 'low') {
    tipText.textContent = '💡 慳錢貼士：如果你每日發問少於 20 次，用香港免 VPN 的 Qwen3.8-Flash / DeepSeek V4 Flash API 按量計費，每月可能只需幾蚊港幣！';
  } else if (advisorState.usecases.has('coding')) {
    tipText.textContent = '💡 開發者貼士：寫 Code 消耗大量 Input Tokens，建議善用「月費 vs API 計算機」測試 Prompt Caching（可慳 80%–98% 輸入費用）。';
  } else {
    tipText.textContent = '💡 唔確定買月費定用 API 按量更抵？即刻試用「月費 vs API 計算機」，30 秒幫你計出每月實際 Token 開支。';
  }
  tipBox.appendChild(tipText);

  const actionBtn = document.createElement('button');
  actionBtn.type = 'button';
  actionBtn.className = 'btn btn-outline';
  actionBtn.style.padding = '5px 11px';
  actionBtn.style.fontSize = '12px';
  if (advisorState.usecases.has('team') || advisorState.usecases.has('m365')) {
    actionBtn.textContent = '免費索取企業報價 →';
    actionBtn.addEventListener('click', () => openB2bModal('企業 AI / M365 Copilot 採購評估'));
  } else {
    actionBtn.textContent = '打開 API 計算機 →';
    actionBtn.addEventListener('click', () => document.getElementById('tab-calc').click());
  }
  tipBox.appendChild(actionBtn);
}

function renderPromoTicker() {
  const box = document.getElementById('promo-items');
  const dot = document.getElementById('promo-count-dot');
  if (!box) return;
  box.innerHTML = '';
  if (dot) dot.textContent = String(ACTIVE_PROMOS.length);

  ACTIVE_PROMOS.forEach(pr => {
    const item = document.createElement('div');
    item.className = 'promo-item';

    const head = document.createElement('div');
    head.className = 'promo-item-head';
    const tag = document.createElement('span');
    tag.className = 'promo-item-tag';
    tag.textContent = '🔥 ' + pr.tag;
    const exp = document.createElement('span');
    exp.className = 'promo-item-exp';
    exp.textContent = '期限：' + pr.expires;
    head.appendChild(tag);
    head.appendChild(exp);

    const txt = document.createElement('div');
    txt.className = 'promo-item-text';
    txt.textContent = pr.title;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'promo-item-btn';
    btn.textContent = '🔔 追蹤 ' + pr.provider + ' 後續減價通知 →';
    btn.addEventListener('click', () => {
      trackClick(pr.targetId || pr.id || pr.provider, 'promo_ticker', '');
      openAlertModal(pr.provider, pr.title);
    });

    item.appendChild(head);
    item.appendChild(txt);
    item.appendChild(btn);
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

// B2B Lead Modal
function openB2bModal(preselectPlan) {
  const modal = document.getElementById('b2b-modal');
  const form = document.getElementById('b2b-form');
  const success = document.getElementById('b2b-success');
  form.style.display = 'block';
  success.style.display = 'none';
  if (preselectPlan) {
    document.getElementById('b2b-interest').value = preselectPlan;
  }
  modal.classList.add('open');
}

function refreshAll() {
  updateHeroStats();
  renderPromoTicker();
  renderAdvisor();
  renderPlans();
  renderCompareBar();
  updateCalculator();
  renderApiTable();
}

function bindEvents() {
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
      renderAdvisor();
    });
  });

  document.querySelectorAll('#advisor-budget .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      advisorState.budget = btn.dataset.budget;
      document.querySelectorAll('#advisor-budget .prov-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderAdvisor();
    });
  });

  document.querySelectorAll('#advisor-region .prov-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      advisorState.region = btn.dataset.region;
      document.querySelectorAll('#advisor-region .prov-pill').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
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

  ['plans', 'calc', 'api'].forEach(tab => {
    document.getElementById('tab-' + tab).addEventListener('click', () => {
      state.tab = tab;
      ['plans', 'calc', 'api'].forEach(t => {
        document.getElementById('tab-' + t).classList.toggle('active', t === tab);
        document.getElementById('view-' + t).classList.toggle('active', t === tab);
      });
      syncUrlFromState();
    });
  });

  document.getElementById('curr-hkd').addEventListener('click', () => {
    state.currency = 'HKD';
    document.getElementById('curr-hkd').classList.add('active');
    document.getElementById('curr-usd').classList.remove('active');
    refreshAll();
    syncUrlFromState();
  });
  document.getElementById('curr-usd').addEventListener('click', () => {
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
    const email = document.getElementById('alert-email').value.trim();
    const channel = document.getElementById('alert-channel').value;
    const target = document.getElementById('alert-target').value.trim();
    const payload = {
      email,
      channel,
      providers: Array.from(alertProviders),
      types: Array.from(alertTypes),
      target,
      subscribedAt: new Date().toISOString()
    };

    if (SITE_META.alertFormEndpoint) {
      try {
        await fetch(SITE_META.alertFormEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
      } catch (_) {}
    }

    if (target) watchedItems.add(target.replace(/ API$/, ''));
    renderPlans();
    renderApiTable();

    document.getElementById('alert-form').style.display = 'none';
    const ok = document.getElementById('alert-success');
    ok.style.display = 'block';
    ok.textContent = '✓ 已成功為 ' + email + ' 開啟優惠通知！追蹤範圍：' + payload.providers.join('、') + '。一旦偵測到限時減價、API 降價或新優惠碼，我們會馬上通知你。';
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
    const payload = {
      company: document.getElementById('b2b-company').value.trim(),
      contact: document.getElementById('b2b-contact').value.trim(),
      email: document.getElementById('b2b-email').value.trim(),
      seats: document.getElementById('b2b-seats').value,
      interest: document.getElementById('b2b-interest').value.trim(),
      notes: document.getElementById('b2b-notes').value.trim()
    };

    if (SITE_META.b2bFormEndpoint) {
      try {
        await fetch(SITE_META.b2bFormEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify(payload)
        });
      } catch (_) {}
    }

    form.style.display = 'none';
    const ok = document.getElementById('b2b-success');
    ok.style.display = 'block';
    ok.textContent = '✓ 已收到「' + payload.company + '」的企業 AI 採購查詢！我們將於 1 個工作天內電郵至 ' + payload.email + ' 提供香港合規報價建議。';
  });

  ['in-reqs', 'in-input', 'in-output', 'in-cache'].forEach(id => {
    document.getElementById(id).addEventListener('input', updateCalculator);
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
      updateCalculator();
    });
  });
}

async function init() {
  bindEvents();
  try {
    const res = await fetch('./data.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    SITE_META = data.meta || {};
    FX_HKD = SITE_META.fxHkd || 7.80;
    PLANS = data.plans || [];
    API_MODELS = data.apiModels || [];
    ACTIVE_PROMOS = data.activePromos || [];
    PLAN_USECASE_TAGS = {};
    PLANS.forEach(p => { PLAN_USECASE_TAGS[p.id] = p.usecaseTags || ['office']; });
    const badge = document.getElementById('hero-updated');
    if (badge && SITE_META.lastUpdated) {
      badge.textContent = '最後核實日期：' + SITE_META.lastUpdated + ' · 匯率 1 USD ≈ HK$' + FX_HKD.toFixed(2);
    }
    updateTelegramLinks();
    applyStateFromUrl();
    refreshAll();
    fetchChangelog();
    fetchHkReports();
  } catch (err) {
    document.getElementById('plans-list').textContent = '無法載入 data.json（如在本地預覽，請用靜態伺服器開啟或部署至 Cloudflare Pages / Vercel）。';
  }
}

init();
