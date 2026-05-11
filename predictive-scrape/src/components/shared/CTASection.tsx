import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { trackEvent } from "@/lib/analytics";

interface CTASectionProps {
  title?: string;
  description?: string;
  dark?: boolean;
}

export function CTASection({
  title = "Ready to extract data you can trust?",
  description = "Start with 250 places + 1,000 reviews. No credit card required.",
  dark = true,
}: CTASectionProps) {
  return (
    <section className={`section-padding ${dark ? "hero-section" : ""}`}>
      <div className="container-narrow text-center">
        <h2 className={`text-3xl font-bold md:text-4xl text-balance ${dark ? "" : "text-foreground"}`}>
          {title}
        </h2>
        <p className={`mt-4 text-lg ${dark ? "text-hero-muted" : "text-muted-foreground"}`}>
          {description}
        </p>
        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <Link to="/pricing" onClick={() => trackEvent("cta_start_trial_click")}>
            <Button size="lg" className="bg-cta text-cta-foreground hover:bg-cta/90 gap-2">
              Start free trial <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          <Link to="/contact" onClick={() => trackEvent("cta_request_demo_click")}>
            <Button size="lg" variant="outline" className={dark ? "border-hero-muted/30 text-hero-foreground hover:bg-hero-foreground/10" : ""}>
              Request enterprise demo
            </Button>
          </Link>
        </div>
        <p className={`mt-6 text-sm ${dark ? "text-hero-muted/70" : "text-muted-foreground"}`}>
          Audit logs • Retention controls • SLA options
        </p>
      </div>
    </section>
  );
}
