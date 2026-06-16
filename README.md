# BigQuery Release Notes & Share Web App

這是一個精美且高效能的網頁應用程式，用於抓取、解析、瀏覽 Google Cloud BigQuery 的最新發行說明（Release Notes），並提供一鍵分享至 X (Twitter) 的功能。

本專案採用 **Python Flask** 作為後端伺服器，前端則使用純 **Vanilla HTML、CSS (CSS 變數與毛玻璃微特效) 和 JavaScript** 打造。

---

## 📋 專案目錄與主要檔案連結
- 後端主程式：[app.py](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/app.py)
- 前端頁面模板：[index.html](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/templates/index.html)
- 樣式表：[style.css](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/style.css)
- 前端邏輯：[app.js](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/app.js)
- Git 忽略設定：[.gitignore](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/.gitignore)

---

## 🌟 主要功能 (Major Features)

1. **即時資料抓取與解析**：從 Google Cloud 官方 XML 摘要源即時獲取 BigQuery 最新發行說明。
2. **統計資訊看板 (Stats Bar)**：自動計算抓取到的發佈日期總數、新增功能（Features）數量、以及修復與已知問題（Fixes / Issues）數量。
3. **動態分類標籤 (Category Chips)**：自動辨識並分類發佈內容，提供不同視覺色彩的標籤（例如：`Feature`、`Fix`、`Breaking Change` 等）。
4. **一鍵分享至 X (Twitter)**：
   - 點擊卡片上的 **Tweet this**，會開啟一個精緻的毛玻璃互動視窗（Modal）。
   - 自動生成優雅的推文草稿（包含更新標題、重點內容摘要、專屬 Hashtag 與原始連結）。
   - **動態字數環形進度條**：直觀顯示 280 字限制，接近上限時會自動變為黃色（240字）與紅色（270字）。
5. **使用者體驗優化**：
   - **骨架屏載入（Skeleton Loader）**：在載入或重整資料時提供平滑的骨架波動效果。
   - **相對時間計時器**：每 30 秒自動更新「上次更新時間」（例如：剛剛、2分鐘前）。
   - **防抖與重試機制**：出錯時顯示清晰的錯誤提示與「重新嘗試」按鈕。

---

## 🖥️ 伺服器端架構 (Server-Side)

伺服器端基於 **Python Flask**，主要職責是作為一個代理與解析伺服器（Proxy & Parser），解決瀏覽器直接請求 XML 時的跨來源資源共用（CORS）問題，並將 XML 資料結構化為前端易讀的 JSON 格式。

### 主要函式與路由說明
*   **[strip_html_tags](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/app.py#L12)**: 移除 HTML 標記，僅保留純文字，用於生成推文摘要。
*   **[extract_categories](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/app.py#L19)**: 使用正規表示式提取 HTML 內容中的 `<h3>` 標題（例如 Feature, Issue, Fix），作為分類標籤。
*   **[index](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/app.py#L36)**: 根路由，渲染並傳回前端 [index.html](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/templates/index.html)。
*   **[release_notes](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/app.py#L41)**: API 路由。使用 `urllib.request` 獲取 XML、使用 `xml.etree.ElementTree` 解析 Atom 格式資料，並格式化日期。最終傳回結構化 JSON。

---

## 🎨 用戶端架構 (Client-Side)

用戶端採用無框架（Vanilla）架構，確保網頁加載速度極快，並通過 CSS 實現了現代感十足的深色毛玻璃（Dark Glassmorphism）視覺風格。

### 1. 樣式與視覺設計 ([style.css](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/style.css))
*   **CSS 變數系統**：定義色彩、毛玻璃背景、邊框、陰影及轉場動畫時間。
*   **動態背景光暈 (Background Orbs)**：三個不同大小與色彩的模糊光暈在背景微幅飄動，增加視覺層次感。
*   **微動畫與互動**：卡片在懸停時會向上平移並加強發光邊框，點擊「Tweet this」時 Modal 會以彈出動畫呈現。

### 2. 前端控制邏輯 ([app.js](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/app.js))
*   **[loadNotes](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/app.js#L111)**: 非同步向 Flask API 請求資料，控制骨架屏的顯示與隱藏，並在完成後調用渲染函式。
*   **[renderCards](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/app.js#L42)**: 動態生成 DOM 元素。將 HTML 內容安全地渲染在卡片內，並為每張卡片綁定點擊事件。
*   **[openTweetModal](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/app.js#L162)**: 計算剩餘字數預算，截斷過長文字並加上省略號（`…`），生成預設推文。
*   **[updateCharCounter](file:///C:/Users/z9404/AppData/Local/agy/bin/bq-release-notes/static/app.js#L191)**: 根據輸入長度動態調整 SVG 環形進度條的 `stroke-dashoffset` 與顏色。

---

## 🔄 範例流程與要求/回應運作方式 (Request-Response Flow)

以下是當使用者點擊首頁「**Refresh**」按鈕時的運作流程：

### 要求 (Request) 格式
瀏覽器發送標準的 Ajax 請求：
- **URL**: `/api/release-notes`
- **Method**: `GET`
- **Headers**: `Accept: application/json`

### 回應 (Response) 格式
伺服器回傳結構化的 JSON 資料，範例如下：

```json
{
  "ok": true,
  "fetched_at": "2026-06-17T00:30:00Z",
  "feed_updated": "2026-06-15T00:00:00-07:00",
  "entries": [
    {
      "title": "June 15, 2026",
      "updated": "2026-06-15T00:00:00-07:00",
      "formatted_date": "June 15, 2026",
      "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_15_2026",
      "html_content": "<h3>Feature</h3><p>Use Gemini Cloud Assist to analyze your SQL queries...",
      "plain_text": "Feature Use Gemini Cloud Assist to analyze your SQL queries...",
      "categories": ["Feature"]
    }
  ]
}
```

---

## 🚀 本地端執行步驟

1. 確保已安裝 Python 3。
2. 安裝相依套件：
   ```bash
   python -m pip install flask
   ```
3. 啟動 Flask 伺服器：
   ```bash
   python app.py
   ```
4. 在瀏覽器中打開：[http://127.0.0.1:5000](http://127.0.0.1:5000)
