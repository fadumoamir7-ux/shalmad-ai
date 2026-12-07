"use client";

import { useState } from "react";

const CARDS = [
  {
    alt: "Beard kit UGC",
    src: "https://hufanugc.com/media/site/home_hero/sv_f6e75a40a7736be78f57-cover-4c56de90.jpg",
  },
  {
    alt: "Haircare UGC",
    src: "https://hufanugc.com/media/site/home_hero/sv_bda53f719f55ebbe3e94-cover-1fa4f0e6.jpg",
  },
  {
    alt: "Outfit UGC",
    src: "https://hufanugc.com/media/site/home_hero/sv_d037241a80fb9cafaa62-cover-382eb117.jpg",
  },
  {
    alt: "Family care UGC",
    src: "https://hufanugc.com/media/site/home_hero/sv_92902e7957b2a9d40e1b-cover-3690b4b7.jpg",
  },
  {
    alt: "Coffee UGC",
    src: "https://hufanugc.com/media/site/home_hero/sv_51d7bb2bf7b876590c09-cover-628dee03.jpg",
  },
];

const NOTES = [
  "SHALMAD Director",
  "Label preserved",
  "Handheld selfie framing",
  "Natural morning light",
];

export function HeroStage() {
  const [active, setActive] = useState(2);

  return (
    <div className="hero-stage is-moving" aria-hidden={false}>
      {CARDS.map((card, i) => (
        <button
          key={card.src}
          type="button"
          className="stage-card"
          data-i={i}
          aria-label={card.alt}
          onClick={() => setActive(i)}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={card.src} alt={card.alt} loading="lazy" draggable={false} />
        </button>
      ))}

      <div className="stage-note">
        {NOTES.map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>

      <div className="stage-dots" aria-hidden>
        {CARDS.map((_, i) => (
          <i key={i} className={i === active ? "is-on" : undefined} />
        ))}
      </div>
    </div>
  );
}
