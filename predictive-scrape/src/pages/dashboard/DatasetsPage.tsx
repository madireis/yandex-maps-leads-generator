import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { api, Job, JobResult, JobResultsResponse } from "@/lib/api-client";
import { format } from "date-fns";
import { Loader2, Search, Eye, Download, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { SocialIcons } from "@/components/dashboard/SocialIcons";

interface PreviewResultRow {
  title?: string;
  name?: string;
  address?: string;
  phone?: string;
  website?: string;
  social_media?: string | Record<string, string>;
  rating?: string | number;
  reviews_count?: number;
}

export default function DatasetsPage() {
  const { activeWorkspace } = useWorkspaces();
  const [search, setSearch] = useState("");
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const { data: jobs, isLoading: isLoadingJobs } = useQuery({
    queryKey: ["datasets-jobs", activeWorkspace?.id],
    queryFn: () => activeWorkspace ? api.getJobs(activeWorkspace.id) : Promise.resolve([]),
    enabled: !!activeWorkspace,
  });

  const { data: resultsData, isLoading: isLoadingResults } = useQuery<JobResultsResponse>({
    queryKey: ["job-results", selectedJobId, activeWorkspace?.id],
    queryFn: () => (selectedJobId && activeWorkspace) ? api.getJobResults(selectedJobId, activeWorkspace.id) : Promise.resolve({ total: 0, results: [] } as JobResultsResponse),
    enabled: !!selectedJobId && !!activeWorkspace,
  });

  if (isLoadingJobs) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const filteredJobs = (jobs || []).filter(j =>
    j.status === "completed" &&
    (j.query.toLowerCase().includes(search.toLowerCase()) || j.id.includes(search))
  );

  const previewResults: PreviewResultRow[] = (resultsData?.results || []).slice(0, 5).map((r) => r.data as PreviewResultRow);

  if (!activeWorkspace) {
    return (
      <div className="p-6 text-center text-muted-foreground">
        No workspace selected. Please select one to view datasets.
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{activeWorkspace.name} Extraction Results</h1>
        <p className="text-sm text-muted-foreground mt-1">Browse and preview raw data from your completed jobs</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search datasets..."
          className="pl-9"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="rounded-xl border bg-card shadow-sm overflow-hidden animate-in fade-in duration-500">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/30">
              <th className="text-left font-medium text-muted-foreground px-4 py-3">Dataset</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3">Records</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3">Size</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3">Created</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3">Job</th>
              <th className="text-right font-medium text-muted-foreground px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {filteredJobs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No completed datasets found.
                </td>
              </tr>
            ) : (
              filteredJobs.map((job) => (
                <tr key={job.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors group">
                  <td className="px-4 py-3">
                    <p className="font-medium group-hover:text-primary transition-colors">{job.query} in {job.location}</p>
                    <p className="text-xs text-muted-foreground font-mono">{job.id}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs">{job.results_count?.toLocaleString() || "0"}</td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    {job.results_count ? `${(job.results_count * 0.8).toFixed(1)} KB` : "—"}
                  </td>
                  <td className="px-4 py-3 text-right text-xs text-muted-foreground">
                    {format(new Date(job.created_at + (job.created_at.endsWith('Z') ? '' : 'Z')), "MMM dd, yyyy")}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link to={`/dashboard/jobs/${job.id}`} className="text-xs text-muted-foreground hover:text-primary font-mono transition-colors">
                      View Job
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 rounded-lg"
                        onClick={() => setSelectedJobId(job.id)}
                        title="Preview data"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="h-8 w-8 rounded-lg"
                        onClick={() => window.open(api.exportJobResultsUrl(job.id, 'csv'), '_blank')}
                        title="Download CSV"
                      >
                        <Download className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Preview */}
      {selectedJobId && (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
          <div className="px-4 py-3 border-b bg-muted/30 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-medium">Preview — Job {selectedJobId}</h3>
              <p className="text-xs text-muted-foreground">
                {isLoadingResults ? "Loading..." : `Showing ${previewResults.length} records`}
              </p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setSelectedJobId(null)}>Close</Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  {(() => {
                    const selectedJob = jobs?.find(j => j.id === selectedJobId);
                    const jobFields = selectedJob?.config?.fields || [];
                    const normalizedFields = jobFields.map(f => f.toLowerCase());
                    const showAll = normalizedFields.length === 0;

                    return (
                      <>
                        {(showAll || normalizedFields.includes("name")) && <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">Name</th>}
                        {(showAll || normalizedFields.includes("address")) && <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">Address</th>}
                        {(showAll || normalizedFields.includes("phone")) && <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">Phone</th>}
                        {(showAll || normalizedFields.includes("rating")) && <th className="text-right font-medium text-muted-foreground px-4 py-2.5 text-xs">Rating</th>}
                        {(showAll || normalizedFields.includes("reviews_count") || normalizedFields.includes("reviews")) && <th className="text-right font-medium text-muted-foreground px-4 py-2.5 text-xs">Reviews</th>}
                        {(showAll || normalizedFields.includes("website")) && <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">Website</th>}
                        {(showAll || normalizedFields.includes("social_media") || normalizedFields.includes("socials")) && <th className="text-left font-medium text-muted-foreground px-4 py-2.5 text-xs">Social</th>}
                      </>
                    );
                  })()}
                </tr>
              </thead>
              <tbody>
                {isLoadingResults ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary" />
                    </td>
                  </tr>
                ) : previewResults.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                      No data found for this job.
                    </td>
                  </tr>
                ) : (
                  (() => {
                    const selectedJob = jobs?.find(j => j.id === selectedJobId);
                    const jobFields = selectedJob?.config?.fields || [];
                    const normalizedFields = jobFields.map(f => f.toLowerCase());
                    const showAll = normalizedFields.length === 0;

                    return previewResults.map((row, i) => (
                      <tr key={i} className="border-b last:border-0 hover:bg-muted/10 transition-colors">
                        {(showAll || normalizedFields.includes("name") || normalizedFields.includes("title")) && (
                          <td className="px-4 py-2.5 font-medium">{row.title || row.name || "—"}</td>
                        )}
                        {(showAll || normalizedFields.includes("address")) && (
                          <td className="px-4 py-2.5 text-muted-foreground">{row.address || "—"}</td>
                        )}
                        {(showAll || normalizedFields.includes("phone")) && (
                          <td className="px-4 py-2.5 font-mono text-xs">{row.phone || "—"}</td>
                        )}
                        {(showAll || normalizedFields.includes("rating")) && (
                          <td className="px-4 py-2.5 text-right">{row.rating || "—"}</td>
                        )}
                        {(showAll || normalizedFields.includes("reviews") || normalizedFields.includes("reviews_count")) && (
                          <td className="px-4 py-2.5 text-right font-mono text-xs">{row.reviews_count || "0"}</td>
                        )}
                        {(showAll || normalizedFields.includes("website")) && (
                          <td className="px-4 py-2.5 truncate max-w-[150px]">
                            {row.website ? (
                              <a href={row.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                                {row.website.replace('https://', '').replace('http://', '').split('/')[0]}
                              </a>
                            ) : "—"}
                          </td>
                        )}
                        {(showAll || normalizedFields.includes("socials") || normalizedFields.includes("social_media") || normalizedFields.includes("social") || normalizedFields.includes("social media")) && (
                          <td className="px-4 py-2.5">
                            <SocialIcons links={row.social_media} />
                          </td>
                        )}
                      </tr>
                    ));
                  })()
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
