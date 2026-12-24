# AITokenMet — 香港 AI 模型月費及 API Token 格價平台

本資料夾為零建置依賴（Zero-Build Static Site）的正式版本，支援 **繁 / 简 / EN** 三語、**GitHub Pages** 部署，以及 **Cloudflare Workers + D1 + Brevo + Telegram** 後端自動化。

## 自動化工作流程（GitHub Actions，HK$0）

1. **單一真相來源自動同步（`.github/workflows/sync-pages.yml`）**
   - 每次修改 `data.json` 並推送到 `main`，GitHub Actions 會自動執行 `node scripts/sync-static-pages.mjs`，同步更新：
     - `index.html`（靜態 fallback 方案卡、優惠快訊、9 大合規渠道表、17 款 API 單價表）
     - `subscriptions.html` / `api.html` / `hk-ai-api-pricing.html` / `deepseek-api-hk.html` / `student-ai-deals-hk.html`
     - `sitemap.xml` 的 `<lastmod>`
   - 本地檢查是否同步：`node scripts/sync-static-pages.mjs --check`

2. **每日自動價格／匯率／香港支援頁監測（`.github/workflows/daily-price-watch.yml`）**
   - 每日 **香港時間 08:30** 自動執行 `node scripts/check-upstream-prices.mjs`：
     - 即時檢查 `USD → HKD` 匯率（Frankfurter / OpenER-API）
     - 比對 OpenRouter `/api/v1/models` 與 LiteLLM `model_prices_and_context_window.json`
     - 檢查全部 11 間供應商官方香港支援頁內容雜湊與 `"Hong Kong"` 狀態變化
     - 偵測到異動時自動開啟 GitHub Issue（不會盲目自動覆蓋價格，確保零爬錯風險）
   - （可選）在 GitHub Repo **Settings → Secrets and variables → Actions** 加入：
     - `TELEGRAM_BOT_TOKEN`
     - `TELEGRAM_ADMIN_CHAT_ID`（你的私人 Telegram Chat ID）
     即可在偵測到價格或地區異動時即時收到私人 Telegram 通知。

3. **每週自動 API 延遲／速度基準測試（`.github/workflows/monthly-benchmark.yml`）**
   - 逢**星期一香港時間 09:00** 自動執行 `node scripts/benchmark-hk-apis.mjs --apply`：
     - **免 Key 模式（HK$0）**：自動探測 8 個免 VPN API 端點連線延遲（如設定 `WORKER_ADMIN_API_KEY` 則經 Cloudflare Worker 邊緣節點 `POST /api/admin/hk-probe` 量度真實邊緣延遲與 `colo`）。
     - **真 Prompt 串流模式（可選）**：如在 GitHub Secrets 加入 `DEEPSEEK_API_KEY` / `QWEN_API_KEY` / `KIMI_API_KEY` / `OPENROUTER_API_KEY` / `SILICONFLOW_API_KEY`，會自動量度真實 **TTFT** 與 **Tokens/s** 並標記 `實測日期`。
     - 結果自動寫入 `data.json` 並重新同步全部靜態頁。

4. **逐項 `verifiedAt` ＋ 社群異常即時預警**
   - `data.json` 內全部 29 方案、17 款 API 及 9 大合規渠道皆設獨立 `verifiedAt`；每日監測會自動揪出超過 14 日未複核的條目。
   - Worker 端偵測到任何「香港免 VPN 可用」方案於 7 日內累積 **≥ 3 票「🔴 需 VPN / 受阻」**，會立即私訊通知管理員 Telegram（需設 `TELEGRAM_ADMIN_CHAT_ID`）及寄出電郵（7 日內自動去重）。

## 核心檔案
- `data.json` — 唯一數據來源（29 方案、17 API 模型、9 合規渠道、6 優惠、`providerMeta`）
- `scripts/sync-static-pages.mjs` — 靜態 HTML 同步生成器（零外部依賴）
- `scripts/check-upstream-prices.mjs` — 上游價格／匯率／14 日逐項過期／香港支援頁監測腳本
- `scripts/benchmark-hk-apis.mjs` — 每週 API 延遲與可選串流速度基準測試腳本
- `scripts/watch-baseline.json` — 支援頁內容雜湊基準檔
- `index.html` / `subscriptions.html` / `api.html` / `enterprise-api.html` / `partners.html` / `security.html` / `verify.html` / `about.html` / `disclosure.html` / `privacy.html` 及各 SEO 專題頁
