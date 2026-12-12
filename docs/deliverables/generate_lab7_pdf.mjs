import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../..");
const mdPath = path.join(repoRoot, "docs/labs/lab07/report-lab7.md");
const pdfPath = path.join(repoRoot, "docs/deliverables/lab7_sec31_BoyziBoys.pdf");

const md = fs.readFileSync(mdPath, "utf8");

function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inlineMd(s) {
  let out = escapeHtml(s);
  out = out.replace(/`([^`]+)`/g, "<code>$1</code>");
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
  out = out.replace(/(https?:\/\/[^\s<)]+)/g, '<a href="$1">$1</a>');
  return out;
}

function mdToHtml(src) {
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  const html = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith("```")) {
      const codeLines = [];
      i++;
      while (i < lines.length && !lines[i].startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      html.push(`<pre><code>${escapeHtml(codeLines.join("\n"))}</code></pre>`);
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      html.push("<hr/>");
      i++;
      continue;
    }

    const hMatch = line.match(/^(#{1,4})\s+(.*)$/);
    if (hMatch) {
      const lvl = hMatch[1].length;
      const cls = lvl === 2 && /^Part [A-D]/.test(hMatch[2]) ? ' class="part-break"' : "";
      html.push(`<h${lvl}${cls}>${inlineMd(hMatch[2])}</h${lvl}>`);
      i++;
      continue;
    }

    if (line.trim().startsWith("|") && i + 1 < lines.length && /^\|\s*[-:]+/.test(lines[i + 1].trim())) {
      const parseRow = (r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseRow(lines[i]));
        i++;
      }
      html.push("<table><thead><tr>" + headers.map((h) => `<th>${inlineMd(h)}</th>`).join("") + "</tr></thead><tbody>");
      for (const r of rows) {
        html.push("<tr>" + r.map((c) => `<td>${inlineMd(c)}</td>`).join("") + "</tr>");
      }
      html.push("</tbody></table>");
      continue;
    }

    if (/^[-*]\s+/.test(line)) {
      html.push("<ul>");
      while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
        html.push(`<li>${inlineMd(lines[i].replace(/^[-*]\s+/, ""))}</li>`);
        i++;
      }
      html.push("</ul>");
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      html.push("<ol>");
      while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
        html.push(`<li>${inlineMd(lines[i].replace(/^\d+\.\s+/, ""))}</li>`);
        i++;
      }
      html.push("</ol>");
      continue;
    }

    if (line.trim() === "") {
      i++;
      continue;
    }

    const pLines = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].startsWith("#") &&
      !lines[i].startsWith("```") &&
      !lines[i].trim().startsWith("|") &&
      !/^[-*]\s+/.test(lines[i]) &&
      !/^\d+\.\s+/.test(lines[i]) &&
      !/^---+$/.test(lines[i].trim())
    ) {
      pLines.push(lines[i]);
      i++;
    }
    html.push(`<p>${pLines.map(inlineMd).join("<br/>")}</p>`);
  }
  return html.join("\n");
}

const fullHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<title>CPE 334 Lab 7 Report — BoyziBoys</title>
<style>
  @page { size: A4; margin: 16mm 14mm 18mm 14mm; }
  body { font-family: "Segoe UI", Arial, sans-serif; font-size: 9.5pt; line-height: 1.42; color: #1a202c; }
  h1 { font-size: 16pt; color: #0f172a; border-bottom: 2px solid #1d4ed8; padding-bottom: 6px; margin-top: 0; }
  h2 { font-size: 12.5pt; color: #1e3a8a; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px; margin-top: 16px; }
  h2.part-break { page-break-before: always; margin-top: 0; }
  h3 { font-size: 10.5pt; color: #0f172a; margin-top: 12px; margin-bottom: 4px; }
  p { margin: 5px 0; }
  ul, ol { margin: 4px 0 6px 18px; padding: 0; }
  li { margin: 2px 0; }
  table { width: 100%; border-collapse: collapse; margin: 7px 0 10px 0; font-size: 8.5pt; }
  th, td { border: 1px solid #cbd5e1; padding: 4px 6px; text-align: left; vertical-align: top; }
  th { background: #eff6ff; color: #1e3a8a; font-weight: 600; }
  tr:nth-child(even) td { background: #f8fafc; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 8.3pt; background: #f1f5f9; padding: 1px 3px; border-radius: 3px; }
  pre { background: #0f172a; color: #f8fafc; padding: 8px 10px; border-radius: 4px; overflow-x: auto; font-size: 8pt; line-height: 1.35; page-break-inside: avoid; }
  pre code { background: transparent; color: inherit; padding: 0; }
  hr { border: none; border-top: 1px solid #e2e8f0; margin: 10px 0; }
  a { color: #1d4ed8; text-decoration: none; }
</style>
</head>
<body>
${mdToHtml(md)}
</body>
</html>`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(fullHtml, { waitUntil: "networkidle" });
await page.pdf({
  path: pdfPath,
  format: "A4",
  printBackground: true,
  displayHeaderFooter: true,
  headerTemplate: '<div style="font-size:7pt;color:#64748b;width:100%;text-align:right;padding-right:14mm;">CPE 334 Lab 7 — BoyziBoys (Theme 2)</div>',
  footerTemplate: '<div style="font-size:7pt;color:#64748b;width:100%;text-align:center;">Page <span class="pageNumber"></span> / <span class="totalPages"></span></div>',
});
await browser.close();
console.log(`Generated PDF: ${pdfPath} (${fs.statSync(pdfPath).size} bytes)`);
