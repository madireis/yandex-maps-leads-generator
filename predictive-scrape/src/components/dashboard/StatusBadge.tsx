import { cn } from "@/lib/utils";

type JobStatus = 
  | "pending" | "running" | "completed" | "error" | "paused" | "stopped" 
  | "queued" | "failed"; // Also keep frontend aliases

const statusConfig: Record<string, { label: string; className: string; dot: string }> = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  queued: { label: "Queued", className: "bg-muted text-muted-foreground", dot: "bg-muted-foreground" },
  running: { label: "Running", className: "bg-primary/10 text-primary", dot: "bg-primary animate-pulse" },
  completed: { label: "Completed", className: "bg-success/10 text-success", dot: "bg-success" },
  error: { label: "Error", className: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  failed: { label: "Failed", className: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
  paused: { label: "Paused", className: "bg-warning/10 text-warning", dot: "bg-warning" },
  stopped: { label: "Stopped", className: "bg-destructive/10 text-destructive", dot: "bg-destructive" },
};

export function StatusBadge({ status }: { status: JobStatus }) {
  const config = statusConfig[status] || { 
    label: status, 
    className: "bg-muted text-muted-foreground", 
    dot: "bg-muted-foreground" 
  };
  
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full", config.className)}>
      <span className={cn("h-1.5 w-1.5 rounded-full", config.dot)} />
      {config.label}
    </span>
  );
}
