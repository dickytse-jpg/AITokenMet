import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data.json');
const BASELINE_PATH = path.join(__dirname, 'watch-baseline.json');

const args = process.argv.slice(2);
function getArg(name) {
  const idx = args.indexOf(name);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
}
const reportPath = getArg('--report');
const jsonOutPath = getArg('--json-out');
const applyFx = args.includes('--apply-fx');
const updateBaseline = args.includes('--update-baseline');

const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const baseline = fs.existsSync(BASELINE_PATH)
  ? JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'))
  : { updatedAt: null, hkPages: {}, agentPages: {} };

const BROWSER_UA = 'Mozilla/5.0 (compatible; AITokenMetPriceWatch/1.0; +https://aitokenmet.com/)';

async function fetchJson(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': BROWSER_UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} from ${url}`);
  return res.json();
}

async function fetchText(url, timeoutMs = 10000) {
  const res = await fetch(url, {
    headers: { accept: 'text/html,application/xhtml+xml,text/plain', 'user-agent': BROWSER_UA },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

function normalizeHtmlText(html) {
  return String(html || '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function sha256(str) {
  return crypto.createHash('sha256').update(str).digest('hex');
}

function extractPriceTokens(text) {
  const matches = String(text || '').match(/(?:US\$|\$|€|£|HK\$|¥)\s?\d+(?:,\d{3})*(?:\.\d{1,4})?/g) || [];
  const norm = matches.map((m) => m.replace(/\s+/g, ''));
  return [...new Set(norm)].sort().slice(0, 40);
}

function pctDiff(a, b) {
  if (!a || !Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return ((b - a) / a) * 100;
}

function escapeTgHtml(s) {
  return String(s ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

async function checkFxRate() {
  const localFx = Number(data.meta?.fxHkd) || 7.8;
  try {
    const j = await fetchJson('https://api.frankfurter.dev/v1/latest?base=USD&symbols=HKD', 9000);
    const rate = Number(j?.rates?.HKD);
    if (Number.isFinite(rate) && rate > 6 && rate < 10) {
      return { ok: true, source: 'Frankfurter', localFx, liveFx: rate, drifted: Math.abs(rate - localFx) >= 0.03 };
    }
  } catch (_) {}
  try {
    const j = await fetchJson('https://open.er-api.com/v6/latest/USD', 9000);
    const rate = Number(j?.rates?.HKD);
    if (Number.isFinite(rate) && rate > 6 && rate < 10) {
      return { ok: true, source: 'OpenER-API', localFx, liveFx: rate, drifted: Math.abs(rate - localFx) >= 0.03 };
    }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err), localFx, liveFx: null, drifted: false };
  }
  return { ok: false, error: 'FX rate unavailable', localFx, liveFx: null, drifted: false };
}

// Explicit aliases mapping local data.json model IDs to OpenRouter / LiteLLM keys
const MODEL_MATCH_PATTERNS = {
  'api-deepseek-v4-flash': [/deepseek.*v4.*flash/i, /deepseek-chat/i],
  'api-qwen3-8-flash': [/qwen.*flash/i, /qwen-turbo/i],
  'api-qwen4-max': [/qwen.*max/i],
  'api-doubao-seed-2-0-lite': [/doubao-seed-2[-.]0-lite/i],
  'api-doubao-seed-2-0-pro-code': [/doubao-seed-2[-.]0-pro/i],
  'api-kimi-k2-7-code': [/kimi.*code/i, /moonshot-v1-128k/i],
  'api-kimi-k3-1-pro': [/moonshotai\/kimi-k3\.1-pro$/i, /kimi-k3\.1-pro/i],
  'api-gemini-2-5-flash-lite': [/gemini-2\.5-flash-lite$/i],
  'api-gemini-3-8-flash': [/gemini-3\.8-flash$/i],
  'api-gemini-transcribe-1': [/gemini-transcribe-1$/i],
  'api-gemini-3-1-pro': [/gemini-3\.1-pro$/i],
  'api-gemini-4-carbon': [/gemini-4-carbon$/i],
  'api-claude-sonnet-5-6': [/claude-sonnet-5\.6$/i, /claude-sonnet-5-6/i],
  'api-claude-opus-5-5': [/claude-opus-5\.5$/i, /claude-opus-5-5/i],
  'api-claude-fable-5-2': [/claude-fable-5\.2$/i, /claude-fable-5-2/i],
  'api-gpt-6-luna': [/openai\/gpt-6-luna$/i, /gpt-6-luna$/i],
  'api-gpt-6-2-6-1-sol': [/openai\/gpt-6\.2-sol$/i, /gpt-6\.2-sol/i],
  'api-gpt-6-3-astra': [/openai\/gpt-6\.3-astra$/i, /gpt-6\.3-astra/i],
};

async function checkUpstreamApis() {
  const warnings = [];
  const priceDiffs = [];
  let openRouterCount = 0;
  let litellmCount = 0;
  const candidates = [];

  // 1. OpenRouter live /api/v1/models
  try {
    const orData = await fetchJson('https://openrouter.ai/api/v1/models', 12000);
    const list = Array.isArray(orData?.data) ? orData.data : [];
    openRouterCount = list.length;
    for (const item of list) {
      const inPerM = Number(item?.pricing?.prompt) * 1e6;
      const outPerM = Number(item?.pricing?.completion) * 1e6;
      if (Number.isFinite(inPerM) && Number.isFinite(outPerM) && inPerM >= 0 && outPerM >= 0) {
        candidates.push({ source: 'OpenRouter', key: String(item.id || ''), input: inPerM, output: outPerM });
      }
    }
  } catch (err) {
    warnings.push(`OpenRouter 暫時無法連線：${err instanceof Error ? err.message : String(err)}`);
  }

  // 2. LiteLLM model_prices_and_context_window.json
  try {
    const llData = await fetchJson(
      'https://raw.githubusercontent.com/BerriAI/litellm/main/model_prices_and_context_window.json',
      12000,
    );
    const keys = Object.keys(llData || {});
    litellmCount = keys.length;
    for (const key of keys) {
      const entry = llData[key];
      if (!entry || typeof entry !== 'object') continue;
      if (entry.input_cost_per_token === undefined || entry.output_cost_per_token === undefined) continue;
      const inPerM = Number(entry.input_cost_per_token) * 1e6;
      const outPerM = Number(entry.output_cost_per_token) * 1e6;
      if (Number.isFinite(inPerM) && Number.isFinite(outPerM) && inPerM >= 0 && outPerM >= 0) {
        candidates.push({ source: 'LiteLLM', key, input: inPerM, output: outPerM });
      }
    }
  } catch (err) {
    warnings.push(`LiteLLM 暫時無法連線：${err instanceof Error ? err.message : String(err)}`);
  }

  for (const m of data.apiModels || []) {
    const patterns = MODEL_MATCH_PATTERNS[m.id] || [];
    if (!patterns.length) continue;

    // Only compare against exact/primary pattern match to reduce false noise
    const exactMatch = candidates.find((c) => patterns[0].test(c.key));
    if (!exactMatch) continue;

    const inDelta = pctDiff(Number(m.input), exactMatch.input);
    const outDelta = pctDiff(Number(m.output), exactMatch.output);
    if (Math.abs(inDelta) >= 5 || Math.abs(outDelta) >= 5) {
      priceDiffs.push({
        id: m.id,
        model: m.model,
        provider: m.provider,
        localInput: Number(m.input),
        localOutput: Number(m.output),
        upstreamSource: exactMatch.source,
        upstreamKey: exactMatch.key,
        upstreamInput: Number(exactMatch.input.toFixed(4)),
        upstreamOutput: Number(exactMatch.output.toFixed(4)),
        inDeltaPct: Number(inDelta.toFixed(1)),
        outDeltaPct: Number(outDelta.toFixed(1)),
        officialUrl: data.providerMeta?.[m.provider]?.officialPricingUrl || m.buyUrl || '',
      });
    }
  }

  return { openRouterCount, litellmCount, priceDiffs, warnings };
}

async function checkHkSupportPages() {
  const results = [];
  const alerts = [];
  const hkPages = { ...(baseline.hkPages || {}) };
  const criticalBlocked = new Set(['OpenAI', 'Anthropic', 'Google']);

  for (const [provider, pm] of Object.entries(data.providerMeta || {})) {
    const url = pm?.hkSupportUrl;
    if (!url) continue;
    try {
      const html = await fetchText(url, 10000);
      const norm = normalizeHtmlText(html);
      const mentionsHongKong = /\bhong\s*kong\b/i.test(norm);
      const hash = sha256(norm.slice(0, 60000));
      const prev = baseline.hkPages?.[provider];

      let changeType = null;
      if (prev) {
        if (prev.mentionsHongKong !== mentionsHongKong) {
          changeType = 'hk_mention_flipped';
        } else if (criticalBlocked.has(provider) && prev.hash !== hash) {
          changeType = 'content_changed';
        }
      }

      if (changeType) {
        alerts.push({
          provider,
          url,
          changeType,
          prevMentionsHk: prev?.mentionsHongKong,
          mentionsHongKong,
          officialPricingUrl: pm.officialPricingUrl || url,
        });
      }

      hkPages[provider] = {
        url,
        mentionsHongKong,
        hash,
        checkedAt: new Date().toISOString(),
        status: 'ok',
      };
      results.push({ provider, status: 'ok', mentionsHongKong, changeType });
    } catch (err) {
      results.push({
        provider,
        status: 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { results, alerts, hkPages };
}

async function checkAiAgentPages() {
  const results = [];
  const alerts = [];
  const agentPages = { ...(baseline.agentPages || {}) };

  for (const agent of data.aiAgents || []) {
    const url = agent.pricingUrl || agent.buyUrl;
    if (!url) continue;
    try {
      const html = await fetchText(url, 10000);
      const norm = normalizeHtmlText(html);
      const priceTokens = extractPriceTokens(norm);
      const priceSignature = priceTokens.join('|');
      const hash = sha256(norm.slice(0, 60000));
      const prev = baseline.agentPages?.[agent.id];

      let changeType = null;
      let addedTokens = [];
      let removedTokens = [];
      if (prev && prev.priceSignature !== undefined && prev.priceSignature !== priceSignature) {
        const prevSet = new Set(prev.priceTokens || []);
        const currSet = new Set(priceTokens);
        addedTokens = priceTokens.filter((t) => !prevSet.has(t));
        removedTokens = (prev.priceTokens || []).filter((t) => !currSet.has(t));
        if (addedTokens.length > 0 || removedTokens.length > 0) {
          changeType = 'price_tokens_changed';
        }
      }

      if (changeType) {
        alerts.push({
          id: agent.id,
          name: agent.name,
          provider: agent.provider,
          monthlyUSD: agent.monthlyUSD,
          annualUSD: agent.annualUSD,
          url,
          changeType,
          addedTokens: addedTokens.slice(0, 8),
          removedTokens: removedTokens.slice(0, 8),
        });
      }

      agentPages[agent.id] = {
        name: agent.name,
        url,
        priceTokens,
        priceSignature,
        hash,
        checkedAt: new Date().toISOString(),
        status: 'ok',
      };
      results.push({ id: agent.id, name: agent.name, status: 'ok', tokenCount: priceTokens.length, changeType });
    } catch (err) {
      results.push({
        id: agent.id,
        name: agent.name,
        status: 'error',
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { results, alerts, agentPages };
}

function checkFreshness() {
  const raw = String(data.meta?.lastUpdated || '');
  const ts = Date.parse(raw + 'T00:00:00Z');
  const ageDays = Number.isFinite(ts) ? Math.floor((Date.now() - ts) / (24 * 60 * 60 * 1000)) : null;

  const staleItems = [];
  const scanGroup = (items, kind, nameKey) => {
    for (const item of items || []) {
      const vRaw = String(item.verifiedAt || '');
      const vTs = Date.parse(vRaw + 'T00:00:00Z');
      const itemAge = Number.isFinite(vTs) ? Math.floor((Date.now() - vTs) / (24 * 60 * 60 * 1000)) : null;
      if (itemAge === null || itemAge >= 14) {
        staleItems.push({
          kind,
          id: item.id || item[nameKey],
          name: item[nameKey],
          verifiedAt: vRaw || '未標記',
          ageDays: itemAge,
        });
      }
    }
  };
  scanGroup(data.plans, '方案', 'name');
  scanGroup(data.apiModels, 'API', 'model');
  scanGroup(data.apiChannels, '渠道', 'name');
  scanGroup(data.aiAgents, 'AI Agent', 'name');

  return { lastUpdated: raw, ageDays, stale: ageDays === null || ageDays >= 7, staleItems };
}

async function sendTelegramAlert(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID || process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true,
      }),
      signal: AbortSignal.timeout(10000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const [fx, api, hk, agents] = await Promise.all([
    checkFxRate(),
    checkUpstreamApis(),
    checkHkSupportPages(),
    checkAiAgentPages(),
  ]);
  const freshness = checkFreshness();

  if (updateBaseline) {
    const nextBaseline = {
      updatedAt: new Date().toISOString(),
      hkPages: hk.hkPages,
      agentPages: agents.agentPages,
    };
    fs.writeFileSync(BASELINE_PATH, JSON.stringify(nextBaseline, null, 2) + '\n', 'utf8');
  }

  let fxApplied = false;
  if (applyFx && fx.ok && fx.drifted && fx.liveFx) {
    data.meta.fxHkd = Number(fx.liveFx.toFixed(2));
    data.meta.lastUpdated = today;
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fxApplied = true;
  }

  const hasAlerts =
    (fx.drifted && !fxApplied) ||
    api.priceDiffs.length > 0 ||
    agents.alerts.length > 0 ||
    hk.alerts.length > 0 ||
    freshness.stale ||
    freshness.staleItems.length > 0;

  const lines = [
    `# AITokenMet 每日價格／匯率／香港地區監測報告 (${today})`,
    '',
    `- **資料最後核實日期**：\`${freshness.lastUpdated}\`${freshness.ageDays !== null ? `（距今 ${freshness.ageDays} 日）` : ''}${freshness.stale ? ' ⚠️ **建議人工複核（超過 7 日未更新）**' : ' ✅'}`,
    `- **USD → HKD 匯率**：${fx.ok ? `本地 \`${fx.localFx.toFixed(2)}\` vs 即時 \`${fx.liveFx.toFixed(4)}\`（來源：${fx.source}）${fxApplied ? ' ✅ **已自動更新至 data.json**' : (fx.drifted ? ' ⚠️ **差距 ≥ 0.03**' : ' ✅')}` : `暫無法取得即時匯率（${fx.error}）`}`,
    `- **上游參考庫已連線**：OpenRouter \`${api.openRouterCount}\` 模型 · LiteLLM \`${api.litellmCount}\` 模型`,
    `- **AI Agent 官方定價頁檢查**：成功 \`${agents.results.filter((r) => r.status === 'ok').length}\` / \`${agents.results.length}\` 款平台`,
    `- **官方香港支援頁檢查**：成功 \`${hk.results.filter((r) => r.status === 'ok').length}\` / \`${hk.results.length}\` 間供應商`,
    '',
  ];

  if (api.priceDiffs.length > 0) {
    lines.push('## 💰 偵測到 API 價格差異（≥ 5%，請人手核對官方頁面）', '');
    lines.push('| 模型 | 本地 (In/Out USD) | 上游參考 (In/Out USD) | 來源 | 官方核實連結 |');
    lines.push('| :--- | :--- | :--- | :--- | :--- |');
    for (const d of api.priceDiffs) {
      lines.push(`| **${d.model}** | $${d.localInput} / $${d.localOutput} | $${d.upstreamInput} (${d.inDeltaPct}%) / $${d.upstreamOutput} (${d.outDeltaPct}%) | ${d.upstreamSource}: \`${d.upstreamKey}\` | [官方定價 ↗](${d.officialUrl}) |`);
    }
    lines.push('');
  } else {
    lines.push('## 💰 API 價格對比', '', '暫未偵測到明確對應模型有 ≥ 5% 價格變動。', '');
  }

  if (agents.alerts.length > 0) {
    lines.push('## 🤖 AI Agent 官方定價頁異動告警（請人手核對官方頁面）', '');
    lines.push('| 平台 | 供應商 | 本地月費 (USD) | 偵測到價格字樣變動 | 官方定價頁 |');
    lines.push('| :--- | :--- | :--- | :--- | :--- |');
    for (const a of agents.alerts) {
      const diffParts = [];
      if (a.addedTokens.length) diffParts.push(`新增: \`${a.addedTokens.join(', ')}\``);
      if (a.removedTokens.length) diffParts.push(`移除: \`${a.removedTokens.join(', ')}\``);
      lines.push(`| **${a.name}** | ${a.provider} | ${a.monthlyUSD > 0 ? '$' + a.monthlyUSD : '按量/免費'} | ${diffParts.join(' · ') || '頁面價格字樣更新'} | [官方定價 ↗](${a.url}) |`);
    }
    lines.push('');
  } else {
    lines.push('## 🤖 AI Agent 價格監測', '', '未偵測到 AI Agent 官方定價頁價格字樣異動（或首次建立基準快照）。', '');
  }

  if (hk.alerts.length > 0) {
    lines.push('## 🇭🇰 官方香港支援頁異動告警', '');
    for (const a of hk.alerts) {
      const desc = a.changeType === 'hk_mention_flipped'
        ? `**「Hong Kong」關鍵字狀態翻轉**：\`${a.prevMentionsHk}\` → \`${a.mentionsHongKong}\``
        : '官方頁面內容雜湊已更新，建議快速確認香港連線政策';
      lines.push(`- **${a.provider}**：${desc} — [官方支援頁 ↗](${a.url})`);
    }
    lines.push('');
  } else {
    lines.push('## 🇭🇰 官方香港支援頁狀態', '', '未偵測到關鍵政策異動（或首次建立基準快照）。', '');
  }

  if (freshness.staleItems.length > 0) {
    lines.push(`## 🕒 逐項複核提醒（超過 14 日未核實：${freshness.staleItems.length} 項）`, '');
    for (const s of freshness.staleItems.slice(0, 20)) {
      lines.push(`- [${s.kind}] **${s.name}** (\`${s.id}\`) — 上次核實：\`${s.verifiedAt}\`${s.ageDays !== null ? `（${s.ageDays} 日前）` : ''}`);
    }
    if (freshness.staleItems.length > 20) {
      lines.push(`- ...另餘 ${freshness.staleItems.length - 20} 項`);
    }
    lines.push('');
  }

  if (api.warnings.length > 0) {
    lines.push('## ⚠️ 非致命警告', '');
    for (const w of api.warnings) lines.push(`- ${w}`);
    lines.push('');
  }

  lines.push('---', '檢視完畢並更新 `data.json` 後，GitHub Actions 會自動重新同步全部靜態 HTML 頁及 `sitemap.xml`。');

  const markdown = lines.join('\n') + '\n';
  console.log(markdown);

  if (reportPath) fs.writeFileSync(reportPath, markdown, 'utf8');
  const summary = {
    date: today,
    hasAlerts,
    fxDrifted: fx.drifted,
    fxApplied,
    localFx: fx.localFx,
    liveFx: fx.liveFx,
    priceDiffCount: api.priceDiffs.length,
    agentAlertCount: agents.alerts.length,
    regionAlertCount: hk.alerts.length,
    staleData: freshness.stale,
    staleItemCount: freshness.staleItems.length,
    baselineUpdated: updateBaseline,
  };
  if (jsonOutPath) fs.writeFileSync(jsonOutPath, JSON.stringify(summary, null, 2) + '\n', 'utf8');

  if (hasAlerts) {
    const tgLines = [
      `<b>🔔 AITokenMet 每日價格／地區監測提醒 (${today})</b>`,
      fx.drifted && !fxApplied ? `• 匯率浮動：本地 ${fx.localFx.toFixed(2)} → 即時 ${fx.liveFx.toFixed(2)}` : '',
      api.priceDiffs.length > 0 ? `• 偵測到 <b>${api.priceDiffs.length}</b> 項 API 價格差異 (≥5%)` : '',
      agents.alerts.length > 0 ? `• 偵測到 <b>${agents.alerts.length}</b> 款 AI Agent 官方定價頁異動：${agents.alerts.map((a) => escapeTgHtml(a.name)).join(', ')}` : '',
      hk.alerts.length > 0 ? `• 偵測到 <b>${hk.alerts.length}</b> 間供應商香港支援頁異動：${hk.alerts.map((a) => escapeTgHtml(a.provider)).join(', ')}` : '',
      freshness.stale ? `• 資料超過 7 日未複核（上次：${escapeTgHtml(freshness.lastUpdated)}）` : '',
      freshness.staleItems.length > 0 ? `• <b>${freshness.staleItems.length}</b> 個個別項目超過 14 日未更新 verifiedAt` : '',
      '',
      '請到 GitHub Issues 核對官方連結並更新 data.json（合併後會自動重編全站靜態頁）。',
    ].filter(Boolean);
    await sendTelegramAlert(tgLines.join('\n'));
  }
}

main().catch((err) => {
  console.error('Fatal error in check-upstream-prices.mjs:', err);
  process.exit(1);
});
