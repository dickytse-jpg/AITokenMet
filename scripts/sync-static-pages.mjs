import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const API_BASE = 'https://api.aitokenmet.com';
const checkOnly = process.argv.includes('--check');

const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data.json'), 'utf8'));
const FX = Number(data.meta?.fxHkd) || 7.8;
const VERIFIED = String(data.meta?.lastUpdated || '2026-12-24');

function esc(s) {
  return String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function fmtHkd(usd, dec = 0) {
  if (usd === null || usd === undefined) return '—';
  return 'HK$' + (Number(usd) * FX).toFixed(dec);
}

function getHkStatus(provider) {
  const s = data.providerMeta?.[provider]?.hkStatus;
  if (s) return { ok: Boolean(s.available), label: String(s.label || '') };
  if (provider === 'OpenAI' || provider === 'Anthropic') return { ok: false, label: '香港無法直連' };
  if (provider === 'Microsoft') return { ok: true, label: '香港官方商用支援' };
  return { ok: true, label: '香港免 VPN 可用' };
}

function buildPlanRows(plans) {
  return plans.map((p) => {
    const hk = getHkStatus(p.provider);
    const pm = data.providerMeta?.[p.provider] || {};
    const isTeam = (p.categories || []).includes('team');
    const isPartner = Boolean(p.affiliateUrl && p.affiliateUrl.trim());
    const actionHref = isTeam
      ? `./index.html?openB2b=1&b2bPlan=${encodeURIComponent(p.name)}`
      : `${API_BASE}/go/${encodeURIComponent(p.id)}?pos=subpage_table`;
    const actionHtml = isTeam
      ? `<a class="btn btn-amber" style="display:inline-block;padding:5px 10px;font-size:12px;text-decoration:none;" href="${actionHref}" data-track-event="select_use_case" data-track-plan="${esc(p.id)}">企業報價 →</a>`
      : `<a class="${isPartner ? 'btn-affiliate' : 'btn-official'}" style="display:inline-block;width:auto;padding:5px 10px;font-size:12px;" href="${actionHref}" target="_blank" rel="${isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}" data-track-event="${isPartner ? 'click_partner_link' : 'click_official_link'}" data-track-plan="${esc(p.id)}">${isPartner ? '合作優惠 →' : '官方連結 ↗'}</a>`;
    return `<tr${!hk.ok ? ' class="api-row-blocked"' : ''}>
      <td>${esc(p.provider)}</td>
      <td style="font-weight:700;">${esc(p.name)}</td>
      <td><span class="badge ${hk.ok ? 'badge-hk-ok' : 'badge-danger'}">${hk.ok ? '✓ ' : '✕ '}${esc(hk.label)}</span></td>
      <td class="num"><strong>${fmtHkd(p.monthlyUSD)}</strong>${isTeam ? '/人/月' : '/月'}<br><span style="font-size:11px;color:#64748B;">US$${p.monthlyUSD}</span></td>
      <td>${p.annualUSD !== null ? `${fmtHkd(p.annualUSD)}/月` : '無年繳'}</td>
      <td>${esc(p.models)}</td>
      <td>${esc(p.bestFor)}</td>
      <td>${actionHtml}</td>
    </tr>`;
  }).join('\n');
}

function buildCompactApiRows(models) {
  return models.map((m) => {
    const pm = data.providerMeta?.[m.provider] || {};
    return `<tr${!m.hkAvailable ? ' class="api-row-blocked"' : ''}>
      <td>${esc(m.provider)}</td>
      <td style="font-weight:700;">${esc(m.model)}</td>
      <td><div class="api-hk-inline"><span class="badge ${m.hkAvailable ? 'badge-hk-ok' : 'badge-danger'}">${m.hkAvailable ? '✓ ' : '✕ '}${esc(m.hkNote)}</span><span class="api-hk-meta">核實：${esc(pm.verifiedDate || VERIFIED)}${pm.hkSupportUrl ? ` · <a href="${esc(pm.hkSupportUrl)}" target="_blank" rel="noopener noreferrer">官方支援頁 ↗</a>` : ''}</span></div></td>
      <td>${esc(m.tier)}</td>
      <td class="num">${fmtHkd(m.input, 2)} (US$${Number(m.input).toFixed(2)})</td>
      <td class="num">${fmtHkd(m.output, 2)} (US$${Number(m.output).toFixed(2)})</td>
      <td class="num">US$${Number(m.cached).toFixed(4)}</td>
      <td>${esc(m.note)}</td>
    </tr>`;
  }).join('\n');
}

function buildChannelRows() {
  return (data.apiChannels || []).map((ch) => {
    const isPartner = Boolean(ch.affiliateUrl && ch.affiliateUrl.trim());
    return `<tr>
    <td style="font-weight:700;">${esc(ch.name)}</td>
    <td>${esc(ch.models)}</td>
    <td>${esc(ch.hkAccess)}</td>
    <td>${esc(ch.billing)} / ${esc(ch.invoice)}</td>
    <td>${esc(ch.latency)}</td>
    <td>${esc(ch.bestFor)}</td>
    <td><a class="${isPartner ? 'btn-affiliate' : 'btn-official-primary'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap;" href="${API_BASE}/go/${encodeURIComponent(ch.id)}?pos=channel_matrix" target="_blank" rel="${isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}">${isPartner ? '經合作渠道開通 →' : '開通 API / 買 Token →'}</a></td>
  </tr>`;
  }).join('\n');
}

function buildFullApiRows() {
  return (data.apiModels || []).map((m) => {
    const isPartner = Boolean(m.affiliateUrl && m.affiliateUrl.trim());
    const perf = [m.hkLatency ? 'HK ' + m.hkLatency : '', m.ttft ? 'TTFT ' + m.ttft : '', m.tps || ''].filter(Boolean).join(' · ') + (m.benchmarkDate ? ` (實測 ${m.benchmarkDate})` : '');
    return `<tr${!m.hkAvailable ? ' class="api-row-blocked"' : ''}>
    <td>${esc(m.provider)}</td>
    <td style="font-weight:700;">${esc(m.model)}</td>
    <td><div class="api-hk-inline"><span class="badge ${m.hkAvailable ? 'badge-hk-ok' : 'badge-danger'}">${m.hkAvailable ? '✓ ' : '✕ '}${esc(m.hkNote)}</span><span class="api-hk-meta">${esc(m.partnerChannel || '')}${m.verifiedAt ? ` · 核實：${esc(m.verifiedAt)}` : ''}</span></div></td>
    <td>${esc(perf)}</td>
    <td class="num">${fmtHkd(m.input, 2)}</td>
    <td class="num">${fmtHkd(m.output, 2)}</td>
    <td class="num">${fmtHkd(m.cached, 4)}<br><span style="font-size:10.5px;">${esc(m.batchDiscount || '')}</span></td>
    <td>${esc(m.invoiceSupport || '')} · ${esc(m.note)}</td>
    <td><a class="${isPartner ? 'btn-affiliate' : 'btn-official-primary'}" style="padding:5px 8px;font-size:11px;white-space:nowrap;" href="${API_BASE}/go/${encodeURIComponent(m.id)}?pos=api_table" target="_blank" rel="${isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}">${isPartner ? '經合作渠道開通 →' : '開通 API →'}</a></td>
  </tr>`;
  }).join('\n');
}

function buildAgentRows() {
  return (data.aiAgents || []).map((a) => {
    const isPartner = Boolean(a.affiliateUrl && a.affiliateUrl.trim());
    let priceHtml = '按量／企業報價';
    if (a.monthlyUSD > 0) {
      priceHtml = `<strong>${fmtHkd(a.monthlyUSD)}</strong>/月<br><span style="font-size:11px;color:#64748B;">US$${a.monthlyUSD}${a.annualUSD ? ` · 年繳 ${fmtHkd(a.annualUSD)}` : ''}</span>`;
    } else if (a.id === 'agent-runpod') {
      priceHtml = '<strong>按秒計費</strong><br><span style="font-size:11px;color:#64748B;">無月費最低消費</span>';
    }
    const selfHostTag = a.selfHost ? ' <span class="badge badge-value" style="margin-top:4px;">可自架</span>' : '';
    return `<tr${!a.hkAvailable ? ' class="api-row-blocked"' : ''}>
    <td><span class="agent-cat-badge agent-cat-${esc(a.category)}">${esc(a.categoryLabel)}</span>${selfHostTag}</td>
    <td style="font-weight:700;">${esc(a.name)}<br><span style="font-size:11px;color:#64748B;font-weight:500;">${esc(a.provider)}</span></td>
    <td><div class="api-hk-inline"><span class="badge ${a.hkAvailable ? 'badge-hk-ok' : 'badge-danger'}">${a.hkAvailable ? '✓ ' : '✕ '}${esc(a.hkNote)}</span><span class="api-hk-meta">核實：${esc(a.verifiedAt || VERIFIED)}</span></div></td>
    <td class="num">${priceHtml}</td>
    <td>${esc(a.freeTier || '—')}<br><span style="font-size:11px;color:#64748B;">${esc(a.billingUnit || '')}</span></td>
    <td>${esc(a.dataPrivacy || '')}</td>
    <td>${esc(a.bestFor || '')}</td>
    <td><a class="${isPartner ? 'btn-affiliate' : 'btn-official-primary'}" style="padding:5px 10px;font-size:11.5px;white-space:nowrap;" href="${API_BASE}/go/${encodeURIComponent(a.id)}?pos=agent_table" target="_blank" rel="${isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}">${isPartner ? '合作優惠 →' : '官方了解 →'}</a></td>
  </tr>`;
  }).join('\n');
}

function buildPromoFallback() {
  return (data.activePromos || []).map((pr) => {
    const pm = data.providerMeta?.[pr.provider] || {};
    const targetPlan = (data.plans || []).find((pl) => pl.id === pr.targetId);
    const goHref = targetPlan
      ? `${API_BASE}/go/${encodeURIComponent(pr.targetId)}?pos=promo_ticker`
      : (pm.officialPricingUrl || './api.html');
    return `<div class="promo-item"><div class="promo-item-head"><span class="promo-item-tag">🔥 ${esc(pr.tag)}</span><span class="promo-item-exp">期限：${esc(pr.expires)}</span></div><div class="promo-item-text">${esc(pr.title)}</div><div class="promo-item-actions"><a class="promo-item-link" href="${esc(goHref)}" target="_blank" rel="noopener noreferrer">前往優惠／官方頁 ↗</a></div></div>`;
  }).join('\n');
}

function buildPlansFallback() {
  const ids = ['gemini-plus', 'gemini-pro', 'perplexity-edu', 'm365-copilot-addon', 'deepseek-free', 'chatgpt-plus'];
  return ids
    .map((id) => (data.plans || []).find((p) => p.id === id))
    .filter(Boolean)
    .map((p) => {
      const hk = getHkStatus(p.provider);
      const pm = data.providerMeta?.[p.provider] || {};
      const isTeam = (p.categories || []).includes('team');
      const isPartner = Boolean(p.affiliateUrl && p.affiliateUrl.trim());
      return `<article class="plan-card${!hk.ok ? ' hk-blocked' : ''}">
      <div class="plan-card-ribbon">
        <div class="ribbon-left">
          <span class="badge ${hk.ok ? 'badge-hk-ok' : 'badge-danger'}">${hk.ok ? '✓ ' : '✕ '}${esc(hk.label)}</span>
          <span class="link-type-badge ${isPartner ? 'link-badge-partner' : (isTeam ? 'link-badge-b2b' : 'link-badge-official')}">${isPartner ? '合作連結' : (isTeam ? '企業轉介' : '官方連結')}</span>
          <span class="badge badge-${esc(p.badgeType)}">${esc(p.badge)}</span>
          <span class="ribbon-perk">${esc(p.perk)}</span>
        </div>
        <span class="verified-stamp">核實：${esc(p.verifiedAt || pm.verifiedDate || VERIFIED)}</span>
      </div>
      <div class="plan-card-body">
        <div class="plan-identity">
          <div class="provider-tag"><span class="provider-dot" style="background:${hk.ok ? esc(p.color) : '#DC2626'};"></span>${esc(p.provider)}</div>
          <div class="plan-name">${esc(p.name)}</div>
          <div class="plan-rating"><span class="stars">★ ${Number(p.rating).toFixed(1)}</span>綜合評分</div>
          <div class="plan-bestfor">適合：${esc(p.bestFor)}</div>
        </div>
        <div class="plan-metrics">
          <div class="metric-box"><div class="metric-label">主力模型</div><div class="metric-value">${esc(p.models)}</div></div>
          <div class="metric-box"><div class="metric-label">使用額度 / 上限</div><div class="metric-value">${esc(p.limits)}</div></div>
          <div class="metric-box"><div class="metric-label">額外著數 / 配套</div><div class="metric-value">${esc(p.extras)}</div></div>
        </div>
        <div class="plan-pricing-cta">
          <div class="price-block"><div class="price-main">${fmtHkd(p.monthlyUSD)}<span class="price-unit">${isTeam ? ' /人/月' : ' /月'}</span></div><div class="price-note">US$${p.monthlyUSD} / mo</div></div>
          <div class="cta-group"><a class="${isPartner ? 'btn-affiliate' : 'btn-official-primary'}" href="${API_BASE}/go/${encodeURIComponent(p.id)}?pos=fallback_card" target="_blank" rel="${isPartner ? 'noopener noreferrer sponsored' : 'noopener noreferrer'}">${isPartner ? '前往合作優惠 →' : '前往官方訂閱 →'}</a></div>
        </div>
      </div>
    </article>`;
    }).join('\n');
}

const BLOCKS = {
  HERO_UPDATED: () => `最後核實日期：${VERIFIED} · 匯率 1 USD ≈ HK$${FX.toFixed(2)}`,
  RESULTS_COUNT: () => `顯示 ${(data.plans || []).length} 個 AI 訂閱方案（核實日期：${VERIFIED}）`,
  PROMO_ITEMS: buildPromoFallback,
  PLANS_FALLBACK: buildPlansFallback,
  API_CHANNELS: buildChannelRows,
  API_MODELS: buildFullApiRows,
  AI_AGENTS: buildAgentRows,
  AGENTS_VERIFIED: () => `最後核實：${VERIFIED} · AI Agent 專頁（涵蓋 ${(data.aiAgents || []).length} 款平台）`,
  SUBS_VERIFIED: () => `最後核實：${VERIFIED} · 月費訂閱專頁（不含 API 按量計費）`,
  SUBS_PERSONAL: () => buildPlanRows((data.plans || []).filter((p) => !(p.categories || []).includes('team'))),
  SUBS_TEAM: () => buildPlanRows((data.plans || []).filter((p) => (p.categories || []).includes('team'))),
  API_VERIFIED: () => `最後核實：${VERIFIED} · API 按量計費專頁`,
  HK_APIS_VERIFIED: () => `SEO 指南 · 核實日期：${VERIFIED}`,
  HK_APIS: () => buildCompactApiRows((data.apiModels || []).filter((m) => m.hkAvailable)),
  DEEPSEEK_VERIFIED: () => `核實日期：${VERIFIED} · 香港免 VPN 直連`,
  DEEPSEEK_APIS: () => buildCompactApiRows((data.apiModels || []).filter((m) => m.provider === 'DeepSeek')),
  STUDENT_VERIFIED: () => `學生專享 · 核實日期：${VERIFIED}`,
  STUDENT_PLANS: () => buildPlanRows((data.plans || []).filter((p) => (p.usecaseTags || []).includes('student') || (p.categories || []).includes('student') || p.monthlyUSD <= 10)),
};

const TARGET_FILES = [
  'index.html',
  'subscriptions.html',
  'api.html',
  'ai-agents.html',
  'hk-ai-api-pricing.html',
  'deepseek-api-hk.html',
  'student-ai-deals-hk.html',
];

let changedFiles = [];
let markerCount = 0;

for (const file of TARGET_FILES) {
  const fullPath = path.join(ROOT, file);
  const orig = fs.readFileSync(fullPath, 'utf8');
  let next = orig.replace(/<!-- SYNC:([A-Z0-9_]+):START -->([\s\S]*?)<!-- SYNC:\1:END -->/g, (full, name) => {
    const gen = BLOCKS[name];
    if (!gen) return full;
    markerCount += 1;
    return `<!-- SYNC:${name}:START -->${gen()}<!-- SYNC:${name}:END -->`;
  });

  if (next !== orig) {
    changedFiles.push(file);
    if (!checkOnly) fs.writeFileSync(fullPath, next, 'utf8');
  }
}

// Keep sitemap.xml <lastmod> synchronized with data.meta.lastUpdated
const sitemapPath = path.join(ROOT, 'sitemap.xml');
if (fs.existsSync(sitemapPath)) {
  const origSm = fs.readFileSync(sitemapPath, 'utf8');
  const nextSm = origSm.replace(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g, `<lastmod>${VERIFIED}</lastmod>`);
  if (nextSm !== origSm) {
    changedFiles.push('sitemap.xml');
    if (!checkOnly) fs.writeFileSync(sitemapPath, nextSm, 'utf8');
  }
}

if (checkOnly) {
  if (changedFiles.length > 0) {
    console.error(`OUT OF SYNC (${changedFiles.length} file(s)): ${changedFiles.join(', ')}`);
    console.error('Run: node scripts/sync-static-pages.mjs');
    process.exit(1);
  }
  console.log(`SYNC CHECK PASSED (${markerCount} marker block(s) across ${TARGET_FILES.length} HTML files + sitemap.xml).`);
} else {
  console.log(`Synced ${markerCount} marker block(s). Updated ${changedFiles.length} file(s): ${changedFiles.join(', ') || 'none'}`);
}
