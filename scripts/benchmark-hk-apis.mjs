import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_PATH = path.join(ROOT, 'data.json');
const WORKER_PROBE_URL = 'https://aitokenmet-api.tokenhero-api.workers.dev/api/admin/hk-probe';

const args = process.argv.slice(2);
function getArg(name) {
  const idx = args.indexOf(name);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : null;
}
const reportPath = getArg('--report');
const jsonOutPath = getArg('--json-out');
const applyResults = args.includes('--apply');

const data = JSON.parse(fs.readFileSync(DATA_PATH, 'utf8'));
const today = new Date().toISOString().slice(0, 10);

const PROBE_TARGETS = [
  { key: 'deepseek', provider: 'DeepSeek', channelId: null, url: 'https://api.deepseek.com/models' },
  { key: 'qwen', provider: 'Qwen', channelId: 'ch-aliyun-hk', url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/models' },
  { key: 'kimi', provider: 'Kimi', channelId: null, url: 'https://api.moonshot.ai/v1/models' },
  { key: 'byteplus', provider: '豆包', channelId: 'ch-byteplus', url: 'https://ark.ap-southeast.bytepluses.com/api/v3/models' },
  { key: 'openrouter', provider: 'OpenRouter', channelId: 'ch-openrouter', url: 'https://openrouter.ai/api/v1/models' },
  { key: 'together', provider: 'Together AI', channelId: 'ch-together', url: 'https://api.together.xyz/v1/models' },
  { key: 'fireworks', provider: 'Fireworks AI', channelId: 'ch-fireworks', url: 'https://api.fireworks.ai/inference/v1/models' },
  { key: 'siliconflow', provider: 'SiliconFlow', channelId: 'ch-siliconflow', url: 'https://api.siliconflow.com/v1/models' },
];

const STREAM_TARGETS = [
  {
    key: 'deepseek',
    envKey: 'DEEPSEEK_API_KEY',
    url: 'https://api.deepseek.com/chat/completions',
    model: 'deepseek-chat',
    localModelId: 'api-deepseek-v4-flash',
  },
  {
    key: 'qwen',
    envKey: 'QWEN_API_KEY',
    url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
    model: 'qwen-turbo',
    localModelId: 'api-qwen3-8-flash',
  },
  {
    key: 'kimi',
    envKey: 'KIMI_API_KEY',
    url: 'https://api.moonshot.ai/v1/chat/completions',
    model: 'moonshot-v1-8k',
    localModelId: 'api-kimi-k2-7-code',
  },
  {
    key: 'openrouter',
    envKey: 'OPENROUTER_API_KEY',
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'deepseek/deepseek-chat',
    localModelId: 'api-deepseek-v4-flash',
  },
  {
    key: 'siliconflow',
    envKey: 'SILICONFLOW_API_KEY',
    url: 'https://api.siliconflow.com/v1/chat/completions',
    model: 'deepseek-ai/DeepSeek-V3',
    localModelId: 'api-deepseek-v4-flash',
  },
];

function median(nums) {
  if (!nums.length) return null;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? Math.round((s[mid - 1] + s[mid]) / 2) : Math.round(s[mid]);
}

async function runEdgeProbeViaWorker() {
  const adminKey = process.env.WORKER_ADMIN_API_KEY;
  if (!adminKey) return null;
  try {
    const res = await fetch(WORKER_PROBE_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminKey}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(25000),
    });
    if (!res.ok) return null;
    const json = await res.json();
    if (json && json.ok && Array.isArray(json.results)) {
      return { mode: 'worker-edge', colo: json.colo || 'unknown', results: json.results };
    }
  } catch {
    // fall back to direct probe
  }
  return null;
}

async function runDirectEndpointProbes() {
  const results = [];
  for (const t of PROBE_TARGETS) {
    const samples = [];
    let lastStatus = 0;
    let lastErr = null;
    for (let i = 0; i < 2; i++) {
      const start = Date.now();
      try {
        const res = await fetch(t.url, {
          method: 'GET',
          headers: { accept: 'application/json', 'user-agent': 'AITokenMetBenchmark/1.0' },
          signal: AbortSignal.timeout(6000),
        });
        lastStatus = res.status;
        samples.push(Date.now() - start);
      } catch (err) {
        lastErr = err instanceof Error ? err.message : String(err);
      }
    }
    const latencyMs = median(samples);
    results.push({
      key: t.key,
      provider: t.provider,
      url: t.url,
      status: lastStatus,
      latencyMs,
      ok: samples.length > 0 && lastStatus > 0 && lastStatus < 500,
      error: samples.length === 0 ? lastErr : undefined,
    });
  }
  return { mode: 'direct-runner', colo: 'github-runner', results };
}

