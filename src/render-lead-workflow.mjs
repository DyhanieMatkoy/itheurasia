import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "./local-runtime/node_modules/playwright/index.mjs";

const source = await readFile(new URL("../outputs/ITHEurasia-lead-workflow.mmd", import.meta.url), "utf8");
const browser = await chromium.launch({ executablePath: process.env.ITHEURASIA_TEST_CHROMIUM });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 1100 } });
  await page.setContent('<!doctype html><meta charset="utf-8"><div id="diagram"></div>');
  await page.addScriptTag({ path: fileURLToPath(new URL("./local-runtime/node_modules/mermaid/dist/mermaid.min.js", import.meta.url)) });
  const { svg, width, height } = await page.evaluate(async (markup) => {
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", flowchart: { useMaxWidth: false, htmlLabels: false } });
    await mermaid.parse(markup);
    const { svg } = await mermaid.render("workflow", markup);
    document.getElementById("diagram").innerHTML = svg;
    const { width, height } = document.querySelector("svg").getBoundingClientRect();
    return { svg, width, height };
  }, source);
  if (width < 400 || height < 400) throw new Error("Diagram did not render at full size");
  await writeFile(new URL("../outputs/ITHEurasia-lead-workflow.svg", import.meta.url), svg);
  await page.locator("svg").first().screenshot({ path: fileURLToPath(new URL("./lead-workflow-preview.png", import.meta.url)) });
  console.log(`Rendered ${Math.round(width)} × ${Math.round(height)} diagram`);
} finally {
  await browser.close();
}
