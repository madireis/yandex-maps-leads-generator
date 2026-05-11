import { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

interface EmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    actionLabel?: string;
    actionLink?: string;
    onAction?: () => void;
}

export function EmptyState({
    icon: Icon,
    title,
    description,
    actionLabel,
    actionLink,
    onAction,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center p-8 text-center bg-card/50 rounded-xl border border-dashed border-muted-foreground/20 animate-in fade-in zoom-in duration-300">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10 mb-4 ring-8 ring-primary/5">
                <Icon className="h-8 w-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-[280px] mx-auto mb-6">
                {description}
            </p>
            {actionLabel && (actionLink || onAction) && (
                actionLink ? (
                    <Button asChild className="bg-primary hover:bg-primary/90 text-primary-foreground">
                        <Link to={actionLink}>{actionLabel}</Link>
                    </Button>
                ) : (
                    <Button onClick={onAction} className="bg-primary hover:bg-primary/90 text-primary-foreground">
                        {actionLabel}
                    </Button>
                )
            )}
        </div>
    );
}
