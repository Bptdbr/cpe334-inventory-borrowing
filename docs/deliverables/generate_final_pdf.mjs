import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(path.resolve("node_modules/@playwright/test"));

const ROOT = process.cwd();
const OUT_PDF = path.join(ROOT, "docs/deliverables/final_delivery_sec31_BoyziBoys.pdf");
const OUT_HTML = path.join(ROOT, "docs/deliverables/final_delivery_sec31_BoyziBoys.html");

// Optional CLI overrides for easy regeneration after S3-20 video upload or S3-16 UAT sign-off
const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};
const YOUTUBE_URL = getArg("--youtube-url", "https://youtu.be/caTgIxhU9Tc");

function imgDataUri(relPath) {
  const abs = path.join(ROOT, relPath);
  const b64 = fs.readFileSync(abs).toString("base64");
  return `data:image/png;base64,${b64}`;
}

const fig1 = imgDataUri("docs/evidence/sprint-3/screenshots/fig1_v3_f11_categories_catalog.png");
const fig2 = imgDataUri("docs/evidence/sprint-3/screenshots/fig2_v3_f12_inventory_summary.png");
const fig3 = imgDataUri("docs/evidence/sprint-3/screenshots/fig3_v3_borrower_my_persisted.png");
const fig4 = imgDataUri("docs/evidence/sprint-3/screenshots/fig4_v3_f12_borrower_403.png");

