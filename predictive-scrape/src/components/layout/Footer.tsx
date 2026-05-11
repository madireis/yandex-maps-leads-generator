import { Link } from "react-router-dom";

const footerSections = [
  {
    title: "Product",
    links: [
      { label: "Features", to: "/product" },
      { label: "Pricing", to: "/pricing" },
      { label: "Docs & API", to: "/docs" },
      { label: "Use Cases", to: "/use-cases" },
      { label: "Changelog", to: "/blog" },
    ],
  },
  {
    title: "Trust Center",
    links: [
      { label: "Security", to: "/security" },
      { label: "Compliance", to: "/security" },
      { label: "Data Retention", to: "/security" },
      { label: "Status", to: "/status", external: true },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", to: "/contact" },
      { label: "Blog", to: "/blog" },
      { label: "Contact", to: "/contact" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", to: "/privacy" },
      { label: "Terms of Service", to: "/terms" },
      { label: "Acceptable Use Policy", to: "/aup" },
      { label: "DPA", to: "/contact" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t bg-card">
      <div className="container-wide px-4 py-16">
        <div className="grid grid-cols-2 gap-8 md:grid-cols-4 lg:grid-cols-5">
          <div className="col-span-2 md:col-span-4 lg:col-span-1 mb-4 lg:mb-0">
            <Link to="/" className="flex items-center gap-2 font-display text-lg font-bold text-foreground">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary">
                <span className="text-xs font-bold text-primary-foreground">ME</span>
              </div>
              MapExtract
            </Link>
            <p className="mt-3 text-sm text-muted-foreground leading-relaxed max-w-xs">
              Predictable Yandex Maps data extraction—built for teams who need reliability and compliance.
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              © {new Date().getFullYear()} MapExtract. All rights reserved.
            </p>
          </div>

          {footerSections.map((section) => (
            <div key={section.title}>
              <h4 className="text-sm font-semibold text-foreground mb-3">{section.title}</h4>
              <ul className="space-y-2">
                {section.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.to}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 pt-8 border-t flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-muted-foreground">
            MapExtract is an independent service. Not affiliated with or endorsed by Yandex.
          </p>
          <div className="trust-bar text-xs">
            No mystery failures, no surprise bills, and controls your legal team can live with.
          </div>
        </div>
      </div>
    </footer>
  );
}