async function runStreamingBenchmark(target, apiKey) {
  const start = Date.now();
  let ttftMs = null;
  let chunkCount = 0;
  try {
    const res = await fetch(target.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: target.model,
        stream: true,
        max_tokens: 60,
        messages: [{ role: 'user', content: 'List 5 short Hong Kong landmarks in one concise sentence.' }],
      }),
      signal: AbortSignal.timeout(20000),
    });
    if (!res.ok || !res.body) {
      return { key: target.key, model: target.model, ok: false, error: `HTTP ${res.status}` };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;
        try {
          const obj = JSON.parse(payload);
          const delta = obj?.choices?.[0]?.delta?.content;
          if (delta) {
            if (ttftMs === null) ttftMs = Date.now() - start;
            chunkCount += 1;
          }
        } catch {
          // ignore partial JSON chunk
        }
      }
    }
    const totalMs = Math.max(1, Date.now() - start);
    const genSec = Math.max(0.1, (totalMs - (ttftMs ?? 0)) / 1000);
    const approxTokens = Math.max(1, chunkCount);
    const tps = Math.round(approxTokens / genSec);
    return {
      key: target.key,
      model: target.model,
      localModelId: target.localModelId,
      ok: ttftMs !== null,
      ttftSec: ttftMs !== null ? Number((ttftMs / 1000).toFixed(2)) : null,
      tps,
      totalMs,
    };
  } catch (err) {
    return { key: target.key, model: target.model, ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

async function sendTelegramSummary(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_ADMIN_CHAT_ID;
  if (!token || !chatId) return false;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

async function main() {
  const edgeProbe = (await runEdgeProbeViaWorker()) || (await runDirectEndpointProbes());
  const streamResults = [];
  for (const st of STREAM_TARGETS) {
    const key = process.env[st.envKey];
    if (!key) continue;
    streamResults.push(await runStreamingBenchmark(st, key));
  }

  let appliedCount = 0;
  if (applyResults) {
    const byKey = new Map(edgeProbe.results.map((r) => [r.key, r]));
    for (const target of PROBE_TARGETS) {
      const r = byKey.get(target.key);
      if (!r || !r.ok || r.latencyMs === null) continue;
      const latLabel = `${r.latencyMs} ms (${edgeProbe.colo})`;
      if (target.channelId) {
        const ch = (data.apiChannels || []).find((c) => c.id === target.channelId);
        if (ch) {
          ch.latency = latLabel;
          ch.benchmarkDate = today;
          appliedCount += 1;
        }
      }
      for (const m of data.apiModels || []) {
        if (m.provider === target.provider) {
          m.hkLatency = `${r.latencyMs} ms`;
          m.benchmarkDate = today;
          appliedCount += 1;
        }
      }
    }
    for (const sr of streamResults) {
      if (!sr.ok || sr.ttftSec === null) continue;
      const m = (data.apiModels || []).find((x) => x.id === sr.localModelId);
      if (m) {
        m.ttft = `${sr.ttftSec}s`;
        m.tps = `~${sr.tps} tok/s`;
        m.benchmarkDate = today;
        appliedCount += 1;
      }
    }
    data.meta.benchmarkMeta = {
      lastRun: today,
      colo: edgeProbe.colo,
      mode: edgeProbe.mode,
      streamingMeasured: streamResults.filter((s) => s.ok).length,
    };
    fs.writeFileSync(DATA_PATH, JSON.stringify(data, null, 2) + '\n', 'utf8');
  }

  const lines = [
    `# AITokenMet 每週 API 延遲／速度基準測試 (${today})`,
    '',
    `- **量測模式**：\`${edgeProbe.mode}\`（節點：\`${edgeProbe.colo}\`）`,
    `- **串流 TTFT / Tokens/s 實測**：${streamResults.length > 0 ? `${streamResults.filter((s) => s.ok).length}/${streamResults.length} 成功` : '未設定 API Key（本次執行免 Key 連線延遲模式）'}`,
    `- **是否寫入 data.json**：${applyResults ? `是（更新 ${appliedCount} 欄）` : '否（僅預覽）'}`,
    '',
    '## 🌐 免 VPN API 端點連線延遲',
    '',
    '| 供應商 / 渠道 | HTTP 狀態 | 中位延遲 (ms) | 結果 |',
    '| :--- | :--- | :--- | :--- |',
  ];

  for (const r of edgeProbe.results) {
    lines.push(`| **${r.provider}** | ${r.status || 'ERR'} | ${r.latencyMs !== null ? r.latencyMs + ' ms' : '—'} | ${r.ok ? '✅ 可連' : '⚠️ ' + (r.error || '受阻')} |`);
  }

  if (streamResults.length > 0) {
    lines.push('', '## ⚡ 串流 TTFT / Tokens/s 實測', '', '| 模型 | TTFT | 估算速度 | 總耗時 | 結果 |', '| :--- | :--- | :--- | :--- | :--- |');
    for (const sr of streamResults) {
      lines.push(`| \`${sr.model}\` | ${sr.ttftSec !== null ? sr.ttftSec + 's' : '—'} | ${sr.tps ? '~' + sr.tps + ' tok/s' : '—'} | ${sr.totalMs ? sr.totalMs + ' ms' : '—'} | ${sr.ok ? '✅' : '⚠️ ' + sr.error} |`);
    }
  }

  const markdown = lines.join('\n') + '\n';
  console.log(markdown);

  if (reportPath) fs.writeFileSync(reportPath, markdown, 'utf8');
  if (jsonOutPath) {
    fs.writeFileSync(
      jsonOutPath,
      JSON.stringify({ date: today, mode: edgeProbe.mode, colo: edgeProbe.colo, probeCount: edgeProbe.results.length, streamCount: streamResults.length, appliedCount }, null, 2) + '\n',
      'utf8',
    );
  }

  if (applyResults) {
    await sendTelegramSummary(
      `<b>⚡ AITokenMet 每週 API 基準測試完成 (${today})</b>\n模式：${edgeProbe.mode} (${edgeProbe.colo})\n成功探測：${edgeProbe.results.filter((r) => r.ok).length}/${edgeProbe.results.length} 個端點\n串流實測：${streamResults.filter((s) => s.ok).length} 個模型\n已自動更新 data.json 及靜態網頁。`,
    );
  }
}

main().catch((err) => {
  console.error('Fatal error in benchmark-hk-apis.mjs:', err);
  process.exit(1);
});
