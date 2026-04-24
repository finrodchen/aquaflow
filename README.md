# AquaFlow - Water Reminder 💧


AquaFlow 是一款極簡主義的飲水提醒應用程式，採用現代化的玻璃擬態（Glassmorphism）設計，具備懸浮小部件、歷史數據追蹤以及成就系統，幫助你養成健康的補水習慣。

## ✨ 主要功能

* **智能懸浮小部件**：支持玻璃擬態風格的懸浮視窗，隨時查看今日飲水進度與目標達成度。
* **飲水歷史追蹤**：視覺化顯示過去 7 天的飲水統計圖表，讓你掌握自己的進步。
* **定時提醒系統**：可自定義提醒頻率，透過瀏覽器通知功能適時提醒你喝水。
* **成就獎章系統**：解鎖「初次體驗」、「水滴一週」等專屬勳章，增加飲水的趣味性與動力。
* **個性化設置**：自由調整每日飲水目標（ml）與提醒間隔時間。

## 🚀 技術堆疊

* **框架**: React 19
* **建構工具**: Vite 6
* **樣式**: Tailwind CSS 4
* **動畫**: Motion (framer-motion)
* **圖表**: Recharts
* **圖示**: Lucide React
* **日期處理**: date-fns

## 🛠️ 本地開發環境設置

### 前置作業
請確保你的電腦已安裝 **Node.js**。

### 安裝步驟

1.  **複製專案**：
    ```bash
    git clone <repository-url>
    cd aquaflow
    ```

2.  **安裝依賴**：
    ```bash
    npm install
    ```

3.  **環境變數設定**：
    將 `.env.example` 複製並重新命名為 `.env.local`：
    ```bash
    cp .env.example .env.local
    ```
    編輯 `.env.local` 並填入必要的 API Key（若有需要）：
    * `GEMINI_API_KEY`: 你的 Google AI Studio API Key。

4.  **啟動開發伺服器**：
    ```bash
    npm run dev
    ```
    應用程式將在 `http://localhost:3000` 運行。

## 📦 其他腳本指令

* `npm run build`: 建立生產環境版本。
* `npm run preview`: 在本地預覽生產環境建構內容。
* `npm run lint`: 執行 TypeScript 類型檢查。
* `npm run clean`: 清除建構目錄。

