import { Layout } from "@/components/layout/Layout";
import { motion } from "framer-motion";

export default function AUP() {
  return (
    <Layout>
      <section className="section-padding relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-[300px] bg-gradient-to-b from-primary/5 to-transparent z-0" />
        <div className="container-narrow relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="card-elevated p-10 md:p-16 mb-20"
          >
            <h1 className="text-4xl font-black text-foreground mb-4 tracking-tight">Acceptable Use Policy</h1>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 mb-12">Last updated: March 2026</p>

            <div className="prose prose-invert prose-sm max-w-none text-muted-foreground/80 leading-relaxed font-medium space-y-10">
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">1. Purpose</h2>
                <p>This Acceptable Use Policy ("AUP") sets forth the rules and guidelines for using the MapExtract platform. All users must accept this AUP before accessing the service. Acceptance is logged for compliance and security auditing purposes.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">2. Permitted Uses</h2>
                <p>MapExtract may be used for lawful business purposes including market research, competitive analysis, lead generation, location intelligence, and large-scale data operations. Users must comply with all applicable regional laws and source-specific robots.txt directives.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">3. Prohibited Uses</h2>
                <ul className="list-disc pl-6 space-y-4">
                  <li>Using extracted data for automated harassment, stalking, or industrial-scale spam.</li>
                  <li>Reselling raw, un-transformed data without substantial value-add.</li>
                  <li>Circumventing rate limits, platform controls, or anti-bot measures for malicious gain.</li>
                  <li>Extracting sensitive PII (Personally Identifiable Information) in violation of GDPR/CCPA.</li>
                  <li>Misrepresenting data provenance or claiming an official partnership with data sources.</li>
                  <li>Any use that violates applicable local, national, or international data privacy laws.</li>
                </ul>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">4. Enforcement</h2>
                <p>Violations result in immediate suspension. We reserve the right to review high-volume usage patterns and take action on suspected violations. Users will be notified before account action except in cases of severe platform risks or legal compulsion.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">5. Reporting</h2>
                <p>To report a suspected AUP violation or to ask questions about acceptable use patterns, contact <span className="text-primary font-bold">compliance@mapextract.io</span>.</p>
              </section>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
