import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { 
  FlaskConical, 
  Search, 
  Filter, 
  Trash2, 
  Download, 
  CheckCircle2, 
  XCircle,
  AlertCircle,
  Loader2,
  RefreshCcw,
  Plus,
  Edit2,
  Phone,
  UserPlus,
  Database,
  Users,
  Undo,
  Globe,
  Info,
  ChevronLeft,
  ChevronRight,
  Bot,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  Linkedin,
  MessageSquare,
  Music
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { 
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/dashboard/DeleteConfirmDialog";

function MiniJobMonitor({ jobId, onComplete }: { jobId: string, onComplete: () => void }) {
  const { activeWorkspace } = useWorkspaces();
  const queryClient = useQueryClient();
  
  const { data: job } = useQuery({
    queryKey: ["job", jobId],
    queryFn: () => api.getJob(jobId, activeWorkspace?.id || "personal"),
    refetchInterval: (query) => {
      const status = query?.state?.data?.status;
      return (status === "running" || status === "pending") ? 2000 : false;
    },
    enabled: !!jobId
  });

  const { data: events } = useQuery({
    queryKey: ["job-events", jobId],
    queryFn: () => api.getJobEvents(jobId, activeWorkspace?.id || "personal"),
    refetchInterval: () => (job?.status === "running" || job?.status === "pending") ? 3000 : false,
    enabled: !!jobId
  });

  useEffect(() => {
    if (job?.status === "completed") {
      queryClient.invalidateQueries({ queryKey: ["playground-records"] });
    }
  }, [job?.status, queryClient]);

  if (!job) return null;

  const lastEvent = events && events.length > 0 ? events[events.length - 1] : null;

  return (
    <motion.div 
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-primary/5 border border-primary/20 rounded-xl p-4 mb-4 flex flex-col gap-3 backdrop-blur-sm"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Loader2 className={`h-4 w-4 text-primary ${job.status === 'running' ? 'animate-spin' : ''}`} />
          <span className="font-medium text-sm">Website Discovery: {job.status}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono text-muted-foreground">{job.progress}%</span>
          {job.status !== 'running' && job.status !== 'pending' && (
            <Button variant="ghost" size="sm" className="h-6 w-6 p-0" onClick={onComplete}>
              <XCircle className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
      
      <Progress value={job.progress} className="h-1.5" />
      
      {lastEvent && (
        <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
          <Info className="h-3 w-3" />
          <span className="truncate">{lastEvent.message}</span>
        </div>
      )}
    </motion.div>
  );
}

function AutoPilotEditor({ datasetId }: { datasetId: string }) {
  const queryClient = useQueryClient();
  
  const { data: rule } = useQuery({
    queryKey: ["dataset-rule", datasetId],
    queryFn: () => api.getDatasetRule(datasetId),
    enabled: !!datasetId,
  });

  const mutation = useMutation({
    mutationFn: (data: any) => api.updateDatasetRule(datasetId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dataset-rule", datasetId] });
    },
  });

  const toggle = (field: string, value: boolean) => {
    mutation.mutate({ [field]: value });
  };

  if (!rule) return null;

  const isActive = rule.auto_enrich || rule.auto_ping || rule.auto_transfer_to_crm;

  return (
    <Card className={`border-primary/10 bg-card/30 backdrop-blur-md transition-all ${isActive ? 'border-green-500/30 shadow-[0_0_15px_rgba(34,197,94,0.08)]' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Bot className={`h-4 w-4 ${isActive ? 'text-green-500' : 'text-muted-foreground'}`} />
            <span className="text-sm font-semibold">Auto-Pilot</span>
            {isActive && (
              <Badge className="bg-green-500/10 text-green-500 border-green-500/20 text-[10px]">ACTIVE</Badge>
            )}
          </div>
          <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Triggers on new data</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="flex items-center justify-between gap-2 bg-muted/30 rounded-lg px-3 py-2">
            <Label htmlFor="auto-enrich" className="text-xs cursor-pointer">Find Websites</Label>
            <Checkbox id="auto-enrich" checked={!!rule.auto_enrich} onCheckedChange={(c) => toggle("auto_enrich", !!c)} />
          </div>
          <div className="flex items-center justify-between gap-2 bg-muted/30 rounded-lg px-3 py-2">
            <Label htmlFor="auto-ping" className="text-xs cursor-pointer">Ping Sites</Label>
            <Checkbox id="auto-ping" checked={!!rule.auto_ping} onCheckedChange={(c) => toggle("auto_ping", !!c)} />
          </div>
          <div className="flex items-center justify-between gap-2 bg-muted/30 rounded-lg px-3 py-2">
            <Label htmlFor="auto-no-phone" className="text-xs cursor-pointer">Remove No Phone</Label>
            <Checkbox id="auto-no-phone" checked={!!rule.exclude_no_phone} onCheckedChange={(c) => toggle("exclude_no_phone", !!c)} />
          </div>
          <div className="flex items-center justify-between gap-2 bg-muted/30 rounded-lg px-3 py-2">
            <Label htmlFor="auto-crm" className="text-xs cursor-pointer">Send to CRM</Label>
            <Checkbox id="auto-crm" checked={!!rule.auto_transfer_to_crm} onCheckedChange={(c) => toggle("auto_transfer_to_crm", !!c)} />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function PlaygroundPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [selectedDataset, setSelectedDataset] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [selectedRecords, setSelectedRecords] = useState<number[]>([]);
  
  // Filter states
  const [blacklist, setBlacklist] = useState<string[]>(["mcdonalds", "starbucks", "burger king", "kfc", "subway"]);
  const [newBlacklistItem, setNewBlacklistItem] = useState("");
  const [excludeNoPhone, setExcludeNoPhone] = useState(true);
  const [excludeWithWebsite, setExcludeWithWebsite] = useState(false);
  const [phonePatterns, setPhonePatterns] = useState<string[]>(["212"]);
  const [newPhonePattern, setNewPhonePattern] = useState("");
  const [minRating, setMinRating] = useState<string>("");
  const [removeDuplicates, setRemoveDuplicates] = useState(true);
  const [lastOperationId, setLastOperationId] = useState<string | null>(null);
  const [enrichmentJobId, setEnrichmentJobId] = useState<string | null>(null);

  // Pagination & Debounce
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(100);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [excludeStatuses, setExcludeStatuses] = useState<string[]>(["offline", "timeout"]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(0); // Reset to first page on search
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: datasets, isLoading: loadingDatasets } = useQuery({
    queryKey: ["playground-datasets"],
    queryFn: () => api.getPlaygroundDatasets(),
  });

  // Auto-select first dataset if none selected
  useEffect(() => {
    if (datasets && datasets.length > 0 && !selectedDataset) {
      setSelectedDataset(datasets[0].id);
    }
  }, [datasets, selectedDataset]);

  const { data: datasetData, isLoading: loadingRecords, refetch: refetchRecords } = useQuery({
    queryKey: ["playground-records", selectedDataset, page, pageSize, debouncedSearch],
    queryFn: () => api.getPlaygroundDataset(selectedDataset!, page * pageSize, pageSize, debouncedSearch),
    enabled: !!selectedDataset,
  });

  const filterMutation = useMutation({
    mutationFn: ({ datasetId, criteria }: { datasetId: string, criteria: any }) => 
      api.filterPlaygroundDataset(datasetId, criteria),
    onSuccess: (data) => {
      setLastOperationId(data.operation_id);
      toast.success(data.message, {
        action: {
          label: "Undo",
          onClick: () => undoMutation.mutate({ datasetId: selectedDataset!, operationId: data.operation_id })
        }
      });
      queryClient.invalidateQueries({ queryKey: ["playground-records", selectedDataset] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to apply filters");
    }
  });

  const undoMutation = useMutation({
    mutationFn: ({ datasetId, operationId }: { datasetId: string, operationId?: string }) => 
      api.undoPlaygroundDataset(datasetId, operationId),
    onSuccess: (data) => {
      toast.success(data.message);
      setLastOperationId(null);
      queryClient.invalidateQueries({ queryKey: ["playground-records", selectedDataset] });
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Undo failed");
    }
  });

  const enrichMutation = useMutation({
    mutationFn: ({ datasetId, recordIds }: { datasetId: string, recordIds?: number[] }) => 
      api.enrichPlaygroundWebsites(datasetId, recordIds),
    onSuccess: (data) => {
      toast.success(data.message || "Enrichment started");
      if (data.job_id) {
        setEnrichmentJobId(data.job_id);
      }
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to start enrichment task");
    }
  });

  const transferMutation = useMutation({
    mutationFn: (data: { record_ids?: string[], dataset_id?: string }) => 
      api.transferPlaygroundToCustomers(data),
    onSuccess: (data) => {
      toast.success(data.message);
      setSelectedRecords([]);
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
      queryClient.invalidateQueries({ queryKey: ["playground-records", selectedDataset] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Transfer failed");
    }
  });

  const createDatasetMutation = useMutation({
    mutationFn: (name: string) => api.createPlaygroundDataset(name),
    onSuccess: (data) => {
      toast.success("Dataset created successfully");
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
      setSelectedDataset(data.id);
    },
    onError: (error: any) => toast.error(error.message)
  });

  const renameDatasetMutation = useMutation({
    mutationFn: ({ id, name }: { id: string, name: string }) => api.renamePlaygroundDataset(id, name),
    onSuccess: () => {
      toast.success("Dataset renamed successfully");
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  const deleteDatasetMutation = useMutation({
    mutationFn: (id: string) => api.deletePlaygroundDataset(id),
    onSuccess: () => {
      toast.success("Dataset deleted successfully");
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
      setSelectedDataset(null);
    },
    onError: (error: any) => toast.error(error.message)
  });

  const saveAsDatasetMutation = useMutation({
    mutationFn: (data: { record_ids: number[], name: string }) => api.savePlaygroundAsDataset(data),
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
      setSelectedDataset(data.dataset_id);
      setSelectedRecords([]);
    },
    onError: (error: any) => toast.error(error.message)
  });

  const deleteRecordMutation = useMutation({
    mutationFn: (recordId: string) => api.deletePlaygroundRecord(recordId),
    onSuccess: (data) => {
      setLastOperationId(data.operation_id);
      toast.success("Record deleted", {
        action: {
          label: "Undo",
          onClick: () => undoMutation.mutate({ datasetId: selectedDataset!, operationId: data.operation_id })
        }
      });
      queryClient.invalidateQueries({ queryKey: ["playground-records", selectedDataset] });
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
    },
    onError: (error: any) => toast.error(error.message)
  });

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSaveAsOpen, setIsSaveAsOpen] = useState(false);
  const [isRenameOpen, setIsRenameOpen] = useState(false);
  const [newDatasetName, setNewDatasetName] = useState("");
  const [saveAsName, setSaveAsName] = useState("");
  const [renameValue, setRenameValue] = useState("");

  const handleCreateDataset = () => {
    if (newDatasetName.trim()) {
      createDatasetMutation.mutate(newDatasetName);
      setNewDatasetName("");
      setIsCreateOpen(false);
    }
  };

  const handleRenameDataset = () => {
    if (selectedDataset && renameValue.trim()) {
      renameDatasetMutation.mutate({ id: selectedDataset, name: renameValue });
      setIsRenameOpen(false);
    }
  };

  const records = datasetData?.records || [];
  const datasetInfo = datasetData?.dataset;
  const pagination = datasetData?.pagination;
  const totalRecords = pagination?.total || 0;
  const totalPages = Math.ceil(totalRecords / pageSize);

  const handleApplyFilters = () => {
    if (!selectedDataset) return;
    filterMutation.mutate({
      datasetId: selectedDataset,
      criteria: {
        blacklist,
        exclude_no_phone: excludeNoPhone,
        exclude_with_website: excludeWithWebsite,
        phone_exclude_patterns: phonePatterns,
        min_rating: minRating ? parseFloat(minRating) : null,
        remove_duplicates: removeDuplicates,
        exclude_closed: true, // Default to true if not specified
        exclude_statuses: excludeStatuses
      }
    });
  };

  const toggleSelectAll = () => {
    if (selectedRecords.length === filteredRecords.length) {
      setSelectedRecords([]);
    } else {
      setSelectedRecords(filteredRecords.map((r: any) => r.id as number));
    }
  };

  const toggleSelectRecord = (id: number) => {
    if (selectedRecords.includes(id)) {
      setSelectedRecords(selectedRecords.filter(r => r !== id));
    } else {
      setSelectedRecords([...selectedRecords, id]);
    }
  };

  const handleTransferToCRM = () => {
    if (selectedRecords.length > 0) {
      transferMutation.mutate({ record_ids: selectedRecords });
    } else if (selectedDataset) {
      transferMutation.mutate({ dataset_id: selectedDataset });
    }
  };

  const addBlacklistItem = () => {
    if (newBlacklistItem && !blacklist.includes(newBlacklistItem.toLowerCase())) {
      setBlacklist([...blacklist, newBlacklistItem.toLowerCase()]);
      setNewBlacklistItem("");
    }
  };

  const removeBlacklistItem = (item: string) => {
    setBlacklist(blacklist.filter(i => i !== item));
  };

  const addPhonePattern = () => {
    if (newPhonePattern && !phonePatterns.includes(newPhonePattern)) {
      setPhonePatterns([...phonePatterns, newPhonePattern]);
      setNewPhonePattern("");
    }
  };

  const removePhonePattern = (pattern: string) => {
    setPhonePatterns(phonePatterns.filter(p => p !== pattern));
  };

  const filteredRecords = records; // Now filtered on server-side

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-background/50 min-h-full backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <FlaskConical className="h-8 w-8 text-primary animate-pulse" />
            Data Playground
          </h1>
          <p className="text-muted-foreground mt-1">
            Edit, filter and prepare your extracted data for campaigns.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-card/50 backdrop-blur-md border border-primary/20 rounded-md p-1">
            <Select value={selectedDataset || ""} onValueChange={setSelectedDataset}>
              <SelectTrigger className="w-[240px] border-none bg-transparent focus:ring-0">
                <SelectValue placeholder="Select a dataset" />
              </SelectTrigger>
              <SelectContent className="bg-card/90 backdrop-blur-xl border-primary/20">
                {datasets?.length === 0 && (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    No datasets found. Create one to get started.
                  </div>
                )}
                {datasets?.map((ds: any) => (
                  <SelectItem key={ds.id} value={ds.id}>
                    <div className="flex items-center gap-2">
                      <Database className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>{ds.name}</span>
                      {ds.record_count != null && (
                        <Badge variant="outline" className="ml-auto text-[10px] px-1.5 py-0">{ds.record_count}</Badge>
                      )}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {selectedDataset && (
              <>
                <Dialog open={isRenameOpen} onOpenChange={(open) => {
                  setIsRenameOpen(open);
                  if (open) setRenameValue(datasetInfo?.name || "");
                }}>
                  <DialogTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary">
                      <Edit2 className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Rename Dataset</DialogTitle>
                      <DialogDescription>Enter a new name for your dataset.</DialogDescription>
                    </DialogHeader>
                    <Input 
                      value={renameValue} 
                      onChange={(e) => setRenameValue(e.target.value)}
                      placeholder="Dataset name"
                    />
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsRenameOpen(false)}>Cancel</Button>
                      <Button onClick={handleRenameDataset} disabled={renameDatasetMutation.isPending}>
                        {renameDatasetMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save"}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>

                <DeleteConfirmDialog
                  title="Delete Dataset"
                  description="Are you sure you want to delete this entire dataset and all its records? This action cannot be undone."
                  onConfirm={async () => {
                    await deleteDatasetMutation.mutateAsync(selectedDataset);
                  }}
                  trigger={
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  }
                  isLoading={deleteDatasetMutation.isPending}
                />
              </>
            )}
          </div>

          <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-primary/90 hover:bg-primary shadow-lg shadow-primary/20 transition-all active:scale-95">
                <Plus className="h-4 w-4" /> New Set
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create New Dataset</DialogTitle>
                <DialogDescription>Create a fresh container for your extracted data.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label>Dataset Name</Label>
                  <Input 
                    placeholder="e.g. Real Estate Leads - May" 
                    value={newDatasetName}
                    onChange={(e) => setNewDatasetName(e.target.value)}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button onClick={handleCreateDataset} disabled={createDatasetMutation.isPending}>
                  {createDatasetMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Dataset"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Button 
            variant="outline" 
            size="icon" 
            onClick={() => {
              queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
              if (selectedDataset) {
                queryClient.invalidateQueries({ queryKey: ["playground-records", selectedDataset] });
              }
            }}
            className="hover:rotate-180 transition-transform duration-500 border-primary/20"
          >
            <RefreshCcw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Auto-Pilot Rule Editor */}
      {selectedDataset && (
        <AutoPilotEditor datasetId={selectedDataset} />
      )}

      {/* Dataset Stats Bar */}
      {selectedDataset && (() => {
        const currentDs = datasets?.find((ds: any) => ds.id === selectedDataset);
        const ss = currentDs?.status_summary;
        return currentDs ? (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <Card className="bg-card/20 backdrop-blur-md border-primary/10 py-2">
              <CardHeader className="py-2 px-4">
                <CardDescription className="text-[10px] uppercase tracking-widest font-bold">Total Leads</CardDescription>
                <CardTitle className="text-xl">{currentDs.record_count || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="bg-card/20 backdrop-blur-md border-yellow-500/10 py-2">
              <CardHeader className="py-2 px-4">
                <CardDescription className="text-[10px] uppercase tracking-widest font-bold text-yellow-500/70">Not Reached</CardDescription>
                <CardTitle className="text-xl text-yellow-500">{ss?.not_reached || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="bg-card/20 backdrop-blur-md border-blue-500/10 py-2">
              <CardHeader className="py-2 px-4">
                <CardDescription className="text-[10px] uppercase tracking-widest font-bold text-blue-500/70">Reached</CardDescription>
                <CardTitle className="text-xl text-blue-500">{ss?.reached || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="bg-card/20 backdrop-blur-md border-green-500/10 py-2">
              <CardHeader className="py-2 px-4">
                <CardDescription className="text-[10px] uppercase tracking-widest font-bold text-green-500/70">Sold</CardDescription>
                <CardTitle className="text-xl text-green-500">{ss?.sold || 0}</CardTitle>
              </CardHeader>
            </Card>
            <Card className="bg-card/20 backdrop-blur-md border-muted/20 py-2">
              <CardHeader className="py-2 px-4">
                <CardDescription className="text-[10px] uppercase tracking-widest font-bold text-muted-foreground/70">Not in CRM</CardDescription>
                <CardTitle className="text-xl text-muted-foreground">{ss?.not_in_crm || 0}</CardTitle>
              </CardHeader>
            </Card>
          </div>
        ) : null;
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Filters Sidebar */}
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="lg:col-span-1 space-y-6"
        >
          <Card className="border-primary/10 bg-card/30 backdrop-blur-md sticky top-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <Filter className="h-4 w-4 text-primary" />
                Filters & Rules
              </CardTitle>
              <CardDescription>Define how to clean your data</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="no-phone" className="cursor-pointer">Exclude no phone</Label>
                  <Checkbox 
                    id="no-phone" 
                    checked={excludeNoPhone} 
                    onCheckedChange={(checked) => setExcludeNoPhone(!!checked)}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <Label htmlFor="with-website" className="cursor-pointer">Exclude if has website</Label>
                  <Checkbox 
                    id="with-website" 
                    checked={excludeWithWebsite} 
                    onCheckedChange={(checked) => setExcludeWithWebsite(!!checked)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="remove-duplicates" className="cursor-pointer">Remove Duplicates</Label>
                    <p className="text-[10px] text-muted-foreground">Keep one record per phone number</p>
                  </div>
                  <Checkbox 
                    id="remove-duplicates" 
                    checked={removeDuplicates} 
                    onCheckedChange={(checked) => setRemoveDuplicates(!!checked)}
                  />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label htmlFor="exclude-closed" className="cursor-pointer">Exclude Closed</Label>
                  <Checkbox 
                    id="exclude-closed" 
                    checked={true}
                    disabled
                  />
                </div>

                <div className="space-y-3 pt-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Website Status Cleanup</Label>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="exclude-offline" className="text-sm cursor-pointer">Exclude Offline Sites</Label>
                      <Checkbox 
                        id="exclude-offline" 
                        checked={excludeStatuses.includes("offline")}
                        onCheckedChange={(checked) => {
                          if (checked) setExcludeStatuses([...excludeStatuses, "offline"]);
                          else setExcludeStatuses(excludeStatuses.filter(s => s !== "offline"));
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="exclude-timeout" className="text-sm cursor-pointer">Exclude Timeouts</Label>
                      <Checkbox 
                        id="exclude-timeout" 
                        checked={excludeStatuses.includes("timeout")}
                        onCheckedChange={(checked) => {
                          if (checked) setExcludeStatuses([...excludeStatuses, "timeout"]);
                          else setExcludeStatuses(excludeStatuses.filter(s => s !== "timeout"));
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="exclude-invalid" className="text-sm cursor-pointer">Exclude Invalid URLs</Label>
                      <Checkbox 
                        id="exclude-invalid" 
                        checked={excludeStatuses.includes("invalid")}
                        onCheckedChange={(checked) => {
                          if (checked) setExcludeStatuses([...excludeStatuses, "invalid"]);
                          else setExcludeStatuses(excludeStatuses.filter(s => s !== "invalid"));
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Brand Blacklist</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="Add brand..." 
                      value={newBlacklistItem}
                      onChange={(e) => setNewBlacklistItem(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addBlacklistItem()}
                      className="bg-background/50"
                    />
                    <Button size="icon" variant="ghost" onClick={addBlacklistItem}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {blacklist.map(item => (
                      <Badge key={item} variant="secondary" className="pl-2 gap-1 pr-1 hover:bg-destructive/10 transition-colors">
                        {item}
                        <Trash2 className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => removeBlacklistItem(item)} />
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Phone Area/Exclude</Label>
                  <div className="flex gap-2">
                    <Input 
                      placeholder="e.g. 212" 
                      value={newPhonePattern}
                      onChange={(e) => setNewPhonePattern(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && addPhonePattern()}
                      className="bg-background/50"
                    />
                    <Button size="icon" variant="ghost" onClick={addPhonePattern}>
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {phonePatterns.map(pattern => (
                      <Badge key={pattern} variant="outline" className="pl-2 gap-1 pr-1 border-primary/20">
                        {pattern}
                        <Trash2 className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => removePhonePattern(pattern)} />
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Min Rating</Label>
                  <Input 
                    type="number" 
                    step="0.1" 
                    placeholder="e.g. 4.0" 
                    value={minRating}
                    onChange={(e) => setMinRating(e.target.value)}
                    className="bg-background/50"
                  />
                </div>
              </div>

              <Button 
                className="w-full shadow-lg shadow-primary/20 group" 
                onClick={handleApplyFilters}
                disabled={!selectedDataset || filterMutation.isPending}
              >
                {filterMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="mr-2 h-4 w-4 group-hover:scale-110 transition-transform" />
                )}
                Apply Cleaning Rules
              </Button>
            </CardContent>
          </Card>
        </motion.div>

        {/* Data View */}
        <div className="lg:col-span-3 space-y-4">
          {enrichmentJobId && (
            <MiniJobMonitor 
              jobId={enrichmentJobId} 
              onComplete={() => setEnrichmentJobId(null)} 
            />
          )}
          <div className="flex items-center gap-4 bg-card/20 p-2 rounded-xl border border-primary/5 backdrop-blur-md">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input 
                placeholder="Search by name or phone..." 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 bg-transparent border-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
            </div>
            <div className="flex items-center gap-2 pr-2">
              <Badge variant="outline" className="bg-primary/5 text-primary border-primary/20 px-3 py-1">
                {filteredRecords.length} Results
              </Badge>
              {selectedRecords.length > 0 && (
                <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border-blue-500/20 px-3 py-1">
                  {selectedRecords.length} Selected
                </Badge>
              )}
              <Dialog open={isSaveAsOpen} onOpenChange={setIsSaveAsOpen}>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm"
                    className="gap-2 border-primary/20 hover:bg-primary/10"
                    disabled={filteredRecords.length === 0}
                  >
                    <Database className="h-4 w-4" /> Save as Dataset
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Save as New Dataset</DialogTitle>
                    <DialogDescription>
                      {selectedRecords.length > 0 
                        ? `Save ${selectedRecords.length} selected records as a new reusable dataset.`
                        : `Save all ${filteredRecords.length} filtered records as a new reusable dataset.`
                      }
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 py-4">
                    <div className="space-y-2">
                      <Label>Dataset Name</Label>
                      <Input 
                        placeholder="e.g. Clothing Stores - Moscow" 
                        value={saveAsName}
                        onChange={(e) => setSaveAsName(e.target.value)}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsSaveAsOpen(false)}>Cancel</Button>
                    <Button 
                      onClick={() => {
                        if (saveAsName.trim()) {
                          const ids = selectedRecords.length > 0 
                            ? selectedRecords 
                            : filteredRecords.map((r: any) => r.id);
                          saveAsDatasetMutation.mutate({ record_ids: ids, name: saveAsName });
                          setIsSaveAsOpen(false);
                          setSaveAsName("");
                        }
                      }}
                      disabled={saveAsDatasetMutation.isPending}
                    >
                      {saveAsDatasetMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Database className="h-4 w-4 mr-2" />}
                      Save Dataset
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              {lastOperationId && (
                <Button 
                  variant="ghost" 
                  size="sm" 
                  className="gap-2 text-muted-foreground hover:text-primary"
                  onClick={() => undoMutation.mutate({ datasetId: selectedDataset!, operationId: lastOperationId })}
                  disabled={undoMutation.isPending}
                >
                  {undoMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Undo className="h-4 w-4" />}
                  Undo
                </Button>
              )}

              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-2 text-muted-foreground hover:text-blue-500"
                onClick={() => selectedDataset && enrichMutation.mutate({ 
                  datasetId: selectedDataset, 
                  recordIds: selectedRecords.length > 0 ? selectedRecords : undefined 
                })}
                disabled={!selectedDataset || enrichMutation.isPending}
                title={selectedRecords.length > 0 ? "Find websites for selected only" : "Find websites for all records"}
              >
                {enrichMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Globe className="h-4 w-4" />}
                {selectedRecords.length > 0 ? `Find Websites (${selectedRecords.length})` : "Find Websites"}
              </Button>

              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-2 text-primary hover:bg-primary/10"
                onClick={handleTransferToCRM}
                disabled={!selectedDataset || transferMutation.isPending}
              >
                {transferMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                Transfer to CRM
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="gap-2 text-green-500 hover:bg-green-500/10"
                onClick={() => {
                  const items = selectedRecords.length > 0 
                    ? filteredRecords.filter((r: any) => selectedRecords.includes(r.id))
                    : filteredRecords;
                  
                  if (items.length === 0) {
                    toast.error("No data to outreach");
                    return;
                  }
                  
                  const contacts = items.map((r: any) => ({
                    name: r.data.name || r.data.title || "Unknown",
                    phone: r.data.phone || ""
                  }));
                  
                  navigate("/dashboard/whatsapp", { state: { prefilledContacts: contacts } });
                }}
                disabled={!selectedDataset}
              >
                <Phone className="h-4 w-4" /> WhatsApp
              </Button>
              <Button variant="ghost" size="icon" className="hover:text-primary" onClick={() => {
                const data = filteredRecords.map((r: any) => `${r.data.name || r.data.title || ''},${r.data.phone || ''},${r.data.rating || ''}`).join('\n');
                const blob = new Blob([`Name,Phone,Rating\n${data}`], { type: 'text/csv' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `dataset_${selectedDataset}_${new Date().toISOString()}.csv`;
                a.click();
              }}>
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-primary/10 bg-card/30 backdrop-blur-lg overflow-hidden min-h-[500px]">
            {!selectedDataset ? (
              <div className="flex flex-col items-center justify-center h-[500px] text-center p-6">
                <div className="h-16 w-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                  <FlaskConical className="h-8 w-8 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">No Dataset Selected</h3>
                <p className="text-muted-foreground max-w-xs mt-2">
                  Select a dataset from the dropdown above to start cleaning and filtering your data.
                </p>
              </div>
            ) : loadingRecords ? (
              <div className="flex flex-col items-center justify-center h-[500px]">
                <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
                <p className="text-muted-foreground animate-pulse">Loading records...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left border-collapse">
                  <thead>
                    <tr className="border-b border-primary/10 bg-primary/5">
                      <th className="px-4 py-3 w-[50px]">
                        <Checkbox 
                          checked={selectedRecords.length === filteredRecords.length && filteredRecords.length > 0}
                          onCheckedChange={toggleSelectAll}
                        />
                      </th>
                      <th className="px-4 py-3 font-medium">Business Name</th>
                      <th className="px-4 py-3 font-medium">Phone Number</th>
                      <th className="px-4 py-3 font-medium">Rating</th>
                      <th className="px-4 py-3 font-medium">Website</th>
                      <th className="px-4 py-3 font-medium">Socials</th>
                      <th className="px-4 py-3 font-medium">Reviews</th>
                      <th className="px-4 py-3 font-medium">CRM Status</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRecords.map((record: any, idx: number) => (
                      <tr 
                        key={record.id || idx}
                        className={`border-b border-primary/5 hover:bg-primary/5 transition-colors group ${selectedRecords.includes(record.id) ? 'bg-primary/5' : ''}`}
                      >
                        <td className="px-4 py-3">
                          <Checkbox 
                            checked={selectedRecords.includes(record.id)}
                            onCheckedChange={() => toggleSelectRecord(record.id)}
                          />
                        </td>
                        <td className="px-4 py-3 font-medium">{record.data.name || record.data.title || "Unknown"}</td>
                        <td className="px-4 py-3 font-mono text-xs">{record.data.phone || <span className="text-muted-foreground italic">None</span>}</td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1">
                            <span className="text-yellow-500">★</span>
                            {record.data.rating || "N/A"}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {(() => {
                            const website = record.data.website;
                            const isPlaceholder = !website || /no data|not found|none|unknown|yandex|ya\.ru/i.test(website);
                            
                            if (!website || isPlaceholder) {
                              return <span className="text-muted-foreground italic">None</span>;
                            }

                            return (
                              <div className="flex items-center gap-2">
                                <div 
                                  className={`h-2 w-2 rounded-full flex-shrink-0 ${
                                    record.data.website_status === 'online' ? 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]' :
                                    record.data.website_status === 'offline' || record.data.website_status === 'timeout' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]' :
                                    'bg-muted'
                                  }`} 
                                  title={record.data.website_status ? `Status: ${record.data.website_status}` : "Status unknown"}
                                />
                                <a 
                                  href={website} 
                                  target="_blank" 
                                  rel="noopener noreferrer" 
                                  className="text-primary hover:underline truncate max-w-[130px] block font-medium"
                                  title={website}
                                >
                                  {website.replace(/^https?:\/\/(www\.)?/, '')}
                                </a>
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            {(() => {
                              const socials = record.data.social_media || {};
                              const platforms = Object.entries(socials).filter(([_, url]) => !!url);
                              
                              if (platforms.length === 0) {
                                return <span className="text-muted-foreground italic text-[10px]">None</span>;
                              }

                              return platforms.map(([platform, url]) => {
                                const Icon = {
                                  instagram: Instagram,
                                  facebook: Facebook,
                                  twitter: Twitter,
                                  youtube: Youtube,
                                  linkedin: Linkedin,
                                  telegram: MessageSquare,
                                  whatsapp: Phone,
                                  tiktok: Music,
                                  vk: Globe
                                }[platform] || Globe;

                                return (
                                  <a 
                                    key={platform}
                                    href={url as string}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1 rounded-md hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                                    title={platform.charAt(0).toUpperCase() + platform.slice(1)}
                                  >
                                    <Icon className="h-3.5 w-3.5" />
                                  </a>
                                );
                              });
                            })()}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{record.data.reviews || record.data.reviews_count || 0}</td>
                        <td className="px-4 py-3">
                          {record.crm_status ? (
                            <Badge className={
                              record.crm_status === 'sold' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                              record.crm_status === 'reached' ? 'bg-blue-500/10 text-blue-500 border-blue-500/20' :
                              'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                            }>
                              {record.crm_status.replace('_', ' ')}
                            </Badge>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">Not in CRM</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <DeleteConfirmDialog
                            title="Delete Record"
                            description="Delete this record from playground? You can undo this action from the toolbar."
                            onConfirm={() => {
                              deleteRecordMutation.mutate(record.id);
                            }}
                            trigger={
                              <Button 
                                variant="ghost" 
                                size="icon" 
                                className="h-8 w-8 text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Controls */}
            {selectedDataset && !loadingRecords && totalRecords > 0 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 border-t border-primary/10 bg-card/30">
                <div className="text-sm text-muted-foreground">
                  Showing <span className="font-medium">{Math.min(totalRecords, page * pageSize + 1)}</span> to{" "}
                  <span className="font-medium">{Math.min(totalRecords, (page + 1) * pageSize)}</span> of{" "}
                  <span className="font-medium">{totalRecords}</span> records
                </div>
                
                <div className="flex items-center gap-6">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground whitespace-nowrap">Rows per page:</span>
                    <Select value={pageSize.toString()} onValueChange={(val) => {
                      setPageSize(parseInt(val));
                      setPage(0);
                    }}>
                      <SelectTrigger className="h-8 w-[70px] bg-transparent border-primary/20">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="50">50</SelectItem>
                        <SelectItem value="100">100</SelectItem>
                        <SelectItem value="250">250</SelectItem>
                        <SelectItem value="500">500</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8 border-primary/20" 
                      disabled={page === 0}
                      onClick={() => setPage(p => p - 1)}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <div className="text-sm font-medium px-2">
                      Page {page + 1} of {totalPages || 1}
                    </div>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="h-8 w-8 border-primary/20" 
                      disabled={page >= totalPages - 1}
                      onClick={() => setPage(p => p + 1)}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {filteredRecords.length === 0 && !loadingRecords && (
              <div className="flex flex-col items-center justify-center h-[400px] text-center p-6">
                <AlertCircle className="h-10 w-10 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium">No results found</h3>
                <p className="text-muted-foreground mt-1">Try adjusting your filters or search query.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
