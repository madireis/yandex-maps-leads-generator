interface SectionHeadingProps {
  badge?: string;
  title: string;
  description?: string;
  centered?: boolean;
}

export function SectionHeading({ badge, title, description, centered = true }: SectionHeadingProps) {
  return (
    <div className={`mb-12 ${centered ? "text-center" : ""}`}>
      {badge && (
        <span className="badge-status bg-primary/10 text-primary mb-4 inline-block">
          {badge}
        </span>
      )}
      <h2 className="text-3xl font-bold text-foreground md:text-4xl text-balance">{title}</h2>
      {description && (
        <p className="mt-4 text-lg text-muted-foreground max-w-2xl leading-relaxed mx-auto text-balance">
          {description}
        </p>
      )}
    </div>
  );
}
