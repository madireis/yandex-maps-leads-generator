import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Code, Webhook, FileText, Terminal, Zap, AlertCircle, Book, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";

const endpoints = [
  { method: "POST", path: "/api/v1/jobs", desc: "Create a new extraction job" },
  { method: "GET", path: "/api/v1/jobs/:id", desc: "Get job status and metadata" },
  { method: "GET", path: "/api/v1/jobs/:id/results", desc: "Fetch extraction results" },
  { method: "POST", path: "/api/v1/jobs/:id/cancel", desc: "Cancel a running job" },
  { method: "GET", path: "/api/v1/jobs", desc: "List all jobs with filters" },
  { method: "GET", path: "/api/v1/exports/:id", desc: "Download export file" },
  { method: "POST", path: "/api/v1/webhooks", desc: "Register a webhook endpoint" },
  { method: "GET", path: "/api/v1/account/usage", desc: "Current usage and quotas" },
];

const errorCodes = [
  { code: "BLOCKED", desc: "Request blocked by source. Retry with backoff." },
  { code: "PARSE_DRIFT", desc: "Schema mismatch detected. Source format may have changed." },
  { code: "QUOTA_EXCEEDED", desc: "Monthly quota exceeded. Upgrade or wait for reset." },
  { code: "RATE_LIMITED", desc: "Too many requests. Reduce concurrency." },
  { code: "CIRCUIT_OPEN", desc: "Circuit breaker activated. Job auto-paused." },
  { code: "TIMEOUT", desc: "Request timed out. Will retry automatically." },
];

export default function Docs() {
  return (
    <Layout>
      <section className="hero-section section-padding relative overflow-hidden">
        {/* Background mesh */}
        <div className="absolute inset-0 z-0 opacity-40">
          <div className="absolute top-[-10%] left-[-5%] h-[500px] w-[500px] rounded-full bg-primary/20 blur-[120px]" />
          <div className="absolute bottom-[-10%] left-[-5%] h-[400px] w-[400px] rounded-full bg-accent/10 blur-[100px]" />
        </div>

        <div className="container-narrow relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-8">
              <Book className="h-3 w-3" />
              API Reference
            </div>
            <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05]">
              Built for<br />
              <span className="gradient-text">engineers.</span>
            </h1>
            <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed font-medium opacity-90">
              A developer-first API architecture designed for seamless integration and predictable data flows.
            </p>
            <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-5">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 h-14 px-10 rounded-full shadow-glow font-bold" onClick={() => trackEvent("cta_view_docs_click")}>
                View API Docs <ArrowRight className="h-5 w-5" />
              </Button>
              <Link to="/register">
                <Button size="lg" variant="ghost" className="text-hero-foreground hover:bg-white/5 h-14 px-10 rounded-full font-bold">
                  Generate Key
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Quickstart */}
      <section className="section-padding">
        <div className="container-wide">
          <SectionHeading badge="Quickstart" title="Launch your first job" description="Integrate the extraction API into your pipelines in minutes using standard HTTP tools." />
          <div className="card-elevated overflow-hidden border-primary/10 ring-1 ring-white/[0.03]">
            <div className="flex items-center justify-between px-5 py-4 border-b border-border/50 bg-muted/20">
              <div className="flex items-center gap-2">
                <div className="flex gap-1.5 mr-2">
                  <div className="h-3 w-3 rounded-full bg-red-500/20" />
                  <div className="h-3 w-3 rounded-full bg-amber-500/20" />
                  <div className="h-3 w-3 rounded-full bg-emerald-500/20" />
                </div>
                <Terminal className="h-4 w-4 text-muted-foreground/60" />
                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60">bash / curl</span>
              </div>
              <div className="text-[10px] font-black lowercase tracking-widest text-primary/40">endpoint: your-api-host</div>
            </div>
            <pre className="p-8 text-[13px] font-mono text-foreground/90 overflow-x-auto leading-relaxed bg-black/40">
              {`# 1. Create extraction job
curl -X POST https://your-api-host/api/v1/jobs \\
  -H "Authorization: Bearer <API_KEY>" \\
  -H "Content-Type: application/json" \\
  -d '{
    "query": "restaurants in Moscow",
    "mode": "adaptive",
    "fields": ["name", "rating"],
    "webhook_url": "https://your-app.com/webhook"
  }'

# 2. Get status & metrics
curl https://your-api-host/api/v1/jobs/<ID> \\
  -H "Authorization: Bearer <API_KEY>"`}
            </pre>
          </div>
        </div>
      </section>

      {/* Endpoints */}
      <section className="section-padding bg-muted/10 relative overflow-hidden">
        <div className="absolute top-[20%] left-[-10%] h-[300px] w-[300px] rounded-full bg-primary/5 blur-[80px]" />
        <div className="container-wide relative z-10">
          <SectionHeading badge="Core Endpoints" title="Complete job lifecycle control" />
          <div className="card-elevated overflow-hidden border-border/50">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/30">
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Method</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Endpoint</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-muted-foreground/50">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {endpoints.map((ep) => (
                    <tr key={`${ep.method}-${ep.path}`} className="hover:bg-primary/[0.02] transition-colors group">
                      <td className="px-6 py-4">
                        <span className={`inline-block px-2.5 py-1 rounded text-[10px] font-black tracking-widest ${ep.method === "POST" ? "bg-success/10 text-success" : "bg-primary/10 text-primary"
                          }`}>
                          {ep.method}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-[13px] text-foreground opacity-80">{ep.path}</td>
                      <td className="px-6 py-4 text-[12px] font-medium text-muted-foreground">{ep.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Blocks */}
      <section className="section-padding">
        <div className="container-wide">
          <div className="grid gap-6 md:grid-cols-2">
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="card-elevated p-8 flex flex-col items-start"
            >
              <div className="h-12 w-12 rounded-2xl bg-primary/5 flex items-center justify-center mb-6">
                <Webhook className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-xl font-black text-foreground mb-4 tracking-tight">Webhooks</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed font-medium opacity-80 mb-6">
                Event-driven data flows. Receive signed payloads when jobs succeed, fail, or trigger circuit breakers.
              </p>
              <div className="flex flex-wrap gap-2">
                {["job.completed", "job.failed", "export.ready"].map(e => (
                  <code key={e} className="text-[11px] font-bold text-primary px-2 py-1 rounded bg-primary/5">{e}</code>
                ))}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="card-elevated p-8 flex flex-col items-start"
            >
              <div className="h-12 w-12 rounded-2xl bg-success/5 flex items-center justify-center mb-6">
                <FileText className="h-6 w-6 text-success" />
              </div>
              <h3 className="text-xl font-black text-foreground mb-4 tracking-tight">Large-scale Exports</h3>
              <p className="text-[13px] text-muted-foreground leading-relaxed font-medium opacity-80 mb-6">
                One-click or API-driven exports in formatted CSV, JSON, or high-performance XLSX.
              </p>
              <div className="flex gap-4">
                <div className="badge-status bg-success/10 text-success text-[10px]">99.9% consistency</div>
                <div className="badge-status bg-primary/10 text-primary text-[10px]">Redaction supported</div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      <CTASection />
    </Layout>
  );
}
