import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { Layout } from "@/components/layout/Layout";
import { trackEvent } from "@/lib/analytics";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Shield,
  Activity,
  DollarSign,
  Zap,
  Eye,
  RefreshCw,
  FileText,
  Clock,
  Terminal,
  ChevronDown,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  BarChart3,
} from "lucide-react";
import { useState } from "react";

const RESEARCH_URL = "/docs";

function Hero() {
  return (
    <section className="hero-section section-padding relative overflow-hidden">
      {/* Dynamic background element */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <div className="absolute -top-[20%] -left-[10%] h-[60%] w-[60%] rounded-full bg-primary/20 blur-[120px]" />
        <div className="absolute -bottom-[20%] -right-[10%] h-[50%] w-[50%] rounded-full bg-accent/10 blur-[100px]" />
      </div>

      <div className="container-narrow relative z-10 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <div className="trust-bar mb-10">
            <Shield className="h-3.5 w-3.5" />
            <span className="uppercase tracking-wider text-[10px]">Trusted by global data teams</span>
          </div>

          <h1 className="text-5xl font-black leading-[1.05] md:text-7xl text-balance tracking-tight">
            Stop guessing.<br />
            <span className="gradient-text">Start extracting.</span>
          </h1>

          <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed text-balance font-medium opacity-90">
            Enterprise-grade Yandex Maps extraction with predictable costs, transparent reliability controls, and live job diagnostics.
          </p>

          <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-5">
            <Link to="/register">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 text-base px-10 h-14 rounded-full shadow-glow group">
                Launch your first job <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link to="/pricing">
              <Button
                size="lg"
                variant="ghost"
                className="text-hero-foreground hover:bg-white/5 gap-2 text-base px-10 h-14 rounded-full"
              >
                View pricing
              </Button>
            </Link>
          </div>

          <div className="mt-8 flex items-center justify-center gap-8 text-[11px] uppercase tracking-widest text-hero-muted/40 font-bold">
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" /> No Credit Card</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" /> SOC2 COMPLIANT</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="h-3 w-3" /> API FIRST</span>
          </div>
        </motion.div>

        {/* Demo preview */}
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
          className="mt-16 rounded-xl border border-hero-muted/10 bg-hero/80 backdrop-blur overflow-hidden shadow-2xl"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-hero-muted/10">
            <div className="flex gap-1.5">
              <div className="h-3 w-3 rounded-full bg-destructive/60" />
              <div className="h-3 w-3 rounded-full bg-warning/60" />
              <div className="h-3 w-3 rounded-full bg-success/60" />
            </div>
            <span className="text-xs text-hero-muted/50 font-mono ml-2">MapExtract — Live Run Console</span>
          </div>
          <div className="p-6 font-mono text-sm text-left space-y-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-success shrink-0" />
              <span className="text-success">Job #2847 started — "Moscow restaurants, radius 5km"</span>
            </div>
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-primary shrink-0" />
              <span className="text-hero-muted/80">Processing... 4,218 / 8,500 places extracted</span>
            </div>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning shrink-0" />
              <span className="text-warning/80">Block rate: 2.1% — within normal range</span>
            </div>
            <div className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-accent shrink-0" />
              <span className="text-hero-muted/80">Completeness: Phones 78% • Hours 94% • Ratings 99%</span>
            </div>
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-hero-muted/50 shrink-0" />
              <span className="text-hero-muted/50">Estimated cost: $8.20 — within $7.90–$12.40 range</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

const complaintBlocks = [
  {
    icon: RefreshCw,
    title: "When upstream changes, you don't lose your pipeline",
    copy: "Schema-versioned extraction and canary monitoring reduce \"sudden breakage.\" When something fails, the console tells you exactly what happened—Parse Drift vs Blocked vs Quota—so you can fix the job instead of guessing.",
    proofLink: `${RESEARCH_URL}#complaints-parser-drift`,
    cta: "See the live run console — real-time logs + error categories",
    ctaTo: "/product",
  },
  {
    icon: Eye,
    title: "Transparent reliability controls—no mystery 403s",
    copy: "We don't claim \"no blocks.\" We provide visibility and guardrails: block-rate meter, retries with backoff, and circuit breakers that stop waste when conditions degrade.",
    proofLink: `${RESEARCH_URL}#complaints-blocking`,
    cta: "View reliability controls — block rate, retries, safe stop",
    ctaTo: "/product",
  },
  {
    icon: DollarSign,
    title: "Know cost and completeness before you run",
    copy: "Some fields can be gated or inconsistent. We flag that upfront with a completeness preview and label fields as Available / Gated / Best-effort—plus a predictive cost range with per-job breakdown.",
    proofLink: `${RESEARCH_URL}#complaints-missing-fields`,
    cta: "Try the planner — cost estimate + completeness preview",
    ctaTo: "/product",
  },
];

function ComplaintSolutions() {
  return (
    <section className="section-padding">
      <div className="container-wide">
        <SectionHeading
          badge="Why teams switch"
          title="Solving the top 5 extraction pain points"
          description="Every feature was designed around real user complaints validated by independent research."
        />

        <div className="grid gap-6 md:grid-cols-3">
          {complaintBlocks.map((block, i) => (
            <motion.div
              key={block.title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="card-elevated p-8 flex flex-col group hover:border-primary/30"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/5 mb-6 group-hover:bg-primary/10 transition-colors">
                <block.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-bold text-foreground mb-4 leading-tight">{block.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed flex-1 opacity-80">{block.copy}</p>
              <div className="mt-8 pt-6 border-t border-border/50 flex flex-col gap-3">
                <Link
                  to={block.ctaTo}
                  className="text-sm font-semibold text-primary hover:text-primary/80 transition-colors inline-flex items-center gap-2 group/cta"
                >
                  {block.cta} <ArrowRight className="h-4 w-4 transition-transform group-hover/cta:translate-x-1" />
                </Link>
                <a
                  href={block.proofLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground/40 hover:text-muted-foreground transition-colors inline-flex items-center gap-1"
                >
                  Research reference <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

const features = [
  { icon: Terminal, title: "Live Run Console", desc: "Real-time logs, progress, error taxonomy, and retry controls." },
  { icon: DollarSign, title: "Predictive Cost Estimator", desc: "Know cost range before you run. Per-job breakdown included." },
  { icon: BarChart3, title: "Completeness Preview", desc: "Fields labeled Available / Gated / Best-effort before extraction." },
  { icon: RefreshCw, title: "Schema Versioning", desc: "Canary checks detect upstream changes before they break your pipeline." },
  { icon: Clock, title: "Scheduling & Webhooks", desc: "Cron-based scheduling with webhook delivery for real-time updates." },
  { icon: FileText, title: "Multi-format Export", desc: "CSV, JSON, XLSX exports with optional field redaction." },
  { icon: Shield, title: "Audit Logs", desc: "Full event tracking for compliance: who ran what, when, and why." },
  { icon: Zap, title: "API-first Platform", desc: "REST API for full control. Trigger jobs, fetch data, monitor status." },
];

function FeatureGrid() {
  return (
    <section className="section-padding bg-muted/10 relative overflow-hidden">
      {/* Decorative background circle */}
      <div className="absolute top-[20%] right-[-10%] h-[300px] w-[300px] rounded-full bg-primary/5 blur-[80px]" />

      <div className="container-wide relative z-10">
        <SectionHeading
          badge="Features"
          title="Everything you need for reliable data extraction"
          description="Built on a resilient Python job-processing architecture with async execution and queue-based stability."
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f, i) => (
            <motion.div
              key={f.title}
              initial={{ opacity: 0, scale: 0.95 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.05 }}
              className="card-elevated p-6 hover:bg-muted/30"
            >
              <div className="h-10 w-10 rounded-lg bg-primary/5 flex items-center justify-center mb-4">
                <f.icon className="h-5 w-5 text-primary" />
              </div>
              <h3 className="text-[15px] font-bold text-foreground mb-2">{f.title}</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed font-medium opacity-70">{f.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { num: "01", title: "Define your extraction", desc: "Choose location, radius, fields, and depth. Use templates or build from scratch." },
    { num: "02", title: "Preview cost & completeness", desc: "See estimated cost range, expected field availability, and suggested mode." },
    { num: "03", title: "Run with full visibility", desc: "Watch live progress, block rates, and error taxonomy. Auto-pause on anomalies." },
    { num: "04", title: "Export & integrate", desc: "Download CSV/JSON/XLSX or pull via API. Receive webhook notifications on completion." },
  ];

  return (
    <section className="section-padding">
      <div className="container-narrow">
        <SectionHeading badge="How it works" title="From query to clean data in four steps" />

        <div className="grid gap-8 md:grid-cols-4">
          {steps.map((s, i) => (
            <motion.div
              key={s.num}
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.1 }}
              className="text-center"
            >
              <div className="text-4xl font-extrabold gradient-text mb-3">{s.num}</div>
              <h3 className="text-sm font-semibold text-foreground mb-2">{s.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

function TrustTeaser() {
  const items = [
    { icon: Shield, label: "Compliance-first" },
    { icon: FileText, label: "Audit logs" },
    { icon: Clock, label: "Retention controls" },
    { icon: Zap, label: "Enterprise SLA" },
  ];

  return (
    <section className="section-padding bg-muted/30">
      <div className="container-narrow text-center">
        <SectionHeading
          badge="Trust Center"
          title="Security and compliance built in"
          description="Controls your legal team can review: audit logs, configurable retention, AUP acceptance, and optional customer-held keys."
        />
        <div className="flex flex-wrap items-center justify-center gap-6 mb-8">
          {items.map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-sm text-muted-foreground">
              <item.icon className="h-4 w-4 text-success" />
              {item.label}
            </div>
          ))}
        </div>
        <Link to="/security" className="text-sm font-medium text-primary hover:text-primary/80 inline-flex items-center gap-1">
          Visit the Trust Center <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  );
}

function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const faqs = [
    {
      q: "Do you guarantee zero blocks?",
      a: "No—and we're transparent about that. Instead, we provide visibility (block-rate meter), guardrails (circuit breakers), and retry logic (exponential backoff) so you stay in control.",
    },
    {
      q: "What happens with missing phone numbers?",
      a: "Phone numbers are labeled \"Best-effort\" in the completeness preview. Our post-run report shows exact availability rates so you can plan accordingly.",
    },
    {
      q: "How does pricing work?",
      a: "Standard place = 1 credit. High-friction place = 3 credits. Reviews billed separately. The cost estimator shows your expected range before you run.",
    },
    {
      q: "Is this compliant to use?",
      a: "We maintain an Acceptable Use Policy and compliance controls. We do not claim official Yandex partnership. Enterprise customers get audit logs, retention settings, and optional SLA.",
    },
    {
      q: "Can I use the API without the UI?",
      a: "Yes. MapExtract is API-first. Trigger and manage jobs programmatically, receive results via webhooks or pull via API.",
    },
  ];

  return (
    <section className="section-padding">
      <div className="container-narrow">
        <SectionHeading badge="FAQ" title="Common questions" />
        <div className="space-y-3 max-w-2xl mx-auto">
          {faqs.map((faq, i) => (
            <div key={i} className="card-elevated">
              <button
                className="w-full flex items-center justify-between p-5 text-left"
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
              >
                <span className="text-sm font-medium text-foreground pr-4">{faq.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-muted-foreground shrink-0 transition-transform ${openIndex === i ? "rotate-180" : ""
                    }`}
                />
              </button>
              {openIndex === i && (
                <div className="px-5 pb-5 text-sm text-muted-foreground leading-relaxed">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <Layout>
      <Hero />
      <ComplaintSolutions />
      <FeatureGrid />
      <HowItWorks />
      <TrustTeaser />
      <FAQ />
      <CTASection />
    </Layout>
  );
}
