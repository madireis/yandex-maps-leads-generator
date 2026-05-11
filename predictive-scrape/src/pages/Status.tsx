import { Layout } from "@/components/layout/Layout";
import { motion } from "framer-motion";
import { CheckCircle2, Zap, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function Status() {
  const systems = [
    { name: "Scraping Engine", status: "operational", uptime: "99.98%" },
    { name: "Data Processing Pipeline", status: "operational", uptime: "100%" },
    { name: "Public API", status: "operational", uptime: "99.99%" },
    { name: "Dashboard & Console", status: "operational", uptime: "100%" },
    { name: "Storage & Exports", status: "operational", uptime: "99.95%" },
  ];

  return (
    <Layout>
      <section className="hero-section section-padding relative overflow-hidden">
        {/* Background mesh */}
        <div className="absolute inset-0 z-0 opacity-40">
          <div className="absolute top-[-10%] left-[-5%] h-[500px] w-[500px] rounded-full bg-primary/20 blur-[120px]" />
          <div className="absolute bottom-[-10%] right-[-5%] h-[400px] w-[400px] rounded-full bg-accent/10 blur-[100px]" />
        </div>

        <div className="container-narrow relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-[0.2em] mb-8">
              <Zap className="h-3 w-3" />
              Live Status
            </div>
            <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05] mb-8">
              System<br />
              <span className="gradient-text">Reliability.</span>
            </h1>

            <div className="card-elevated p-6 md:p-8 inline-flex items-center gap-6 border-success/20 bg-success/[0.02]">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/10">
                <CheckCircle2 className="h-6 w-6 text-success" />
              </div>
              <div className="text-left">
                <span className="block text-sm font-black uppercase tracking-widest text-success mb-1">All Systems Operational</span>
                <span className="text-[13px] text-muted-foreground font-medium">Updated 2 minutes ago • San Francisco, CA</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-narrow">
          <div className="grid gap-4">
            {systems.map((s, i) => (
              <motion.div
                key={s.name}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                className="card-elevated p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 group hover:border-primary/20 transition-all"
              >
                <div className="flex items-center gap-4">
                  <div className="h-2 w-2 rounded-full bg-success shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                  <span className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">{s.name}</span>
                </div>
                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <span className="block text-[10px] font-black uppercase tracking-widest text-muted-foreground/40 mb-0.5">Uptime (30d)</span>
                    <span className="text-sm font-mono font-bold text-foreground/80">{s.uptime}</span>
                  </div>
                  <div className="h-10 w-24 bg-muted/20 rounded-lg overflow-hidden flex items-end gap-0.5 p-1 px-2">
                    {[...Array(12)].map((_, i) => (
                      <div key={i} className="flex-1 bg-success/40 rounded-sm" style={{ height: `${Math.random() * 40 + 60}%` }} />
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <div className="mt-16 text-center">
            <p className="text-sm text-muted-foreground font-medium mb-6">Need technical support or incident logs?</p>
            <div className="flex justify-center gap-4">
              <Button variant="outline" className="rounded-xl px-8 h-12 border-primary/20 text-primary font-bold hover:bg-primary/5">
                Visit Help Center
              </Button>
              <Button variant="ghost" className="rounded-xl px-8 h-12 text-foreground/60 font-bold hover:bg-white/5">
                API Status Docs
              </Button>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
