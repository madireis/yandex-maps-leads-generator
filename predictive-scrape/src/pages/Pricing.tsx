import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { useState } from "react";
import { Check, ArrowRight, ChevronDown, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { trackEvent } from "@/lib/analytics";

const RESEARCH_URL = "/docs";

const plans = [
  {
    name: "Free Trial",
    monthly: "$0",
    annual: "$0",
    description: "Try before you buy",
    quotas: "250 places + 1,000 reviews",
    limits: "1 req/sec • 1 concurrent job",
    overage: "N/A",
    retention: "7-day retention",
    features: ["Job creation wizard", "Live run console", "Cost estimator", "CSV/JSON export", "Community support"],
    cta: "Start free trial",
    highlight: false,
  },
  {
    name: "Starter",
    monthly: "$99",
    annual: "$990",
    annualSavings: "Save $198",
    description: "For individual analysts and small teams",
    quotas: "10,000 standard places + 50,000 reviews / mo",
    limits: "2 req/sec • 3 concurrent jobs",
    overage: "$8 per 10k places • $3 per 50k reviews",
    retention: "30-day retention",
    features: [
      "Everything in Free Trial",
      "Scheduling & webhooks",
      "XLSX export",
      "Completeness preview",
      "Email support (48h SLA)",
    ],
    cta: "Start with Starter",
    highlight: false,
  },
  {
    name: "Pro",
    monthly: "$299",
    annual: "$2,990",
    annualSavings: "Save $598",
    description: "For growing teams and agencies",
    quotas: "60,000 standard places + 300,000 reviews / mo",
    limits: "5 req/sec • 10 concurrent jobs",
    overage: "$6 per 10k places • $2.50 per 50k reviews",
    retention: "90-day retention",
    features: [
      "Everything in Starter",
      "API access",
      "Schema versioning alerts",
      "Priority support (24h SLA)",
      "Audit logs",
    ],
    cta: "Start with Pro",
    highlight: true,
  },
  {
    name: "Enterprise",
    monthly: "From $1,200",
    annual: "Annual contract",
    description: "For organizations with compliance needs",
    quotas: "250,000+ places • 1M+ reviews",
    limits: "Negotiated",
    overage: "Commitment-based",
    retention: "Custom retention",
    features: [
      "Everything in Pro",
      "Custom SLA",
      "Configurable retention",
      "Customer-held keys (where applicable)",
      "Dedicated account manager",
      "Security brief & DPA",
    ],
    cta: "Contact sales",
    highlight: false,
  },
];

function PricingToggle({ isAnnual, onToggle }: { isAnnual: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-center gap-4 mb-16">
      <span className={`text-sm font-bold transition-colors ${!isAnnual ? "text-foreground" : "text-muted-foreground"}`}>Monthly</span>
      <button
        onClick={onToggle}
        className={`relative h-8 w-14 rounded-full transition-all duration-300 shadow-inner ${isAnnual ? "bg-primary" : "bg-muted"}`}
        aria-label="Toggle annual pricing"
      >
        <div className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-lg transition-transform duration-300 ease-out ${isAnnual ? "translate-x-7" : "translate-x-1"}`} />
      </button>
      <div className="flex flex-col items-start leading-none">
        <span className={`text-sm font-bold transition-colors ${isAnnual ? "text-foreground" : "text-muted-foreground"}`}>
          Annual
        </span>
        <span className="text-[10px] text-primary font-black uppercase tracking-tighter mt-1 animate-pulse">Save 20%</span>
      </div>
    </div>
  );
}

function PricingCards({ isAnnual }: { isAnnual: boolean }) {
  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
      {plans.map((plan, i) => (
        <motion.div
          key={plan.name}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: i * 0.1 }}
          className={`flex flex-col h-full rounded-2xl border transition-all duration-500 overflow-hidden ${plan.highlight
              ? "border-primary bg-card shadow-lg ring-1 ring-primary/20 scale-[1.02] z-10"
              : "border-border bg-card/60 backdrop-blur-sm hover:border-primary/20 hover:bg-card/80"
            }`}
        >
          {plan.highlight && (
            <div className="bg-primary py-1.5 text-center">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary-foreground">Most popular</span>
            </div>
          )}

          <div className="p-8 flex flex-col flex-1">
            <h3 className="text-xl font-black text-foreground tracking-tight">{plan.name}</h3>
            <p className="text-[13px] text-muted-foreground mt-2 leading-relaxed opacity-70">{plan.description}</p>

            <div className="mt-8 flex items-baseline gap-1">
              <span className="text-4xl font-black text-foreground tracking-tighter transition-all duration-300">
                {isAnnual ? plan.annual : plan.monthly}
              </span>
              {plan.name !== "Free Trial" && plan.name !== "Enterprise" && (
                <span className="text-sm font-bold text-muted-foreground opacity-50">/{isAnnual ? "yr" : "mo"}</span>
              )}
            </div>

            {isAnnual && plan.annualSavings && (
              <div className="mt-2 inline-flex items-center gap-1.5 px-2 py-1 rounded bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider">
                {plan.annualSavings}
              </div>
            )}

            <div className="mt-8 space-y-3">
              <div className="flex items-start gap-2 text-[12px] font-medium text-foreground/80">
                <Check className="h-4 w-4 text-primary shrink-0" />
                <span>{plan.quotas}</span>
              </div>
              <div className="flex items-start gap-2 text-[12px] font-medium text-foreground/80">
                <Check className="h-4 w-4 text-primary shrink-0" />
                <span>{plan.limits}</span>
              </div>
              <div className="flex items-start gap-2 text-[12px] font-medium text-foreground/80">
                <Check className="h-4 w-4 text-primary shrink-0" />
                <span>{plan.retention}</span>
              </div>
            </div>

            <div className="mt-8 pt-8 border-t border-border/50 flex-1">
              <ul className="space-y-3">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2.5 text-[12px] text-muted-foreground leading-snug">
                    <Check className="h-3.5 w-3.5 text-primary/40 mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-10">
              <Link to={plan.name === "Enterprise" ? "/contact" : "/register"}>
                <Button
                  className={`w-full h-12 rounded-full font-bold transition-all duration-300 ${plan.highlight
                      ? "bg-primary text-primary-foreground hover:scale-[1.02] shadow-glow"
                      : "variant-outline hover:bg-primary/5 hover:border-primary/50"
                    }`}
                  size="default"
                >
                  {plan.cta}
                </Button>
              </Link>
            </div>

            {plan.overage !== "N/A" && (
              <p className="mt-4 text-[10px] text-muted-foreground/40 text-center font-bold uppercase tracking-widest leading-none">
                Overages: {plan.overage}
              </p>
            )}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function CostEstimatorPreview() {
  return (
    <section className="section-padding bg-muted/30">
      <div className="container-narrow">
        <SectionHeading
          badge="No surprises"
          title="Know your cost before you run"
          description="The predictive cost estimator shows price ranges based on depth, retries, and field availability."
        />
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="card-elevated p-8 max-w-lg mx-auto"
        >
          <h4 className="text-xs uppercase tracking-wide font-semibold text-foreground mb-4">Run Preview</h4>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Estimated places</span><span className="text-foreground font-medium">8,200–10,500</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Estimated cost</span><span className="text-foreground font-bold">$7.90–$12.40</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Phones</span><span className="text-warning font-medium">Best-effort (gated on some listings)</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Mode</span><span className="text-primary font-medium">Adaptive (Fast + Thorough fallback)</span></div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground border-t pt-3">
            If block rate exceeds threshold, the job auto-pauses and suggests safer options.
          </p>
        </motion.div>
        <div className="text-center mt-6">
          <a
            href={`${RESEARCH_URL}#complaints-pricing-opacity`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-primary/60 hover:text-primary inline-flex items-center gap-1 transition-colors"
          >
            Why we built this — research reference <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>
    </section>
  );
}

function PricingFAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const faqs = [
    { q: "What is a \"standard place\" vs \"high-friction place\"?", a: "Standard place = 1 credit. High-friction places (flagged in preview) = 3 credits due to additional extraction complexity." },
    { q: "How are reviews billed?", a: "Reviews are billed separately from places. Each plan includes a monthly review quota; overages are billed per 50k reviews." },
    { q: "What about gated fields like phone numbers?", a: "Fields are labeled Available, Gated, or Best-effort. The completeness preview shows expected availability before you run. You only pay for the places extracted, not individual fields." },
    { q: "Can I change plans mid-cycle?", a: "Yes. Upgrades take effect immediately; downgrades at end of billing cycle. No lock-in on monthly plans." },
    { q: "What happens if blocks spike during a run?", a: "Circuit breakers auto-pause the job. You're not charged for failed extractions. The console shows exactly what happened and suggests next steps." },
  ];

  return (
    <section className="section-padding">
      <div className="container-narrow">
        <SectionHeading badge="Pricing FAQ" title="Pricing questions answered" />
        <div className="space-y-3 max-w-2xl mx-auto">
          {faqs.map((faq, i) => (
            <div key={i} className="card-elevated">
              <button className="w-full flex items-center justify-between p-5 text-left" onClick={() => setOpenIndex(openIndex === i ? null : i)}>
                <span className="text-sm font-medium text-foreground pr-4">{faq.q}</span>
                <ChevronDown className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${openIndex === i ? "rotate-180" : ""}`} />
              </button>
              {openIndex === i && <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">{faq.a}</div>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Pricing() {
  const [isAnnual, setIsAnnual] = useState(false);

  const handleToggle = () => {
    setIsAnnual(!isAnnual);
    trackEvent("pricing_toggle_annual");
  };

  return (
    <Layout>
      <section className="section-padding">
        <div className="container-wide">
          <SectionHeading
            badge="Pricing"
            title="Transparent pricing. No surprise bills."
            description="Standard place = 1 credit. High-friction place = 3 credits. Reviews billed separately. See your cost before you run."
          />

          <div className="text-center mb-8">
            <div className="trust-bar inline-flex text-xs">
              Free Trial: 250 places + 1,000 reviews • 7-day retention • no credit card
            </div>
          </div>

          <PricingToggle isAnnual={isAnnual} onToggle={handleToggle} />
          <PricingCards isAnnual={isAnnual} />
        </div>
      </section>

      <CostEstimatorPreview />
      <PricingFAQ />
      <CTASection dark={false} title="Start extracting data today" description="250 places + 1,000 reviews free. No credit card required." />
    </Layout>
  );
}
