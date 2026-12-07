import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(
  __dirname,
  "..",
  "..",
  "docs",
  "SHALMAD-AI-Studio-Image-Video-Work-Report.pdf",
);

fs.mkdirSync(path.dirname(outPath), { recursive: true });

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 54, bottom: 54, left: 54, right: 54 },
  info: {
    Title: "SHALMAD AI Studio Image & Video Work Report",
    Author: "SHALMAD AI",
    Subject: "Unified /studio workspace delivery — image & video generation",
    CreationDate: new Date("2026-12-07"),
  },
});

const stream = fs.createWriteStream(outPath);
doc.pipe(stream);

const ink = "#0f172a";
const muted = "#64748b";
const line = "#e2e8f0";

function hr() {
  doc
    .strokeColor(line)
    .lineWidth(1)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
  doc.moveDown(0.8);
}

function h2(text) {
  if (doc.y > doc.page.height - doc.page.margins.bottom - 100) doc.addPage();
  doc.moveDown(0.35);
  doc.fillColor(ink).font("Helvetica-Bold").fontSize(13).text(text);
  doc.moveDown(0.25);
}

function body(text) {
  doc.fillColor(ink).font("Helvetica").fontSize(10.5).text(text, { lineGap: 2.5 });
  doc.moveDown(0.35);
}

function mutedText(text) {
  doc.fillColor(muted).font("Helvetica").fontSize(9.5).text(text, { lineGap: 2 });
}

function bullet(items) {
  doc.fillColor(ink).font("Helvetica").fontSize(10.5);
  for (const item of items) {
    doc.text(`•  ${item}`, { indent: 8, lineGap: 2.2 });
  }
  doc.moveDown(0.35);
}

function kv(rows) {
  doc.fillColor(ink).font("Helvetica").fontSize(10.5);
  for (const [k, v] of rows) {
    doc.font("Helvetica-Bold").text(`${k}: `, { continued: true });
    doc.font("Helvetica").text(v, { lineGap: 2 });
  }
  doc.moveDown(0.35);
}

// Header band
doc.rect(0, 0, doc.page.width, 118).fill("#0f172a");
doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11).text("SHALMAD AI", 54, 36);
doc
  .font("Helvetica")
  .fontSize(9.5)
  .fillColor("#94a3b8")
  .text("Studio Workspace Delivery Report", 54, 54);
doc
  .fillColor("#ffffff")
  .font("Helvetica-Bold")
  .fontSize(22)
  .text("Image & Video Generation Work", 54, 74);
doc.y = 138;

mutedText(
  `Generated ${new Date().toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short" })}  ·  Scope: /studio unified chat workspace`,
);
doc.moveDown(0.35);
hr();

h2("1. Executive summary");
body(
  "This report documents the engineering work completed to turn SHALMAD AI /studio into one ChatGPT-style workspace for real image and video generation — without separate Create Image / Create Video pages, questionnaires, or smoke features.",
);
body(
  "Image generation (GPT Image + Nano Banana) and video generation (Seedance Mini/Fast/Flash and related OpenRouter video models) run through the same docked composer, model dropdown, attachment flow, async job polling, credits reservation, and left-aligned media playback.",
);

h2("2. Product goals delivered");
bullet([
  "One workspace at /studio — /studio/image and /studio/video redirect into it",
  "Visionary / ChatGPT-like dark glass composer docked at the bottom",
  "+ menu: Upload, Image, Video — model list switches with the selection",
  "Uploaded image preview top-left in the composer with X to remove",
  "Image: text-to-image and image-to-image with real OpenRouter calls",
  "Video: text-to-video and image-to-video (first-frame) with duration + aspect",
  "Async jobs + client polling so long OpenRouter calls do not hang the HTTP request",
  "Playable video output via authenticated same-origin proxy (browser cannot send OpenRouter Bearer keys)",
]);

h2("3. UX / design work");
bullet([
  "Removed Recents card, style tags, ratio questionnaires, and Director toggle from the main chat view",
  "shadcn / Radix dropdowns for + attachments and model selection",
  "Generated stills and videos left-aligned in the thread (not centered)",
  "Video mode: duration (4–10s) and aspect dropdowns; credit badge on models",
  "Attachment in Video mode stays video (image-to-video), not forced back to Image",
]);

