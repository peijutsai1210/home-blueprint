#!/usr/bin/env python3
"""Bundle Home Blueprint modular sources into a single standalone index.html."""

from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
OUT = ROOT / "index.html"

JS_ORDER = [
    "data.js",
    "engine.js",
    "charts.js",
    "views_part1.js",
    "views_part2.js",
    "app.js",
]

HTML_SHELL = """<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Home Blueprint｜台灣買房決策與家庭財務模擬器</title>
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%2334483D'/%3E%3Cpath d='M6 15.5L16 7l10 8.5V25a1 1 0 0 1-1 1h-6v-7h-6v7H7a1 1 0 0 1-1-1z' fill='none' stroke='%23F7F6F2' stroke-width='2' stroke-linejoin='round'/%3E%3C/svg%3E">
  <meta name="description" content="專為台灣夫妻自住打造的互動式買房決策與財務模擬系統：空間坪效規劃、2026實價登錄行情、開價合理性分析、正向與反向購屋預算、法定稅費、裝潢家具家電、長期持有成本與財務壓力測試。">
  <style>
__STYLES__
  </style>
</head>
<body>
  <div class="app-shell">
    <!-- Mobile Sidebar Backdrop -->
    <div id="sidebar-backdrop" class="sidebar-backdrop" data-action="close-menu"></div>

    <!-- Left Architectural Sidebar -->
    <aside id="sidebar" class="sidebar" aria-label="主導覽列">
      <div class="sidebar-brand">
        <div class="brand-mark">
          <div class="brand-icon" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 10.5L12 3l9 7.5"></path>
              <path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"></path>
              <path d="M9 21V13h6v8"></path>
            </svg>
          </div>
          <div>
            <div class="brand-title">Home Blueprint</div>
            <div class="brand-sub">買房決策與家庭財務模擬器</div>
          </div>
        </div>
      </div>

      <nav id="sidebar-nav" class="sidebar-nav"></nav>

      <div class="sidebar-footer">
        <div class="scenario-mini">
          <label for="sidebar-scenario-select">快速切換已存情境</label>
          <select id="sidebar-scenario-select" style="padding:6px 8px;font-size:12px;"></select>
        </div>
        <button class="btn btn-primary btn-sm" style="width:100%;" data-action="print-report">
          輸出／列印最終決策報告
        </button>
      </div>
    </aside>

    <!-- Main Content Column -->
    <div class="main-area">
      <header class="topbar">
        <div class="topbar-left">
          <button class="menu-toggle" data-action="toggle-menu" aria-label="開啟導覽選單">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>
          <div class="page-heading">
            <h1 id="topbar-title" class="page-title">01. 決策總覽｜Dashboard</h1>
            <div id="topbar-subtitle" class="page-subtitle">12 項核心購屋指標、入住資金結構與最終決策摘要</div>
          </div>
        </div>

        <div class="topbar-right">
          <span class="live-pill">
            <span class="live-dot"></span>
            <span id="save-status-text">本機自動保存中</span>
          </span>
          <button class="btn btn-sm" data-nav="settings"><span class="btn-label-desktop">情境與匯出</span><span class="btn-label-mobile">設定</span></button>
          <button class="btn btn-sm btn-sage" data-action="print-report"><span class="btn-label-desktop">列印決策報告</span><span class="btn-label-mobile">報告</span></button>
        </div>
      </header>

      <main class="content-container">
        <div class="print-only-header">
          <h1 style="margin:0;font-size:18pt;color:#34483D;">Home Blueprint｜買房決策與家庭財務模擬報告</h1>
          <div style="font-size:9.5pt;color:#555;margin-top:4px;">資料基準：2026年內政部實價登錄、中央銀行利率政策與財政部法定稅費規則（本機離線運算）</div>
        </div>
        <div id="view-root"></div>
      </main>
    </div>
  </div>

  <!-- Reusable Modal Shell -->
  <div id="hb-modal-backdrop" class="modal-backdrop" role="dialog" aria-modal="true">
    <div id="hb-modal-body" class="modal-panel"></div>
  </div>

  <script>
__SCRIPTS__
  </script>
</body>
</html>
"""


def build():
    css = (SRC / "styles.css").read_text(encoding="utf-8")
    js_chunks = []
    for fname in JS_ORDER:
        content = (SRC / fname).read_text(encoding="utf-8")
        js_chunks.append(f"// ===== {fname} =====\n{content}")
    combined_js = "\n\n".join(js_chunks)
    html = HTML_SHELL.replace("__STYLES__", css).replace("__SCRIPTS__", combined_js)
    OUT.write_text(html, encoding="utf-8")
    print(f"Built {OUT} ({len(html):,} bytes)")


if __name__ == "__main__":
    build()
