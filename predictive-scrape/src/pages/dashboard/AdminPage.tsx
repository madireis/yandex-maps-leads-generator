import { StatCard } from "@/components/dashboard/StatCard";
import { Users, Server, Activity, Database, ShieldAlert, ArrowLeft } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const systemHealth = [
  { service: "API Gateway", status: "operational", latency: "12ms" },
  { service: "Job Workers", status: "operational", latency: "—" },
  { service: "Database", status: "operational", latency: "3ms" },
  { service: "Redis Queue", status: "operational", latency: "1ms" },
  { service: "Export Service", status: "degraded", latency: "450ms" },
];

const recentUsers = [
  { name: "John Doe", email: "john@acme.com", plan: "Pro", jobs: 142, lastActive: "2 min ago" },
  { name: "Jane Smith", email: "jane@agency.io", plan: "Starter", jobs: 38, lastActive: "1 hour ago" },
  { name: "Bob Wilson", email: "bob@dataops.co", plan: "Enterprise", jobs: 892, lastActive: "5 min ago" },
  { name: "Alice Chen", email: "alice@seo.team", plan: "Pro", jobs: 67, lastActive: "3 hours ago" },
];

export default function AdminPage() {
  const { user } = useAuth();

  if (!user?.is_superuser) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4 text-center px-4 text-foreground">
        <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center text-destructive">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight">Restricted Access</h1>
        <p className="text-muted-foreground max-w-md">
          You do not have the required permissions to view the administrative panel.
          If you believe this is an error, please contact the system administrator.
        </p>
        <Button variant="outline" asChild className="gap-2 mt-4">
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl animate-in fade-in duration-500 text-foreground">
      <div className="pb-2 border-b">
        <h1 className="text-2xl font-bold tracking-tight">Admin Panel</h1>
        <p className="text-sm text-muted-foreground mt-1">System overview and user management</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Users} label="Total Users" value="284" change="+12 this week" changeType="positive" />
        <StatCard icon={Server} label="Active Workers" value="8 / 10" change="2 idle" changeType="neutral" />
        <StatCard icon={Activity} label="Jobs Today" value="347" change="+24% vs yesterday" changeType="positive" />
        <StatCard icon={Database} label="Total Records" value="12.4M" change="+840k this week" changeType="positive" />
      </div>

      {/* System Health */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-muted/30">
          <h3 className="text-sm font-medium">System Health</h3>
        </div>
        <div className="divide-y">
          {systemHealth.map((s) => (
            <div key={s.service} className="flex items-center px-4 py-3 group hover:bg-muted/30 transition-colors">
              <span className="text-sm font-medium flex-1">{s.service}</span>
              <span className="text-xs text-muted-foreground mr-4">{s.latency}</span>
              <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${s.status === "operational" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                }`}>
                {s.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Users */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-muted/30">
          <h3 className="text-sm font-medium">Recent Users</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/10">
                <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">User</th>
                <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">Plan</th>
                <th className="text-right font-medium text-muted-foreground px-4 py-2.5 text-xs">Jobs</th>
                <th className="text-right font-medium text-muted-foreground px-4 py-2.5 text-xs">Last Active</th>
              </tr>
            </thead>
            <tbody>
              {recentUsers.map((u) => (
                <tr key={u.email} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium">{u.name}</p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary">{u.plan}</span>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{u.jobs}</td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">{u.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
