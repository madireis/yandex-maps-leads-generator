import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

const exports = [
  { id: "exp-201", name: "Moscow restaurants Q1", format: "CSV", status: "completed" as const, size: "2.4 MB", created: "Mar 20, 2026" },
  { id: "exp-200", name: "SPB hotels premium", format: "JSON", status: "completed" as const, size: "3.1 MB", created: "Mar 19, 2026" },
  { id: "exp-199", name: "Krasnodar restaurants", format: "XLSX", status: "completed" as const, size: "1.2 MB", created: "Mar 18, 2026" },
  { id: "exp-198", name: "Multi-city export", format: "CSV", status: "running" as const, size: "—", created: "Just now" },
];

export default function ExportsPage() {
  return (
    <div className="p-6 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Exports</h1>
          <p className="text-sm text-muted-foreground mt-1">Download your data in multiple formats</p>
        </div>
        <Button className="gap-2"><Download className="h-4 w-4" /> New Export</Button>
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="text-left font-medium text-muted-foreground px-4 py-3">Export</th>
              <th className="text-left font-medium text-muted-foreground px-4 py-3">Format</th>
              <th className="text-left font-medium text-muted-foreground px-4 py-3">Status</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3">Size</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3">Created</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {exports.map((exp) => (
              <tr key={exp.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3">
                  <p className="font-medium">{exp.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{exp.id}</p>
                </td>
                <td className="px-4 py-3">
                  <span className="text-xs font-mono px-2 py-1 rounded bg-muted">{exp.format}</span>
                </td>
                <td className="px-4 py-3"><StatusBadge status={exp.status} /></td>
                <td className="px-4 py-3 text-right text-xs text-muted-foreground">{exp.size}</td>
                <td className="px-4 py-3 text-right text-xs text-muted-foreground">{exp.created}</td>
                <td className="px-4 py-3 text-right">
                  <Button variant="ghost" size="icon" className="h-8 w-8" disabled={exp.status !== "completed"}>
                    <Download className="h-4 w-4" />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
