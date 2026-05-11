import { useState, useEffect, useRef } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { api, JobErrorStat, JobResult, JobStatsResponse } from "@/lib/api-client";
import { SocialIcons } from "@/components/dashboard/SocialIcons";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { ArrowLeft, Pause, Play, StopCircle, Download, Clock, DollarSign, Database, AlertTriangle, CheckCircle, XCircle, Info, Loader2, Facebook, Instagram, Twitter, Youtube, Linkedin, Send, ExternalLink, FlaskConical, Phone } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { format, differenceInSeconds } from "date-fns";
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
import { toast } from "sonner";
import { TransferToPlaygroundDialog } from "@/components/dashboard/TransferToPlaygroundDialog";


const logColors: Record<string, string> = {
  info: "text-muted-foreground",
  success: "text-success",
  warning: "text-warning",
  error: "text-destructive",
};

const logIcons: Record<string, React.ElementType> = {
  info: Info,
  success: CheckCircle,
  warning: AlertTriangle,
  error: XCircle,
};

type SocialPlatform = "facebook" | "instagram" | "twitter" | "youtube" | "linkedin" | "telegram" | "vk";

interface JobResultData {
  name?: string;
  title?: string;
  category?: string;
  address?: string;
  rating?: string | number;
  phone?: string;
  website?: string;
  opening_hours?: string;
  reviews_count?: number;
  social_media?: Partial<Record<SocialPlatform | string, string>>;
}

type JobResultWithData = JobResult & { data: JobResultData };

const socialPlatformConfig: Record<SocialPlatform, { icon: React.ElementType; color: string; hover: string }> = {
  facebook: { icon: Facebook, color: "text-[#1877F2]", hover: "hover:bg-[#1877F2]/10" },
  instagram: { icon: Instagram, color: "text-[#E4405F]", hover: "hover:bg-[#E4405F]/10" },
  twitter: { icon: Twitter, color: "text-[#1DA1F2]", hover: "hover:bg-[#1DA1F2]/10" },
  youtube: { icon: Youtube, color: "text-[#FF0000]", hover: "hover:bg-[#FF0000]/10" },
  linkedin: { icon: Linkedin, color: "text-[#0A66C2]", hover: "hover:bg-[#0A66C2]/10" },
  telegram: { icon: Send, color: "text-[#26A5E4]", hover: "hover:bg-[#26A5E4]/10" },
  vk: { icon: ExternalLink, color: "text-[#4C75A3]", hover: "hover:bg-[#4C75A3]/10" },
};

