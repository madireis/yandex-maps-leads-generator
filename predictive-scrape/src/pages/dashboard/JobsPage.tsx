import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { api, Job as ApiJob } from "@/lib/api-client";
import { formatDistanceToNow } from "date-fns";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link, useSearchParams } from "react-router-dom";
import { Plus, Search, MoreHorizontal, Pause, StopCircle, Eye, Loader2, Play, CheckCircle2, XCircle, Clock, FlaskConical } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { TransferToPlaygroundDialog } from "@/components/dashboard/TransferToPlaygroundDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Trash2 } from "lucide-react";
import { EmptyState } from "@/components/dashboard/EmptyState";

type JobStatus = "queued" | "running" | "completed" | "failed" | "paused";

interface Job {
  id: string;
  name: string;
  status: JobStatus;
  rawStatus: string;
  progress: number;
  results: number;
  costEstimated: string;
  costFinal: string;
  created: string;
}

const statusFilters: { label: string; value: JobStatus | "all" }[] = [
  { label: "All", value: "all" },
  { label: "Running", value: "running" },
  { label: "Completed", value: "completed" },
  { label: "Failed", value: "failed" },
  { label: "Queued", value: "queued" },
  { label: "Paused", value: "paused" },
];

const statusMap: Record<string, JobStatus> = {
  pending: "queued",
  running: "running",
  completed: "completed",
  error: "failed",
  paused: "paused",
  stopped: "paused",
};

