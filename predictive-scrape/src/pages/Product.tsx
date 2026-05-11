import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  Terminal,
  DollarSign,
  BarChart3,
  RefreshCw,
  Shield,
  Clock,
  FileText,
  Zap,
  Webhook,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Activity,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";

const RESEARCH_URL = "/docs";

function ProductHero() {
  return (
    <section className="hero-section section-padding relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute inset-0 z-0 opacity-40">
        <div className="absolute top-[-10%] right-[-5%] h-[500px] w-[500px] rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute bottom-[-10%] left-[-5%] h-[400px] w-[400px] rounded-full bg-accent/10 blur-[100px]" />
      </div>

      <div className="container-narrow relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-8">
            <Zap className="h-3 w-3" />
            The Platform
          </div>
          <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05]">
            Full visibility into every<br />
            <span className="gradient-text">extraction job.</span>
          </h1>
          <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed font-medium opacity-90">
            A resilient Python processing architecture designed for large-scale data teams who can't afford mysterious failures.
          </p>
          <div className="mt-12 flex items-center justify-center gap-4">
            <Link to="/register">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 h-14 px-10 rounded-full shadow-glow font-bold">
                Start for free <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const flows = [
  {
    title: "Job Creation Wizard",
    subtitle: "Solves: Onboarding friction",
    ref: `${RESEARCH_URL}#complaints-installation-onboarding`,
    icon: Zap,
    description: "Guided setup with templates, safe defaults, and human-readable errors. No proxy configuration, no complex installs.",
    demo: (
      <div className="space-y-3 font-mono text-xs">
        <div className="flex items-center justify-between p-3 rounded-md bg-muted">
          <span className="text-muted-foreground">Query</span>
          <span className="text-foreground">"Restaurants in Moscow, 5km radius"</span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-md bg-muted">
          <span className="text-muted-foreground">Fields</span>
          <span className="text-foreground">Name, Address, Phone, Rating, Hours</span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-md bg-muted">
          <span className="text-muted-foreground">Mode</span>
          <span className="text-primary font-medium">Adaptive (Fast + Thorough fallback)</span>
        </div>
        <div className="flex items-center justify-between p-3 rounded-md bg-muted">
          <span className="text-muted-foreground">Schedule</span>
          <span className="text-foreground">Weekly, Monday 02:00 UTC</span>
        </div>
      </div>
    ),
  },
  {
    title: "Plan Preview Modal",
    subtitle: "Solves: Pricing surprises + missing fields",
    ref: `${RESEARCH_URL}#complaints-pricing-opacity`,
    icon: DollarSign,
    description: "See estimated cost range and completeness flags before committing. No surprise bills.",
    demo: (
      <div className="space-y-3 text-sm">
        <div className="p-4 rounded-lg border bg-card">
          <h4 className="font-semibold text-foreground mb-3 text-xs uppercase tracking-wide">Run Preview</h4>
          <div className="space-y-2">
            <div className="flex justify-between"><span className="text-muted-foreground">Estimated places</span><span className="text-foreground font-medium">8,200–10,500</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Estimated cost</span><span className="text-foreground font-medium">$7.90–$12.40</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Phones</span><span className="text-warning font-medium">Best-effort (gated)</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Mode</span><span className="text-primary font-medium">Adaptive</span></div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground border-t pt-3">
            If block rate exceeds threshold, the job auto-pauses and suggests safer options.
          </p>
        </div>
      </div>
    ),
  },
  {
    title: "Live Run Console",
    subtitle: "Solves: Blocking & breakage opacity",
    ref: `${RESEARCH_URL}#complaints-blocking`,
    icon: Terminal,
    description: "Real-time logs, progress tracking, error taxonomy (Parse Drift vs Blocked vs Quota), and retry controls.",
    demo: (
      <div className="space-y-2 font-mono text-xs">
        <div className="flex items-center gap-2"><CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0" /><span className="text-success">Job #2847 — queued → running</span></div>
        <div className="flex items-center gap-2"><Activity className="h-3.5 w-3.5 text-primary shrink-0" /><span className="text-muted-foreground">4,218 / 8,500 places (49.6%)</span></div>
        <div className="flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" /><span className="text-warning">3 retries (exponential backoff)</span></div>
        <div className="flex items-center gap-2"><Shield className="h-3.5 w-3.5 text-muted-foreground shrink-0" /><span className="text-muted-foreground">Block rate: 2.1% — circuit breaker: OK</span></div>
        <div className="flex items-center gap-2"><BarChart3 className="h-3.5 w-3.5 text-accent shrink-0" /><span className="text-muted-foreground">Schema v3.2 — no drift detected</span></div>
      </div>
    ),
  },
  {
    title: "Results Explorer",
    subtitle: "Solves: Missing fields + data quality",
    ref: `${RESEARCH_URL}#complaints-missing-fields`,
    icon: FileText,
    description: "Browse results with schema version, missingness view, and one-click export via API sync.",
    demo: (
      <div className="space-y-3 text-xs">
        <div className="flex items-center justify-between p-2 rounded bg-muted">
          <span className="text-muted-foreground">Schema version</span>
          <span className="badge-status bg-success/10 text-success">v3.2 ✓</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="p-2 rounded bg-muted text-center"><div className="text-foreground font-semibold">99%</div><div className="text-muted-foreground">Ratings</div></div>
          <div className="p-2 rounded bg-muted text-center"><div className="text-foreground font-semibold">94%</div><div className="text-muted-foreground">Hours</div></div>
          <div className="p-2 rounded bg-muted text-center"><div className="text-warning font-semibold">78%</div><div className="text-muted-foreground">Phones</div></div>
        </div>
        <div className="flex gap-2">
          <span className="badge-status bg-primary/10 text-primary">CSV</span>
          <span className="badge-status bg-primary/10 text-primary">JSON</span>
          <span className="badge-status bg-primary/10 text-primary">XLSX</span>
          <span className="badge-status bg-primary/10 text-primary">API</span>
        </div>
      </div>
    ),
  },
];

function ProductFlows() {
  return (
    <section className="section-padding">
      <div className="container-wide">
        <SectionHeading
          badge="Core Flows"
          title="Four UI flows that solve real problems"
          description="Each flow connects directly to a complaint validated by user research."
        />

        <div className="space-y-24">
          {flows.map((flow, i) => (
            <motion.div
              key={flow.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.7, ease: "easeOut" }}
              className={`grid gap-12 md:grid-cols-2 items-center ${i % 2 === 1 ? "md:flex-row-reverse" : ""}`}
            >
              <div className={i % 2 === 1 ? "md:order-2" : ""}>
                <div className="flex items-center gap-2 mb-4">
                  <div className="h-8 w-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <flow.icon className="h-4 w-4 text-primary" />
                  </div>
                  <span className="text-[11px] font-black uppercase tracking-widest text-primary">{flow.subtitle}</span>
                </div>
                <h3 className="text-3xl font-black text-foreground mb-4 tracking-tight">{flow.title}</h3>
                <p className="text-muted-foreground leading-relaxed mb-6 font-medium opacity-80">{flow.description}</p>
                <a href={flow.ref} target="_blank" rel="noopener noreferrer" className="text-[11px] font-bold uppercase tracking-widest text-primary/40 hover:text-primary transition-colors inline-flex items-center gap-1.5 group/ref">
                  Research reference <ExternalLink className="h-3 w-3 transition-transform group-hover/ref:translate-x-0.5 group-hover/ref:-translate-y-0.5" />
                </a>
              </div>
              <div className={`card-elevated p-8 shadow-lg ring-1 ring-white/[0.05] ${i % 2 === 1 ? "md:order-1" : ""}`}>
                {flow.demo}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Architecture() {
  const items = [
    { icon: Zap, label: "Async Execution Pipeline", desc: "Celery/Redis-based workers for distributed job processing" },
    { icon: RefreshCw, label: "Adaptive Retry Logic", desc: "Exponential backoff with circuit breakers" },
    { icon: Activity, label: "Job State Tracking", desc: "queued → running → partial → completed → failed" },
    { icon: Webhook, label: "Webhook System", desc: "Real-time push notifications on job events" },
    { icon: Shield, label: "Isolated Execution", desc: "Multi-tenant safe design with per-job isolation" },
    { icon: Clock, label: "Fail-safe Mechanisms", desc: "Auto-stop when cost or block rate spikes" },
  ];

  return (
    <section className="section-padding bg-muted/30">
      <div className="container-wide">
        <SectionHeading
          badge="Architecture"
          title="Built on a resilient Python job-processing architecture"
          description="Queue-based system ensuring stable and predictable runs at any scale."
        />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="flex items-start gap-4 p-5 card-elevated"
            >
              <item.icon className="h-5 w-5 text-primary mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-semibold text-foreground">{item.label}</h3>
                <p className="text-xs text-muted-foreground mt-1">{item.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Product() {
  return (
    <Layout>
      <ProductHero />
      <ProductFlows />
      <Architecture />
      <CTASection />
    </Layout>
  );
}
