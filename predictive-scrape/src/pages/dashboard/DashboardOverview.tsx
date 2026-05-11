import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { Loader2, Play, CheckCircle, Database, TrendingUp, ArrowRight, Plus } from "lucide-react";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from "recharts";

type DashboardJobStatus = React.ComponentProps<typeof StatusBadge>["status"];

export default function DashboardOverview() {
  const { activeWorkspace, isLoading: workspacesLoading } = useWorkspaces();

  const { data: jobs, isLoading: jobsLoading } = useQuery({
    queryKey: ["jobs", activeWorkspace?.id || "none"],
    queryFn: () => activeWorkspace ? api.getJobs(activeWorkspace.id, 0, 10) : Promise.resolve([]),
    enabled: !!activeWorkspace,
  });

  if (workspacesLoading || jobsLoading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!activeWorkspace) {
    return (
      <div className="flex flex-col items-center justify-center h-[80vh] gap-4">
        <h2 className="text-2xl font-bold">No Workspace Selected</h2>
        <p className="text-muted-foreground">Select a workspace from the top bar to continue.</p>
        <Button asChild>
          <Link to="/dashboard/settings">Manage Workspaces</Link>
        </Button>
      </div>
    );
  }

  const allJobs = jobs || [];
  const runningJobs = allJobs.filter(j => j.status === "running");
  const completedJobs = allJobs.filter(j => j.status === "completed");
  const baseTotalLeads = allJobs.reduce((acc, j) => acc + (j.results_count || 0), 0);
  const baseSuccessRate = allJobs.length > 0
    ? ((completedJobs.length / allJobs.length) * 100).toFixed(1)
    : "100.0";

  const stats = {
    totalJobs: allJobs.length,
    runningJobs: runningJobs.length,
    successRate: baseSuccessRate,
    totalLeads: baseTotalLeads,
  };

  const statusMap: Record<string, "queued" | "running" | "completed" | "failed" | "paused"> = {
    pending: "queued",
    running: "running",
    completed: "completed",
    error: "failed",
    paused: "paused",
    stopped: "paused",
  };

  const jobsOverTime = [
    { date: "Mon", jobs: 12 },
    { date: "Tue", jobs: 18 },
    { date: "Wed", jobs: 15 },
    { date: "Thu", jobs: 25 },
    { date: "Fri", jobs: 22 },
  ];

  const usageData = [
    { date: "Used", credits: stats.totalLeads },
    { date: "Quota", credits: 100000 },
  ];

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading">
            {activeWorkspace.name} Overview
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Real-time snapshots of your extraction platform</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={Play} label="Total Jobs" value={stats.totalJobs.toString()} change="Lifetime" changeType="neutral" />
        <StatCard icon={TrendingUp} label="Running Now" value={stats.runningJobs.toString()} change={`${stats.runningJobs} active`} changeType="neutral" />
        <StatCard icon={CheckCircle} label="Success Rate" value={`${stats.successRate}%`} change="Completed / Total" changeType="positive" />
        <StatCard icon={Database} label="Records Collected" value={stats.totalLeads.toLocaleString()} change="Total leads" changeType="positive" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Jobs Activity</h3>
            <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">Live</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={jobsOverTime}>
              <defs>
                <linearGradient id="jobsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--primary)" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="var(--primary)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  borderRadius: '12px',
                  border: '1px solid hsl(var(--border))',
                  color: 'hsl(var(--foreground))'
                }}
              />
              <Area type="monotone" dataKey="jobs" stroke="var(--primary)" fill="url(#jobsGrad)" strokeWidth={2.5} dot={{ r: 4, fill: "var(--background)", stroke: "var(--primary)", strokeWidth: 2 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium">Credit Usage</h3>
            <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full font-semibold uppercase tracking-wider">Usage</span>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={usageData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border) / 0.5)" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" axisLine={false} tickLine={false} />
              <Tooltip
                cursor={{ fill: 'hsl(var(--primary) / 0.05)' }}
                contentStyle={{
                  backgroundColor: 'hsl(var(--background))',
                  borderRadius: '12px',
                  border: '1px solid hsl(var(--border))'
                }}
              />
              <Bar dataKey="credits" fill="var(--primary)" radius={[4, 4, 0, 0]} barSize={32} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border bg-card shadow-sm">
          <div className="flex items-center justify-between p-5 pb-0">
            <h3 className="text-sm font-medium">Recent Jobs</h3>
            <Link to="/dashboard/jobs" className="text-xs text-primary font-medium hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="p-5">
            <div className="space-y-3">
              {allJobs.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-8">No recent jobs found.</p>
              ) : allJobs.slice(0, 4).map((job) => (
                <Link
                  key={job.id}
                  to={`/dashboard/jobs/${job.id}`}
                  className="flex items-center justify-between rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <StatusBadge status={statusMap[job.status] || "queued"} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">{job.query} in {job.location}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{job.id.substring(0, 8)}...</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    {job.status === "completed" ? (
                      <p className="text-sm font-bold text-success">Done: {job.results_count?.toLocaleString() || 0}</p>
                    ) : (
                      <p className="text-sm font-medium">{job.results_count?.toLocaleString() || 0} records</p>
                    )}
                    <p className="text-[10px] text-muted-foreground capitalize font-mono">{job.status}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-medium">Quick Actions</h3>
          <div className="space-y-2">
            <Button variant="outline" className="w-full justify-start gap-2 text-sm" asChild>
              <Link to="/dashboard/jobs/new"><Plus className="h-4 w-4" /> Create Job</Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2 text-sm" asChild>
              <Link to="/dashboard/jobs"><Play className="h-4 w-4" /> View Logs</Link>
            </Button>
            <Button variant="outline" className="w-full justify-start gap-2 text-sm" asChild>
              <Link to="/dashboard/exports"><Database className="h-4 w-4" /> Export Data</Link>
            </Button>
          </div>

          <div className="pt-3 border-t">
            <h4 className="text-xs font-medium text-muted-foreground mb-2">Credit Usage</h4>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span>Used</span>
                <span className="font-medium">{stats.totalLeads.toLocaleString()} / 100,000</span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all duration-1000"
                  style={{ width: `${Math.min((stats.totalLeads / 100000) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
