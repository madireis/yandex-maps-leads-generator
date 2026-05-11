import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Tag, ExternalLink, Book } from "lucide-react";
import { Button } from "@/components/ui/button";

const RESEARCH_URL = "https://mapextract.io/research-yandex-scraping-2026";

const posts = [
  {
    title: "Prevent Surprise Costs in Data Extraction",
    excerpt: "How predictive cost estimation eliminates billing anxiety and helps teams budget accurately for extraction jobs.",
    tag: "Best Practices",
    date: "March 2026",
    ref: `${RESEARCH_URL}#complaints-pricing-opacity`,
  },
  {
    title: "Understanding Missing Fields in Map Data",
    excerpt: "Why some fields like phone numbers are inconsistently available, and how completeness previews help you plan around data gaps.",
    tag: "Technical",
    date: "March 2026",
    ref: `${RESEARCH_URL}#complaints-missing-fields`,
  },
  {
    title: "Designing Compliant Data Extraction Workflows",
    excerpt: "AUP enforcement, audit logs, and retention controls—building extraction workflows your legal team will approve.",
    tag: "Compliance",
    date: "February 2026",
    ref: null,
  },
  {
    title: "What Happens When Map Data Structures Change",
    excerpt: "Schema versioning and canary monitoring: how to detect upstream changes before they break your pipeline.",
    tag: "Technical",
    date: "February 2026",
    ref: `${RESEARCH_URL}#complaints-parser-drift`,
  },
  {
    title: "From Blocking to Visibility: A Better Approach",
    excerpt: "Why claiming 'no blocks' is misleading, and how transparent reliability controls give you actual control.",
    tag: "Research",
    date: "January 2026",
    ref: `${RESEARCH_URL}#complaints-blocking`,
  },
];

export default function Blog() {
  return (
    <Layout>
      <section className="hero-section section-padding relative overflow-hidden">
        {/* Decorative background */}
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
              <Book className="h-3 w-3" />
              Blog & Resources
            </div>
            <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05]">
              Insights for<br />
              <span className="gradient-text">data teams.</span>
            </h1>
            <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed font-medium opacity-90">
              Research-backed articles on extraction best practices, compliance, and engineering updates.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-narrow">
          <div className="space-y-8">
            {posts.map((post, i) => (
              <motion.article
                key={post.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.05 }}
                className="card-elevated group p-8 flex flex-col sm:flex-row gap-8 items-start hover:border-primary/20"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-4 mb-4">
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary px-2.5 py-1 rounded-md bg-primary/5">
                      {post.tag}
                    </span>
                    <span className="text-[11px] font-bold text-muted-foreground/60 flex items-center gap-1.5 uppercase tracking-wider">
                      <Calendar className="h-3.5 w-3.5 opacity-40" /> {post.date}
                    </span>
                  </div>
                  <h2 className="text-2xl font-black text-foreground mb-3 tracking-tight group-hover:text-primary transition-colors">
                    {post.title}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed font-medium opacity-80 mb-6">
                    {post.excerpt}
                  </p>
                  <div className="flex items-center gap-6">
                    <span className="text-[13px] font-bold text-primary inline-flex items-center gap-1.5 cursor-pointer hover:underline underline-offset-4 transition-all">
                      Read full article <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                    {post.ref && (
                      <a
                        href={post.ref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-muted-foreground/40 hover:text-primary transition-colors inline-flex items-center gap-1 uppercase tracking-widest"
                      >
                        Research Ref <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </motion.article>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            className="text-center mt-20"
          >
            <div className="card-elevated p-12 max-w-xl mx-auto shadow-glow border-primary/10">
              <h3 className="text-2xl font-black text-foreground mb-3 tracking-tight">Stay optimized.</h3>
              <p className="text-sm text-muted-foreground mb-8 font-medium opacity-70">
                Get monthly deep-dives into scraping architecture and compliance directly in your inbox.
              </p>
              <div className="flex flex-col sm:flex-row max-w-sm mx-auto gap-3">
                <input
                  type="email"
                  placeholder="name@company.com"
                  className="flex-1 h-12 rounded-full border border-border bg-background/50 px-6 text-[13px] font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all"
                />
                <Button className="h-12 px-8 rounded-full bg-primary text-primary-foreground font-bold shadow-glow hover:scale-[1.02] transition-transform">
                  Join Newsletter
                </Button>
              </div>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/30">
                Precision updates. No filler.
              </p>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
