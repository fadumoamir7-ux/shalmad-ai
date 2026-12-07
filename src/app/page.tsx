import Link from "next/link";

import { DirectorComposer } from "@/components/home/director-composer";
import { HeroStage } from "@/components/home/hero-stage";
import { PricingPlans } from "@/components/home/pricing-plans";
import { ShowcaseGallery } from "@/components/home/showcase-gallery";
import { MarketingShell } from "@/components/site/marketing-shell";
import { MODEL_CHIPS } from "@/lib/marketing-content";

export default function HomePage() {
  return (
    <MarketingShell>
      <main>
        <section className="hero" id="top">
          <span className="dotfield" aria-hidden />
          <div className="hero-inner">
            <h1 className="hero-title">
              <span className="hc-hook">
                Create <span className="nw">hyper-realistic</span> UGC ads
                <i>.</i>
              </span>
            </h1>
            <DirectorComposer />
          </div>
          <HeroStage />
        </section>

        <section className="models">
          <div className="models-inner">
            <p className="models-title">
              <Link href="/models">The leading AI models</Link>
            </p>
            <div className="models-row">
              {MODEL_CHIPS.map((chip) => (
                <span key={chip.label} className="model-chip" title={chip.label}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={chip.icon} alt="" width={18} height={18} draggable={false} />
                  <b>{chip.label}</b>
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="sec hw" id="how">
          <div className="sec-inner" style={{ textAlign: "center" }}>
            <span className="feat-label sec-pill">How it works</span>
            <h2 className="hw-title">
              One photo. One idea. <span className="hw-ask">One ready video.</span>
            </h2>
            <ol className="hw-rail">
              {[
                "Drop your product photo into the chat.",
                "Say your idea in one line.",
                "SHALMAD Director plans the shots, camera, light and timing.",
                "Get your video, ready to post.",
              ].map((step, i) => (
                <li key={step} className={i === 0 ? "is-now" : undefined}>
                  <span className="hw-rail-n">
                    <b>{i + 1}</b>
                  </span>
                  <span className="hw-rail-l">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="sec features" id="studio">
          <div className="sec-inner">
            <span className="feat-label sec-pill">Studio</span>
            <h2 className="h1 balance">A full UGC team in one studio.</h2>

            <div className="feat-grid">
              <article className="feat-block">
                <div className="feat-copy">
                  <span className="feat-label">Text to Video</span>
                  <h3 className="h2 balance">Describe it. Get a creator video.</h3>
                  <Link className="feat-more" href="/text-to-video">
                    Text to video <span aria-hidden>→</span>
                  </Link>
                </div>
                <div className="feat-visual">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://hufanugc.com/media/site/home_hero/sv_d037241a80fb9cafaa62-cover-382eb117.jpg"
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
              </article>

              <article className="feat-block is-flip">
                <div className="feat-copy">
                  <span className="feat-label">Image to Video</span>
                  <h3 className="h2 balance">Bring one photo to life.</h3>
                  <Link className="feat-more" href="/image-to-video">
                    Image to video <span aria-hidden>→</span>
                  </Link>
                </div>
                <div className="feat-visual">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://hufanugc.com/media/site/home_hero/sv_bda53f719f55ebbe3e94-cover-1fa4f0e6.jpg"
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
              </article>

              <article className="feat-block">
                <div className="feat-copy">
                  <span className="feat-label">Product UGC</span>
                  <h3 className="h2 balance">Your product, in real hands.</h3>
                  <Link className="feat-more" href="/product-ugc">
                    Product UGC <span aria-hidden>→</span>
                  </Link>
                </div>
                <div className="feat-visual">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://hufanugc.com/media/site/home_hero/sv_f6e75a40a7736be78f57-cover-4c56de90.jpg"
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </div>
              </article>
            </div>
          </div>
        </section>

        <section className="sec director" id="director">
          <div className="sec-inner" style={{ maxWidth: 720 }}>
            <span className="feat-label">AI Director</span>
            <h2 className="h1 balance">No prompt skills needed.</h2>
            <p className="lead">
              Write a rough idea. SHALMAD Director writes the full prompt, free.
            </p>
            <Link className="feat-more" href="/app/director">
              Open Director <span aria-hidden>→</span>
            </Link>
          </div>
        </section>

        <section className="sec realism" id="realism">
          <div className="sec-inner">
            <div className="feat-block">
              <div className="feat-copy">
                <span className="feat-label sec-pill">Realism</span>
                <h2 className="h1 balance">Looks filmed on a real phone.</h2>
                <ul className="feat-chips">
                  {[
                    "Real skin",
                    "Natural hands",
                    "Readable labels",
                    "Handheld camera",
                    "No beauty filters",
                  ].map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
        </div>
              <div className="feat-visual">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://hufanugc.com/media/site/home_hero/sv_92902e7957b2a9d40e1b-cover-3690b4b7.jpg"
                  alt=""
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </div>
            </div>
        </div>
        </section>

        <ShowcaseGallery />

        <PricingPlans />

        <section className="final">
          <h2 className="final-title balance">Your next UGC ad starts here.</h2>
          <p className="final-sub">
            Create an account to open the studio. No payments are collected in this build.
          </p>
          <Link href="/signup" className="final-cta">
            Start Creating
          </Link>
        </section>
      </main>
    </MarketingShell>
  );
}
