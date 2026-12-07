import Link from "next/link";

import { BrandMark } from "@/components/site/brand-mark";

const COLUMNS = [
  {
    title: "Create",
    links: [
      { href: "/ai-video", label: "AI Video Generator" },
      { href: "/image-to-video", label: "Image to Video" },
      { href: "/text-to-video", label: "Text to Video" },
      { href: "/product-ugc", label: "AI UGC Generator" },
      { href: "/ai-video", label: "AI Ad Generator" },
      { href: "/product-ugc", label: "Product Video Generator" },
      { href: "/ai-image", label: "AI Image Generator" },
      { href: "/motion-control", label: "Motion Control" },
    ],
  },
  {
    title: "Explore",
    links: [
      { href: "/models", label: "AI Models" },
      { href: "/templates", label: "UGC Templates" },
      { href: "/pricing", label: "Pricing" },
      { href: "/help", label: "Guides" },
    ],
  },
  {
    title: "Company",
    links: [
      { href: "/signin", label: "Sign in" },
      { href: "/signup", label: "Create account" },
      { href: "/help", label: "Help" },
      { href: "/contact", label: "Contact" },
      { href: "/support", label: "Support" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <div className="footer-brand">
          <BrandMark />
          <p>
            SHALMAD AI — AI video & UGC creation platform. Create UGC that looks
            genuinely human.
          </p>
          <a className="footer-mail" href="mailto:support@shalmad.ai">
            support@shalmad.ai
          </a>
        </div>

        <div className="footer-cols">
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <span className="label">{column.title}</span>
              {column.links.map((link) => (
                <Link key={`${column.title}-${link.label}`} href={link.href}>
                  {link.label}
                </Link>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="footer-bottom">© 2026 SHALMAD AI. No payment processing in this build.</div>
    </footer>
  );
}
