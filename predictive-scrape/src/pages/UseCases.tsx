import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowRight, MapPin, TrendingUp, Search, BarChart3, Database, Users } from "lucide-react";
import { Button } from "@/components/ui/button";

const useCases = [
  {
    icon: Search,
    title: "Local SEO & Business Listings",
    audience: "SEO agencies, local marketing teams",
    inputs: "Category + city/region queries",
    outputs: "Name, address, phone, hours, ratings, categories, reviews",
    metrics: "90%+ field completeness on standard listings",
    description: "Monitor competitor listings, track NAP consistency, and build comprehensive local business databases across Russian markets.",
  },
  {
    icon: Users,
    title: "Lead Generation & Sales Intelligence",
    audience: "Sales ops, B2B agencies",
    inputs: "Industry + location filters",
    outputs: "Business contact data with phone, website, categories",
    metrics: "Thousands of qualified leads per run",
    description: "Build targeted prospect lists from verified business listings. Export directly to your CRM or sales tools.",
  },
  {
    icon: TrendingUp,
    title: "Market Research & Competitive Analysis",
    audience: "Product teams, market analysts",
    inputs: "Category analysis across regions",
    outputs: "Ratings, review volumes, pricing signals, category distribution",
    metrics: "Cross-region comparison datasets",
    description: "Understand market density, pricing patterns, and competitive positioning across geographies.",
  },
  {
    icon: BarChart3,
    title: "Reputation Analytics",
    audience: "Brand managers, franchise operators",
    inputs: "Brand locations or competitor sets",
    outputs: "Review text, ratings over time, sentiment indicators",
    metrics: "Longitudinal tracking with scheduled runs",
    description: "Track reputation trends, identify service issues early, and benchmark against competitors with scheduled extraction.",
  },
  {
    icon: Database,
    title: "Data Operations & Pipeline Integration",
    audience: "Data engineers, analytics teams",
    inputs: "API-triggered jobs from existing pipelines",
    outputs: "Structured JSON/CSV via API or webhooks",
    metrics: "99.5%+ schema consistency across runs",
    description: "Integrate MapExtract into your existing data infrastructure. API-first design means it fits your stack.",
  },
  {
    icon: MapPin,
    title: "Location Intelligence & Geocoding",
    audience: "GIS teams, logistics, real estate",
    inputs: "Coordinate-based or polygon queries",
    outputs: "Geocoded business data with coordinates, addresses",
    metrics: "High-precision location data",
    description: "Build location-aware applications and analysis with accurate, structured geographic business data.",
  },
];

export default function UseCases() {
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
              <MapPin className="h-3 w-3" />
              Use Cases
            </div>
            <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05]">
              Data that drives<br />
              <span className="gradient-text">real decisions.</span>
            </h1>
            <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed font-medium opacity-90">
              From hyper-local SEO to world-wide market research—see how teams turn Yandex Maps data into a competitive advantage.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-wide">
          <div className="grid gap-6 lg:grid-cols-2">
            {useCases.map((uc, i) => (
              <motion.div
                key={uc.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ duration: 0.6, delay: i * 0.05 }}
                className="card-elevated p-8 flex flex-col group h-full"
              >
                <div className="flex items-start justify-between mb-8">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/5 group-hover:bg-primary/10 transition-colors">
                    <uc.icon className="h-7 w-7 text-primary" />
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-black uppercase tracking-widest text-primary/40 block mb-1">Target Audience</span>
                    <span className="text-[11px] font-bold text-foreground opacity-80">{uc.audience}</span>
                  </div>
                </div>

                <div className="flex-1">
                  <h3 className="text-2xl font-black text-foreground mb-4 tracking-tight">{uc.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed font-medium opacity-80 mb-8">{uc.description}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-5 rounded-xl bg-muted/30 border border-border/50">
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 block">Inputs</span>
                    <span className="text-[11px] font-bold text-foreground/80 leading-snug">{uc.inputs}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 block">Outputs</span>
                    <span className="text-[11px] font-bold text-foreground/80 leading-snug">{uc.outputs}</span>
                  </div>
                  <div className="space-y-1">
                    <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/50 block">Impact</span>
                    <span className="text-[11px] font-bold text-primary leading-snug">{uc.metrics}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mt-20"
          >
            <Link to="/register">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 h-14 px-10 rounded-full shadow-glow font-bold">
                Get a tailored extraction plan <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground/40 leading-none">
              We'll recommend quotas + workflows for your use case.
            </p>
          </motion.div>
        </div>
      </section>

      <CTASection />
    </Layout>
  );
}
