import { Layout } from "@/components/layout/Layout";
import { SectionHeading } from "@/components/shared/SectionHeading";
import { motion } from "framer-motion";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import { Mail, Calendar, MessageSquare, Building2, User, Send } from "lucide-react";

type FormType = "trial" | "sales" | "security";

export default function Contact() {
  const [formType, setFormType] = useState<FormType>("sales");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    trackEvent("form_submit_enterprise");
    setSubmitted(true);
  };

  const types: { key: FormType; label: string; icon: typeof Mail }[] = [
    { key: "trial", label: "Start a trial", icon: User },
    { key: "sales", label: "Talk to sales", icon: Building2 },
    { key: "security", label: "Security inquiry", icon: MessageSquare },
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
              <MessageSquare className="h-3 w-3" />
              Contact
            </div>
            <h1 className="text-5xl font-black md:text-7xl text-balance tracking-tight leading-[1.05]">
              Let's talk<br />
              <span className="gradient-text">scale.</span>
            </h1>
            <p className="mt-8 text-lg md:text-xl text-hero-muted max-w-2xl mx-auto leading-relaxed font-medium opacity-90">
              Whether you're evaluating MapExtract or need a custom enterprise solution, our team is ready to assist.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="section-padding">
        <div className="container-narrow">
          <div className="grid gap-12 md:grid-cols-5">
            <div className="md:col-span-3">
              <div className="flex flex-wrap gap-2 mb-10">
                {types.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => { setFormType(t.key); setSubmitted(false); }}
                    className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-[11px] font-black uppercase tracking-widest transition-all ${formType === t.key
                        ? "bg-primary text-primary-foreground shadow-glow"
                        : "bg-muted/50 text-muted-foreground hover:bg-muted"
                      }`}
                  >
                    <t.icon className="h-3.5 w-3.5" />
                    {t.label}
                  </button>
                ))}
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="card-elevated p-12 text-center border-success/20 bg-success/[0.02]"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-success/10 mx-auto mb-6">
                    <Send className="h-8 w-8 text-success" />
                  </div>
                  <h3 className="text-2xl font-black text-foreground mb-2">Message received.</h3>
                  <p className="text-sm text-muted-foreground font-medium">Our team will reach out within 24 hours.</p>
                </motion.div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid gap-6 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Full Name</label>
                      <input required type="text" className="w-full h-12 rounded-xl border border-border bg-background/50 px-5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all" placeholder="Your name" />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Work email</label>
                      <input required type="email" className="w-full h-12 rounded-xl border border-border bg-background/50 px-5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all" placeholder="name@company.com" />
                    </div>
                  </div>
                  {formType !== "trial" && (
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Company</label>
                      <input type="text" className="w-full h-12 rounded-xl border border-border bg-background/50 px-5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all" placeholder="Organization name" />
                    </div>
                  )}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground/60 ml-1">Requirement Details</label>
                    <textarea rows={4} className="w-full rounded-xl border border-border bg-background/50 px-5 py-4 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all resize-none" placeholder={
                      formType === "trial" ? "Briefly describe your project and expected data volume..."
                        : formType === "sales" ? "Tell us about your data needs, compliance requirements, etc."
                          : "Describe your security question or audit requirement..."
                    } />
                  </div>
                  <Button type="submit" size="lg" className="w-full h-14 bg-primary text-primary-foreground font-black uppercase tracking-[0.15em] rounded-xl shadow-glow hover:scale-[1.01] transition-transform">
                    {formType === "trial" ? "Request trial access" : formType === "sales" ? "Request enterprise demo" : "Submit security inquiry"}
                  </Button>
                </form>
              )}
            </div>

            <div className="md:col-span-2 space-y-6">
              <div className="card-elevated p-8 border-primary/10">
                <div className="h-10 w-10 rounded-xl bg-primary/5 flex items-center justify-center mb-6">
                  <Calendar className="h-5 w-5 text-primary" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2 tracking-tight">Introduction Call</h3>
                <p className="text-[13px] text-muted-foreground mb-6 leading-relaxed font-medium opacity-80">15-minute briefing with our engineering team to review quotas and workflows.</p>
                <Button variant="outline" className="w-full h-12 rounded-xl border-primary/20 text-primary font-bold hover:bg-primary/5">Schedule Session</Button>
              </div>
              <div className="card-elevated p-8">
                <div className="h-10 w-10 rounded-xl bg-muted/50 flex items-center justify-center mb-6">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-bold text-foreground mb-2 tracking-tight">Support Email</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center group cursor-pointer">
                    <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/40">General</span>
                    <span className="text-[13px] font-bold text-foreground opacity-80 group-hover:text-primary transition-colors">hello@mapextract.io</span>
                  </div>
                  <div className="flex justify-between items-center group cursor-pointer">
                    <span className="text-[11px] font-black uppercase tracking-widest text-muted-foreground/40">Security</span>
                    <span className="text-[13px] font-bold text-foreground opacity-80 group-hover:text-primary transition-colors">security@mapextract.io</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