export default function JobDetailPage() {
  const { activeWorkspace } = useWorkspaces();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [logFilter, setLogFilter] = useState<string>("all");
  const [page, setPage] = useState(0);
  const pageSize = 50;
  const consoleRef = useRef<HTMLDivElement>(null);

  const { data: job, isLoading: isLoadingJob } = useQuery({
    queryKey: ["job", id, activeWorkspace?.id],
    queryFn: () => (id && activeWorkspace) ? api.getJob(id, activeWorkspace.id) : Promise.resolve(null),
    enabled: !!id && !!activeWorkspace,
    refetchInterval: (query: { state: { data?: import("@/lib/api-client").Job } }) => {
      const status = query?.state?.data?.status;
      return (status === "running" || status === "pending") ? 3000 : false;
    },
  });

  const { data: resultsData, isLoading: isLoadingResults } = useQuery({
    queryKey: ["job-results", id, page, activeWorkspace?.id],
    queryFn: () => (id && activeWorkspace) ? api.getJobResults(id, activeWorkspace.id, page * pageSize, pageSize) : Promise.resolve({ total: 0, results: [] }),
    enabled: !!id && !!activeWorkspace,
    refetchInterval: () => (job?.status === "running" || job?.status === "pending") ? 5000 : false,
  });

  const results: JobResultWithData[] = (resultsData?.results || []) as JobResultWithData[];
  const totalResults = resultsData?.total || job?.results_count || 0;

  const { data: events } = useQuery({
    queryKey: ["job-events", id, activeWorkspace?.id],
    queryFn: () => (id && activeWorkspace) ? api.getJobEvents(id, activeWorkspace.id) : Promise.resolve([]),
    enabled: !!id && !!activeWorkspace,
    refetchInterval: () => (job?.status === "running" || job?.status === "pending") ? 3000 : false,
  });

  const { data: stats } = useQuery<JobStatsResponse>({
    queryKey: ["job-stats", id, activeWorkspace?.id],
    queryFn: () => (id && activeWorkspace) ? api.getJobStats(id, activeWorkspace.id) : Promise.resolve(null),
    enabled: !!id && !!activeWorkspace,
    refetchInterval: () => (job?.status === "running" || job?.status === "pending") ? 5000 : false,
  });

  const completenessFields = stats?.completeness || [
    { field: "Name", status: "available" as const, coverage: 0 },
    { field: "Address", status: "available" as const, coverage: 0 },
    { field: "Category", status: "available" as const, coverage: 0 },
  ];

  const errorBreakdown: JobErrorStat[] = stats?.errors || [];

  useEffect(() => {
    if (consoleRef.current) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [events]);

  if (isLoadingJob) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="p-6 text-center">
        <p className="text-muted-foreground">Job not found.</p>
        <Button asChild className="mt-4"><Link to="/dashboard/jobs">Back to Jobs</Link></Button>
      </div>
    );
  }

  const resultCount = totalResults;
  const progressValue = job.progress || 0;

  const statusMap: Record<import("@/lib/api-client").JobStatus, "queued" | "running" | "completed" | "failed" | "paused"> = {
    pending: "queued",
    running: "running",
    completed: "completed",
    error: "failed",
    paused: "paused",
    stopped: "paused",
  };

  let duration = "—";
  let startedTime = "—";

  if (job?.created_at) {
    try {
      const createdDate = new Date(job.created_at.endsWith('Z') ? job.created_at : job.created_at + "Z");
      startedTime = format(createdDate, "HH:mm:ss");

      if (job.completed_at) {
        const completedDate = new Date(job.completed_at.endsWith('Z') ? job.completed_at : job.completed_at + "Z");
        duration = `${differenceInSeconds(completedDate, createdDate)}s`;
      } else if (job.status === "running") {
        duration = "Active";
      }
    } catch (e) {
      console.error("Duration calc error", e);
    }
  }

  const realLogs = (events || []).map(evt => {
    let time = "—";
    try {
      time = format(new Date(evt.created_at.endsWith('Z') ? evt.created_at : evt.created_at + "Z"), "HH:mm:ss");
    } catch {
      // Ignore malformed timestamps
    }
    return {
      time,
      level: evt.type as "info" | "success" | "warning" | "error",
      message: evt.message
    }
  });

  const filteredLogs = logFilter === "all" ? realLogs : realLogs.filter((l) => l.level === logFilter);

  // Field filtering logic
  const jobFields = job.config?.fields || [];
  const normalizedFields = (jobFields as string[]).map(f => f.toLowerCase());
  const showAll = normalizedFields.length === 0;

  const isFieldVisible = (fieldKey: string) => {
    if (showAll) return true;
    const lowerKey = fieldKey.toLowerCase();

    // Define mappings from internal keys to frontend labels
    const mappings: Record<string, string[]> = {
      name: ['name', 'title'],
      address: ['address'],
      category: ['category'],
      phone: ['phone'],
      website: ['website'],
      rating: ['rating'],
      reviews_count: ['reviews', 'reviews_count'],
      opening_hours: ['hours', 'opening_hours'],
      social_media: ['socials', 'social_media', 'social', 'social media'],
      photos: ['photos'],
      coordinates: ['coordinates', 'coords']
    };

    const aliases = mappings[lowerKey] || [lowerKey];
    return aliases.some(alias => normalizedFields.includes(alias));
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/dashboard/jobs"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold tracking-tight">{job.query} full scan</h1>
            <StatusBadge status={statusMap[job.status]} />
          </div>
          <p className="text-sm text-muted-foreground font-mono mt-0.5">{job.id}</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={job.status !== "running"}
            onClick={() => activeWorkspace && api.pauseJob(id!, activeWorkspace.id).then(() => window.location.reload())}
          >
            <Pause className="h-3.5 w-3.5" /> Pause
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={job.status !== "paused"}
            onClick={() => activeWorkspace && api.resumeJob(id!, activeWorkspace.id).then(() => window.location.reload())}
          >
            <Play className="h-3.5 w-3.5" /> Continue
          </Button>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5 text-destructive hover:text-destructive"
                disabled={job.status !== "running" && job.status !== "paused"}
              >
                <StopCircle className="h-3.5 w-3.5" /> Stop
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently terminate the scraping task and close the browser instance.
                  Any progress not already saved will be lost.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  onClick={() => activeWorkspace && api.stopJob(id!, activeWorkspace.id).then(() => window.location.reload())}
                >
                  Stop Task
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <TransferToPlaygroundDialog jobId={id!} />

          <Button 
            variant="outline" 
            size="sm" 
            className="gap-1.5 border-green-500/20 text-green-500 hover:bg-green-500/10"
            onClick={() => {
              if (results.length === 0) {
                toast.error("No results to outreach");
                return;
              }
              const contacts = results.map(r => ({
                name: r.data.name || r.data.title || "Unknown",
                phone: r.data.phone || ""
              }));
              navigate("/dashboard/whatsapp", { state: { prefilledContacts: contacts } });
            }}
          >
            <Phone className="h-3.5 w-3.5" /> WhatsApp
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="sm" className="gap-1.5">
                <Download className="h-3.5 w-3.5" /> Export Results
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40">
              <DropdownMenuItem asChild>
                <a href={api.exportJobResultsUrl(id!, "csv")} download className="cursor-pointer flex items-center">
                  <Database className="h-4 w-4 mr-2" /> Export CSV
                </a>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <a href={api.exportJobResultsUrl(id!, "json")} download className="cursor-pointer flex items-center">
                  <Database className="h-4 w-4 mr-2" /> Export JSON
                </a>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2"><Clock className="h-3.5 w-3.5" /> Duration</div>
          <p className="text-lg font-bold">{duration}</p>
          <p className="text-xs text-muted-foreground">Started {startedTime}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2"><DollarSign className="h-3.5 w-3.5" /> Cost</div>
          <p className="text-lg font-bold">Calculated</p>
          <p className="text-xs text-muted-foreground">Based on usage</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2"><Database className="h-3.5 w-3.5" /> Results</div>
          <p className="text-lg font-bold">{resultCount.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">Limit: {job.max_shops}</p>
        </div>
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <div className="flex items-center gap-2 text-muted-foreground text-xs mb-2"><AlertTriangle className="h-3.5 w-3.5" /> Status</div>
          <p className="text-lg font-bold capitalize">{job.status}</p>
          <p className="text-xs text-muted-foreground">Updated just now</p>
        </div>
      </div>

      {/* Progress */}
      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-medium">Progress</h3>
          <span className={`text-sm font-mono ${job.status === "completed" ? "text-success font-bold" : "text-muted-foreground"}`}>
            {job.status === "completed" ? "Extraction Done!" : "In Progress"}
          </span>
        </div>
        <Progress value={progressValue} className="h-2.5" />
        <div className="flex justify-between mt-2 text-xs text-muted-foreground">
          <span>{job.status === "completed" ? `Extraction done: ${resultCount.toLocaleString()} items` : `${resultCount.toLocaleString()} places extracted`}</span>
          <span>{Math.round(progressValue)}% complete</span>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="console" className="space-y-4">
        <TabsList>
          <TabsTrigger value="console">Live Console</TabsTrigger>
          <TabsTrigger value="results">Results ({resultCount})</TabsTrigger>
          <TabsTrigger value="completeness">Completeness</TabsTrigger>
          <TabsTrigger value="errors">Errors</TabsTrigger>
          <TabsTrigger value="params">Parameters</TabsTrigger>
        </TabsList>

        <TabsContent value="console">
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-2.5 border-b bg-muted/30">
              <span className="text-xs font-medium text-muted-foreground">Filter:</span>
              {["all", "info", "success", "warning", "error"].map((f) => (
                <button
                  key={f}
                  onClick={() => setLogFilter(f)}
                  className={`text-xs px-2 py-1 rounded-md transition-colors ${logFilter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
                    }`}
                >
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </button>
              ))}
            </div>
            <div ref={consoleRef} className="h-[360px] overflow-y-auto p-4 font-mono text-xs space-y-1 bg-foreground/[0.02]">
              {filteredLogs.map((log, i) => {
                const Icon = logIcons[log.level] || Info;
                return (
                  <div key={i} className={`flex items-start gap-2 py-1 ${logColors[log.level]}`}>
                    <span className="text-muted-foreground shrink-0 w-16">{log.time}</span>
                    <Icon className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{log.message}</span>
                  </div>
                );
              })}
              {job.status === "running" && (
                <div className="flex items-center gap-2 py-1 text-muted-foreground">
                  <span className="w-16">{format(new Date(), "HH:mm:ss")}</span>
                  <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
                  <span>Waiting for next batch...</span>
                </div>
              )}
              {job.status === "paused" && (
                <div className="flex items-center gap-2 py-1 text-warning">
                  <span className="w-16">{format(new Date(), "HH:mm:ss")}</span>
                  <Pause className="h-3.5 w-3.5" />
                  <span>Job Paused — Processing will resume once continued</span>
                </div>
              )}
              {job.status === "stopped" && (
                <div className="flex items-center gap-2 py-1 text-destructive">
                  <span className="w-16">{format(new Date(), "HH:mm:ss")}</span>
                  <StopCircle className="h-3.5 w-3.5" />
                  <span>Job Stopped — Browser closed and task terminated</span>
                </div>
              )}
              {job.status === "completed" && (
                <div className="flex items-center gap-2 py-1 text-success font-medium">
                  <span className="w-16">{format(new Date(), "HH:mm:ss")}</span>
                  <CheckCircle className="h-3.5 w-3.5" />
                  <span>Extraction Done! Successfully extracted {resultCount.toLocaleString()} items.</span>
                </div>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="results">
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead className="bg-muted/50 border-b">
                  <tr>
                    {isFieldVisible("name") && <th className="px-4 py-3 font-medium text-muted-foreground">Name</th>}
                    {isFieldVisible("category") && <th className="px-4 py-3 font-medium text-muted-foreground">Category</th>}
                    {isFieldVisible("address") && <th className="px-4 py-3 font-medium text-muted-foreground">Address</th>}
                    {isFieldVisible("rating") && <th className="px-4 py-3 font-medium text-muted-foreground">Rating</th>}
                    {isFieldVisible("phone") && <th className="px-4 py-3 font-medium text-muted-foreground">Phone</th>}
                    {isFieldVisible("website") && <th className="px-4 py-3 font-medium text-muted-foreground">Website</th>}
                    {isFieldVisible("opening_hours") && <th className="px-4 py-3 font-medium text-muted-foreground">Hours</th>}
                    {isFieldVisible("social_media") && <th className="px-4 py-3 font-medium text-muted-foreground text-center">Socials</th>}
                    {isFieldVisible("reviews_count") && <th className="px-4 py-3 font-medium text-muted-foreground">Reviews</th>}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {isLoadingResults && (!results || results.length === 0) ? (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center">
                        <div className="flex flex-col items-center gap-2">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                          <p className="text-sm text-muted-foreground font-medium">Loading results...</p>
                        </div>
                      </td>
                    </tr>
                  ) : results && results.length > 0 ? (
                    results.map((res, i: number) => (
                      <tr key={res.id || i} className="hover:bg-muted/30 transition-colors text-xs">
                        {isFieldVisible("name") && (
                          <td className="px-4 py-3 font-medium whitespace-nowrap">{(res.data?.name || res.data?.title) || "—"}</td>
                        )}
                        {isFieldVisible("category") && (
                          <td className="px-4 py-3 text-muted-foreground">{res.data?.category || "—"}</td>
                        )}
                        {isFieldVisible("address") && (
                          <td className="px-4 py-3 text-muted-foreground truncate max-w-[200px]">{res.data?.address || "—"}</td>
                        )}
                        {isFieldVisible("rating") && (
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{res.data?.rating ? `${res.data.rating} ★` : "—"}</td>
                        )}
                        {isFieldVisible("phone") && (
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{res.data?.phone || "—"}</td>
                        )}
                        {isFieldVisible("website") && (
                          <td className="px-4 py-3 text-muted-foreground">
                            {res.data?.website ? (
                              <a href={res.data.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate inline-block max-w-[100px]">
                                {res.data.website.replace('https://', '').replace('http://', '').split('/')[0]}
                              </a>
                            ) : "—"}
                          </td>
                        )}
                        {isFieldVisible("opening_hours") && (
                          <td className="px-4 py-3 text-muted-foreground truncate max-w-[120px]">{res.data?.opening_hours || "—"}</td>
                        )}
                        {isFieldVisible("social_media") && (
                          <td className="px-4 py-3 text-muted-foreground">
                            <div className="flex items-center justify-center gap-2">
                              <SocialIcons links={res.data?.social_media} />
                            </div>
                          </td>
                        )}
                        {isFieldVisible("reviews_count") && (
                          <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{res.data?.reviews_count || "—"}</td>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={9} className="px-4 py-12 text-center text-muted-foreground italic">
                        <Database className="h-8 w-8 mx-auto mb-2 opacity-20" />
                        <p>No results available yet. Results appear here as they are extracted.</p>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalResults > pageSize && (
              <div className="flex items-center justify-between px-4 py-3 bg-muted/20 border-t">
                <div className="text-xs text-muted-foreground font-medium">
                  Showing <span className="text-foreground">{page * pageSize + 1}</span> to <span className="text-foreground">{Math.min((page + 1) * pageSize, totalResults)}</span> of <span className="text-foreground">{totalResults}</span> records
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs px-3"
                    onClick={() => setPage(p => Math.max(0, p - 1))}
                    disabled={page === 0}
                  >
                    Previous
                  </Button>
                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, Math.ceil(totalResults / pageSize)) }).map((_, i) => (
                      <Button
                        key={i}
                        variant={page === i ? "default" : "outline"}
                        size="icon"
                        className="h-8 w-8 text-xs"
                        onClick={() => setPage(i)}
                      >
                        {i + 1}
                      </Button>
                    ))}
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-8 text-xs px-3"
                    onClick={() => setPage(p => p + 1)}
                    disabled={(page + 1) * pageSize >= totalResults}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="completeness">
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b bg-muted/30">
              <h3 className="text-sm font-medium">Field Completeness Report</h3>
              <p className="text-xs text-muted-foreground mt-0.5">Coverage based on {resultCount} extracted records</p>
            </div>
            <div className="divide-y">
              {completenessFields.map((f) => (
                <div key={f.field} className="flex items-center px-4 py-3">
                  <span className="text-sm font-medium w-32">{f.field}</span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full w-24 text-center ${f.status === "available" ? "bg-success/10 text-success" : "bg-warning/10 text-warning"
                    }`}>
                    {f.status === "available" ? "Available" : "Best-effort"}
                  </span>
                  <div className="flex-1 mx-4">
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={`h-full rounded-full ${f.status === "available" ? "bg-success" : "bg-warning"}`}
                        style={{ width: `${f.coverage}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-mono w-16 text-right">{f.coverage}%</span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="errors">
          <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
            <div className="px-4 py-3 border-b bg-muted/30">
              <h3 className="text-sm font-medium">Error Breakdown</h3>
            </div>
            <div className="divide-y">
              {errorBreakdown.map((e) => (
                <div key={e.type} className="flex items-center px-4 py-3">
                  <span className="text-sm font-medium flex-1">{e.type}</span>
                  <span className="text-sm font-mono mr-4">{e.count}</span>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${e.pct === 0 ? "bg-success/10 text-success" : e.pct < 2 ? "bg-warning/10 text-warning" : "bg-destructive/10 text-destructive"
                    }`}>
                    {e.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="params">
          <div className="rounded-xl border bg-card shadow-sm p-5 space-y-4">
            <h3 className="text-sm font-medium">Input Parameters</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground text-xs mb-1">Keywords</p>
                <p className="font-medium">{job.query}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1">Location</p>
                <p className="font-medium">{job.location}</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1">Limit</p>
                <p className="font-medium">{job.max_shops} places max</p>
              </div>
              <div>
                <p className="text-muted-foreground text-xs mb-1">Created At</p>
                <p className="font-medium">
                  {job.created_at ? (
                    (() => {
                      try {
                        return format(new Date(job.created_at.endsWith('Z') ? job.created_at : job.created_at + "Z"), "PPpp");
                      } catch (e) {
                        return job.created_at;
                      }
                    })()
                  ) : "—"}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-muted-foreground text-xs mb-2">Selected Fields</p>
                <div className="flex flex-wrap gap-2">
                  {job.config?.fields && job.config.fields.length > 0 ? (
                    job.config.fields.map((field: string) => (
                      <span key={field} className="px-2 py-1 bg-secondary text-secondary-foreground rounded text-xs font-medium capitalize">
                        {field}
                      </span>
                    ))
                  ) : (
                    <span className="text-muted-foreground italic">No specific fields selected (default scan)</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
