# AITokenMet — 香港 AI 模型月費及 API Token 格價平台（正式上線版）

本資料夾為零建置依賴（Zero-Build Static Site）的正式上線版本，可直接推送至 **GitHub** 並免費部署到 **Cloudflare Pages** 或 **Vercel**。

## 檔案結構
- `index.html` — 主頁（含完整繁體中文 SEO Meta、Open Graph、JSON-LD 結構化數據、聯盟披露列及 B2B 企業報價彈窗）
- `data.json` — **唯一數據來源**：所有 27 個 AI 訂閱方案、17 款 API Token 價目、匯率、聯盟推廣連結 (`affiliateUrl`) 及表單接收端點 (`b2bFormEndpoint`)
- `app.js` — 互動邏輯（30 秒用途配對、香港紅綠標記、3 方案並列比較、月費 vs API 計算機、B2B 表單）
- `styles.css` — 共用樣式表
- `about.html` / `disclosure.html` / `privacy.html` — 申請 impact.com / PartnerStack / CJ Affiliate / Airwallex 必備的合規與信任頁面
- `robots.txt` / `sitemap.xml` — 搜尋引擎索引設定（上線後請將 `YOUR-DOMAIN.hk` 替換為你的正式域名）

## 10 分鐘上線步驟（GitHub + Cloudflare Pages / Vercel）
1. 在 GitHub 建立一個新 Repository（例如 `tokenhero-hk`），將本資料夾內所有檔案上傳／推送至 `main` 分支。
2. 登入 **Cloudflare Pages**（或 **Vercel**）→ 選擇 *Import Git Repository* → 選取 `tokenhero-hk`。
3. Build command 留空、Output directory 填 `/`（或 `.`），按 **Deploy**，約 30 秒即上線。
4. 在面板綁定你的自訂域名（例如 `aitokenmet.hk`），系統會自動簽發免費 HTTPS 憑證。

## 日常改價與加入聯盟連結（Affiliate）
只需修改 `data.json`（或直接叫 Gemini 幫你更新）：
- **加入聯盟連結**：在對應方案的 `"affiliateUrl"` 填入你的追蹤網址、`"promoCta"` 填入按鈕字眼（例如 `"經 AITokenMet 申請領優惠 →"`），網頁會自動顯示橙色申請按鈕。
- **啟用企業報價表單**：在 [Formspree](https://formspree.io/) 或 [Tally](https://tally.so/) 開一個免費表單端點，貼到 `data.json` 的 `meta.b2bFormEndpoint` 即可自動收客。

## 啟用「優惠即時通知」收客與推送（自動化教學）
1. 在 **Brevo / Mailchimp / Formspree / Make.com / n8n** 建立一個免費 Webhook 或表單端點，貼入 `data.json` 的 `meta.alertFormEndpoint`，即可自動收集訂閱「減價通知」的訪客電郵及他們追蹤的模型。
2. 每當有新促銷，只需更新 `data.json` 內的 `activePromos`（主頁頂部快訊列與對應方案卡會即時亮起 `🔥 限時優惠` 標籤），並將優惠訊息連同你的 Affiliate 連結群發給對應訂閱名單即可變現。