h2("4. Image generation (production path)");
kv([
  ["Models", "openai/gpt-image-2 (GPT Image), google/gemini-*-image / Nano Banana"],
  ["API", "POST /api/generations type=image → background executeGeneration"],
  ["Modes", "text_to_image | image_to_image (referenceImageUrls)"],
  ["Polling", "GET /api/generations/[id] every ~2s until completed/failed"],
  ["Credits", "estimateImageCredits — ~21 GPT Image / ~25 Nano Banana"],
]);
bullet([
  "R2 persist with provider-URL fallback if storage fails",
  "Auto-enable platform image models without admin toggles",
]);

h2("5. Video generation (production path)");
kv([
  ["Preferred models", "Seedance Mini → Fast → Flash (cheaper defaults for low OpenRouter balance)"],
  ["API types", "text_to_video | image_to_video (+ product_ugc / motion_control supported server-side)"],
  ["Params forwarded", "prompt, duration, aspect_ratio, frame_images (first_frame), generate_audio=false"],
  ["Polling", "Longer client poll window (~3s interval) + server pollGeneration"],
  ["Credits", "estimateVideoCredits(duration) = max(10, secs×4); reserved like image"],
]);
bullet([
  "Background submit; in-flight OpenRouter 402 retries honor Retry-After",
  "One active video job per user to avoid stacking OpenRouter in-flight holds",
  "Durations clamped to practical 3–10s (provider -1 / 30s dumps filtered out)",
]);

h2("6. Critical fixes during delivery");
bullet([
  "OpenRouter credits / settings error: account low balance + in-flight budget — clearer UX + auto-retry + cheaper defaults",
  "Video not playing: unsigned_urls require Bearer auth — browsers got 401. Fixed with signed URL preference, auth-aware R2 download, and /api/generations/[id]/video proxy",
  "Attachment preview moved top-left (not beside + at the bottom)",
  "Stuck copyright-failed / running jobs cleaned; poll now maps string provider errors",
]);

h2("7. Key files touched");
bullet([
  "src/components/studio/studio-home-workspace.tsx — unified chat UI + image/video runners",
  "src/app/studio.css — Visionary dock, gallery, video card",
  "src/app/api/generations/route.ts — async image/video create, credits, video lock",
  "src/app/api/generations/[id]/route.ts — poll response; rewrite auth-only video URLs",
  "src/app/api/generations/[id]/video/route.ts — authenticated video stream proxy",
  "src/server/generations/runner.ts — image + video execute/poll/finalize",
  "src/server/ai/openrouter/{client,videos,models}.ts — retries, submit, signed/unsigned URLs",
  "src/server/ai/platform-models.ts — auto-enable image + video families",
  "src/lib/{image,video}-credit-cost.ts — friendly names + credit estimates",
]);

h2("8. How to verify");
bullet([
  "Open http://localhost:3000/studio (signed in)",
  "Image: pick GPT Image or Nano Banana → prompt → left-aligned still appears",
  "Image-to-image: Upload still → describe edit → generate",
  "Video: + → Video → Seedance Mini · 4s → prompt → wait → playable <video>",
  "Image-to-video: Video mode + upload frame → describe motion → generate",
  "Confirm OpenRouter wallet has enough balance for video (provider credits ≠ SHALMAD credits)",
]);

h2("9. Known external dependency");
body(
  "OpenRouter prepaid balance and in-flight spending budget gate video submits. With a low balance (~$2 remaining of $5 during delivery), expensive models and concurrent jobs return HTTP 402. The app retries settlement holds and defaults to Seedance Mini @ 4s, but topping up https://openrouter.ai/settings/credits remains required for heavy video usage.",
);

h2("10. Status");
kv([
  ["Date", "7 December 2026"],
  ["Workspace", "Unified /studio chat (image + video)"],
  ["Image path", "Production — working end-to-end"],
  ["Video path", "Production — submit, poll, proxy playback"],
  ["Typecheck", "npx tsc --noEmit passing at delivery"],
]);

doc.moveDown(0.6);
hr();
mutedText(
  "SHALMAD AI  ·  Confidential work report  ·  Generated for project delivery documentation",
);

doc.end();

await new Promise((resolve, reject) => {
  stream.on("finish", resolve);
  stream.on("error", reject);
});

console.log(`Wrote ${outPath}`);
