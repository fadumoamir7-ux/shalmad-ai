"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type DbPlan = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  monthlyPrice: number;
  currency: string;
  includedCredits: number;
  features?: string[];
  featured?: boolean;
  badge?: string | null;
  approxVideosLabel?: string;
};

export function PricingPlans({ showHeading = true }: { showHeading?: boolean }) {
  const [plans, setPlans] = useState<DbPlan[]>([]);
  const [open, setOpen] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      try {
        const res = await fetch("/api/plans/public");
        const data = await res.json();
        if (res.ok && data.ok) {
          setPlans(data.plans || []);
          if (data.plans?.[0]) setOpen(data.plans[0].name);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <section className="sec pricing" id="pricing">
      <div className="sec-inner">
        {showHeading ? (
          <div className="pricing-head">
            <div>
              <span className="feat-label sec-pill">Pricing</span>
              <h2 className="h1 balance">Simple plans. One credit balance.</h2>
            </div>
          </div>
        ) : null}

        {loading ? (
          <p className="lead">Loading plans…</p>
        ) : plans.length === 0 ? (
          <p className="lead">
            No active plans yet. ADMIN can create plans in the admin dashboard.
          </p>
        ) : (
          <div className="pc-grid is-many">
            {plans.map((plan) => {
              const isOpen = open === plan.name;
              return (
                <article
                  key={plan._id}
                  className={`pc${isOpen ? " is-open" : ""}${plan.featured ? " is-featured" : ""}`}
                  aria-label={`${plan.name} plan`}
                >
                  <button
                    type="button"
                    className="pc-sum"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(plan.name)}
                  >
                    <span className="pc-sum-t">
                      <b>{plan.name}</b>
                      <small className="tnum">
                        {plan.includedCredits.toLocaleString()} credits
                        {plan.approxVideosLabel ? ` · ${plan.approxVideosLabel}` : ""}
                      </small>
                    </span>
                    <span className="pc-sum-p tnum">
                      {plan.currency} {plan.monthlyPrice}
                    </span>
                    <i className="pc-radio" aria-hidden />
                  </button>
                  <div className="pc-body">
                    <div className="pc-price">
                      <span className="amt">
                        {plan.currency} {plan.monthlyPrice}
                      </span>
                      <span className="per">/ month</span>
                    </div>
                    {plan.badge ? <div className="pc-badge">{plan.badge}</div> : null}
                    <p className="pc-desc">{plan.description}</p>
                    <ul className="pc-feats">
                      {(plan.features || []).map((feature) => (
                        <li key={feature}>{feature}</li>
                      ))}
                    </ul>
                    <Link href="/signup" className="btn btn-primary btn-block">
                      Get started
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
