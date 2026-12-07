import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import PDFDocument from "pdfkit";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outPath = path.resolve(__dirname, "..", "..", "SHALMAD-AI-Admin-Platform-Report.pdf");

const doc = new PDFDocument({
  size: "A4",
  margins: { top: 54, bottom: 54, left: 54, right: 54 },
  info: {
    Title: "SHALMAD AI Admin Platform Report",
    Author: "SHALMAD AI",
    Subject: "Admin SaaS delivery summary",
    CreationDate: new Date("2026-05-06"),
  },
});

const stream = fs.createWriteStream(outPath);
doc.pipe(stream);

const ink = "#0f172a";
const muted = "#64748b";
const line = "#e2e8f0";
const accent = "#0f172a";

function hr() {
  doc
    .strokeColor(line)
    .lineWidth(1)
    .moveTo(doc.page.margins.left, doc.y)
    .lineTo(doc.page.width - doc.page.margins.right, doc.y)
    .stroke();
  doc.moveDown(0.8);
}

function h1(text) {
  doc.fillColor(ink).font("Helvetica-Bold").fontSize(22).text(text);
  doc.moveDown(0.35);
}

function h2(text) {
  doc.moveDown(0.4);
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
    doc.text(`•  ${item}`, { indent: 8, lineGap: 2 });
  }
  doc.moveDown(0.35);
}

function ensureSpace(min = 120) {
  if (doc.y > doc.page.height - doc.page.margins.bottom - min) {
    doc.addPage();
  }
}

// Cover / header
doc.rect(0, 0, doc.page.width, 118).fill("#0f172a");
doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(11).text("SHALMAD AI", 54, 36);
doc.font("Helvetica").fontSize(9.5).fillColor("#94a3b8").text("Admin Console Delivery Report", 54, 54);
doc.fillColor("#ffffff").font("Helvetica-Bold").fontSize(24).text("Platform Admin Report", 54, 76);
doc.y = 138;

mutedText(`Generated ${new Date().toLocaleString("en-GB", { dateStyle: "full", timeStyle: "short" })}`);
doc.moveDown(0.4);
hr();

h2("1. Executive summary");
body(
  "This report summarizes the production-oriented SHALMAD AI admin SaaS console built with Next.js App Router, Tailwind, shadcn/Radix UI, MongoDB/Mongoose, Argon2id sessions, Cloudflare R2 storage, and a light ops-console design system.",
);
body(
  "The admin experience covers user management, plans, subscriptions, payments, credits, brand content, platform notifications, contact inbox, audit logs, and admin profile settings — with locked edit flows, confirm modals, and readable activity trails.",
);

h2("2. Stack & architecture");
bullet([
  "Frontend: Next.js 16 App Router, React 19, Tailwind 4, shadcn/Radix, Sonner toasts",
  "Auth: Session cookies, requireAdmin / requireUser server gates, admin|user roles",
  "Data: MongoDB via Mongoose models (users, plans, subscriptions, payments, credits, contacts, settings)",
  "Storage: Cloudflare R2 presigned uploads for avatars and brand logos",
  "Admin shell: light SaaS canvas (.admin-root), Instrument Serif display type, sticky sidebar",
  "Route UX: thin top progress bar on navigation (no text loading states)",
]);

ensureSpace();
h2("3. Admin modules delivered");

const modules = [
  ["Dashboard", "/admin", "Ops overview entry for the console."],
  ["Users", "/admin/users", "User list and premium manage panel: status, plan, credits, profile split layout."],
  ["Plans", "/admin/plans", "Plan CRUD aligned to Hufan-style fields (pricing, credits, features, status)."],
  ["Subscriptions", "/admin/subscriptions", "List + manage: upgrade plan and adjust credits only."],
  ["Payments", "/admin/payments", "Tracking table with stats/filters; view-only payment ops surface."],
  ["Credits", "/admin/credits", "Stats, search/filters, wallet table; Manage → set balance → confirm modal."],
  ["Content (Logo)", "/admin/content", "Logo tab only: dark/light logos and favicons; Edit unlocks R2 upload; white upload surfaces."],
  ["Notifications", "/admin/notifications", "Platform activity feed table (payments, credits, signups, contacts, admin actions) — not a compose form."],
  ["Contacts", "/admin/contacts", "Inbox table for /contact website submissions with status workflow."],
  ["Activity logs", "/admin/activity", "Readable audit trail: action · @username; targets resolved to names (not raw IDs)."],
  ["Settings", "/admin/settings", "Admin profile split screen; edit-locked fields; avatar upload to R2."],
];

for (const [name, route, desc] of modules) {
  ensureSpace(70);
  doc.fillColor(accent).font("Helvetica-Bold").fontSize(10.5).text(name, { continued: true });
  doc.fillColor(muted).font("Helvetica").text(`   ${route}`);
  doc.fillColor(ink).font("Helvetica").fontSize(10).text(desc, { lineGap: 2 });
  doc.moveDown(0.35);
}

ensureSpace();
h2("4. Public website touchpoints");
bullet([
  "/contact — public contact form posts to /api/contact and feeds admin Contacts",
  "Footer + Help/Support links point to Contact",
  "Brand logos stored on platform settings for dark/light logo and favicon variants",
]);

h2("5. Key UX decisions");
bullet([
  "Black/white SaaS dialogs for admin modals; soft slate focus rings (dialogs portal outside .admin-root)",
  "Edit → unlock → Save/Cancel pattern on profile and logo content",
  "Credits manage uses absolute balance input; system computes add/deduct delta for ledger API",
  "Notifications are a live ops feed, not broadcast composer",
  "Audit actions show exact action string with actor username; targets show human names",
  "Route transitions use a 2px top progress indicator instead of loading text",
]);

ensureSpace();
h2("6. APIs & data highlights");
bullet([
  "GET/PUT /api/admin/profile — admin profile + avatar URL",
  "GET/PUT /api/admin/content/brand — logoDark/Light + faviconDark/Light",
  "GET /api/admin/activity — enriched audit rows with target name resolution",
  "GET /api/admin/notifications — aggregated platform event feed",
  "GET/PATCH /api/admin/contacts — contact inbox management",
  "POST /api/contact — public website submissions",
  "POST /api/assets/upload-url — R2 presign (+ publicUrl when R2_PUBLIC_BASE_URL set)",
]);

h2("7. Environment dependencies");
bullet([
  "MONGODB_URI, AUTH_SECRET for auth/session",
  "R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_ENDPOINT",
  "R2_PUBLIC_BASE_URL required for public avatar/logo URLs after upload",
]);

h2("8. Status");
body(
  "Admin platform modules listed above are implemented and typechecked. R2-backed uploads require configured credentials. Contact inbox starts empty until public submissions arrive. Activity and notification feeds grow from live platform events.",
);

doc.moveDown(1);
hr();
mutedText("Confidential — SHALMAD AI internal delivery document");
mutedText("Workspace: SHALMAD AI / shalmad-web");

doc.end();

await new Promise((resolve, reject) => {
  stream.on("finish", resolve);
  stream.on("error", reject);
});

console.log(`Wrote ${outPath}`);
