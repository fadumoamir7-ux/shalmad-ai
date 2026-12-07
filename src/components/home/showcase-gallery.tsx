"use client";

import { useMemo, useState } from "react";

import { SHOWCASE_ITEMS } from "@/lib/marketing-content";

const FILTERS = ["All", "Beauty", "Wellness", "Fashion", "E-commerce", "Made with SHALMAD"] as const;

export function ShowcaseGallery() {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");

  const items = useMemo(() => {
    if (filter === "All" || filter === "Made with SHALMAD") return SHOWCASE_ITEMS;
    return SHOWCASE_ITEMS.filter((item) =>
      (item.tags as readonly string[]).includes(filter),
    );
  }, [filter]);

  return (
    <section className="sec showcase" id="showcase">
      <div className="sec-inner">
        <div className="showcase-head">
          <div>
            <span className="feat-label sec-pill">Showcase</span>
            <h2 className="h1">Made with SHALMAD</h2>
          </div>
          <div
            className="showcase-filters no-scrollbar"
            role="tablist"
            aria-label="Filter showcase"
          >
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                role="tab"
                aria-selected={filter === f}
                className={`pill${filter === f ? " is-active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="sc-grid">
          {items.map((item, i) => (
            <figure
              key={`${item.title}-${i}`}
              className="sc-item"
              role="button"
              tabIndex={0}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.src} alt={item.title} loading="lazy" draggable={false} />
              <figcaption>{item.title}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
