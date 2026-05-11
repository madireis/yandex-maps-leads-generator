import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { CTASection } from "@/components/shared/CTASection";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import {
  Shield,
  FileText,
  Clock,
  Key,
  AlertCircle,
  Eye,
  Lock,
  Server,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
} from "lucide-react";

const controls = [
  {
    icon: FileText,
    title: "Acceptable Use Policy (AUP)",
    description: "All users accept our AUP before accessing the platform. The policy prohibits using extracted data for harassment, spam, or any purpose that violates applicable law. AUP acceptance is logged.",
    link: "/aup",
  },
  {
    icon: Clock,
    title: "Configurable Data Retention",
    description: "Default retention varies by plan (7–90 days). Enterprise customers can configure custom retention periods. Data is automatically purged on schedule with confirmation logs.",
  },
  {
    icon: Eye,
    title: "Audit Logs",
    description: "Every significant action is logged: job creation, data access, exports, settings changes, and admin operations. Logs are powered by backend event tracking and available via API.",
  },
  {
    icon: Key,
    title: "Customer-Held Keys (Where Applicable)",
    description: "Enterprise customers can opt into customer-managed encryption keys for stored extraction results. Available where infrastructure supports it—we don't overclaim.",
  },
  {
    icon: Lock,
    title: "Export Redaction",
    description: "Selectively redact fields from exports for compliance. For example, exclude phone numbers or exact addresses from downstream exports while retaining them in the primary dataset.",
  },
  {
    icon: AlertCircle,
    title: "Incident Response",
    description: "Documented incident response procedures. Security issues can be reported to security@mapextract.io. Enterprise customers receive priority notification.",
  },
];

const architectureItems = [
  { icon: Server, label: "Isolated Job Execution", desc: "Multi-tenant safe design. Each job runs in isolated context." },
  { icon: Shield, label: "Encrypted at Rest & Transit", desc: "TLS 1.3 for data in transit. AES-256 for data at rest." },
  { icon: Lock, label: "Role-Based Access Control", desc: "Granular permissions for team members and API keys." },
  { icon: Eye, label: "Real-time Monitoring", desc: "Anomaly detection and alerting on infrastructure metrics." },
];

export default function Security() {
  return (
    <Layout>
      <section className="hero-section section-padding relative overflow-hidden">
        {/* Background gradients */}
        <div className="absolute inset-0 z-0 opacity-40">
          <div className="absolute top-[-10%] right-[-5%] h-[500px] w-[500px] rounded-full bg-success/10 blur-[120px]" />
          <div className="absolute bottom-[-10%] left-[-5%] h-[400px] w-[400px] rounded-full bg-primary/10 blur-[100px]" />
        </div>

        <div className="container-narrow relative z-10 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-success/10 border border-success/20 text-success text-[10px] font-black uppercase tracking-[0.2em] mb-8">
              <Shield className="h-3 w-3" />
              Trust Center
            </div>
            <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05]">
              Security by<br />
              <span className="gradient-text">default.</span>
            </h1>
            <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed font-medium opacity-90">
              Controls your legal team can live with. Audit logs, retention policies, and enterprise-grade security—built into every job.
            </p>
            <div className="mt-12 flex items-center justify-center gap-4">
              <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 h-14 px-10 rounded-full shadow-glow font-bold">
                Download security brief <ArrowRight className="h-5 w-5" />
              </Button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Compliance Stance */}
      <section className="section-padding">
        <div className="container-narrow">
          <SectionHeading
            badge="Compliance"
            title="Compliance-first by design"
            description="Our platform includes granular controls to help customers use extracted data responsibly and stay compliant with internal policies."
          />

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {controls.map((ctrl, i) => (
              <motion.div
                key={ctrl.title}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="card-elevated p-8 flex flex-col group"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success/5 group-hover:bg-success/10 transition-colors mb-6">
                  <ctrl.icon className="h-6 w-6 text-success" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-4 tracking-tight leading-tight">{ctrl.title}</h3>
                <p className="text-[13px] text-muted-foreground leading-relaxed font-medium opacity-80 flex-1">{ctrl.description}</p>
                {ctrl.link && (
                  <Link to={ctrl.link} className="mt-6 text-[11px] font-black uppercase tracking-widest text-primary hover:text-primary/80 inline-flex items-center gap-1.5 transition-colors">
                    Read Policy <ExternalLink className="h-3 w-3" />
                  </Link>
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Infrastructure */}
      <section className="section-padding bg-muted/10">
        <div className="container-wide">
          <SectionHeading badge="Infrastructure" title="Scalable Python infrastructure" description="Enterprise-grade security at every layer of the stack." />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {architectureItems.map((item, i) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: i * 0.05 }}
                className="flex items-start gap-4 p-6 card-elevated"
              >
                <item.icon className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                <div>
                  <h3 className="text-[15px] font-bold text-foreground">{item.label}</h3>
                  <p className="text-[13px] text-muted-foreground mt-1 opacity-70 font-medium">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Enterprise */}
      <section className="section-padding relative overflow-hidden">
        <div className="absolute top-[50%] left-[50%] -translate-x-1/2 -translate-y-1/2 h-[300px] w-[300px] rounded-full bg-primary/5 blur-[100px] z-0" />
        <div className="container-narrow text-center relative z-10">
          <SectionHeading
            badge="Enterprise"
            title="Enterprise readiness"
            description="Custom SLA, dedicated support, security reviews, and DPA available for qualifying organizations."
          />
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-4 mb-12">
            {["Custom SLA", "Dedicated manager", "Security brief", "DPA", "Priority IR", "Volume discounts"].map((item) => (
              <div key={item} className="flex items-center gap-2 text-[11px] font-black uppercase tracking-widest text-muted-foreground/60">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                {item}
              </div>
            ))}
          </div>
          <Link to="/register">
            <Button size="lg" className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 h-14 px-10 rounded-full shadow-glow font-bold">
              Contact enterprise sales <ArrowRight className="h-5 w-5" />
            </Button>
          </Link>
        </div>
      </section>

      <CTASection />
    </Layout>
  );
}
