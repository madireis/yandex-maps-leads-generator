import { Layout } from "@/components/layout/Layout";
import { motion } from "framer-motion";

export default function Terms() {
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
            <h1 className="text-4xl font-black text-foreground mb-4 tracking-tight">Terms of Service</h1>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 mb-12">Last updated: March 2026</p>

            <div className="prose prose-invert prose-sm max-w-none text-muted-foreground/80 leading-relaxed font-medium space-y-10">
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">1. Acceptance of Terms</h2>
                <p>By accessing or using MapExtract ("Service"), you agree to be bound by these Terms of Service. If you do not agree, do not use the Service. We reserve the right to modify these terms at any time with notification.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">2. Service Description</h2>
                <p>MapExtract provides a subscription-based data extraction platform for publicly available business listing data. The Service includes automated job creation, asynchronous processing, cloud storage, and programmatic API access.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">3. Acceptable Use</h2>
                <p>You must comply with our Acceptable Use Policy (AUP). You are responsible for ensuring your use of extracted data complies with all applicable privacy laws (GDPR, CCPA) and source platform terms.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">4. Billing and Payments</h2>
                <p>Subscription fees are billed monthly or annually via secure payment processor. Overages beyond your plan limits are billed at the rates specified. Pro-rated refunds are available within the first 7 days of service.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">5. Limitation of Liability</h2>
                <p>MapExtract provides data extraction on a best-effort basis. We do not guarantee the completeness, accuracy, or real-time availability of data. Our liability is limited to the fees paid for the service in the preceding 6 months.</p>
              </section>
              <section>
                <h2 className="text-xl font-bold text-foreground mb-4 tracking-tight">6. Termination</h2>
                <p>Either party may terminate the subscription with 30 days notice via the account dashboard. Upon termination, your account data will be retained for 30 days for migration purposes before permanent erasure.</p>
              </section>
            </div>
          </motion.div>
        </div>
      </section>
    </Layout>
  );
}