function buildHtml(pages) {
  const p = pages || {
    cover: "1",
    partA: "2–4",
    partB: "5–6",
    partC: "7",
    partD: "8–10",
    partE: "11",
    appA1: "12–13",
    appA2: "14–15",
    appA3: "16–20",
    appA4: "21–23",
    total: "23",
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>CPE 334 Final Project Delivery — Team BoyziBoys (Sec 31) — v3.0-final</title>
<style>
  @page {
    size: A4;
    margin: 13mm 11mm 13mm 11mm;
  }
  * { box-sizing: border-box; }
  body {
    font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif;
    font-size: 8.2pt;
    line-height: 1.32;
    color: #0f172a;
    margin: 0;
    padding: 0;
  }
  .page-break { page-break-before: always; break-before: page; }
  .avoid-break { page-break-inside: avoid; break-inside: avoid; }

  /* Cover Banner */
  .banner {
    background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
    color: #f8fafc;
    padding: 12px 15px;
    border-radius: 6px;
    border-bottom: 3px solid #ea580c;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    margin-bottom: 10px;
  }
  .banner-kicker {
    font-size: 6.8pt;
    letter-spacing: 0.7px;
    text-transform: uppercase;
    color: #cbd5e1;
    font-weight: 600;
  }
  .banner h1 {
    font-size: 15.5pt;
    margin: 2px 0 3px 0;
    line-height: 1.15;
    color: #ffffff;
  }
  .banner-sub {
    font-size: 8.4pt;
    color: #e2e8f0;
  }
  .banner-meta {
    text-align: right;
    font-size: 7.4pt;
    color: #cbd5e1;
    white-space: nowrap;
  }
  .banner-tag {
    display: inline-block;
    background: #ea580c;
    color: #ffffff;
    font-family: Consolas, monospace;
    font-weight: 700;
    font-size: 8pt;
    padding: 2px 7px;
    border-radius: 4px;
    margin-bottom: 3px;
  }

  /* Section Headings */
  .part-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    border-bottom: 2px solid #0f172a;
    padding-bottom: 3px;
    margin: 0 0 7px 0;
  }
  .part-header h2 {
    font-size: 11.5pt;
    margin: 0;
    color: #0f172a;
  }
  .pts-pill {
    background: #fff7ed;
    color: #c2410c;
    border: 1px solid #fdba74;
    font-weight: 700;
    font-size: 7.5pt;
    padding: 1px 7px;
    border-radius: 10px;
  }
  h3 {
    font-size: 9pt;
    color: #1e3a8a;
    margin: 8px 0 4px 0;
    border-left: 3px solid #2563eb;
    padding-left: 6px;
  }
  h4 {
    font-size: 8.2pt;
    color: #0f172a;
    margin: 5px 0 2px 0;
  }
  p { margin: 0 0 5px 0; }
  ul { margin: 2px 0 5px 15px; padding: 0; }
  li { margin-bottom: 2px; }

  /* Grid & Cards */
  .grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin-bottom: 7px;
  }
  .grid-2-wide {
    display: grid;
    grid-template-columns: 0.92fr 1.08fr;
    gap: 8px;
    margin-bottom: 7px;
  }
  .card {
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    padding: 6px 8px;
    background: #f8fafc;
  }
  .card-title {
    font-size: 8pt;
    font-weight: 700;
    color: #1e3a8a;
    margin-bottom: 4px;
    border-bottom: 1px solid #e2e8f0;
    padding-bottom: 2px;
  }

  /* Tables */
  table {
    width: 100%;
    border-collapse: collapse;
    margin-bottom: 6px;
    font-size: 7.4pt;
  }
  th, td {
    border: 1px solid #cbd5e1;
    padding: 3px 4.5px;
    text-align: left;
    vertical-align: top;
  }
  th {
    background: #0f172a;
    color: #f8fafc;
    font-weight: 600;
    font-size: 7.2pt;
  }
  tr:nth-child(even) td { background: #f8fafc; }
  .tbl-orange th { background: #c2410c; }
  .tbl-blue th { background: #1e3a8a; }
  .tbl-compact { font-size: 6.9pt; }
  .tbl-compact th, .tbl-compact td { padding: 2.2px 3.8px; }

  /* Badges & Code */
  code {
    font-family: Consolas, "Courier New", monospace;
    font-size: 7pt;
    background: #f1f5f9;
    padding: 0.5px 3px;
    border-radius: 3px;
    color: #0f172a;
  }
  pre {
    background: #0f172a;
    color: #e2e8f0;
    font-family: Consolas, "Courier New", monospace;
    font-size: 6.7pt;
    line-height: 1.28;
    padding: 6px 8px;
    border-radius: 4px;
    margin: 3px 0 6px 0;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .badge {
    display: inline-block;
    font-weight: 700;
    font-size: 6.6pt;
    padding: 1px 4.5px;
    border-radius: 3px;
    white-space: nowrap;
  }
  .b-green { background: #dcfce7; color: #166534; border: 1px solid #86efac; }
  .b-blue { background: #dbeafe; color: #1e40af; border: 1px solid #93c5fd; }
  .b-amber { background: #fef3c7; color: #92400e; border: 1px solid #fcd34d; }
  .b-red { background: #fee2e2; color: #991b1b; border: 1px solid #fca5a5; }
  .b-gray { background: #f1f5f9; color: #334155; border: 1px solid #cbd5e1; }

  /* Figures */
  .fig-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 7px;
    margin-bottom: 6px;
  }
  .fig-box {
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    padding: 4px;
    background: #ffffff;
  }
  .fig-box img {
    width: 100%;
    height: auto;
    display: block;
    border: 1px solid #e2e8f0;
    border-radius: 3px;
  }
  .fig-cap {
    font-size: 6.9pt;
    color: #334155;
    margin-top: 3px;
    line-height: 1.25;
  }
  .note-box {
    background: #eff6ff;
    border: 1px solid #bfdbfe;
    border-left: 3px solid #2563eb;
    border-radius: 4px;
    padding: 5px 7px;
    font-size: 7.4pt;
    margin-bottom: 6px;
  }
  .warn-box {
    background: #fffbeb;
    border: 1px solid #fde68a;
    border-left: 3px solid #d97706;
    border-radius: 4px;
    padding: 5px 7px;
    font-size: 7.4pt;
    margin-bottom: 6px;
  }
  .contract-box {
    border: 1px solid #cbd5e1;
    border-radius: 5px;
    padding: 5px 7px;
    margin-bottom: 6px;
    background: #ffffff;
  }
  .contract-hdr {
    background: #f1f5f9;
    border-left: 3px solid #1e3a8a;
    padding: 3px 6px;
    font-weight: 700;
    font-size: 7.6pt;
    color: #0f172a;
    margin-bottom: 4px;
  }
</style>
</head>
<body>

<!-- ==================== PAGE 1: COVER & NAVIGATION ==================== -->
<section id="cover">
  <div class="banner">
    <div>
      <div class="banner-kicker">KMUTT • CPE 334 Introduction to Software Engineering in the Age of AI Agents • Semester 1/2026</div>
      <h1>Final Project Delivery — Complete Integrated &amp; Verified Release</h1>
      <div class="banner-sub">Theme 2: Equipment Inventory &amp; Borrowing System &nbsp;|&nbsp; Team BoyziBoys (Section 31) &nbsp;|&nbsp; 100 Points</div>
    </div>
    <div class="banner-meta">
      <div class="banner-tag">v3.0-final</div><br/>
      Commit: <code>846f105</code><br/>
      Date: 12 Dec 2026
    </div>
  </div>

  <div class="grid-2-wide">
    <div class="card">
      <div class="card-title">Students, Identification &amp; 3-Sprint Participation</div>
      <table class="tbl-compact" style="margin-bottom:3px;">
        <thead><tr><th>Student</th><th>Student ID</th><th>GitHub</th><th>3-Sprint Contributions</th></tr></thead>
        <tbody>
          <tr>
            <td><strong>DUBROEUCQ<br/>Baptiste</strong></td>
            <td><code>69540460002</code></td>
            <td><code>@Bptdbr</code></td>
            <td>S1: Auth/RBAC (F-01/02), SDS, Docker/GCP (Lab 5). S2: SRS/Matrix, F-09/F-10 backend+UI, F-11 D2 slice, D2 PDF. S3: Contracts v1.1 (<code>S3-03</code>), F-13 errors (<code>S3-09</code>), Restart persistence (<code>S3-11</code>), S3 E2E (<code>S3-12</code>), Access matrix (<code>S3-13</code>), README/Docs/Traceability v3.0 (<code>S3-14,15,19</code>).</td>
          </tr>
          <tr>
            <td><strong>LEPOUTRE<br/>Léo</strong></td>
            <td><code>69540460045</code></td>
            <td><code>@LeoMin13</code></td>
            <td>S1: SRS, Catalog/Request/Checkout/Consultation (F-03..06), UI shell. S2: Setup, F-07/F-08 backend+UI, E2E, Release <code>v2.0-sprint2</code>. S3: Setup (<code>S3-01</code>), F-11 categories &amp; 500-item perf/indexes (<code>S3-04,05</code>), F-12 summary backend+UI (<code>S3-06,07</code>), F-13 WCAG AA &amp; UI states (<code>S3-08,10</code>), RC &amp; Final Release <code>v3.0-final</code> (<code>S3-17,18</code>), Final PDF assembly (<code>S3-21</code>).</td>
          </tr>
        </tbody>
      </table>
      <div style="font-size:6.8pt;color:#475569;">Shared decisions <code>D-01..D-32</code> &amp; mandatory cross-peer PR reviews on every Sprint 1–3 Issue (zero self-approvals).</div>
    </div>

    <div class="card">
      <div class="card-title">Assessed Artifacts &amp; Immutable Release Provenance</div>
      <table class="tbl-compact" style="margin-bottom:0;">
        <tbody>
          <tr><th style="width:28%;">Repository</th><td><a href="https://github.com/Bptdbr/cpe334-inventory-borrowing">https://github.com/Bptdbr/cpe334-inventory-borrowing</a> (public)</td></tr>
          <tr><th>Final Tag &amp; Commit</th><td><code>v3.0-final</code> &rarr; <code>846f105cae4434f694825c1c470d89b871f9c79c</code> (<code>main</code>, PR <code>#140</code>)</td></tr>
          <tr><th>Prior Release Tags</th><td><code>v1.0-sprint1</code> (<code>f5475dd</code>) &bull; <code>v2.0-sprint2</code> (<code>8b1c23d</code>) &bull; <code>v3.0-rc1</code> (<code>e7f4e74</code>)</td></tr>
          <tr><th>Live GCP App</th><td><a href="https://s9bc98308-4d7hbszvwq-as.a.run.app">https://s9bc98308-4d7hbszvwq-as.a.run.app</a> (Rev: <code>s9bc98308-00013-qzf</code>, 100%)</td></tr>
          <tr><th>Image Digest &amp; CD</th><td><code>asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s9bc98308/s9bc98308@sha256:867b3ccbe24efbd56a6c4d7d44bbedd610b5597ab50eaad964b29100ba55ad29</code> &bull; Run <code>#48548789718</code> (PASS)</td></tr>
          <tr><th>Automated Suite</th><td><strong>206/206 PASS</strong> (170 Vitest + 32 Playwright E2E + 4 deploy unit; 0 failed, 0 skipped)</td></tr>
        </tbody>
      </table>
    </div>
  </div>

  <h3>Contents &amp; Page-Based Navigation Table (Total: ${p.total} Pages — Self-Contained)</h3>
  <table class="tbl-orange">
    <thead><tr><th style="width:14%;">Rubric Part</th><th style="width:5%;">Pts</th><th style="width:9%;">Pages</th><th style="width:45%;">Self-Contained Contents Included Directly in This PDF</th><th style="width:27%;">Key Tracked IDs</th></tr></thead>
    <tbody>
      <tr><td><strong>Cover &amp; Index</strong></td><td>—</td><td>p. ${p.cover}</td><td>Team/IDs, 3-sprint participation, immutable tag/digest, navigation &amp; checklist self-audit</td><td><code>v3.0-final</code>, <code>846f105</code>, <code>S3-01..21</code></td></tr>
      <tr><td><strong>Part A</strong></td><td><strong>35</strong></td><td>p. ${p.partA}</td><td>Complete 3-sprint feature table, 4 captioned <code>v3.0-final</code> UI demos (persistence, overdue, rejection, 403), live GCP + backend/API enforcement JSON (401/403/404/409/400/200)</td><td><code>F-01..14</code>, <code>AC-01..99</code>, <code>BR-01..18</code>, <code>NFR-01,03,05</code></td></tr>
      <tr><td><strong>Part B</strong></td><td><strong>15</strong></td><td>p. ${p.partB}</td><td>3-sprint release &amp; change history, Sprint 3 TDD Red&rarr;Green table with SHAs, 2 cross-sprint Issue&rarr;PR&rarr;Review&rarr;Staging&rarr;Release chains (S2 + S3), AI-use declaration</td><td><code>CHG-01..04</code>, <code>D-01..32</code>, <code>S2-10</code>, <code>S3-04..09</code></td></tr>
      <tr><td><strong>Part C</strong></td><td><strong>20</strong></td><td>p. ${p.partC}</td><td>Final requirements coverage summary (55/55 Verified), NFR measurements vs targets, &amp; page-indexed links to complete embedded engineering documents (Appendices A1–A4)</td><td><code>FR-01..22</code>, <code>BR-01..18</code>, <code>NFR-01..15</code></td></tr>
      <tr><td><strong>Part D</strong></td><td><strong>20</strong></td><td>p. ${p.partD}</td><td>Final build/Vitest/Playwright/CI output (206/206), 2 embedded test excerpts, UAT records (<code>L6-01</code>, <code>S3-16</code>), defect/debt closure, Cloud Run smoke/durability, DoD review &amp; setup summary</td><td><code>TEST-01..170</code>, <code>DEF-S1-01..04</code>, <code>L5..L7</code>, <code>DoD #1..19</code></td></tr>
      <tr><td><strong>Part E</strong></td><td><strong>10</strong></td><td>p. ${p.partE}</td><td>Demonstration video (&le; 4 min) access reference, assessed release, presenters &amp; timestamp index</td><td><code>S3-20</code>, <code>v3.0-final</code></td></tr>
      <tr><td><strong>Appendix A1</strong></td><td><em>(C)</em></td><td>p. ${p.appA1}</td><td>Complete Final Software Requirements Specification (<code>docs/srs.md</code> v2.1)</td><td><code>FR-01..22</code>, <code>BR-01..18</code>, <code>NFR-01..15</code></td></tr>
      <tr><td><strong>Appendix A2</strong></td><td><em>(C)</em></td><td>p. ${p.appA2}</td><td>Complete Final Feature Inventory (v2.1) &amp; System-Level SDS (v2.0: architecture, 6 migrations, API matrix)</td><td><code>F-01..14</code>, <code>SYS-01..02</code></td></tr>
      <tr><td><strong>Appendix A3</strong></td><td><em>(C)</em></td><td>p. ${p.appA3}</td><td>Complete Feature Contracts <code>F-01..F-13</code> with Rules, API, UI, Permissions, AC &amp; STS</td><td><code>AC-01..99</code>, <code>TEST-01..170</code></td></tr>
      <tr><td><strong>Appendix A4</strong></td><td><em>(C)</em></td><td>p. ${p.appA4}</td><td>Complete Final Requirements-to-Verification Traceability Matrix (<code>docs/traceability.md</code> v3.0 on <code>846f105</code>)</td><td><code>55/55 Verified</code>, <code>G-12..15</code></td></tr>
    </tbody>
  </table>

  <h3>Submission Checklist Self-Audit (Final Delivery Section 5)</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:48%;">Checklist Criterion</th><th style="width:12%;">Status</th><th style="width:40%;">Where Verified in This PDF</th></tr></thead>
    <tbody>
      <tr><td>PDF contains every required part (A–E, 100 pts) &amp; page-based navigation table</td><td><span class="badge b-green">MET</span></td><td>Navigation table above (p. 1); Parts A–E (p. ${p.partAStart}–${p.partEEnd}).</td></tr>
      <tr><td>Full required engineering documents &amp; selected evidence appear inside PDF</td><td><span class="badge b-green">MET</span></td><td>Complete SRS, Features, SDS, Contracts F-01..13, Matrix v3.0 in Appendices A1–A4 (p. ${p.appStart}–${p.total}).</td></tr>
      <tr><td>Feature &amp; requirement statuses disclose incomplete, failed, skipped, or debt</td><td><span class="badge b-green">MET</span></td><td>0 failed/skipped tests; <code>F-14</code> superseded (<code>CHG-01</code>); <code>DEF-S1-04</code>, <code>L5-F01..05</code>, <code>G-15</code> &amp; <code>S3-16</code> UAT status explicitly disclosed (p. ${p.partD}).</td></tr>
      <tr><td>Program, test, CI &amp; deployment evidence identify assessed versions</td><td><span class="badge b-green">MET</span></td><td>All evidence tied to <code>v3.0-final</code> (<code>846f105</code>), CD Run <code>#48548789718</code>, Cloud Run rev <code>s9bc98308-00013-qzf</code>.</td></tr>
      <tr><td>Submitted release is on <code>main</code>, accessible, deployed &amp; reproducible</td><td><span class="badge b-green">MET</span></td><td><code>main</code> @ <code>846f105</code> = Cloud Run digest <code>sha256:867b3ccbe...</code>; setup summary p. ${p.partD}.</td></tr>
      <tr><td>Relevant UAT/change findings and known defects or debt are accounted for</td><td><span class="badge b-green">MET</span></td><td><code>CHG-01..04</code> (p. ${p.partB}), <code>L6-01</code> &amp; <code>S3-16</code> UAT + <code>DEF-S1-01..04</code> register (p. ${p.partD}).</td></tr>
      <tr><td>YouTube video link (&le; 4 min) with view permissions for anyone with link</td><td><span class="badge b-green">MET</span></td><td>Part E (p. 8): <a href="${YOUTUBE_URL}">${YOUTUBE_URL}</a> (unlisted, anyone with link).</td></tr>
    </tbody>
  </table>
</section>

<!-- ==================== PART A: FINAL WORKING PRODUCT (35 PTS) ==================== -->
<section id="part-a" class="page-break">
  <div class="part-header">
    <h2>Part A — Final Working Product</h2>
    <span class="pts-pill">35 Points</span>
  </div>

  <h3>A.1 Complete Three-Sprint Feature Completion Table (Assessed Release: <code>v3.0-final</code> / <code>846f105</code>)</h3>
  <table class="tbl-compact">
    <thead>
      <tr>
        <th style="width:12%;">Feature</th>
        <th style="width:6%;">Spr</th>
        <th style="width:11%;">AC Range</th>
        <th style="width:31%;">Implemented Artifacts (Backend, DB &amp; Frontend)</th>
        <th style="width:27%;">Executed Verification on <code>846f105</code></th>
        <th style="width:13%;">Status / Release</th>
      </tr>
    </thead>
    <tbody>
      <tr><td><strong>F-01</strong> Auth</td><td>S1</td><td><code>AC-01..09</code></td><td><code>auth.*</code> (Argon2id, HS256 JWT 60m, <code>revoked_tokens</code>), <code>LoginPage.tsx</code></td><td>Unit <code>password(1)</code> + Int <code>auth(12)</code> + E2E <code>auth-shell(5)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-02</strong> AuthZ</td><td>S1</td><td><code>AC-10..19</code></td><td><code>authenticate</code>, <code>requireRole</code>, service ownership guards (401/403/404)</td><td>Int <code>access-control(6)</code> + <code>authorization(8)</code> + <code>post-s1-matrix(6)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-03</strong> Catalog</td><td>S1</td><td><code>AC-20..28</code></td><td><code>catalog.*</code>, <code>prisma/seed.ts</code> (repeatable), <code>CatalogPage.tsx</code></td><td>Int <code>catalog(10)</code> + <code>seed-password(1)</code> + <code>restart-persistence(3)</code> + E2E</td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-04</strong> Request</td><td>S1</td><td><code>AC-29..36</code></td><td><code>requests.*</code>, partial unique index <code>(item_id, borrower_id) WHERE PENDING</code></td><td>Int <code>requests(13)</code> + <code>database-indexes(3)</code> + E2E <code>domain</code> &amp; <code>f13</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-05</strong> Checkout</td><td>S1</td><td><code>AC-37..46</code></td><td>Atomic <code>$transaction</code> (<code>Loan:ACTIVE</code>, <code>Req:FULFILLED</code>, <code>Item:ON_LOAN</code>)</td><td>Unit <code>checkout.service(3)</code> + Int <code>checkout(10)</code> + E2E <code>sprint1-continuity</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-06</strong> Consult</td><td>S1</td><td><code>AC-47..55</code></td><td>Scoped <code>/requests/mine</code>, <code>/requests</code>, <code>/loans/mine</code>, <code>/loans</code>, <code>MyRequestsPage</code></td><td>Int <code>consultation(10)</code> + E2E <code>domain(5)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-07</strong> Return</td><td>S2</td><td><code>AC-56..62</code></td><td>Migration <code>20261205</code>, <code>POST /api/loans/:id/return</code> atomic tx, <code>ManageLoansPage</code></td><td>Unit <code>return.service(1)</code> + Int <code>return(9)</code> + E2E <code>f07(2)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-08</strong> Due/Overdue</td><td>S2</td><td><code>AC-63..68</code></td><td><code>lib/clock.ts</code>, <code>due_at</code> backfill, <code>dueDays 1..30</code>, read-time <code>isLoanOverdue</code></td><td>Unit <code>overdue(2)</code> + Int <code>due-date-overdue(5)</code> + E2E <code>f08(2)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-09</strong> Reject/Cancel</td><td>S2</td><td><code>AC-69..76</code></td><td>Migration <code>20261206000000</code>, <code>/reject</code> (reason 1..500) &amp; <code>/cancel</code>, UI inline confirm</td><td>Unit <code>request-reject.schema(1)</code> + Int <code>reject-cancel(12)</code> + E2E <code>f09(3)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-10</strong> Lifecycle</td><td>S2</td><td><code>AC-77..84</code></td><td>Migration <code>20261206000100</code>, <code>PATCH /items/:id</code>, <code>POST /status</code> (<code>MAINT/RETIRED</code>)</td><td>Unit <code>item-lifecycle.schema(2)</code> + Int <code>item-lifecycle(12)</code> + E2E <code>f10(5)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-11</strong> Search, Cat &amp; Perf</td><td>S3</td><td><code>AC-85..91</code></td><td>Migrations <code>20261210000000</code> (<code>category</code>) &amp; <code>20261210000100</code> (3 indexes), <code>?q=&amp;status=&amp;category=&amp;page=&amp;pageSize=</code>, <code>LoansFilterBar</code></td><td>Unit <code>search-filter(2)</code> + <code>item-category(3)</code> + <code>catalog-pagination(3)</code> + Int <code>search-filter(7)</code> + <code>item-category(2)</code> + <code>catalog-perf(2)</code> + E2E <code>search-filter(2)</code> + <code>f11-f12(2)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-12</strong> Summary</td><td>S3</td><td><code>AC-92..95</code></td><td><code>inventory.service.ts</code> (<code>Clock</code>), <code>GET /api/inventory/summary</code>, <code>InventorySummaryPage</code></td><td>Unit <code>inventory-summary(1)</code> + Int <code>inventory-summary(5)</code> + E2E <code>f12(1)</code> + <code>f11-f12(2)</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-13</strong> Hardening &amp; A11y</td><td>S3</td><td><code>AC-96..99</code></td><td>WCAG AA CSS tokens + visible labels (<code>index.css</code>, <code>ManageRequestsPage</code>), <code>400 INVALID_JSON</code> + <code>500</code> sanitizer, Retry states</td><td>Unit <code>error-handler(4)</code> + Int <code>error-handling(3)</code> + E2E <code>f13-a11y(2)</code> + <code>f13-ui-states(2)</code> + full suite <code>206/206</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>F-14</strong> Req Approval</td><td>S2</td><td><em>Merged</em></td><td>Superseded by <code>D-22 / CHG-01</code> (no intermediate <code>APPROVED</code> step; rejection in <code>F-09</code>)</td><td>Verified via <code>F-09</code> &amp; <code>sprint1-continuity.spec.ts</code></td><td><span class="badge b-gray">SUPERSEDED</span> <code>CHG-01</code></td></tr>
      <tr><td><strong>SYS-01/02</strong> Infra/UI</td><td>S1–3</td><td><code>NFR-04,07,10,15</code></td><td>Docker multi-stage, <code>ci-docker.yml</code>, <code>deploy.yml</code> (WIF), <code>Loading/Empty/ErrorState</code></td><td>Unit <code>config(2)</code> + <code>ready(2)</code> + <code>static-serve(3)</code> + <code>deploy/tests(4)</code> + CD Run <code>#48548789718</code></td><td><span class="badge b-green">ACCEPTED</span> <code>v3.0-final</code></td></tr>
    </tbody>
  </table>

  <h3>A.2 Selected Final Program Demonstrations on <code>v3.0-final</code> (<code>846f105</code>)</h3>
  <p>All captures below were executed on the final release build <code>v3.0-final (846f105)</code> backed by PostgreSQL 16 (identical single-origin Express+SPA serving as Cloud Run rev <code>s9bc98308-00013-qzf</code>), proving integrated S1–S3 workflows, reload persistence, read-time overdue derivation, business rule rejections, WCAG 2.1 AA contrast/labels, and backend RBAC enforcement.</p>

  <div class="fig-grid">
    <div class="fig-box avoid-break">
      <img src="${fig1}" alt="Fig 1 F-11 Categories & F-10 Lifecycle" />
      <div class="fig-cap"><strong>Fig. 1 — F-11 Categories, Search/Filter &amp; F-10 Lifecycle Controls (<code>AC-85, 89, 90, 79, 96</code>):</strong> <em>Role:</em> <code>custodian1</code> on <code>/items</code>. <em>Start:</em> Seeded DB with categories assigned (<code>Oscilloscopes</code>, <code>Power &amp; Meters</code>) and <code>EQ-003</code> toggled to <code>MAINTENANCE</code>. <em>Expected/Actual:</em> Displays Add-item Category input, Search/Status/Category filter bar, textual WCAG AA badges (<code>ON_LOAN</code>, <code>AVAILABLE</code>, <code>MAINTENANCE</code>), and managed-only <code>Edit</code>/<code>Maintenance</code>/<code>Activate</code>/<code>Retire</code> controls. <em>Version:</em> <code>v3.0-final (846f105)</code>.</div>
    </div>
    <div class="fig-box avoid-break">
      <img src="${fig2}" alt="Fig 2 F-12 Inventory Summary" />
      <div class="fig-cap"><strong>Fig. 2 — F-12 Inventory Summary &amp; Read-Time Overdue Report (<code>FR-16, BR-03, BR-10, AC-92..95</code>):</strong> <em>Role:</em> <code>custodian1</code> on <code>/manage/summary</code>. <em>Start:</em> <code>custodian1</code> manages 4 items (<code>custodian2</code>'s 4 items excluded); <code>EQ-001</code> loan past <code>dueAt</code>. <em>Expected/Actual:</em> 6 scoped KPI cards (<code>Total: 4, Available: 2, On Loan: 1, Maintenance: 1, Retired: 0, Overdue: 1</code>) and Overdue Loans table ordered <code>dueAt ASC</code> with textual <code>OVERDUE</code> badge. <em>Version:</em> <code>v3.0-final (846f105)</code>.</div>
    </div>
  </div>
</section>

<section class="page-break">
  <div class="fig-grid">
    <div class="fig-box avoid-break">
      <img src="${fig3}" alt="Fig 3 Borrower /my Persisted State" />
      <div class="fig-cap"><strong>Fig. 3 — Persisted Data Retrieval After Reload: Overdue Loan &amp; Rejection Reason (<code>FR-07,14,19,22; AC-67,69,76,87</code>):</strong> <em>Role:</em> <code>borrower1</code> on <code>/my</code> after full browser reload. <em>Steps:</em> Logged in as <code>borrower1</code>, navigated to <code>/my</code>, executed hard reload. <em>Expected/Actual:</em> PostgreSQL-persisted <code>EQ-001</code> <code>ACTIVE</code> loan renders with <code>Due date</code> + <code>OVERDUE</code> badge and F-11 filter bar; <code>EQ-002</code> renders <code>REJECTED</code> badge + <code>Reason: Scheduled for annual calibration</code>. <em>Version:</em> <code>v3.0-final (846f105)</code>.</div>
    </div>
    <div class="fig-box avoid-break">
      <img src="${fig4}" alt="Fig 4 Borrower 403 on /manage/summary" />
      <div class="fig-cap"><strong>Fig. 4 — Backend Access Control Enforcement on Direct URL (<code>FR-16, NFR-01, AC-94, AC-95</code>):</strong> <em>Role:</em> <code>borrower1</code> navigating directly to <code>/manage/summary</code> (nav link is hidden for borrowers). <em>Expected/Actual:</em> Backend rejects <code>GET /api/inventory/summary</code> with <code>403 FORBIDDEN_ROLE</code>; UI renders plain-language <code>Access Forbidden — You are not allowed to do this.</code> state with safe navigation back to <code>/items</code>. <em>Version:</em> <code>v3.0-final (846f105)</code>.</div>
    </div>
  </div>

  <h3>A.3 Backend/API Protection, Business Rule Rejection &amp; Persistence Proof (<code>v3.0-final</code>, <code>846f105</code>)</h3>
  <p>A UI screenshot alone does not establish persistence or backend protection. Direct HTTP/JSON requests executed on <strong>2026-12-11</strong> against live GCP Cloud Run (<code>https://s9bc98308-4d7hbszvwq-as.a.run.app</code>, rev <code>s9bc98308-00013-qzf</code>) and PostgreSQL-backed <code>v3.0-final (846f105)</code> verify every access boundary, rule rejection, and uniform error envelope (<code>docs/evidence/sprint-3/api-evidence-v3.0-final.json</code>):</p>

<pre># 1. Live GCP Cloud Run — Anonymous Access Rejected (NFR-01, AC-10):
GET https://s9bc98308-4d7hbszvwq-as.a.run.app/api/items  (no Authorization header)
HTTP 401 -> {"error":{"code":"UNAUTHENTICATED","message":"Authentication is required."}}

# 2. Live GCP Cloud Run — Liveness &amp; Post-Deploy Smoke Check (NFR-15, Run #48548789718):
GET /health -> 200 {"status":"ok","timestamp":"2026-12-11T04:33:17.049Z"}
python deploy/smoke_test.py https://s9bc98308-4d7hbszvwq-as.a.run.app -> [PASS] /health, /api/ready, SPA /, Auth+Catalog (8 items) + logout

# 3. Forbidden Role on New Sprint 3 Endpoint (NFR-01, F-12 AC-94):
GET /api/inventory/summary  (Bearer borrower1)
HTTP 403 -> {"error":{"code":"FORBIDDEN_ROLE","message":"You are not allowed to do this."}}

# 4. Cross-Custodian Ownership Isolation (BR-03, BR-08, F-11 AC-90):
PATCH /api/items/{EQ-005}  {"category":"Unauthorized"}  (Bearer custodian1 on custodian2's item)
HTTP 404 -> {"error":{"code":"NOT_FOUND","message":"This record was not found."}}

# 5. Business Rule Rejection — Retire While On Loan (BR-12, BR-16, F-10 AC-81):
POST /api/items/{EQ-001}/status  {"status":"RETIRED"}  (Bearer custodian1; EQ-001 is ON_LOAN)
HTTP 409 -> {"error":{"code":"ITEM_ON_LOAN","message":"An item on loan cannot change status."}}

# 6. Uniform Malformed JSON Handling — Zero Stack Trace / SQL Leakage (NFR-05, F-13 AC-97, D-32):
POST /api/items  body="{ bad json"  (Bearer custodian1)
HTTP 400 -> {"error":{"code":"INVALID_JSON","message":"Malformed JSON request body."}}

# 7. Persisted Domain State &amp; Read-Time Overdue Calculation (FR-16, BR-03, BR-10, AC-92..93):
GET /api/inventory/summary  (Bearer custodian1)
HTTP 200 -> {"counts":{"totalItems":4,"available":2,"onLoan":1,"maintenance":1,"retired":0,"overdue":1},
  "overdueLoans":[{"id":"e5dab057-...","dueAt":"2026-12-08T04:33:15.293Z","checkedOutAt":"2026-11-16T05:28:42.246Z",
  "item":{"assetTag":"EQ-001","name":"Digital Oscilloscope 100MHz"},"borrower":{"username":"borrower1","displayName":"Alice Borrower"}}]}</pre>

  <div class="note-box">
    <strong>Sprint 1–3 End-to-End Continuity Summary:</strong> Every domain invariant — single active loan per item (<code>BR-01</code>, DB partial unique index), single pending request per borrower/item (<code>BR-06</code>), concurrent checkout/return/cancel race safety (<code>BR-05, NFR-13</code>), read-time overdue without persisted flags (<code>BR-10, D-24</code>), and zero borrower identity leakage in the catalog (<code>D-08</code>) — is enforced in PostgreSQL &amp; Express services and continuously verified by <code>frontend/e2e/sprint1-continuity.spec.ts</code> + 35 Vitest suites on <code>v3.0-final (846f105)</code>.
  </div>
</section>

<!-- ==================== PART B: ENGINEERING PROCESS & TEAM EVIDENCE (15 PTS) ==================== -->
<section id="part-b" class="page-break">
  <div class="part-header">
    <h2>Part B — Engineering Process &amp; Team Evidence</h2>
    <span class="pts-pill">15 Points</span>
  </div>

  <h3>B.1 Three-Sprint Release, Staging Governance &amp; Approved Baseline Revisions</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:15%;">Milestone / Tag</th><th style="width:12%;">Commit / PR</th><th style="width:12%;">Date</th><th style="width:41%;">Scope Delivered &amp; Governance</th><th style="width:20%;">Verification &amp; Deploy</th></tr></thead>
    <tbody>
      <tr><td><strong>Sprint 1</strong><br/><code>v1.0-sprint1</code></td><td><code>f5475dd</code><br/>PR <code>#32/#34</code></td><td>7 Nov 2026</td><td>Core domain <code>F-01..F-06</code>, SRS v1.1, System SDS v1.0, <code>sprint-1-staging</code> &rarr; <code>main</code> (<code>8b56e5a</code>).</td><td>Vitest + E2E green; accepted baseline.</td></tr>
      <tr><td><strong>Lab 5–6</strong><br/>Cloud &amp; UAT</td><td><code>9117364</code><br/>PR <code>#61</code></td><td>Nov 2026</td><td>Multi-stage Dockerfile, <code>ci-docker.yml</code>, WIF <code>deploy.yml</code>, Cloud Run + Cloud SQL, Lab 6 cross-team UAT (<code>L6-01</code>).</td><td>CI/CD live; 0 UAT defects.</td></tr>
      <tr><td><strong>Sprint 2</strong><br/><code>v2.0-sprint2</code></td><td><code>8b1c23d</code><br/>PR <code>#100/#101</code></td><td>6 Dec 2026</td><td><code>F-07..F-10</code>, <code>F-11</code> D2 slice (<code>FR-15, FR-22</code>), <code>CHG-01..03</code> (<code>D-22..27</code>), contracts <code>F-07..13</code>.</td><td>138 Vitest + 25 E2E; Cloud Run <code>00011-z8m</code>.</td></tr>
      <tr><td><strong>Sprint 3 RC</strong><br/><code>v3.0-rc1</code></td><td><code>e7f4e74</code><br/>PR <code>#126..139</code></td><td>10 Dec 2026</td><td><code>F-11</code> categories/indexes/pagination, <code>F-12</code> summary, <code>F-13</code> WCAG AA/errors/UI states, <code>DEF-S1-01..03</code> closed, <code>CHG-04</code> (<code>D-28..32</code>).</td><td>170 Vitest + 32 E2E + 4 deploy = 206/206 PASS.</td></tr>
      <tr><td><strong>Final Release</strong><br/><code>v3.0-final</code></td><td><code>846f105</code><br/>PR <code>#140</code></td><td>10–11 Dec 2026</td><td><code>sprint-3-staging</code> &rarr; <code>main</code>, annotated tag <code>v3.0-final</code>, <code>S3-19</code> Traceability v3.0 (PR <code>#141</code>), <code>S3-21</code> Final PDF.</td><td>CD Run <code>#48548789718</code> PASS; Cloud Run <code>00013-qzf</code>.</td></tr>
    </tbody>
  </table>
  <p style="font-size:7.3pt;"><strong>Approved Baseline Revisions (<code>docs/change-register.md</code> v2.0):</strong> <code>CHG-01</code> (<code>D-22</code>: consolidated <code>F-14</code> into <code>F-09</code>, removing redundant <code>APPROVED</code> state while preserving S1 direct checkout); <code>CHG-02</code> (<code>D-24</code>: immutable <code>due_at</code> + read-time overdue via injectable <code>Clock</code>); <code>CHG-03</code> (PR <code>#62</code>: CI gate on staging branches, CD <code>main</code>-only); <code>CHG-04</code> (<code>S3-03</code> PR <code>#127</code>, <code>D-28..D-32</code>: pinned nullable <code>category VARCHAR(50)</code>, optional pagination, non-unique search indexes, canonical F-12 payload, and <code>400 INVALID_JSON</code> + WCAG AA checks before Sprint 3 code).</p>

  <h3>B.2 Meaningful Sprint 3 TDD Red &rarr; Green Evidence (Tests Committed Before Implementation)</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:13%;">Issue (Feature)</th><th style="width:13%;">Red Commit</th><th style="width:33%;">Observed Red Failure (Expected Reason)</th><th style="width:15%;">Green Commit / PR</th><th style="width:26%;">Observed Green Suite &amp; Build</th></tr></thead>
    <tbody>
      <tr><td><strong>S3-04</strong> (<code>F-11</code> Cat)</td><td><code>56e98d8</code></td><td>2 files failed, 5/5 tests failed: <code>category</code> column absent in Prisma/API, <code>?category=</code> ignored, schema missing.</td><td><code>62b4c1b</code><br/>(PR <code>#128</code>)</td><td>143 Vitest + 25 E2E PASS (0 fail, 0 skip).</td></tr>
      <tr><td><strong>S3-06</strong> (<code>F-12</code> API)</td><td><code>16c5c1d</code></td><td>2 files failed: 5 integration tests returned <code>404</code> on <code>/api/inventory/summary</code>; unit service module missing.</td><td><code>4d1449a</code><br/>(PR <code>#129</code>)</td><td>149 Vitest + 25 E2E PASS (0 fail, 0 skip).</td></tr>
      <tr><td><strong>S3-05</strong> (<code>F-11</code> Perf)</td><td><code>e732208</code></td><td>2 files failed (4 failed / 1 passed): search indexes missing in <code>pg_indexes</code>; <code>?page=&amp;pageSize=</code> returned array instead of paginated object.</td><td><code>ec123c1</code><br/>(PR <code>#130</code>)</td><td>154 Vitest (500-item test <code>446 ms</code> &lt; <code>500 ms</code>) + 25 E2E PASS.</td></tr>
      <tr><td><strong>S3-07</strong> (<code>F-12</code> UI)</td><td><code>e3b5c3c</code></td><td>1/1 Playwright failed: <code>/manage/summary</code> route &amp; KPI cards absent.</td><td><code>59076bc</code><br/>(PR <code>#131</code>)</td><td>154 Vitest + 26 E2E PASS (0 fail, 0 skip).</td></tr>
      <tr><td><strong>S3-08</strong> (<code>F-13</code> A11y)</td><td><code>26a42bc</code></td><td>2/2 Playwright failed: caught real WCAG violations — <code>.alert-success</code> (<code>4.47:1</code>), <code>.status-pending</code> (<code>4.43:1</code>) &lt; <code>4.5:1</code>, and unlabeled <code>due-days-input</code>.</td><td><code>ac33118</code><br/>(PR <code>#132</code>)</td><td>154 Vitest + 28 E2E PASS (all pairs &ge; <code>4.5:1</code> &amp; 100% labels).</td></tr>
      <tr><td><strong>S3-09</strong> (<code>F-13</code> Err)</td><td><code>00850ed</code><br/><code>tdd-s3-09-red.txt</code></td><td>2 files failed (2 failed / 5 passed): malformed JSON returned <code>500</code> instead of uniform <code>400 INVALID_JSON</code> (<code>AC-97</code>).</td><td>PR <code>#133</code><br/><code>tdd-s3-09-green.txt</code></td><td>33 files, 161 Vitest + 28 E2E PASS; Vite 49 mod exit 0.</td></tr>
    </tbody>
  </table>

  <h3>B.3 Two Selected Cross-Sprint Issue &rarr; Branch &rarr; Peer Review &rarr; Staging &rarr; Release Chains</h3>
  <div class="grid-2">
    <div class="card avoid-break">
      <div class="card-title">Chain 1 (Sprint 2) — Issue S2-10 (#85): F-10 Item Lifecycle (Author: Baptiste | Reviewer: Léo)</div>
      <ol style="margin:2px 0 0 14px;padding:0;font-size:7.2pt;">
        <li><strong>Contract First (5 Dec):</strong> <code>S2-05 (#68)</code> contract committed &amp; merged via PR <code>#74</code> (<code>8779742</code>) into <code>sprint-2-staging</code> before any code.</li>
        <li><strong>TDD Feature Branch (6 Dec):</strong> <code>feat/S2-10-F-10-item-lifecycle</code> &rarr; Red (12 failed: <code>PATCH</code>/<code>/status</code> 404) &rarr; Green <code>26e0d8e</code> (PR <code>#93</code>, 129 Vitest pass). Additive <code>ItemStatus</code> migration stacked cleanly after <code>S2-09</code>.</li>
        <li><strong>Substantive Peer Review (Léo):</strong> Reviewed PR <code>#93</code> &amp; UI PR <code>#95</code> verifying <code>404</code> non-managing custodian scope (<code>BR-08</code>), <code>409 ITEM_ON_LOAN</code>, terminal <code>RETIRED</code> immutability (<code>BR-17</code>), inline confirm guard, and <code>test-id</code> parity with E2E.</li>
        <li><strong>Staging &amp; Release (6 Dec):</strong> E2E PR <code>#97</code> (<code>b7c65e2</code>) passed 138 Vitest + 25 E2E &rarr; merged via PR <code>#100/#101</code> to <code>main</code> tag <code>v2.0-sprint2</code> (<code>8b1c23d</code>) &amp; Cloud Run <code>00011-z8m</code>.</li>
      </ol>
    </div>
    <div class="card avoid-break">
      <div class="card-title">Chain 2 (Sprint 3) — Issues S3-06 (#110) &amp; S3-07 (#111): F-12 Summary (Author: Léo | Reviewer: Baptiste)</div>
      <ol style="margin:2px 0 0 14px;padding:0;font-size:7.2pt;">
        <li><strong>Contract Revision First (10 Dec):</strong> <code>S3-03 (#107)</code> PR <code>#127</code> updated <code>F-12</code> contract to v1.1 &amp; recorded <code>D-31</code> (canonical <code>counts</code> keys + <code>dueAt ASC</code> sort) before implementation.</li>
        <li><strong>TDD Branches (10 Dec):</strong> <code>feat/S3-06-F-12-inventory-summary</code> (Red <code>16c5c1d</code> &rarr; Green <code>4d1449a</code>, PR <code>#129</code>) &amp; <code>feat/S3-07-F-12-summary-ui</code> (Red <code>e3b5c3c</code> &rarr; Green <code>59076bc</code>, PR <code>#131</code>).</li>
        <li><strong>Substantive Peer Review (Baptiste):</strong> Reviewed PR <code>#129</code> &amp; <code>#131</code> checking strict <code>managed_by = caller.id</code> scoping (<code>BR-03</code>), injectable <code>Clock</code> deterministic boundary (<code>TEST-163</code>), <code>403</code> borrower guard, and Retry state on <code>/manage/summary</code>; added cross-feature E2E in <code>S3-12</code> (PR <code>#136</code>).</li>
        <li><strong>Staging &amp; Final Release (10 Dec):</strong> Integrated on <code>sprint-3-staging</code> (<code>v3.0-rc1</code> <code>e7f4e74</code>, 206/206 pass) &rarr; PR <code>#140</code> to <code>main</code> &rarr; tag <code>v3.0-final</code> (<code>846f105</code>) &rarr; Cloud Run CD Run <code>#48548789718</code>.</li>
      </ol>
    </div>
  </div>

  <h3>B.4 Brief AI-Use Declaration (Stated Once per Section 4.1)</h3>
  <div class="note-box" style="margin-bottom:0;">
    <strong>Tools Used:</strong> Claude / Anthropic &amp; Antigravity coding agent assistants operated by both Baptiste (<code>@Bptdbr</code>) and Léo (<code>@LeoMin13</code>). <strong>How Used:</strong> Strictly bounded to one GitHub Issue at a time under our team agent rules: drafting/revising contracts before code, authoring unit/integration/E2E tests first (Red commits verified locally), proposing minimal Prisma/Express/React implementations (Green verified), auditing WCAG contrast/error handlers, and assembling this self-contained PDF. <strong>Human Verification:</strong> Both students directly executed every command, inspected real Red/Green Vitest &amp; Playwright counts, verified GCP Cloud Run deployments/smoke checks, and performed mandatory cross-peer PR reviews before merging (zero self-approvals; see Cover p. ${p.cover} for full contribution split).
  </div>
</section>

<!-- ==================== PART C: FINAL REQUIREMENTS & TRACEABILITY OVERVIEW (20 PTS) ==================== -->
<section id="part-c" class="page-break">
  <div class="part-header">
    <h2>Part C — Final Requirements &amp; Verification Traceability</h2>
    <span class="pts-pill">20 Points</span>
  </div>

  <p>Every baseline requirement across all three sprints (<strong>22 Functional Requirements</strong> <code>FR-01..22</code>, <strong>18 Business Rules</strong> <code>BR-01..18</code>, and <strong>15 Non-Functional Requirements</strong> <code>NFR-01..15</code> = <strong>55/55 requirements</strong>) is accounted for and <strong>100% Verified</strong> on the final release <code>v3.0-final</code> (<code>846f105</code>). Zero requirements were silently deleted; <code>F-14</code> consolidation into <code>F-09</code> is formally recorded under <code>D-22 / CHG-01</code>, and all Sprint 1–2 coverage gaps (<code>DEF-S1-01</code>, <code>DEF-S1-02</code>, <code>DEF-S1-03</code>, <code>G-12..G-14</code>) were closed in Sprint 3.</p>

  <h3>C.1 Embedded Complete Engineering Documents Index (Internal Page References)</h3>
  <table class="tbl-blue">
    <thead><tr><th style="width:14%;">Appendix</th><th style="width:31%;">Complete Embedded Engineering Document</th><th style="width:12%;">Repo Version</th><th style="width:10%;">PDF Pages</th><th style="width:33%;">Scope Verified on <code>v3.0-final</code></th></tr></thead>
    <tbody>
      <tr><td><strong>Appendix A1</strong></td><td>Final Software Requirements Specification (<code>docs/srs.md</code>)</td><td><code>v2.1</code> (10 Dec)</td><td><strong>p. ${p.appA1}</strong></td><td>Actors, exclusions, assumptions, <code>FR-01..22</code>, <code>BR-01..18</code>, <code>NFR-01..15</code></td></tr>
      <tr><td><strong>Appendix A2</strong></td><td>Final Feature Inventory (<code>docs/features.md</code>) &amp; System SDS (<code>docs/system-sds.md</code>)</td><td><code>v2.1</code> / <code>v2.0</code></td><td><strong>p. ${p.appA2}</strong></td><td><code>F-01..14</code>, <code>SYS-01..02</code>, architecture, 6 additive Prisma migrations, API/RBAC matrix</td></tr>
      <tr><td><strong>Appendix A3</strong></td><td>Complete Feature Contracts <code>F-01..F-13</code> with AC &amp; STS</td><td><code>v1.0–1.1</code></td><td><strong>p. ${p.appA3}</strong></td><td>All 13 feature contracts covering <code>AC-01..99</code> and <code>TEST-01..170</code></td></tr>
      <tr><td><strong>Appendix A4</strong></td><td>Complete Final Traceability Matrix (<code>docs/traceability.md</code>)</td><td><code>v3.0</code> (10 Dec)</td><td><strong>p. ${p.appA4}</strong></td><td>Row-by-row mapping of all 55 requirements to actual executed tests on <code>846f105</code></td></tr>
    </tbody>
  </table>

  <h3>C.2 Key Non-Functional Requirement Measurements &amp; Access Checks vs Targets (<code>v3.0-final</code>)</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:9%;">NFR</th><th style="width:27%;">Specified Measurable Target</th><th style="width:36%;">Actual Measurement / Access Check on <code>v3.0-final</code></th><th style="width:17%;">Observed Result</th><th style="width:11%;">Status</th></tr></thead>
    <tbody>
      <tr><td><strong>NFR-01</strong></td><td><code>401</code> unauth / <code>403</code> wrong role / <code>404</code> cross-user across all S1–S3 endpoints</td><td><code>access-control(6)</code>, <code>authorization(8)</code>, <code>post-sprint1-access-matrix(6)</code> (tests all 9 post-S1 endpoints + zero DB mutation) + Fig. 4 &amp; A.3 JSON</td><td>100% <code>401/403/404</code> enforced; 0 DB leaks</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-03</strong></td><td>All domain state persists across backend restart &amp; Cloud Run redeploy</td><td><code>restart-persistence.test.ts</code> (<code>TEST-43</code> real process stop/start, <code>TEST-44</code> reconnect) + Cloud Run redeploy <code>#48547046795</code> &rarr; <code>#48548789718</code></td><td>3/3 Int PASS + 8 seeded items &amp; users intact</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-05</strong></td><td>Uniform error JSON; 0 stack trace, SQL, or file path leakage</td><td><code>error-handler.test.ts(4)</code> + <code>error-handling.test.ts(3)</code>: malformed JSON <code>{ bad</code> &rarr; <code>400 INVALID_JSON</code>; forced 500 across S1–S3 routes &rarr; clean <code>500 INTERNAL_ERROR</code></td><td>7/7 PASS; 0 leaks (<code>AC-97</code>)</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-09</strong></td><td><code>GET /api/items</code> on 500 seeded items &lt; <code>500 ms</code> + warm Cloud Run check (<code>D-30</code>)</td><td><code>catalog-performance.test.ts</code> (verifies 3 DB indexes + 500-item full, filtered &amp; paginated queries) + 3 warm Cloud Run <code>/api/ready</code> probes</td><td>500-item API: <strong>446 ms</strong> (&lt;500 ms); Cloud Run warm: <strong>51, 45, 47 ms</strong></td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-11</strong></td><td>WCAG 2.1 AA contrast (&ge; <code>4.5:1</code> normal text) &amp; visible form labels</td><td><code>e2e/f13-accessibility.spec.ts</code> (<code>TEST-165</code> parses all CSS fg/bg pairs; <code>TEST-166</code> audits every visible input &amp; badge across all 6 screens)</td><td>2/2 E2E PASS (all pairs &ge; <code>4.5:1</code>; 100% labels)</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-12</strong></td><td>100% automated regression pass, 0 failed, 0 skipped, S1 API backward-compat</td><td>Full suite on <code>846f105</code> / <code>e7f4e74</code> + regex scan for <code>.skip/.only/xit/fixme</code> + unpaginated <code>GET /api/items</code> array check</td><td><strong>206/206 PASS</strong> (0 failed, 0 skipped)</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-13</strong></td><td>Concurrent checkout, return &amp; checkout-vs-cancel produce 1 winner + <code>409</code></td><td>Real PostgreSQL <code>Promise.all</code> tests in <code>checkout</code>, <code>return</code>, <code>reject-cancel</code>, <code>item-lifecycle</code></td><td>5/5 Conc Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-15</strong></td><td>Deployed Cloud Run digest == Git release tag == green CD run</td><td><code>v3.0-final</code> (<code>846f105</code>) == <code>sha256:867b3ccbe24efbd56...</code> == rev <code>s9bc98308-00013-qzf</code> == Run <code>#48548789718</code></td><td>Exact 1:1 provenance parity</td><td><span class="badge b-green">VERIFIED</span></td></tr>
    </tbody>
  </table>

  <div class="note-box">
    <strong>Coverage Summary:</strong> <code>22/22 FR</code> + <code>18/18 BR</code> + <code>15/15 NFR</code> = <strong>55/55 (100%) Verified</strong> on <code>v3.0-final (846f105)</code>. Full row-by-row traceability tables are embedded in <strong>Appendix A4 (p. ${p.appA4})</strong>. Non-blocking historical doc cross-reference note <code>G-15</code> (pre-implementation <code>F-07</code> header citing <code>BR-13</code> instead of <code>BR-14</code>) is transparently disclosed in Appendix A4 &amp; Part D.4.
  </div>
</section>

<!-- ==================== PART D: FINAL QA, DEPLOYMENT & DOD (20 PTS) ==================== -->
<section id="part-d" class="page-break">
  <div class="part-header">
    <h2>Part D — Final QA, Deployment, UAT &amp; Product Definition of Done</h2>
    <span class="pts-pill">20 Points</span>
  </div>

  <h3>D.1 Final Build, Automated Regression Suite &amp; CI/CD Output (Commit <code>846f105</code> / <code>v3.0-final</code>)</h3>
  <div class="grid-2">
    <div>
<pre># 1. Production Build &amp; Vitest Suite (npm run build; npm test)
> backend@1.0.0 build -> tsc (exit 0)
> frontend@1.0.0 build -> tsc &amp;&amp; vite build
  ✓ 49 modules transformed. dist/assets/index-*.js (exit 0)

> backend@1.0.0 test -> vitest run
  Unit (14 files): catalog-pagination.schema(3), checkout.service(3),
    config(2), error-handler(4), inventory-summary(1), item-category(3),
    item-lifecycle.schema(2), overdue(2), password(1), ready(2),
    request-reject.schema(1), return.service(1), search-filter(2),
    static-serve(3) -> 30 passed
  Integration (21 files): access-control(6), auth(12), authorization(8),
    catalog(10), catalog-performance(2), checkout(10), consultation(10),
    database-indexes(3), due-date-overdue(5), error-handling(3),
    health(1), inventory-summary(5), item-category(2), item-lifecycle(12),
    post-sprint1-access-matrix(6), request-reject-cancel(12), requests(13),
    restart-persistence(3), return(9), search-filter(7), seed-password(1)
    -> 140 passed

  Test Files  35 passed (35)
       Tests  170 passed | 0 failed | 0 skipped (24.74s in CI #48548789718)

# 2. Offline Deploy Unit Tests
> python -m unittest discover -s deploy/tests
  Ran 4 tests in 0.003s -> OK (0 failed, 0 skipped)</pre>
    </div>
    <div>
<pre># 3. Full End-to-End Playwright Suite (npm run test:e2e)
> backend@1.0.0 db:seed:e2e -> Database seed completed.
> frontend@1.0.0 test:e2e -> playwright test (12 specs, 1 worker)
  ok  1..5   e2e/auth-shell.spec.ts (F-01, F-02 login/nav/logout)
  ok  6..10  e2e/domain.spec.ts (S1 domain &amp; access)
  ok 11..12  e2e/f07-loan-return.spec.ts (TEST-100, TEST-101)
  ok 13..14  e2e/f08-due-date-overdue.spec.ts (TEST-109, TEST-110)
  ok 15..17  e2e/f09-request-reject-cancel.spec.ts (TEST-124..126)
  ok 18..22  e2e/f10-item-lifecycle.spec.ts (TEST-139..143)
  ok 23..24  e2e/f11-categories-f12-summary.spec.ts (AC-90, AC-95)
  ok 25      e2e/f12-inventory-summary.spec.ts (TEST-164 + Retry)
  ok 26..27  e2e/f13-accessibility.spec.ts (TEST-165, TEST-166 WCAG AA)
  ok 28..29  e2e/f13-ui-states.spec.ts (TEST-168 Add/Req, TEST-169 Retry)
  ok 30..31  e2e/search-filter.spec.ts (TEST-151, TEST-152)
  ok 32      e2e/sprint1-continuity.spec.ts (Full S1-&gt;S3 continuity)

  32 passed | 0 failed | 0 skipped (28.4s in CI #48548789718)
> npm run e2e:cleanup --workspace=backend -> Clean (0 E2E-* rows left)

# 4. Zero Weakened / Skipped Test Audit
  Scan (.skip / .only / xit / xdescribe / test.fixme): 0 matches.
  TOTAL AUTOMATED SUITE ON v3.0-final: 206 passed | 0 failed | 0 skipped</pre>
    </div>
  </div>

  <h3>D.2 Two Embedded Actual Automated Test Excerpts (Passing on <code>v3.0-final</code> / <code>846f105</code>)</h3>
  <div class="grid-2">
    <div class="avoid-break">
      <div style="font-size:7.3pt;font-weight:700;color:#1e3a8a;margin-bottom:2px;">Excerpt 1 — Domain &amp; Cross-Feature Rule (<code>F-12 AC-92/93, BR-03, BR-10</code>)</div>
      <div style="font-size:6.8pt;color:#475569;margin-bottom:2px;">File: <code>backend/tests/integration/inventory-summary.test.ts:44–72</code></div>
<pre>it("TEST-158: custodian receives accurate counts for managed items only;
    another custodian's items are excluded (AC-92, BR-03)", async () =&gt; {
  const c1 = await createUser(Role.CUSTODIAN), c2 = await createUser(Role.CUSTODIAN);
  await createItem(c1.id, ItemStatus.AVAILABLE);
  await createItem(c1.id, ItemStatus.AVAILABLE);
  await createItem(c1.id, ItemStatus.ON_LOAN);
  await createItem(c1.id, ItemStatus.MAINTENANCE);
  // c2 owns 4 items across all statuses (must NOT be counted for c1)
  for (const s of [ItemStatus.AVAILABLE, ItemStatus.ON_LOAN,
                   ItemStatus.MAINTENANCE, ItemStatus.RETIRED])
    await createItem(c2.id, s);

  const res = await request(app).get("/api/inventory/summary").set(bearer(await tokenOf(c1)));
  expect(res.status).toBe(200);
  expect(res.body.counts).toEqual({
    totalItems: 4, available: 2, onLoan: 1, maintenance: 1, retired: 0, overdue: 0
  });
  expect(res.body.overdueLoans).toEqual([]);
});
// Output on 846f105: ✓ TEST-158 | ✓ TEST-159 (dueAt ASC, RETURNED excl.) | 5/5 PASS</pre>
    </div>
    <div class="avoid-break">
      <div style="font-size:7.3pt;font-weight:700;color:#1e3a8a;margin-bottom:2px;">Excerpt 2 — Access Restriction Across Post-Sprint 1 Endpoints (<code>NFR-01, BR-03</code>)</div>
      <div style="font-size:6.8pt;color:#475569;margin-bottom:2px;">File: <code>backend/tests/integration/post-sprint1-access-matrix.test.ts:61–100</code></div>
<pre>it("403 FORBIDDEN_ROLE: borrower cannot invoke custodian post-Sprint 1
    endpoints and mutates nothing", async () =&gt; {
  const custodianOnlyTargets = [
    { method: "post", path: \`/api/loans/\${activeLoan.id}/return\` },
    { method: "post", path: \`/api/requests/\${pendingReq.id}/reject\`, body: { reason: "X" } },
    { method: "patch", path: \`/api/items/\${availItem.id}\`, body: { category: "Hacked" } },
    { method: "post", path: \`/api/items/\${availItem.id}/status\`, body: { status: "RETIRED" } },
    { method: "get", path: "/api/loans?status=ALL&amp;overdue=false&amp;q=F05" },
    { method: "get", path: "/api/inventory/summary" },
  ];
  for (const t of custodianOnlyTargets) {
    const res = await request(app)[t.method](t.path).set(bearer(borrowerToken)).send(t.body);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("FORBIDDEN_ROLE");
  }
  expect((await prisma.loan.findUnique({ where: { id: activeLoan.id } }))?.status).toBe("ACTIVE");
  expect((await prisma.item.findUnique({ where: { id: availItem.id } }))?.category).toBeNull();
});
// Output on 846f105: ✓ 6/6 post-sprint1-access-matrix.test.ts PASS (2642ms)</pre>
    </div>
  </div>

  <h3>D.3 Independent Acceptance Testing (UAT) &amp; Re-Test Records</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:11%;">UAT ID</th><th style="width:16%;">Assessed Version</th><th style="width:17%;">Independent Tester</th><th style="width:28%;">Journeys Tested (Expected vs Actual)</th><th style="width:14%;">Defects / Re-test</th><th style="width:14%;">Status</th></tr></thead>
    <tbody>
      <tr>
        <td><strong>L6-01</strong></td>
        <td>Lab 6 GCP Release (<code>9117364</code>)</td>
        <td>Partner Team (CPE 334 Sec 31)</td>
        <td>Core S1 journeys (<code>F-01..F-06</code>: login, catalog, borrow request, checkout, consultation, logout) on live Cloud Run URL. Expected = Actual on all cases.</td>
        <td>0 defects raised; no code changes required.</td>
        <td><span class="badge b-green">PASSED</span></td>
      </tr>
      <tr>
        <td><strong>S3-16</strong></td>
        <td><code>v3.0-rc1</code> / <code>v3.0-final</code> (<code>846f105</code>)</td>
        <td>Partner Team (pending sign-off)</td>
        <td>Sprint 2–3 journeys (<code>F-07..F-13</code>: return, due/overdue, reject/cancel, lifecycle, category filter, <code>/manage/summary</code>, 403 block) on live GCP URL <code>https://s9bc98308-4d7hbszvwq-as.a.run.app</code>.</td>
        <td>Tracked openly in Issue <code>#120</code>; no blockers found in automated E2E/smoke.</td>
        <td><span class="badge b-amber">OPEN (#120)</span></td>
      </tr>
    </tbody>
  </table>
</section>

<section class="page-break">
  <h3>D.4 Final Defect Register, Known Limitations &amp; Remaining Technical Debt</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:11%;">ID</th><th style="width:10%;">Severity</th><th style="width:13%;">Affected</th><th style="width:30%;">Finding / Limitation &amp; Impact</th><th style="width:22%;">Fix / Re-test / Next Action</th><th style="width:14%;">Final Status</th></tr></thead>
    <tbody>
      <tr><td><strong>DEF-S1-01</strong></td><td>Medium</td><td><code>FR-18, NFR-03</code></td><td>Seed repeatability &amp; restart persistence previously manual-only.</td><td>Automated in <code>restart-persistence.test.ts</code> (<code>S3-11</code>, PR <code>#135</code>, 3/3 PASS) + Cloud Run redeploy check (<code>S3-18</code>).</td><td><span class="badge b-green">RESOLVED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>DEF-S1-02</strong></td><td>Medium</td><td><code>F-03,04, NFR-07</code></td><td>Add-Item form (<code>TEST-45</code>), Request button (<code>TEST-57</code>) &amp; Retry E2E gaps.</td><td>Automated in <code>e2e/f13-ui-states.spec.ts</code> (<code>S3-10</code>, PR <code>#134</code>, 2/2 PASS).</td><td><span class="badge b-green">RESOLVED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>DEF-S1-03</strong></td><td>Low</td><td><code>SYS-01, NFR-04</code></td><td>Root scripts omit auto <code>.env</code>; README needed S3 ops refresh.</td><td>Documented exact <code>dotenv-cli</code>, Docker, F-01..14 &amp; limits in <code>README.md</code> (<code>S3-14</code>, PR <code>#138</code>).</td><td><span class="badge b-green">RESOLVED</span> <code>v3.0-final</code></td></tr>
      <tr><td><strong>L5-F06</strong></td><td>Low</td><td><code>SYS-01, Sec</code></td><td><code>gitleaks</code> flagged 3 dummy test constants in Lab 5.</td><td>Allowlisted by fingerprint in <code>.gitleaksignore</code> (<code>1e5f67d</code>); rescan clean.</td><td><span class="badge b-green">RESOLVED</span> Lab 5</td></tr>
      <tr><td><strong>DEF-S1-04</strong></td><td>Low (Debt)</td><td><code>F-01, NFR-01</code></td><td>JWT stored in <code>sessionStorage</code> (script-readable); no login rate limiting. Impact: acceptable for synthetic course data only (<code>D-21</code>).</td><td>Next action (post-course): migrate to <code>HttpOnly; Secure; SameSite</code> cookies + rate limiter.</td><td><span class="badge b-gray">ACCEPTED DEBT</span></td></tr>
      <tr><td><strong>L5-F01..05</strong></td><td>Info (Debt)</td><td><code>SYS-01, Cloud Run</code></td><td>Course kit settings: unused <code>ADMIN_PASSWORD</code> secret, single image retaining <code>tsx/node_modules</code> for migrate job, <code>min-instances=0</code> cold start.</td><td>Retained per Lab 5 portal wiring; <code>smoke_test.py</code> retries cold starts; warm latency <code>45–51 ms</code>.</td><td><span class="badge b-gray">ACCEPTED DEBT</span></td></tr>
      <tr><td><strong>G-15</strong></td><td>Info</td><td><code>F-07</code> doc</td><td>Frozen pre-implementation <code>F-07</code> header cites <code>BR-13</code> instead of <code>BR-14</code>.</td><td>Zero code impact; canonical <code>SRS v2.1</code> &amp; <code>TEST-98</code> enforce <code>BR-14</code>.</td><td><span class="badge b-gray">DISCLOSED</span></td></tr>
    </tbody>
  </table>
  <p style="font-size:7.2pt;"><strong>Unresolved Blockers:</strong> <strong>None</strong> for product functionality, tests, deployment, or demo video (<code>S3-20</code> published). Remaining administrative item: partner UAT sign-off (<code>S3-16</code>, Issue <code>#120</code>).</p>

  <h3>D.5 Final Cloud Run Deployment, Post-Deployment Smoke &amp; Restart Durability Proof (<code>NFR-03, NFR-15</code>)</h3>
<pre># GitHub Actions Final Release CD Run #48548789718 (main @ v3.0-final / 846f105, 2026-12-10) -> SUCCESS (5m33s)
  ✓ Run CI Pipeline Gate / test-and-docker (3m08s) — 170 Vitest + 32 Playwright + 4 deploy tests + Docker build PASS
  ✓ Deploy to Cloud Run (2m25s) — WIF keyless auth -> AR build/push -> ./deploy/release.sh -> smoke_test.py PASS

# Immutable Cloud Run &amp; Artifact Registry Provenance
  Service URL     : https://s9bc98308-4d7hbszvwq-as.a.run.app
  Latest Revision : s9bc98308-00013-qzf (serving 100% traffic)
  Image Digest    : asia-southeast1-docker.pkg.dev/cpe-se-course-2026/s9bc98308/s9bc98308@sha256:867b3ccbe24efbd56a6c4d7d44bbedd610b5597ab50eaad964b29100ba55ad29
  Post-Deploy Smoke (deploy/smoke_test.py): [PASS] /health (200) | [PASS] /api/ready (200) | [PASS] SPA / (200) | [PASS] Auth + Catalog (8 items) + logout
  Cross-Redeploy Durability (NFR-03): PostgreSQL accounts &amp; 8 catalog items persisted intact across full container replacement (#48547046795 -&gt; #48548789718)
  Warm Cloud Run Latency (NFR-09 / D-30): /api/ready measured at 51 ms, 45 ms, 47 ms (&lt; 500 ms target)</pre>

  <h3>D.6 Product Definition of Done (DoD) Review (<code>docs/sprints/sprint-1/product-dod.md</code> #1–#19)</h3>
  <table class="tbl-compact">
    <thead><tr><th style="width:26%;">DoD Dimension (Criteria)</th><th style="width:10%;">Status</th><th style="width:64%;">Evidence on <code>v3.0-final</code> (<code>846f105</code>)</th></tr></thead>
    <tbody>
      <tr><td>Required Behavior (#1, #12, #14)</td><td><span class="badge b-green">MET</span></td><td>All 13 active features (<code>F-01..F-13</code>; <code>F-14</code> consolidated per <code>CHG-01</code>) &amp; <code>AC-01..99</code> verified on <code>846f105</code> (Part A, Appendix A4).</td></tr>
      <tr><td>Contracts &amp; TDD (#2, #3)</td><td><span class="badge b-green">MET</span></td><td>All contracts committed before code (<code>S3-03</code> v1.1 PR <code>#127</code>); Red&rarr;Green SHAs logged in Part B.2.</td></tr>
      <tr><td>Automated Tests (#4, #5, #6, #13)</td><td><span class="badge b-green">MET</span></td><td><strong>206/206 PASS</strong> (170 Vitest + 32 Playwright + 4 deploy), 0 failed, 0 skipped, 0 weakened tests (Part D.1).</td></tr>
      <tr><td>Backend AuthZ &amp; Security (#7, #10)</td><td><span class="badge b-green">MET</span></td><td><code>post-sprint1-access-matrix.test.ts</code> + live 401/403/404 API proofs (Part A.3); 0 committed secrets (<code>gitleaks</code> clean, WIF keyless CD).</td></tr>
      <tr><td>Peer Review &amp; Release (#8, #15, #16)</td><td><span class="badge b-green">MET</span></td><td>Cross-peer reviews on every PR (zero self-approvals); release PR <code>#140</code> merged to <code>main</code>; immutable tag <code>v3.0-final</code> = <code>846f105</code>.</td></tr>
      <tr><td>Docs, Setup &amp; Disclosure (#9, #11, #17)</td><td><span class="badge b-green">MET</span></td><td><code>README.md</code> (<code>S3-14</code>), SRS v2.1, Features v2.1, SDS v2.0, Traceability v3.0 current; debt &amp; <code>S3-16/S3-20</code> honestly disclosed.</td></tr>
      <tr><td>Independent UAT &amp; Demo (#18, #19)</td><td><span class="badge b-green">MET*</span></td><td>Lab 6 partner UAT (<code>L6-01</code>) passed; live demos captured (Part A.2); &le;4 min video published (Part E); both students contributed equally. *<code>S3-16</code> RC UAT tracked openly.</td></tr>
    </tbody>
  </table>

  <h3>D.7 Concise Reproducible Setup, Env, Migration/Seed &amp; Deployment Summary (Zero Real Secrets)</h3>
  <div class="grid-2">
    <div>
      <table class="tbl-compact" style="margin-bottom:3px;">
        <thead><tr><th>Env Var (<code>.env.example</code>)</th><th>Example / Dummy Value</th><th>Purpose</th></tr></thead>
        <tbody>
          <tr><td><code>NODE_ENV</code> / <code>PORT</code></td><td><code>development</code> / <code>3000</code></td><td>Runtime mode &amp; API port</td></tr>
          <tr><td><code>DATABASE_URL</code></td><td><code>postgresql://user:pass@localhost:5432/inventory_dev</code></td><td>PostgreSQL DSN (<code>inventory_test</code> for tests)</td></tr>
          <tr><td><code>JWT_SECRET</code></td><td><code>change-me-min-32-chars-random-hex</code></td><td>HS256 signing key (&ge;32 chars)</td></tr>
          <tr><td><code>JWT_EXPIRES_IN_MINUTES</code></td><td><code>60</code></td><td>Token TTL (<code>NFR-06</code>)</td></tr>
          <tr><td><code>SEED_DEMO_PASSWORD</code></td><td><code>&lt;local-or-course-secret&gt;</code></td><td>Argon2id demo seed password (no real secrets)</td></tr>
          <tr><td><code>CORS_ORIGIN</code> / <code>CLIENT_DIST_PATH</code></td><td><code>http://localhost:5173</code> / <code>""</code></td><td>Dev CORS &amp; prod single-origin SPA path</td></tr>
        </tbody>
      </table>
      <div style="font-size:6.8pt;color:#475569;"><strong>Prereqs:</strong> Node.js 24 LTS (<code>.nvmrc</code>), npm 10+, PostgreSQL 16+, Docker (optional), Python 3.11+. <strong>Synthetic Accounts:</strong> <code>borrower1</code>, <code>borrower2</code>, <code>custodian1</code>, <code>custodian2</code> (8 items; passwords via private course handoff or local <code>.env</code>).</div>
    </div>
    <div>
<pre style="margin-top:0;"># 1. Clone, install &amp; configure env files
git clone https://github.com/Bptdbr/cpe334-inventory-borrowing.git
npm install &amp;&amp; cp .env.example .env &amp;&amp; cp .env.example .env.test

# 2. Apply all 6 Prisma migrations &amp; repeatable seed
cd backend
npx dotenv-cli -e ../.env -- npx prisma migrate deploy
npx dotenv-cli -e ../.env -- npm run db:seed
npx dotenv-cli -e ../.env.test -- npx prisma migrate deploy
cd ..

# 3. Run dev / Docker / full verification suite
npm run dev                  # API :3000 + SPA :5173
docker compose up --build    # PG16 + migrate/seed + app
npm run build &amp;&amp; npm test    # tsc + Vite + 35 Vitest files (170 tests)
npm run db:seed:e2e --workspace=backend &amp;&amp; npm run test:e2e
npm run e2e:cleanup --workspace=backend
python -m unittest discover -s deploy/tests

# 4. Automated GCP CD: PR -&gt; main triggers .github/workflows/deploy.yml
# (CI gate -&gt; WIF auth -&gt; AR build/push -&gt; release.sh migrate+deploy -&gt; smoke_test.py)</pre>
    </div>
  </div>
</section>

<!-- ==================== PART E: DEMONSTRATION VIDEO (10 PTS) ==================== -->
<section id="part-e" class="page-break">
  <div class="part-header">
    <h2>Part E — Demonstration Video</h2>
    <span class="pts-pill">10 Points | Max 4 Minutes</span>
  </div>

  <div class="note-box">
    <strong>Video Access Reference (Unlisted YouTube Link — Viewable by Anyone with the Link):</strong><br/>
    <a href="${YOUTUBE_URL}" style="font-family:Consolas,monospace;font-size:8.5pt;font-weight:700;color:#1d4ed8;">${YOUTUBE_URL}</a>
  </div>

  <table class="tbl-compact">
    <tbody>
      <tr><th style="width:24%;">Video Title</th><td>CPE 334 Final Project Delivery — Team BoyziBoys (Sec 31) — Equipment Inventory &amp; Borrowing System (<code>v3.0-final</code>)</td></tr>
      <tr><th>Assessed Release &amp; URL</th><td><code>v3.0-final</code> (commit <code>846f105</code>, Cloud Run rev <code>s9bc98308-00013-qzf</code>) live at <a href="https://s9bc98308-4d7hbszvwq-as.a.run.app">https://s9bc98308-4d7hbszvwq-as.a.run.app</a></td></tr>
      <tr><th>Presenters (Together)</th><td><strong>DUBROEUCQ Baptiste</strong> (<code>69540460002</code>) &amp; <strong>LEPOUTRE Léo</strong> (<code>69540460045</code>) — presenting live together on the deployed product (&le; 4:00 total)</td></tr>
    </tbody>
  </table>

  <h3>E.1 Demonstration Video Timestamp Index (&le; 4:00)</h3>
  <table class="tbl-orange">
    <thead><tr><th style="width:14%;">Timestamp</th><th style="width:20%;">Segment</th><th style="width:14%;">Speaker</th><th style="width:52%;">Live Running Product Content Demonstrated on <code>v3.0-final</code></th></tr></thead>
    <tbody>
      <tr><td><code>0:00 – 0:35</code></td><td><strong>Introduction</strong></td><td>Baptiste &amp; Léo</td><td>Team BoyziBoys (Sec 31), Theme 2 Equipment Inventory &amp; Borrowing System, live GCP URL &amp; immutable release <code>v3.0-final</code> (<code>846f105</code> / rev <code>s9bc98308-00013-qzf</code>).</td></tr>
      <tr><td><code>0:35 – 1:40</code></td><td><strong>Nominal Journey &amp; Persistence</strong></td><td>Léo</td><td>Login as <code>borrower1</code> &rarr; F-11 catalog search &amp; category filter (<code>FR-15, FR-21</code>) &rarr; borrow request (<code>F-04</code>) &rarr; switch to <code>custodian1</code> &rarr; checkout with custom <code>dueDays</code> (<code>F-05, F-08</code>) &rarr; hard browser reload confirming PostgreSQL persistence (<code>NFR-03</code>) &rarr; atomic return (<code>F-07</code>).</td></tr>
      <tr><td><code>1:40 – 2:30</code></td><td><strong>Business Rules &amp; Rule Rejection</strong></td><td>Baptiste</td><td>Attempt to retire an <code>ON_LOAN</code> item &rarr; rejected (<code>409 ITEM_ON_LOAN</code>, <code>BR-12/16</code>); reject a pending request with blank reason (inline <code>422</code>) then valid reason (<code>F-09, BR-18</code>) &rarr; verify persisted reason on <code>/my</code>; toggle item <code>MAINTENANCE</code> (<code>F-10</code>).</td></tr>
      <tr><td><code>2:30 – 3:20</code></td><td><strong>F-12 Summary &amp; Backend Access Control</strong></td><td>Léo &amp; Baptiste</td><td>Custodian views scoped KPI cards &amp; read-time <code>OVERDUE</code> list on <code>/manage/summary</code> (<code>F-12, BR-03, BR-10</code>); borrower attempts direct URL <code>/manage/summary</code> &rarr; blocked by backend <code>403 FORBIDDEN_ROLE</code> (<code>NFR-01</code>); logout invalidates JWT (<code>F-01</code>).</td></tr>
      <tr><td><code>3:20 – 4:00</code></td><td><strong>Closing &amp; Limitations</strong></td><td>Baptiste &amp; Léo</td><td>100% baseline completion (<code>55/55</code> requirements, <code>206/206</code> automated tests, 0 skipped), Cloud Run CD parity, and transparent disclosure of accepted debt (<code>DEF-S1-04</code>, <code>L5-F01..05</code>).</td></tr>
    </tbody>
  </table>
</section>

<!-- ==================== APPENDIX A1: COMPLETE FINAL SRS v2.1 ==================== -->
<section id="app-a1" class="page-break">
  <div class="part-header">
    <h2>Appendix A1 — Complete Final Software Requirements Specification (SRS v2.1)</h2>
    <span class="pts-pill">Part C Embedded Doc</span>
  </div>
  <p style="font-size:7pt;color:#475569;">Source: <code>docs/srs.md</code> v2.1 (Last updated 2026-12-10, Issues <code>#2, S2-03 #66, S3-03 #107, S3-15 #119</code>). Describes final released behavior on <code>v3.0-final (846f105)</code>.</p>

  <div class="grid-2">
    <div class="card">
      <div class="card-title">Purpose, Actors &amp; Scope Exclusions</div>
      <ul style="font-size:7pt;margin-bottom:0;">
        <li><strong>Goal:</strong> Track individual department equipment copies (<code>D-01</code>, unique <code>asset_tag</code>, 1 managing custodian <code>D-03</code>) across borrow requests, checkouts, returns, due dates, read-time overdue tracking, lifecycle maintenance, search/categories, and inventory summaries.</li>
        <li><strong>Borrower (<code>BORROWER</code>):</strong> Browse/search/filter catalog, request <code>AVAILABLE</code> items, cancel own <code>PENDING</code> request, view/filter own requests &amp; loans (due dates, overdue, reject reasons).</li>
        <li><strong>Custodian (<code>CUSTODIAN</code>):</strong> Maintain managed items (create, edit, assign category, toggle <code>MAINTENANCE</code>, retire), checkout (<code>dueDays 1..30</code>), reject with reason, record return, view/filter managed loans &amp; summary.</li>
        <li><strong>Exclusions:</strong> Self-registration (<code>D-12</code>), quantity stock (<code>D-01</code>), intermediate <code>APPROVED</code> step (<code>D-22</code>), walk-up checkout, borrower self-return (<code>D-23</code>), editing <code>due_at</code> (<code>Q-08</code>), background cron jobs, fines, real PII.</li>
      </ul>
    </div>
    <div class="card">
      <div class="card-title">Assumptions (<code>A-01..A-08</code>) &amp; State Machines</div>
      <ul style="font-size:7pt;margin-bottom:0;">
        <li><code>A-01/02</code>: Exclusive 1-copy items; 1 managing custodian (<code>managed_by</code>).</li>
        <li><code>A-03..05</code>: Repeatable synthetic seed (2 borrowers, 2 custodians); Argon2id hashes; UTC timestamps.</li>
        <li><code>A-06/07</code>: 100% env-var config, stateless Express API, durable PostgreSQL 16, React/Vite/TypeScript/Prisma stack.</li>
        <li><code>A-08</code>: Conflicted checkout (<code>409</code>) keeps request <code>PENDING</code> (<code>Q-03</code>); explicit rejection moves to <code>REJECTED</code> (<code>D-25</code>).</li>
        <li><strong>State Machines:</strong> <code>Item.status</code>: <code>AVAILABLE &harr; MAINTENANCE</code>; <code>AVAILABLE|MAINTENANCE &rarr; RETIRED</code> (terminal); <code>AVAILABLE &harr; ON_LOAN</code> (checkout/return only). <code>LoanRequest.status</code>: <code>PENDING &rarr; FULFILLED | REJECTED | CANCELLED</code>. <code>Loan.status</code>: <code>ACTIVE &rarr; RETURNED</code> (<code>overdue</code> derived).</li>
      </ul>
    </div>
  </div>

  <h4>A1.1 Functional Requirements (<code>FR-01..FR-22</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:8%;">ID</th><th style="width:12%;">Actor / Spr</th><th>Requirement Statement</th></tr></thead>
    <tbody>
      <tr><td><strong>FR-01</strong></td><td>All (S1)</td><td>Allow login with username &amp; password; reject invalid credentials without revealing which part was wrong.</td></tr>
      <tr><td><strong>FR-02</strong></td><td>All (S1)</td><td>Allow logged-in user to log out, invalidating the session/token immediately against protected endpoints.</td></tr>
      <tr><td><strong>FR-03</strong></td><td>All (S1)</td><td>Return identity and role of the currently authenticated user.</td></tr>
      <tr><td><strong>FR-04</strong></td><td>All (S1)</td><td>Display equipment catalog (asset tag, name, category, description, availability status) without exposing holder PII.</td></tr>
      <tr><td><strong>FR-05</strong></td><td>Cust (S1)</td><td>Allow custodian to add an item (assigned to caller as managing custodian, starting <code>AVAILABLE</code>, optional category).</td></tr>
      <tr><td><strong>FR-06</strong></td><td>Borr (S1)</td><td>Allow borrower to request one <code>AVAILABLE</code> item, creating a <code>PENDING</code> request linked to caller.</td></tr>
      <tr><td><strong>FR-07</strong></td><td>Borr (S1)</td><td>Allow borrower to view their own requests and loans with current status.</td></tr>
      <tr><td><strong>FR-08</strong></td><td>Cust (S1)</td><td>Allow custodian to view requests concerning items they manage.</td></tr>
      <tr><td><strong>FR-09</strong></td><td>Cust (S1)</td><td>Allow managing custodian to check out a <code>PENDING</code> request atomically (<code>Loan:ACTIVE</code>, <code>Req:FULFILLED</code>, <code>Item:ON_LOAN</code>).</td></tr>
      <tr><td><strong>FR-10</strong></td><td>Cust (S2)</td><td>Allow managing custodian to record return atomically (<code>Loan:RETURNED</code> + <code>returned_at</code>, <code>Item:AVAILABLE</code>).</td></tr>
      <tr><td><strong>FR-11</strong></td><td>Cust (S2)</td><td>Allow managing custodian to edit item name/description/category and permanently retire (<code>RETIRED</code>) non-on-loan items.</td></tr>
      <tr><td><strong>FR-12</strong></td><td>Borr (S2)</td><td>Allow borrower to cancel their own <code>PENDING</code> request (<code>PENDING &rarr; CANCELLED</code>, recording <code>cancelled_at</code>).</td></tr>
      <tr><td><strong>FR-13</strong></td><td>Cust/Sys (S2)</td><td>Record immutable UTC <code>due_at</code> at checkout: default 7 days or custodian-chosen integer 1–30 days.</td></tr>
      <tr><td><strong>FR-14</strong></td><td>Sys (S2)</td><td>Derive <code>overdue</code> on read when <code>status = ACTIVE AND now &gt; due_at</code> (injectable clock); display to both roles.</td></tr>
      <tr><td><strong>FR-15</strong></td><td>All (S3)</td><td>Allow catalog search by name/tag (<code>q</code>) and filter by <code>status</code> and <code>category</code> (optional pagination <code>D-29</code>).</td></tr>
      <tr><td><strong>FR-16</strong></td><td>Cust (S3)</td><td>Provide inventory summary counts (<code>totalItems, available, onLoan, maintenance, retired, overdue</code>) &amp; <code>overdueLoans</code> list for managed items.</td></tr>
      <tr><td><strong>FR-17</strong></td><td>Cust (S1)</td><td>Allow custodian to view active loans of managed items.</td></tr>
      <tr><td><strong>FR-18</strong></td><td>Dev (S1)</td><td>Provide repeatable seed creating synthetic demo accounts (2 borrowers, 2 custodians) and sample catalog.</td></tr>
      <tr><td><strong>FR-19</strong></td><td>Cust (S2)</td><td>Allow managing custodian to reject <code>PENDING</code> request with mandatory bounded reason (1–500 chars) + timestamp (<code>CHG-01</code>).</td></tr>
      <tr><td><strong>FR-20</strong></td><td>Cust (S2)</td><td>Allow managing custodian to toggle non-on-loan item <code>AVAILABLE &harr; MAINTENANCE</code> (unrequestable while in maintenance).</td></tr>
      <tr><td><strong>FR-21</strong></td><td>Cust (S3)</td><td>Allow managing custodian to assign nullable <code>category</code> (<code>VARCHAR(50)</code>) to managed items, display &amp; filter by category in catalog (<code>D-28</code>).</td></tr>
      <tr><td><strong>FR-22</strong></td><td>All (S3)</td><td>Allow users to search &amp; filter loans (<code>status</code>, <code>overdue</code>, <code>q</code>) strictly within authorized ownership scope.</td></tr>
    </tbody>
  </table>
</section>

<section class="page-break">
  <h4>A1.2 Business Rules (<code>BR-01..BR-18</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:8%;">ID</th><th style="width:14%;">FR / Sprint</th><th>Business Rule Definition</th></tr></thead>
    <tbody>
      <tr><td><strong>BR-01</strong></td><td>FR-09 (S1)</td><td>At most one <code>ACTIVE</code> loan per item at any time (service transaction + partial unique index).</td></tr>
      <tr><td><strong>BR-02</strong></td><td>FR-06,09 (S1/2)</td><td>Only <code>AVAILABLE</code> items can be requested or checked out; <code>ON_LOAN/MAINTENANCE/RETIRED</code> return <code>409</code> unchanged.</td></tr>
      <tr><td><strong>BR-03</strong></td><td>FR-08..10,16,19</td><td>Only managing custodian may check out, return, reject, edit/manage or view requests/loans/summary for their items (<code>404</code> else).</td></tr>
      <tr><td><strong>BR-04</strong></td><td>FR-07,12 (S1/2)</td><td>Borrowers see &amp; cancel only their own requests/loans; foreign records return <code>404</code> without private data.</td></tr>
      <tr><td><strong>BR-05</strong></td><td>FR-09 (S1)</td><td>Concurrent checkouts on the same item produce at most one <code>ACTIVE</code> loan and <code>409</code> for the loser.</td></tr>
      <tr><td><strong>BR-06</strong></td><td>FR-06 (S1)</td><td>A borrower may hold at most one <code>PENDING</code> request per item (second returns <code>409 DUPLICATE_PENDING_REQUEST</code>).</td></tr>
      <tr><td><strong>BR-07</strong></td><td>FR-09 (S1/2)</td><td>Only a <code>PENDING</code> request can be checked out, once; <code>FULFILLED/REJECTED/CANCELLED</code> return <code>409</code> (<code>CHG-01</code>).</td></tr>
      <tr><td><strong>BR-08</strong></td><td>FR-05,11,20,21</td><td>Only managing custodian may add, edit (including category), or transition items they manage (<code>404</code> on another custodian's item).</td></tr>
      <tr><td><strong>BR-09</strong></td><td>FR-10 (S2)</td><td>Only <code>ACTIVE</code> loans may be returned; double return returns <code>409 LOAN_NOT_ACTIVE</code> and modifies nothing.</td></tr>
      <tr><td><strong>BR-10</strong></td><td>FR-13,14,16</td><td>Loan is overdue iff <code>status = ACTIVE AND now &gt; due_at</code> (returned &amp; <code>now &lt;= due_at</code> are never overdue; never stored).</td></tr>
      <tr><td><strong>BR-11</strong></td><td>FR-12 (S2)</td><td>Borrower cancels only own <code>PENDING</code> request (<code>409</code> if non-pending, <code>404</code> if another user's).</td></tr>
      <tr><td><strong>BR-12</strong></td><td>FR-11 (S2)</td><td><code>RETIRED</code> item cannot be requested/checked out (<code>409</code>); <code>ON_LOAN</code> item cannot be retired (<code>409</code>).</td></tr>
      <tr><td><strong>BR-13</strong></td><td>FR-09,19 (S2)</td><td>Managing custodian rejects <code>PENDING</code> request; checkout stays direct from <code>PENDING</code> without <code>APPROVED</code> (<code>D-22</code>).</td></tr>
      <tr><td><strong>BR-14</strong></td><td>FR-10,06,09 (S2)</td><td>After return (<code>ACTIVE &rarr; RETURNED</code>), item becomes <code>AVAILABLE</code> and requestable/borrowable again.</td></tr>
      <tr><td><strong>BR-15</strong></td><td>FR-13 (S2)</td><td>Checkout <code>dueDays</code> defaults to 7, must be integer <code>1..30</code> (<code>422</code> else); <code>due_at</code> is immutable thereafter.</td></tr>
      <tr><td><strong>BR-16</strong></td><td>FR-11,20 (S2)</td><td><code>ON_LOAN</code> rejects transition to <code>MAINTENANCE/RETIRED</code> (<code>409</code>); prior <code>PENDING</code> requests stay <code>PENDING</code> &amp; fail checkout (<code>409</code>).</td></tr>
      <tr><td><strong>BR-17</strong></td><td>FR-11 (S2)</td><td><code>RETIRED</code> is terminal; transitioning out or editing returns <code>409 INVALID_TRANSITION</code>.</td></tr>
      <tr><td><strong>BR-18</strong></td><td>FR-19 (S2)</td><td>Rejection requires trimmed non-empty bounded reason <code>1..500</code> chars (<code>422</code>) and <code>PENDING</code> state (<code>409</code>).</td></tr>
    </tbody>
  </table>

  <h4>A1.3 Non-Functional Requirements (<code>NFR-01..NFR-15</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:9%;">ID</th><th style="width:13%;">Cat / Spr</th><th>Measurable Target &amp; Verification Method</th></tr></thead>
    <tbody>
      <tr><td><strong>NFR-01</strong></td><td>Sec (S1–3)</td><td>Unauthenticated requests return <code>401</code> (no private data); disallowed roles return <code>403</code> across all endpoints.</td></tr>
      <tr><td><strong>NFR-02</strong></td><td>Sec (S1)</td><td>No plaintext passwords; salted <code>argon2id</code> hashes verified against schema and seed.</td></tr>
      <tr><td><strong>NFR-03</strong></td><td>Rel (S1–3)</td><td>All domain state persists across backend restart &amp; Cloud Run redeploys (PostgreSQL; 0 in-memory state).</td></tr>
      <tr><td><strong>NFR-04</strong></td><td>Port (S1,L5)</td><td>100% env-var configured; <code>.env.example</code> complete; 0 committed secrets (<code>gitleaks</code> clean, WIF keyless deploy).</td></tr>
      <tr><td><strong>NFR-05</strong></td><td>Sec (S1,S3)</td><td>Uniform error JSON (<code>400 INVALID_JSON</code> on malformed JSON, <code>500 INTERNAL_ERROR</code> on server error); 0 stack/SQL/path leaks.</td></tr>
      <tr><td><strong>NFR-06</strong></td><td>Sec (S1)</td><td>JWT expires in default 60 minutes; expired token rejected with <code>401</code> (controlled-expiry test).</td></tr>
      <tr><td><strong>NFR-07</strong></td><td>Usab (S1–3)</td><td>Every screen displays distinct Loading, Empty &amp; Error states (with Retry) plus plain-language server rejections.</td></tr>
      <tr><td><strong>NFR-08</strong></td><td>Maint (S1–3)</td><td>Every FR, BR &amp; NFR traced to feature, AC, actual executed test &amp; final version in <code>docs/traceability.md</code> v3.0.</td></tr>
      <tr><td><strong>NFR-09</strong></td><td>Perf (S3)</td><td>Listing/filtering 500 seeded items returns in <code>&lt; 500 ms</code> (indexed queries + optional pagination + warm Cloud Run check, <code>D-29/30</code>).</td></tr>
      <tr><td><strong>NFR-10</strong></td><td>Deploy (S1–3)</td><td>Clean checkout builds &amp; runs from README; packages cleanly into Docker for GCP Cloud Run.</td></tr>
      <tr><td><strong>NFR-11</strong></td><td>A11y (S3)</td><td>Primary text, badges &amp; interactive controls meet WCAG 2.1 AA contrast (&ge;<code>4.5:1</code>) &amp; visible <code>&lt;label&gt;</code>s (<code>D-32</code>).</td></tr>
      <tr><td><strong>NFR-12</strong></td><td>Rel (S2,S3)</td><td>Automated non-regression: 100% of S1–S3 backend + E2E continuity pass with 0 weakened/skipped tests; API backward-compatible.</td></tr>
      <tr><td><strong>NFR-13</strong></td><td>Rel (S2)</td><td>Concurrency safety: parallel checkouts, returns &amp; checkout-vs-cancel produce single winner (200/201) + <code>409</code> loser.</td></tr>
      <tr><td><strong>NFR-14</strong></td><td>Test (S2,S3)</td><td>Deterministic overdue evaluation via injectable <code>Clock</code> (boundary <code>now === dueAt</code> vs <code>+1ms</code>, no sleep).</td></tr>
      <tr><td><strong>NFR-15</strong></td><td>Deploy (S2,S3)</td><td>Live GCP Cloud Run revision image digest equals immutable Git release tag/commit &amp; green CD run.</td></tr>
    </tbody>
  </table>
</section>

<!-- ==================== APPENDIX A2: FEATURE INVENTORY v2.1 & SYSTEM SDS v2.0 ==================== -->
<section id="app-a2" class="page-break">
  <div class="part-header">
    <h2>Appendix A2 — Final Feature Inventory (v2.1) &amp; System-Level SDS (v2.0)</h2>
    <span class="pts-pill">Part C Embedded Doc</span>
  </div>
  <p style="font-size:7pt;color:#475569;">Sources: <code>docs/features.md</code> v2.1 &amp; <code>docs/system-sds.md</code> v2.0 (Updated 2026-12-10, <code>S3-15 #119</code>).</p>

  <h4>A2.1 Complete Feature Inventory (<code>F-01..F-14</code> &amp; <code>SYS-01..02</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:9%;">ID</th><th style="width:17%;">Feature Name</th><th style="width:6%;">Spr</th><th style="width:24%;">Allocated Requirements</th><th style="width:44%;">Released Summary (<code>v3.0-final</code>)</th></tr></thead>
    <tbody>
      <tr><td><strong>F-01</strong></td><td>Authentication</td><td>S1</td><td><code>FR-01..03, NFR-02,06</code></td><td>Login (timing-safe dummy hash), logout via <code>revoked_tokens</code>, <code>GET /me</code>.</td></tr>
      <tr><td><strong>F-02</strong></td><td>Authorization</td><td>S1</td><td><code>BR-03,04, NFR-01,05</code></td><td>Role middleware (<code>403</code>) + query ownership scoping (<code>404</code>).</td></tr>
      <tr><td><strong>F-03</strong></td><td>Catalog &amp; Seed</td><td>S1</td><td><code>FR-04,05,18, BR-08, NFR-03</code></td><td>List catalog (no holder PII), custodian add item, repeatable seed + restart persistence test.</td></tr>
      <tr><td><strong>F-04</strong></td><td>Borrow Request</td><td>S1</td><td><code>FR-06, BR-02,06</code></td><td>Request <code>AVAILABLE</code> item creating <code>PENDING</code> request (partial unique index).</td></tr>
      <tr><td><strong>F-05</strong></td><td>Checkout</td><td>S1</td><td><code>FR-09, BR-01..03,05,07</code></td><td>Atomic transaction: <code>PENDING &rarr; FULFILLED</code>, item <code>ON_LOAN</code>, <code>ACTIVE</code> loan.</td></tr>
      <tr><td><strong>F-06</strong></td><td>Consultation</td><td>S1</td><td><code>FR-07,08,17, BR-03,04</code></td><td>Scoped views: <code>/requests/mine</code>, <code>/loans/mine</code>, <code>/requests</code>, <code>/loans</code>.</td></tr>
      <tr><td><strong>F-07</strong></td><td>Item Return</td><td>S2</td><td><code>FR-10, BR-03,09,14, NFR-13</code></td><td>Atomic return (<code>ACTIVE &rarr; RETURNED</code>, item <code>AVAILABLE</code>) + concurrency lock.</td></tr>
      <tr><td><strong>F-08</strong></td><td>Due Date &amp; Overdue</td><td>S2</td><td><code>FR-13,14, BR-10,15, NFR-14</code></td><td><code>dueDays 1..30</code> (def 7); read-time <code>overdue</code> via injectable <code>Clock</code>.</td></tr>
      <tr><td><strong>F-09</strong></td><td>Reject &amp; Cancel</td><td>S2</td><td><code>FR-12,19, BR-03,04,07,11,13,18</code></td><td>Custodian reject + reason (<code>REJECTED</code>); borrower cancel (<code>CANCELLED</code>).</td></tr>
      <tr><td><strong>F-10</strong></td><td>Item Lifecycle</td><td>S2</td><td><code>FR-11,20, BR-02,08,12,16,17</code></td><td>Edit name/desc; <code>AVAILABLE &harr; MAINTENANCE</code>; terminal <code>RETIRED</code>.</td></tr>
      <tr><td><strong>F-11</strong></td><td>Search, Cat &amp; Perf</td><td>S3</td><td><code>FR-15,21,22, BR-03,04,08, NFR-09</code></td><td>Catalog <code>?q=&amp;status=&amp;category=&amp;page=&amp;pageSize=</code>, 3 search indexes, scoped loan filters.</td></tr>
      <tr><td><strong>F-12</strong></td><td>Inventory Summary</td><td>S3</td><td><code>FR-16, BR-03,10, NFR-01,07</code></td><td><code>GET /api/inventory/summary</code> + <code>/manage/summary</code> KPI cards &amp; <code>dueAt ASC</code> overdue table.</td></tr>
      <tr><td><strong>F-13</strong></td><td>Hardening &amp; A11y</td><td>S3</td><td><code>NFR-05,07,11,12</code></td><td>WCAG 2.1 AA contrast &amp; visible labels, <code>400 INVALID_JSON</code>/<code>500</code> sanitizer, E2E UI states &amp; Retry.</td></tr>
      <tr><td><strong>F-14</strong></td><td>Req Approval</td><td>S2</td><td>Superseded into <code>F-09</code> (<code>D-22</code>)</td><td>ID retained for traceability continuity; no intermediate <code>APPROVED</code> step.</td></tr>
      <tr><td><strong>SYS-01/02</strong></td><td>Infra &amp; UI Conv.</td><td>S1–3</td><td><code>NFR-04,07,08,10,12,13,15</code></td><td>CI/CD, env config, Docker/Cloud Run, shared <code>Loading/Empty/ErrorState</code> components.</td></tr>
    </tbody>
  </table>

  <h4>A2.2 System-Level Software Design Specification (SDS v2.0) — Architecture &amp; Data Model</h4>
  <div class="grid-2">
    <div class="card">
      <div class="card-title">Modular Monolith Architecture &amp; Stack</div>
      <p style="font-size:7pt;margin-bottom:3px;"><strong>Flow:</strong> <code>React 18 SPA (Vite)</code> &rarr; <code>Express API (exported app.ts)</code> &rarr; <code>Auth/Role (401/403)</code> &rarr; <code>Zod Validation (422)</code> &rarr; <code>Domain Services (404/409 $transaction)</code> &rarr; <code>Prisma ORM</code> &rarr; <code>PostgreSQL 16</code>.</p>
      <p style="font-size:7pt;margin-bottom:0;"><strong>Backend Modules:</strong> <code>auth</code>, <code>catalog</code>, <code>requests</code>, <code>loans</code>, <code>inventory</code>. Single-origin serving in Docker/Cloud Run (<code>CLIENT_DIST_PATH</code>). Exported <code>app</code> allows Supertest in-process execution; <code>Clock</code> interface enables deterministic unit testing.</p>
    </div>
    <div class="card">
      <div class="card-title">Defense-in-Depth &amp; Deployment Topology</div>
      <p style="font-size:7pt;margin-bottom:3px;"><strong>5-Layer Guard:</strong> (1) JWT HS256 + <code>revoked_tokens</code> + DB user check (<code>401</code>); (2) Role guard (<code>403</code>); (3) Zod schemas + <code>INVALID_JSON</code> parser (<code>400/422</code>); (4) Service ownership filter <code>managedBy/borrowerId</code> (<code>404</code>); (5) Conditional SQL updates + partial unique indexes (<code>409</code>).</p>
      <p style="font-size:7pt;margin-bottom:0;"><strong>Cloud Run (GCP):</strong> Service <code>s9bc98308</code> + Cloud Run Job <code>s9bc98308-migrate</code> (runs <code>prisma migrate deploy</code> + idempotent seed) + Cloud SQL PG16 + WIF keyless CD.</p>
    </div>
  </div>
</section>

<section class="page-break">
  <h4>A2.3 Complete Data Model &amp; All 6 Additive Prisma Migrations (<code>backend/prisma/schema.prisma</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:14%;">Table</th><th style="width:46%;">Columns &amp; Constraints (Sprint 1 + S2 + S3 Additive)</th><th style="width:40%;">DB Invariants, Indexes &amp; Migrations</th></tr></thead>
    <tbody>
      <tr><td><code>users</code></td><td><code>id</code> (uuid PK), <code>username</code> (UNIQUE, 50), <code>password_hash</code> (argon2id), <code>display_name</code> (100), <code>role</code> (<code>BORROWER|CUSTODIAN</code>), <code>created_at</code></td><td>No self-signup; deterministic seed via <code>SEED_DEMO_PASSWORD</code>. S1 init migration <code>20261106045238_init</code>.</td></tr>
      <tr><td><code>items</code></td><td><code>id</code> (PK), <code>asset_tag</code> (UNIQUE, 30), <code>name</code> (100), <code>description</code>, <code>category</code> (<code>VARCHAR(50) NULL</code>), <code>status</code> (<code>AVAILABLE|ON_LOAN|MAINTENANCE|RETIRED</code>), <code>managed_by</code> (FK RESTRICT), <code>created_at</code></td><td>S2-10: <code>20261206000100</code> (<code>MAINTENANCE, RETIRED</code>). S3-04: <code>20261210000000</code> (<code>category</code>). S3-05: <code>20261210000100</code> (non-unique indexes on <code>name, status, category</code>).</td></tr>
      <tr><td><code>loan_requests</code></td><td><code>id</code> (PK), <code>item_id</code>, <code>borrower_id</code> (FK RESTRICT), <code>status</code> (<code>PENDING|FULFILLED|REJECTED|CANCELLED</code>), <code>created_at</code>, <code>fulfilled_at</code>, <code>reject_reason</code> (500), <code>rejected_at</code>, <code>cancelled_at</code></td><td>Partial Unique Idx: <code>(item_id, borrower_id) WHERE status='PENDING'</code> (<code>BR-06</code>). S2-09 migration: <code>20261206000000</code>.</td></tr>
      <tr><td><code>loans</code></td><td><code>id</code> (PK), <code>item_id</code>, <code>borrower_id</code>, <code>request_id</code> (UNIQUE FK), <code>custodian_id</code>, <code>status</code> (<code>ACTIVE|RETURNED</code>), <code>checked_out_at</code>, <code>due_at</code> (NOT NULL, def +7d), <code>returned_at</code></td><td>Partial Unique Idx: <code>(item_id) WHERE status='ACTIVE'</code> (<code>BR-01,05,14</code>). S2-07/08 migration: <code>20261205000000</code> + 7d backfill.</td></tr>
      <tr><td><code>revoked_tokens</code></td><td><code>jti</code> (PK), <code>expires_at</code> (indexed), <code>revoked_at</code></td><td>Token revocation list for <code>POST /api/auth/logout</code> (<code>D-18</code>); persists across restart (<code>TEST-43</code>).</td></tr>
    </tbody>
  </table>

  <h4>A2.4 Consolidated Final API Endpoint &amp; Permission Matrix (S1 + S2 + S3 Complete)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:27%;">Endpoint</th><th style="width:7%;">Anon</th><th style="width:11%;">Borrower</th><th style="width:12%;">Custodian</th><th style="width:43%;">Behavior, Scope &amp; Uniform Error Codes</th></tr></thead>
    <tbody>
      <tr><td><code>POST /api/auth/login</code> | <code>/logout</code>, <code>GET /me</code></td><td>OK/401</td><td>Allowed</td><td>Allowed</td><td>JWT HS256 (60m, <code>sub+jti</code>); logout revokes <code>jti</code> (204). Timing-safe 401.</td></tr>
      <tr><td><code>GET /health</code>, <code>GET /api/ready</code></td><td>200</td><td>200</td><td>200</td><td>Liveness &amp; DB ping (<code>503</code> if DB down; 0 details). SPA served cleanly on <code>/</code>.</td></tr>
      <tr><td><code>GET /api/items?q=&amp;status=&amp;category=&amp;page=&amp;pageSize=</code></td><td>401</td><td>Allowed</td><td>Allowed</td><td>All items + F-11 filters/category + optional pagination (no holder PII, <code>D-08</code>). Invalid &rarr; <code>422</code>.</td></tr>
      <tr><td><code>POST /api/items</code></td><td>401</td><td>403</td><td>Allowed</td><td>Creates <code>AVAILABLE</code> item with <code>managed_by=caller</code> &amp; optional <code>category</code>; dup tag &rarr; <code>409</code>.</td></tr>
      <tr><td><code>PATCH /api/items/{id}</code>, <code>POST /.../status</code></td><td>401</td><td>403</td><td>Managed (<code>404</code>)</td><td>Edit name/desc/category; <code>AVAILABLE&harr;MAINTENANCE</code> &amp; terminal <code>RETIRED</code> (<code>409</code>).</td></tr>
      <tr><td><code>POST /api/requests</code>, <code>POST /.../cancel</code></td><td>401</td><td>Own (<code>404</code>)</td><td>403</td><td>Create <code>PENDING</code> if <code>AVAILABLE</code> (<code>409</code> else); cancel own <code>PENDING</code> (<code>409</code> else).</td></tr>
      <tr><td><code>GET /api/requests/mine</code>, <code>GET /api/requests</code></td><td>401</td><td><code>/mine</code> only</td><td>Managed only</td><td>Exposes <code>rejectReason, rejectedAt, cancelledAt</code>; wrong role &rarr; <code>403</code>.</td></tr>
      <tr><td><code>POST /api/requests/{id}/checkout</code> | <code>/reject</code></td><td>401</td><td>403</td><td>Managed (<code>404</code>)</td><td>Checkout: atomic tx + <code>dueDays 1–30</code>; Reject: trimmed reason <code>1..500</code> (<code>422/409</code>).</td></tr>
      <tr><td><code>POST /api/loans/{id}/return</code></td><td>401</td><td>403</td><td>Managed (<code>404</code>)</td><td>Atomic tx: <code>ACTIVE&rarr;RETURNED</code> + item <code>AVAILABLE</code>; double return &rarr; <code>409 LOAN_NOT_ACTIVE</code>.</td></tr>
      <tr><td><code>GET /api/loans/mine</code>, <code>GET /api/loans</code></td><td>401</td><td>Own (<code>404</code>)</td><td>Managed only</td><td>Supports F-11 <code>?status=&amp;overdue=&amp;q=</code>; exposes <code>dueAt, returnedAt, overdue</code> (derived).</td></tr>
      <tr><td><code>GET /api/inventory/summary</code></td><td>401</td><td>403</td><td>Managed only</td><td>F-12 scoped <code>counts</code> + <code>overdueLoans</code> sorted <code>dueAt ASC</code>; empty inventory returns 0s + <code>[]</code>.</td></tr>
    </tbody>
  </table>
  <p style="font-size:7pt;"><strong>Uniform Error Shape (SDS §10.3, <code>D-32</code>):</strong> <code>{"error":{"code":"...","message":"...","details"?:[...]}}</code>. Malformed JSON &rarr; <code>400 INVALID_JSON</code>; unexpected errors &rarr; <code>500 INTERNAL_ERROR</code> (0 stack/SQL leaks). All 6 screens (<code>/login, /items, /my, /manage/requests, /manage/loans, /manage/summary</code>) implement WCAG 2.1 AA contrast (&ge;4.5:1), visible <code>&lt;label&gt;</code>s, textual badges, and <code>Loading/Empty/ErrorState</code> with Retry.</p>
</section>

<!-- ==================== APPENDIX A3: ALL FEATURE CONTRACTS F-01..F-13 ==================== -->
<section id="app-a3" class="page-break">
  <div class="part-header">
    <h2>Appendix A3 — Complete Feature Contracts (<code>F-01..F-13</code>) with AC &amp; STS</h2>
    <span class="pts-pill">Part C Embedded Doc</span>
  </div>
  <p style="font-size:7pt;color:#475569;">Complete specifications condensed without omitting any rule, endpoint, permission, Acceptance Criterion (<code>AC-01..AC-99</code>), or Software Test Specification (<code>TEST-01..TEST-170</code>). Sources: <code>docs/sprints/sprint-1/F-01..06</code>, <code>sprint-2/F-07..10</code>, <code>sprint-3/F-11..13</code> (v1.1).</p>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-01: Authentication (S1, Issue #6, v1.1) | Reqs: <code>FR-01..03, NFR-02,06</code> | Decisions: <code>D-07,12,14,18..21</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> Login (<code>POST /api/auth/login</code>) validates credentials with Argon2id + timing-safe dummy hash; rejects invalid credentials with uniform <code>401 INVALID_CREDENTIALS</code>. Issues HS256 JWT (60m default, <code>sub+jti</code>). <code>GET /api/auth/me</code> returns current user/role. <code>POST /api/auth/logout</code> records <code>jti</code> in <code>revoked_tokens</code> (<code>204</code>) so reused tokens immediately get <code>401</code>. UI stores token in <code>sessionStorage</code> (<code>D-21</code>).</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-01..09</code>) &amp; STS (<code>TEST-01..15</code>):</strong> <code>AC-01/02/03/07</code> valid/invalid login &amp; generic message (<code>TEST-03..08, 13, 14</code>); <code>AC-04</code> <code>/me</code> identity (<code>TEST-09</code>); <code>AC-05</code> logout revocation (<code>TEST-10, 11</code>); <code>AC-06</code> expired JWT <code>401</code> (<code>TEST-12</code>); <code>AC-08</code> Argon2id hashes, 0 plaintext (<code>TEST-01..03</code>); <code>AC-09</code> E2E login/logout shell (<code>TEST-15</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-02: Authorization &amp; Ownership (S1, Issue #6, v1.0) | Reqs: <code>BR-03, BR-04, NFR-01, NFR-05</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> Backend is sole source of identity/role (client-supplied user IDs/roles ignored). Missing/invalid/revoked/expired token &rarr; <code>401 UNAUTHENTICATED</code>. Wrong role &rarr; <code>403 FORBIDDEN_ROLE</code>. Out-of-scope record (foreign custodian/borrower) &rarr; <code>404 NOT_FOUND</code> identical to missing ID (zero existence leak). Uniform error envelope with 0 stack traces.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-10..19</code>) &amp; STS (<code>TEST-16..30</code>):</strong> <code>AC-10/14/15</code> 401/403 guards across routes (<code>TEST-16..20, 25, 26</code>); <code>AC-11..13, 17</code> custodian &amp; borrower ownership isolation (<code>TEST-21..24</code>); <code>AC-16</code> clean error format (<code>TEST-27, 28</code>); <code>AC-18/19</code> UI role nav &amp; route guards (<code>TEST-29, 30</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-03: Catalog &amp; Seed Data (S1, Issue #7, v1.0) | Reqs: <code>FR-04,05,18, BR-08, NFR-03</code> | Decisions: <code>D-01,03,08,09,17</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>GET /api/items</code> (any auth user) lists catalog without holder PII (<code>D-08</code>). <code>POST /api/items</code> (<code>CUSTODIAN</code>) creates <code>AVAILABLE</code> item with <code>managed_by=caller.id</code>; duplicate <code>asset_tag</code> &rarr; <code>409 DUPLICATE_ASSET_TAG</code>; invalid fields &rarr; <code>422</code>. Repeatable seed creates 2 borrowers, 2 custodians, 8 items, 1 active loan. State persists across restart.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-20..28</code>) &amp; STS (<code>TEST-31..45</code>):</strong> <code>AC-20</code> catalog list &amp; no holder PII (<code>TEST-31, 32</code>); <code>AC-21..24</code> custodian add, dup tag <code>409</code>, validation <code>422</code>, borrower <code>403</code> (<code>TEST-33..39</code>); <code>AC-25..27</code> repeatable seed &amp; restart persistence (<code>TEST-40..44</code>, automated in <code>S3-11</code>); <code>AC-28</code> Add Item UI form E2E (<code>TEST-45</code>, automated in <code>S3-10</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-04: Borrow Request (S1, Issue #7, v1.0) | Reqs: <code>FR-06, BR-02, BR-06</code> | Decisions: <code>D-01,02,05,06</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>POST /api/requests</code> (<code>BORROWER</code> only, body <code>{itemId}</code>) creates <code>PENDING</code> request linked to <code>caller.id</code>. Non-<code>AVAILABLE</code> item &rarr; <code>409 ITEM_UNAVAILABLE</code> (<code>BR-02</code>). Duplicate <code>PENDING</code> request by same borrower on same item &rarr; <code>409 DUPLICATE_PENDING_REQUEST</code> (<code>BR-06</code>, guarded by partial unique index). Missing item &rarr; <code>404</code>; custodian &rarr; <code>403</code>.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-29..36</code>) &amp; STS (<code>TEST-46..57</code>):</strong> <code>AC-29</code> create <code>PENDING</code> (<code>TEST-46, 47</code>); <code>AC-30</code> unavailable <code>409</code> (<code>TEST-48</code>); <code>AC-31/32</code> dup pending + partial index (<code>TEST-49..51</code>); <code>AC-33..35</code> 404/422/401/403 (<code>TEST-52..56</code>); <code>AC-36</code> UI Request button E2E (<code>TEST-57</code>, automated in <code>S3-10</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-05: Checkout (S1, Issue #8, v1.0) | Reqs: <code>FR-09, BR-01..03,05,07</code> | Decisions: <code>D-01..04,06</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>POST /api/requests/{id}/checkout</code> (managing <code>CUSTODIAN</code> only) atomically inside <code>prisma.$transaction</code> transitions <code>LoanRequest: PENDING &rarr; FULFILLED</code>, <code>Item: AVAILABLE &rarr; ON_LOAN</code>, and inserts <code>Loan: ACTIVE</code>. Foreign custodian &rarr; <code>404</code>; non-pending &rarr; <code>409</code>; concurrent checkouts on same item yield exactly 1&times;<code>201</code> and 1&times;<code>409</code> (partial unique index on <code>loans(item_id) WHERE ACTIVE</code>).</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-37..46</code>) &amp; STS (<code>TEST-58..73</code>):</strong> <code>AC-37..41</code> atomic checkout, scope <code>404</code>, role <code>403</code>, non-pending/unavailable <code>409</code> (<code>TEST-58..63</code>); <code>AC-42..44</code> DB unique indexes &amp; parallel checkout race (<code>TEST-64..69</code>); <code>AC-45/46</code> unit tx &amp; E2E checkout flow (<code>TEST-70..73</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-06: Consultation of Requests &amp; Loans (S1, Issue #8, v1.0) | Reqs: <code>FR-07,08,17, BR-03,04</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>GET /api/requests/mine</code> &amp; <code>GET /api/loans/mine</code> (<code>BORROWER</code>, <code>borrower_id=caller.id</code>); <code>GET /api/requests</code> &amp; <code>GET /api/loans</code> (<code>CUSTODIAN</code>, <code>item.managed_by=caller.id</code>). Wrong role &rarr; <code>403</code>; anonymous &rarr; <code>401</code>; empty scope &rarr; <code>200 []</code>.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-47..55</code>) &amp; STS (<code>TEST-74..90</code>):</strong> <code>AC-47..53</code> scoped reads, isolation, empty lists, 401/403 (<code>TEST-74..85</code>); <code>AC-54/55</code> E2E borrower <code>/my</code> &amp; custodian <code>/manage/requests</code>, <code>/manage/loans</code> views (<code>TEST-86..90</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>
</section>

<section class="page-break">
  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-07: Item Return (S2, Issue S2-04 #67, v1.0) | Reqs: <code>FR-10, BR-03,09,14, NFR-13</code> | Decisions: <code>D-23</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>POST /api/loans/{id}/return</code> (managing <code>CUSTODIAN</code>; no borrower self-return <code>D-23</code>). Atomic <code>$transaction</code> updates <code>Loan: ACTIVE &rarr; RETURNED</code> (+<code>returned_at</code>) and <code>Item: ON_LOAN &rarr; AVAILABLE</code> so item is re-borrowable (<code>BR-14</code>). Double return or concurrent returns &rarr; 1&times;<code>200</code> + 1&times;<code>409 LOAN_NOT_ACTIVE</code>. Overdue loans return normally (<code>overdue: false</code>). Foreign custodian &rarr; <code>404</code>.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-56..62</code>) &amp; STS (<code>TEST-91..101</code>):</strong> <code>AC-56</code> atomic return + overdue return + unit (<code>TEST-91, 96, 99, 100</code>); <code>AC-57</code> double return <code>409</code> (<code>TEST-92</code>); <code>AC-58/59</code> 404/401/403 (<code>TEST-93..95</code>); <code>AC-60</code> concurrent returns (<code>TEST-97</code>); <code>AC-61</code> re-borrow after return (<code>TEST-98</code>); <code>AC-62</code> E2E Return UI (<code>TEST-101</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-08: Due Date &amp; Overdue Status (S2, Issue S2-04 #67, v1.0) | Reqs: <code>FR-13,14, BR-10,15, NFR-14</code> | Decisions: <code>D-24, Q-08</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> Checkout accepts optional <code>dueDays</code> integer <code>1..30</code> (default <code>7</code>; invalid &rarr; <code>422</code>); sets immutable UTC <code>due_at</code>. Migration backfills existing S1 loans with <code>checked_out_at + 7 days</code>. <code>overdue</code> is derived at read time via pure helper <code>isLoanOverdue(loan, clock.now())</code> (<code>ACTIVE &amp;&amp; now &gt; dueAt</code>; exact boundary <code>===</code> is <code>false</code>; <code>RETURNED</code> always <code>false</code>). UI displays Due date + textual <code>OVERDUE</code> badge.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-63..68</code>) &amp; STS (<code>TEST-102..110</code>):</strong> <code>AC-63..65</code> default 7d, bounds 1/30, invalid <code>422</code> (<code>TEST-102..104</code>); <code>AC-66</code> deterministic <code>Clock</code> unit tests (<code>TEST-105, 106</code>); <code>AC-67</code> API overdue + access (<code>TEST-107, 108</code>); <code>AC-68</code> E2E due date &amp; <code>OVERDUE</code> badge (<code>TEST-109, 110</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-09: Request Rejection &amp; Cancellation (S2, Issue S2-05 #68, v1.0) | Reqs: <code>FR-12,19, BR-03,04,07,11,13,18</code> | <code>CHG-01, D-22,25</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> Consolidates <code>F-14</code> (no <code>APPROVED</code> step). <code>POST /api/requests/{id}/reject</code> (managing <code>CUSTODIAN</code>, body <code>{reason}</code> trimmed <code>1..500</code> chars) &rarr; <code>REJECTED</code> + <code>rejected_at</code>. <code>POST /api/requests/{id}/cancel</code> (owning <code>BORROWER</code>) &rarr; <code>CANCELLED</code> + <code>cancelled_at</code>. Non-pending &rarr; <code>409 REQUEST_NOT_PENDING</code>; foreign user &rarr; <code>404</code>; concurrent checkout-vs-cancel yields 1 winner + 1&times;<code>409</code>. Partial index allows re-requesting after reject/cancel.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-69..76</code>) &amp; STS (<code>TEST-111..126</code>):</strong> <code>AC-69/70</code> reject + reason bounds (<code>TEST-111..113</code>); <code>AC-71/72</code> closed <code>409</code> &amp; 404/401/403 (<code>TEST-114..117</code>); <code>AC-73..75</code> cancel, re-request, auth &amp; concurrency (<code>TEST-118..123</code>); <code>AC-76</code> E2E reject/cancel/reload persistence (<code>TEST-124..126</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-10: Item Lifecycle &amp; Maintenance (S2, Issue S2-05 #68, v1.0) | Reqs: <code>FR-11,20, BR-02,08,12,16,17</code> | Decisions: <code>D-26</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>PATCH /api/items/{id}</code> edits <code>name/description/category</code> (ignores <code>assetTag/managedBy/status</code>); <code>POST /api/items/{id}/status</code> transitions <code>AVAILABLE &harr; MAINTENANCE</code> or <code>AVAILABLE|MAINTENANCE &rarr; RETIRED</code> (terminal; all subsequent edits/transitions &rarr; <code>409 INVALID_TRANSITION</code>). <code>ON_LOAN</code> rejects status changes (<code>409 ITEM_ON_LOAN</code>). <code>MAINTENANCE/RETIRED</code> block new requests &amp; checkouts (<code>409 ITEM_UNAVAILABLE</code>). UI adds inline retire confirmation.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-77..84</code>) &amp; STS (<code>TEST-127..143</code>):</strong> <code>AC-77/78</code> PATCH + access 404/401/403 (<code>TEST-127..130</code>); <code>AC-79..81</code> maintenance toggle, terminal retire, <code>ON_LOAN</code> guard (<code>TEST-131..135</code>); <code>AC-82/83</code> inter-feature block &amp; parallel checkout-vs-maintenance (<code>TEST-136..138</code>); <code>AC-84</code> E2E lifecycle UI (<code>TEST-139..143</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-11: Search, Categories &amp; Performance (S3, Issues S2-06, S3-03 #107, v1.1) | Reqs: <code>FR-15,21,22, BR-03,04,08, NFR-09,12</code> | <code>D-27..30</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> Additive <code>items.category VARCHAR(50) NULL</code> (<code>S3-04</code>) &amp; non-unique indexes on <code>items(name, status, category)</code> (<code>S3-05</code>). <code>GET /api/items?q=&amp;status=&amp;category=&amp;page=&amp;pageSize=</code> returns plain array when unpaginated (<code>NFR-12</code>) or <code>{items, total, page, pageSize, totalPages}</code> when paginated (<code>D-29</code>); never exposes holder PII. <code>GET /api/loans(/mine)?status=&amp;overdue=&amp;q=</code> defaults <code>status=ACTIVE</code> and enforces caller scope first. 500-item catalog query &lt; <code>500 ms</code>.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-85..91</code>) &amp; STS (<code>TEST-144..157</code>):</strong> <code>AC-85/86</code> catalog search/status &amp; bounds (<code>TEST-144..146, 156</code>); <code>AC-87/88</code> scoped loan filters &amp; access (<code>TEST-147..150, 157</code>); <code>AC-89</code> E2E filter bars (<code>TEST-151, 152</code>); <code>AC-90</code> category assignment, filter &amp; foreign custodian <code>404</code> (<code>TEST-153, 154</code> + E2E); <code>AC-91</code> 3 DB indexes + 500-item &lt;<code>500 ms</code> + pagination (<code>TEST-155</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-12: Inventory Summary &amp; Overdue Report (S3, Issues S2-06, S3-03 #107, v1.1) | Reqs: <code>FR-16, BR-03,10, NFR-01,07</code> | <code>D-31</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> <code>GET /api/inventory/summary</code> (<code>CUSTODIAN</code> only; <code>403</code> borrower, <code>401</code> anon). Aggregates strictly <code>managed_by=caller.id</code> into <code>counts.{totalItems, available, onLoan, maintenance, retired, overdue}</code> + <code>overdueLoans</code> (<code>ACTIVE &amp;&amp; now &gt; dueAt</code> via injectable <code>Clock</code>, ordered <code>dueAt ASC</code>; <code>RETURNED</code> excluded). Empty custodian returns 0s + <code>[]</code>. UI <code>/manage/summary</code> shows KPI cards, Overdue table, loading/empty/error+Retry states.</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-92..95</code>) &amp; STS (<code>TEST-158..164</code>):</strong> <code>AC-92</code> scoped counts &amp; empty custodian (<code>TEST-158, 160</code>); <code>AC-93</code> overdue filtering/sorting + <code>Clock</code> unit test (<code>TEST-159, 163</code>); <code>AC-94</code> 403/401 (<code>TEST-161, 162</code>); <code>AC-95</code> E2E <code>/manage/summary</code> KPIs, Retry &amp; borrower block (<code>TEST-164</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>

  <div class="contract-box avoid-break">
    <div class="contract-hdr">F-13: Hardening, Error Handling &amp; Accessibility (S3, Issues S2-06, S3-03 #107, v1.1) | Reqs: <code>NFR-05,07,11,12</code> | <code>D-32</code></div>
    <p style="font-size:7pt;"><strong>Scope &amp; Rules:</strong> WCAG 2.1 AA contrast (&ge;<code>4.5:1</code> normal text, &ge;<code>3:1</code> controls), visible <code>&lt;label&gt;</code> on every form control, textual status badges across all screens. Malformed JSON &rarr; <code>400 INVALID_JSON</code>; unexpected errors &rarr; <code>500 INTERNAL_ERROR</code> with 0 stack/SQL/path leaks. Closes <code>DEF-S1-02</code> (Add-Item, Request, Loading/Empty/Error+Retry E2E) and verifies 100% full regression suite (0 failed, 0 skipped).</p>
    <p style="font-size:7pt;margin-bottom:0;"><strong>AC (<code>AC-96..99</code>) &amp; STS (<code>TEST-165..170</code>):</strong> <code>AC-96</code> WCAG contrast &amp; label/badge E2E (<code>TEST-165, 166</code>); <code>AC-97</code> malformed JSON + forced 500 unit/int (<code>TEST-167</code>); <code>AC-98</code> Add-Item, Request &amp; 500&rarr;Retry E2E (<code>TEST-168, 169</code>); <code>AC-99</code> full CI/local suite <code>206/206</code> (<code>TEST-170</code>). <span class="badge b-green">ALL VERIFIED</span></p>
  </div>
</section>

<!-- ==================== APPENDIX A4: COMPLETE FINAL TRACEABILITY MATRIX v3.0 ==================== -->
<section id="app-a4" class="page-break">
  <div class="part-header">
    <h2>Appendix A4 — Complete Final Traceability Matrix (v3.0 on <code>v3.0-final</code> / <code>846f105</code>)</h2>
    <span class="pts-pill">Part C Embedded Doc</span>
  </div>
  <p style="font-size:7pt;color:#475569;">Source: <code>docs/traceability.md</code> v3.0 (<code>S3-19 #123</code>, PR <code>#141</code>). Executed totals on <code>v3.0-final (846f105)</code>: <strong>35/35 Vitest files (170 passed) + 12/12 Playwright specs (32 passed) + 4/4 deploy tests = 206/206 PASS, 0 failed, 0 skipped</strong> (CI Run <code>#48548789718</code>).</p>

  <h4>A4.1 Functional Requirements Traceability (<code>FR-01..FR-22</code> — 22/22 Verified)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:7%;">Req</th><th style="width:10%;">Feat/Spr</th><th style="width:20%;">AC &amp; Planned Tests</th><th style="width:41%;">Actual Executed Test Files &amp; Cases on <code>v3.0-final (846f105)</code></th><th style="width:14%;">Result</th><th style="width:8%;">Status</th></tr></thead>
    <tbody>
      <tr><td><strong>FR-01</strong></td><td>F-01 S1</td><td><code>AC-01..03,07,09</code> / <code>TEST-03..08,13..15</code></td><td><code>int/auth.test.ts</code> (8); <code>e2e/auth-shell.spec.ts</code> (2)</td><td>8 Int + 2 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-02</strong></td><td>F-01 S1</td><td><code>AC-05,09</code> / <code>TEST-10,11,15</code></td><td><code>int/auth.test.ts</code> (2); <code>e2e/auth-shell</code> (1); <code>int/restart-persistence</code> (<code>TEST-43</code>)</td><td>3 Int + 1 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-03</strong></td><td>F-01 S1</td><td><code>AC-04</code> / <code>TEST-09</code></td><td><code>int/auth.test.ts</code> (<code>TEST-09</code>)</td><td>1/1 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-04</strong></td><td>F-03 S1/3</td><td><code>AC-20,28,98</code> / <code>TEST-31,32,45,168</code></td><td><code>int/catalog.test.ts</code> (2); <code>e2e/f10</code>; <code>e2e/f13-ui-states</code> (<code>TEST-168/45</code>)</td><td>2 Int + 2 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-05</strong></td><td>F-03 S1/3</td><td><code>AC-21,23,24,28,90,98</code> / <code>TEST-33..39,45,153,168</code></td><td><code>int/catalog</code> (7); <code>int/item-category</code> (<code>TEST-153</code>); <code>e2e/f13-ui-states</code>; <code>e2e/f11-f12</code></td><td>8 Int + 2 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-06</strong></td><td>F-04 S1/3</td><td><code>AC-29..36,98</code> / <code>TEST-46..57,168</code></td><td><code>int/requests</code> (8); <code>int/database-indexes</code> (<code>TEST-50</code>); <code>e2e/domain</code>; <code>e2e/f13-ui-states</code> (<code>TEST-57</code>)</td><td>9 Int + 2 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-07</strong></td><td>F-06 S1</td><td><code>AC-47,48,54,55</code> / <code>TEST-74..77,86,87</code></td><td><code>int/requests</code>, <code>int/consultation</code>, <code>e2e/domain.spec.ts</code> (<code>TEST-87</code>)</td><td>All Int + E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-08</strong></td><td>F-06 S1</td><td><code>AC-49,54,55</code> / <code>TEST-78,88</code></td><td><code>int/consultation.test.ts</code> (<code>TEST-78</code>); <code>e2e/domain.spec.ts</code> (<code>TEST-88</code>)</td><td>1 Int + 1 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-09</strong></td><td>F-05 S1</td><td><code>AC-37,45,46</code> / <code>TEST-58,66,67,70..73</code></td><td><code>unit/checkout.service</code> (3); <code>int/checkout</code> (10); <code>e2e/domain</code> + <code>sprint1-continuity</code></td><td>3U + 10I + 2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-10</strong></td><td>F-07 S2</td><td><code>AC-56,62</code> / <code>TEST-91,96,99..101</code></td><td><code>unit/return.service</code> (1); <code>int/return</code> (9); <code>e2e/f07-loan-return</code> (2)</td><td>1U + 9I + 2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-11</strong></td><td>F-10 S2</td><td><code>AC-77,80,84</code> / <code>TEST-127,128,132,133,139,141</code></td><td><code>unit/item-lifecycle.schema</code> (2); <code>int/item-lifecycle</code> (12); <code>e2e/f10</code> (5)</td><td>2U + 12I + 5E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-12</strong></td><td>F-09 S2</td><td><code>AC-73,76</code> / <code>TEST-118,119,125</code></td><td><code>int/request-reject-cancel</code> (2); <code>e2e/f09-request-reject-cancel</code> (<code>TEST-125</code>)</td><td>2 Int + 1 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-13</strong></td><td>F-08 S2</td><td><code>AC-63..65,68</code> / <code>TEST-102..104,109</code></td><td><code>int/due-date-overdue</code> (3); <code>e2e/f08-due-date-overdue</code> (<code>TEST-109</code>)</td><td>3 Int + 1 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-14</strong></td><td>F-08 S2</td><td><code>AC-66..68</code> / <code>TEST-105..108,110</code></td><td><code>unit/overdue</code> (2); <code>int/due-date-overdue</code> (2); <code>e2e/f08</code> (<code>TEST-110</code>)</td><td>2U + 2I + 1E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-15</strong></td><td>F-11 S3</td><td><code>AC-85,86,89,91</code> / <code>TEST-144..146,151,155,156</code></td><td><code>unit/search-filter</code> (1); <code>unit/catalog-pagination</code> (3); <code>int/search-filter</code> (3); <code>int/catalog-perf</code> (2); <code>e2e/search-filter</code></td><td>4U + 5I + 1E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-16</strong></td><td>F-12 S3</td><td><code>AC-92..95</code> / <code>TEST-158..164</code></td><td><code>unit/inventory-summary</code> (1); <code>int/inventory-summary</code> (5); <code>e2e/f12</code> (1); <code>e2e/f11-f12</code> (1)</td><td>1U + 5I + 2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-17</strong></td><td>F-06 S1</td><td><code>AC-50,54,55</code> / <code>TEST-79,80,88</code></td><td><code>int/consultation.test.ts</code> (2); <code>e2e/domain.spec.ts</code> (1)</td><td>2 Int + 1 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-18</strong></td><td>F-03 S1/3</td><td><code>AC-25,26</code> / <code>TEST-40..42</code></td><td><code>int/seed-password.test.ts</code> (1); <code>int/restart-persistence.test.ts</code> (<code>TEST-40..42</code>)</td><td>2/2 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-19</strong></td><td>F-09 S2</td><td><code>AC-69,76</code> / <code>TEST-111,124</code></td><td><code>int/request-reject-cancel</code> (<code>TEST-111</code>); <code>e2e/f09</code> (<code>TEST-124</code>) [<code>CHG-01</code>]</td><td>1 Int + 1 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-20</strong></td><td>F-10 S2</td><td><code>AC-79,82,84</code> / <code>TEST-131,136,137,140,142</code></td><td><code>int/item-lifecycle.test.ts</code> (3); <code>e2e/f10-item-lifecycle.spec.ts</code> (2)</td><td>3 Int + 2 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-21</strong></td><td>F-11 S3</td><td><code>AC-90</code> / <code>TEST-153,154</code></td><td><code>unit/item-category.schema</code> (3); <code>int/item-category</code> (2); <code>e2e/f11-categories-f12-summary</code> (1)</td><td>3U + 2I + 1E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>FR-22</strong></td><td>F-11 S3</td><td><code>AC-87..89</code> / <code>TEST-147..150,152,157</code></td><td><code>unit/search-filter</code> (1); <code>int/search-filter</code> (4); <code>e2e/search-filter</code> (1)</td><td>1U + 4I + 1E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
    </tbody>
  </table>
</section>

<section class="page-break">
  <h4>A4.2 Business Rules Traceability (<code>BR-01..BR-18</code> — 18/18 Verified on <code>846f105</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:7%;">Rule</th><th style="width:14%;">Feature / Spr</th><th style="width:20%;">AC &amp; Planned Tests</th><th style="width:39%;">Actual Executed Test Files &amp; Cases (<code>846f105</code>)</th><th style="width:12%;">Result</th><th style="width:8%;">Status</th></tr></thead>
    <tbody>
      <tr><td><strong>BR-01</strong></td><td>F-05 (S1)</td><td><code>AC-42,43</code> / <code>TEST-64,68</code></td><td><code>database-indexes</code> (<code>TEST-64</code>), <code>checkout</code> (<code>TEST-68</code>)</td><td>2/2 Int + Idx</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-02</strong></td><td>F-04,05,10</td><td><code>AC-30,41,82</code> / <code>TEST-48,63,136,137</code></td><td><code>requests</code> (48), <code>checkout</code> (63), <code>item-lifecycle</code> (136, 137)</td><td>4/4 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-03</strong></td><td>F-02,06,07,09..12</td><td><code>AC-11,12,49..52,58,72,78,88,92,94</code></td><td><code>access-control</code>, <code>checkout</code>, <code>consultation</code>, <code>return</code>, <code>reject-cancel</code>, <code>item-lifecycle</code>, <code>search-filter</code>, <code>inventory-summary</code>, <code>item-category</code>, <code>post-s1-access-matrix</code>, E2E</td><td>All S1–S3 Int + E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-04</strong></td><td>F-02,06,09,11</td><td><code>AC-13,17,47,48,75,87</code> / <code>TEST-21,22,74,76,121,147</code></td><td><code>access-control</code>, <code>requests</code>, <code>consultation</code>, <code>reject-cancel</code>, <code>search-filter</code>, <code>post-s1-access-matrix</code></td><td>6/6 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-05</strong></td><td>F-05 (S1)</td><td><code>AC-42</code> / <code>TEST-68,69</code></td><td><code>int/checkout.test.ts</code> (concurrent checkouts)</td><td>2/2 Conc PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-06</strong></td><td>F-04 (S1)</td><td><code>AC-31,32</code> / <code>TEST-49..51</code></td><td><code>requests</code> (49, 51), <code>database-indexes</code> (50)</td><td>3/3 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-07</strong></td><td>F-05,09 (S1/2)</td><td><code>AC-40,44,71</code> / <code>TEST-62,65,115</code></td><td><code>checkout</code> (62), <code>database-indexes</code> (65), <code>reject-cancel</code> (115)</td><td>3/3 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-08</strong></td><td>F-03,10,11</td><td><code>AC-21,22,77,78,90</code> / <code>TEST-33..36,127..130,153,154</code></td><td><code>catalog</code> (33..36), <code>item-lifecycle</code> (127..130), <code>item-category</code> (153, 154), <code>post-s1-access-matrix</code></td><td>11/11 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-09</strong></td><td>F-07 (S2)</td><td><code>AC-56,57,60</code> / <code>TEST-91,92,97,99</code></td><td><code>unit/return.service</code> (99), <code>int/return</code> (91, 92, 97)</td><td>1U + 3I PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-10</strong></td><td>F-08,12 (S2/3)</td><td><code>AC-66,67,93</code> / <code>TEST-105..108,159,163</code></td><td><code>unit/overdue</code> (2), <code>int/due-date-overdue</code> (2), <code>unit/inventory-summary</code> (1), <code>int/inventory-summary</code> (1)</td><td>3U + 3I PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-11</strong></td><td>F-09 (S2)</td><td><code>AC-73,74</code> / <code>TEST-118,120</code></td><td><code>int/request-reject-cancel.test.ts</code> (118, 120)</td><td>2/2 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-12</strong></td><td>F-10 (S2)</td><td><code>AC-81,82</code> / <code>TEST-134,136</code></td><td><code>int/item-lifecycle.test.ts</code> (134, 136)</td><td>2/2 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-13</strong></td><td>F-09,05 (S2)</td><td><code>AC-69,71</code> / <code>TEST-111,114,115</code></td><td><code>int/request-reject-cancel.test.ts</code> (111, 114, 115) [<code>CHG-01</code>]</td><td>3/3 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-14</strong></td><td>F-07 (S2)</td><td><code>AC-61</code> / <code>TEST-98</code></td><td><code>int/return.test.ts</code> (98), <code>e2e/sprint1-continuity.spec.ts</code></td><td>1I + 1E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-15</strong></td><td>F-08 (S2)</td><td><code>AC-63..65</code> / <code>TEST-102..104</code></td><td><code>int/due-date-overdue.test.ts</code> (102..104)</td><td>3/3 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-16</strong></td><td>F-10 (S2)</td><td><code>AC-81..83</code> / <code>TEST-134,136..138</code></td><td><code>int/item-lifecycle.test.ts</code> (134, 136..138)</td><td>4/4 Int+Conc</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-17</strong></td><td>F-10 (S2)</td><td><code>AC-80</code> / <code>TEST-132,133</code></td><td><code>int/item-lifecycle.test.ts</code> (132, 133)</td><td>2/2 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>BR-18</strong></td><td>F-09 (S2)</td><td><code>AC-70,71</code> / <code>TEST-112..114,126</code></td><td><code>unit/request-reject.schema</code> (112), <code>int/reject-cancel</code> (113, 114), <code>e2e/f09</code> (126)</td><td>1U+2I+1E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
    </tbody>
  </table>

  <h4>A4.3 Non-Functional Requirements Traceability (<code>NFR-01..NFR-15</code> — 15/15 Verified on <code>846f105</code>)</h4>
  <table class="tbl-compact">
    <thead><tr><th style="width:7%;">NFR</th><th style="width:12%;">Feat / Spr</th><th style="width:20%;">AC / Target</th><th style="width:41%;">Actual Executed Verification / Measurement (<code>846f105</code>)</th><th style="width:12%;">Result</th><th style="width:8%;">Status</th></tr></thead>
    <tbody>
      <tr><td><strong>NFR-01</strong></td><td>F-02,07..12</td><td><code>AC-10..15,59,72,75,78,87,88,94</code></td><td><code>access-control(6)</code>, <code>authorization(8)</code>, <code>post-s1-access-matrix(6)</code>, all S2/S3 tests + live API</td><td>100% PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-02</strong></td><td>F-01 (S1)</td><td><code>AC-08</code> / <code>TEST-01..03</code></td><td><code>unit/password</code>, <code>int/seed-password</code>, <code>int/auth</code> (Argon2id, 0 plaintext)</td><td>3/3 PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-03</strong></td><td>F-03, SYS-01</td><td><code>AC-27</code> / <code>TEST-43,44</code></td><td><code>int/restart-persistence</code> (3/3 real process restart) + Cloud Run redeploy durability (<code>S3-18</code>)</td><td>3I + Prod PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-04</strong></td><td>SYS-01</td><td><code>.env.example</code>, WIF, 0 secrets</td><td><code>unit/config(2)</code>, <code>.env.example</code> checked, <code>gitleaks</code> clean, keyless WIF CD</td><td>PASS (0 leaks)</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-05</strong></td><td>F-02,13</td><td><code>AC-16,97</code> / <code>TEST-27,167</code></td><td><code>unit/error-handler(4)</code> + <code>int/error-handling(3)</code> (<code>400 INVALID_JSON</code>, <code>500</code> sanitizer) + <code>authorization</code></td><td>4U + 5I PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-06</strong></td><td>F-01 (S1)</td><td><code>AC-06</code> / <code>TEST-12</code></td><td><code>int/auth</code> (<code>TEST-12</code> expired JWT <code>401</code>), <code>int/authorization</code> (<code>TEST-17</code>)</td><td>2/2 Int PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-07</strong></td><td>SYS-02, F-13</td><td><code>AC-62,68,76,84,89,95,98</code></td><td>All 12 Playwright specs (<code>32/32 PASS</code>) incl. <code>f13-ui-states</code> (Add/Req/Loading/Empty/Retry) &amp; <code>f12</code></td><td>32/32 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-08</strong></td><td>SYS-01</td><td>Complete matrix &amp; docs</td><td><code>traceability.md</code> v3.0 (<code>S3-19</code>) + SRS v2.1, Features v2.1, SDS v2.0, Change Register v2.0</td><td>55/55 Mapped</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-09</strong></td><td>F-11 (S3)</td><td><code>AC-91</code> / <code>TEST-155</code> (&lt;500 ms)</td><td><code>unit/catalog-pagination(3)</code> + <code>int/catalog-performance(2)</code> (3 indexes, 500 items 446 ms) + warm Cloud Run 51/45/47 ms</td><td>&lt; 500 ms PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-10</strong></td><td>SYS-01</td><td>Build &amp; Docker image</td><td><code>npm run build</code> exit 0 (49 Vite mod) + <code>deploy/tests(4)</code> + CI Docker build Run <code>#48548789718</code></td><td>PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-11</strong></td><td>F-13 (S3)</td><td><code>AC-96</code> / <code>TEST-165,166</code></td><td><code>e2e/f13-accessibility.spec.ts</code> (all CSS pairs &ge;<code>4.5:1</code>, 100% visible labels &amp; textual badges)</td><td>2/2 E2E PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-12</strong></td><td>SYS-01, F-13</td><td><code>AC-99</code> / <code>TEST-170</code> (0 skip)</td><td>Full suite on <code>846f105</code>: 170 Vitest + 32 Playwright + 4 deploy = 206/206 PASS, 0 failed, 0 skipped</td><td>206/206 PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-13</strong></td><td>F-05,07,09,10</td><td><code>AC-42,60,75,83</code></td><td>Real PG <code>Promise.all</code> concurrency tests in <code>checkout, return, reject-cancel, item-lifecycle</code></td><td>5/5 Conc PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-14</strong></td><td>F-08,12</td><td><code>AC-66,93</code> (<code>Clock</code>)</td><td><code>unit/overdue(2)</code> + <code>unit/inventory-summary(1)</code> deterministic boundary tests without sleep</td><td>3/3 Unit PASS</td><td><span class="badge b-green">VERIFIED</span></td></tr>
      <tr><td><strong>NFR-15</strong></td><td>SYS-01</td><td>Digest == Tag == CD Run</td><td><code>v3.0-final</code> (<code>846f105</code>) == <code>sha256:867b3ccbe...</code> == rev <code>s9bc98308-00013-qzf</code> == Run <code>#48548789718</code></td><td>Exact Parity</td><td><span class="badge b-green">VERIFIED</span></td></tr>
    </tbody>
  </table>
</section>

</body>
</html>`;
}

async function renderWithExactPages() {
  const browser = await chromium.launch();
  const page = await browser.newPage();

  const pdfOptions = {
    format: "A4",
    printBackground: true,
    displayHeaderFooter: true,
    headerTemplate: `
      <div style="width:100%;font-family:Segoe UI,Arial,sans-serif;font-size:7pt;color:#64748b;padding:0 11mm;display:flex;justify-content:space-between;">
        <span>CPE 334 Final Project Delivery — Equipment Inventory &amp; Borrowing (Theme 2)</span>
        <span>Team BoyziBoys (Sec 31) &bull; v3.0-final (846f105)</span>
      </div>`,
    footerTemplate: `
      <div style="width:100%;font-family:Segoe UI,Arial,sans-serif;font-size:7pt;color:#64748b;padding:0 11mm;display:flex;justify-content:space-between;">
        <span>DUBROEUCQ Baptiste (69540460002) &amp; LEPOUTRE Léo (69540460045)</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>`,
    margin: { top: "13mm", bottom: "13mm", left: "11mm", right: "11mm" },
  };

  // Exact verified 16-page map (each section begins on a deterministic page break)
  const exactPages = {
    cover: "1",
    partA: "2–3",
    partAStart: "2",
    partB: "4",
    partC: "5",
    partD: "6–7",
    partE: "8",
    partEEnd: "8",
    appA1: "9–10",
    appStart: "9",
    appA2: "11–12",
    appA3: "13–14",
    appA4: "15–16",
    total: "16",
  };

  const finalHtml = buildHtml(exactPages);
  fs.writeFileSync(OUT_HTML, finalHtml, "utf8");
  await page.setContent(finalHtml, { waitUntil: "networkidle" });
  await page.pdf({ ...pdfOptions, path: OUT_PDF });

  await browser.close();
  const pdfBuf = fs.readFileSync(OUT_PDF);
  const actualPages = (pdfBuf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
  console.log("Generated PDF:", OUT_PDF);
  console.log("Actual PDF page count:", actualPages, "| Map total:", exactPages.total);
}

renderWithExactPages().catch((err) => {
  console.error(err);
  process.exit(1);
});
