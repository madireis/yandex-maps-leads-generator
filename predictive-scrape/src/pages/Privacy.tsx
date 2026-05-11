import { Layout } from "@/components/layout/Layout";
import { motion } from "framer-motion";

export default function Privacy() {
  return (
    <Layout>
      <section className="section-padding">
        <div className="container-narrow">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <h1 className="text-3xl font-bold text-foreground mb-2">Privacy Policy</h1>
            <p className="text-sm text-muted-foreground mb-8">Last updated: March 2026</p>

            <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed space-y-6">
              <section>
                <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">1. Information We Collect</h2>
                <p>We collect information you provide directly (account registration, contact forms, support requests) and usage data generated through your use of our platform (job metadata, API calls, feature usage).</p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">2. How We Use Information</h2>
                <p>We use collected information to provide and improve our services, process your extraction jobs, communicate with you about your account, and comply with legal obligations.</p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">3. Data Retention</h2>
                <p>Extraction results are retained according to your plan's retention period (7–90 days by default). Enterprise customers can configure custom retention periods. Account data is retained for the duration of your subscription plus 30 days.</p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">4. Data Security</h2>
                <p>We implement industry-standard security measures including encryption at rest (AES-256) and in transit (TLS 1.3), access controls, and audit logging. Enterprise customers may opt into customer-held encryption keys where applicable.</p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">5. Your Rights</h2>
                <p>You may request access to, correction of, or deletion of your personal data by contacting privacy@mapextract.io. We respond to all requests within 30 days.</p>
              </section>
              <section>
                <h2 className="text-lg font-semibold text-foreground mt-8 mb-3">6. Contact</h2>
                <p>For privacy-related inquiries, contact privacy@mapextract.io.</p>
              </section>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