export default function JobsPage() {
  const { activeWorkspace } = useWorkspaces();
  const [searchParams] = useSearchParams();
  const [filter, setFilter] = useState<JobStatus | "all">("all");
  const [search, setSearch] = useState(searchParams.get("q") || "");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  useEffect(() => {
    const query = searchParams.get("q");
    if (query !== null) {
      setSearch(query);
    }
  }, [searchParams]);

  const { data: apiJobs, isLoading, refetch } = useQuery({
    queryKey: ["jobs", activeWorkspace?.id],
    queryFn: () => activeWorkspace ? api.getJobs(activeWorkspace.id) : Promise.resolve([]),
    enabled: !!activeWorkspace,
    refetchInterval: 5000, // Poll every 5s
  });

  const jobs: Job[] = (apiJobs || []).map((j: ApiJob) => {
    let createdDate = "long ago";
    try {
      if (j.created_at) {
        createdDate = formatDistanceToNow(new Date(j.created_at.endsWith('Z') ? j.created_at : j.created_at + "Z")) + " ago";
      }
    } catch (e) {
      console.error("Date formatting error:", e);
    }

    return {
      id: j.id,
      name: `${j.query || "No query"} in ${j.location || "No location"}`,
      status: statusMap[j.status] || "queued",
      progress: j.progress || 0,
      results: j.results_count || 0,
      costEstimated: "Calculated",
      costFinal: "—",
      created: createdDate,
      rawStatus: j.status
    };
  });

  const filtered = jobs.filter((j) => {
    if (filter !== "all" && j.status !== filter) return false;
    if (search && !j.name.toLowerCase().includes(search.toLowerCase()) && !j.id.includes(search)) return false;
    return true;
  });

  const toggleJob = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const toggleAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(j => j.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkDeleting(true);
    try {
      await api.bulkDeleteJobs(Array.from(selectedIds));
      setSelectedIds(new Set());
      await refetch();
    } catch (e) {
      console.error("Bulk delete failed:", e);
    } finally {
      setIsBulkDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl text-foreground">
      <div className="flex items-center justify-between pb-2 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{activeWorkspace.name} Jobs</h1>
          <p className="text-sm text-muted-foreground mt-1">{jobs.length} total jobs</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search jobs..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {statusFilters.map((sf) => (
            <button
              key={sf.value}
              onClick={() => setFilter(sf.value)}
              className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${filter === sf.value
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-card text-muted-foreground border-border hover:bg-muted"
                }`}
            >
              {sf.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table / Empty State */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Play}
          title="No jobs found"
          description={search ? `No jobs matching "${search}" were found.` : "You haven't created any extraction jobs yet. Start by creating your first one!"}
          actionLabel="Create your first job"
          actionLink="/dashboard/jobs/new"
        />
      ) : (
        <>
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden animate-in fade-in duration-500">
            <div className="overflow-x-auto">
              {/* ... table content remains same ... */}
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-muted/30">
                    <th className="px-4 py-3 w-10 text-center">
                      <Checkbox
                        checked={selectedIds.size === filtered.length && filtered.length > 0}
                        onCheckedChange={toggleAll}
                      />
                    </th>
                    <th className="text-left font-medium text-muted-foreground px-4 py-3">Job</th>
                    <th className="text-left font-medium text-muted-foreground px-4 py-3">Status</th>
                    <th className="text-left font-medium text-muted-foreground px-4 py-3">Progress</th>
                    <th className="text-right font-medium text-muted-foreground px-4 py-3">Results</th>
                    <th className="text-right font-medium text-muted-foreground px-4 py-3">Est. Cost</th>
                    <th className="text-right font-medium text-muted-foreground px-4 py-3">Final Cost</th>
                    <th className="text-right font-medium text-muted-foreground px-4 py-3">Created</th>
                    <th className="text-right font-medium text-muted-foreground px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((job) => (
                    <tr key={job.id} className={`border-b last:border-0 hover:bg-muted/30 transition-colors group ${selectedIds.has(job.id) ? "bg-primary/5" : ""}`}>
                      <td className="px-4 py-3 text-center">
                        <Checkbox
                          checked={selectedIds.has(job.id)}
                          onCheckedChange={() => toggleJob(job.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <Link to={`/dashboard/jobs/${job.id}`} className="hover:text-primary transition-colors">
                          <p className="font-medium">{job.name}</p>
                          <p className="text-xs text-muted-foreground font-mono">{job.id}</p>
                        </Link>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={job.status} /></td>
                      <td className="px-4 py-3">
                        {job.status === "completed" ? (
                          <div className="flex items-center gap-1.5 text-success font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span className="text-xs">Extraction Done: {job.results.toLocaleString()} items</span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 min-w-[100px]">
                            <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${job.status === "failed" ? "bg-destructive" : "bg-primary"}`}
                                style={{ width: `${job.progress}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground w-8 text-right font-mono">{job.progress}%</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono text-xs">{job.results.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right text-xs text-muted-foreground">{job.costEstimated}</td>
                      <td className="px-4 py-3 text-right text-xs font-medium">{job.costFinal}</td>
                      <td className="px-4 py-3 text-right text-xs text-muted-foreground">{job.created}</td>
                      <td className="px-4 py-3 text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <button className="p-1 rounded hover:bg-muted transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity">
                              <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                            </button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem asChild>
                              <Link to={`/dashboard/jobs/${job.id}`} className="cursor-pointer">
                                <Eye className="h-4 w-4 mr-2" /> View Details
                              </Link>
                            </DropdownMenuItem>

                            <TransferToPlaygroundDialog 
                              jobId={job.id} 
                              trigger={
                                <DropdownMenuItem 
                                  className="cursor-pointer"
                                  onSelect={(e) => e.preventDefault()}
                                >
                                  <FlaskConical className="h-4 w-4 mr-2" /> Move to Playground
                                </DropdownMenuItem>
                              }
                            />

                            {job.rawStatus === "paused" ? (
                              <DropdownMenuItem
                                className="cursor-pointer"
                                onClick={() => api.resumeJob(job.id)}
                              >
                                <Play className="h-4 w-4 mr-2" /> Continue
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                className="cursor-pointer"
                                disabled={job.rawStatus !== "running"}
                                onClick={() => api.pauseJob(job.id)}
                              >
                                <Pause className="h-4 w-4 mr-2" /> Pause
                              </DropdownMenuItem>
                            )}

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                  disabled={job.rawStatus !== "running" && job.rawStatus !== "paused"}
                                  className="text-destructive focus:text-destructive cursor-pointer"
                                >
                                  <StopCircle className="h-4 w-4 mr-2" /> Stop Job
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Terminate this task?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will permanently stop the scraping process. You can still access data collected so far.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground"
                                    onClick={() => api.stopJob(job.id).then(() => window.location.reload())}
                                  >
                                    Stop Now
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>

                            <DropdownMenuSeparator />

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <DropdownMenuItem
                                  onSelect={(e) => e.preventDefault()}
                                  className="text-destructive focus:text-destructive cursor-pointer font-medium"
                                >
                                  <Trash2 className="h-4 w-4 mr-2" /> Delete Job
                                </DropdownMenuItem>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Delete this job permanently?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    This will erase the job and all extracted data from our servers.
                                    This action cannot be undone.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground font-bold"
                                    onClick={() => api.deleteJob(job.id).then(() => window.location.reload())}
                                  >
                                    Delete Permanently
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Bulk Action Bar (Floating) */}
          {selectedIds.size > 0 && (
            <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 animate-in slide-in-from-bottom-4 duration-300">
              <div className="bg-card border border-primary/20 shadow-2xl rounded-full px-6 py-3 flex items-center gap-6 backdrop-blur-md">
                <div className="flex items-center gap-2">
                  <span className="bg-primary text-primary-foreground text-xs font-bold px-2 py-0.5 rounded-full">
                    {selectedIds.size}
                  </span>
                  <span className="text-sm font-medium">Selected</span>
                </div>

                <div className="h-4 w-px bg-border" />

                <div className="flex items-center gap-3">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button
                        variant="destructive"
                        size="sm"
                        className="rounded-full shadow-sm"
                        disabled={isBulkDeleting}
                      >
                        {isBulkDeleting ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Trash2 className="h-4 w-4 mr-2" />
                        )}
                        Delete Selected
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Delete {selectedIds.size} jobs?</AlertDialogTitle>
                        <AlertDialogDescription>
                          This will permanently delete all selected jobs and their associated data. This action is irreversible.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleBulkDelete} className="bg-destructive text-destructive-foreground">
                          Delete All
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => setSelectedIds(new Set())}
                  >
                    Deselect
                  </Button>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
