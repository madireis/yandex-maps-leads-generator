import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { Switch } from "@/components/ui/switch";
import { ArrowLeft, ArrowRight, Check, AlertTriangle, DollarSign, Database, Zap, Loader2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { api, Webhook } from "@/lib/api-client";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Globe, MessageSquareText } from "lucide-react";

const steps = ["Target", "Fields & Limits", "Schedule", "Preview"];

export default function CreateJobPage() {
  const { activeWorkspace } = useWorkspaces();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("");
  const [maxShops, setMaxShops] = useState(100);
  const [selectedFields, setSelectedFields] = useState(["Name", "Address", "Phone", "Website", "Rating", "Category", "Social Media"]);
  const [mode, setMode] = useState("Adaptive");
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [webhookEnabled, setWebhookEnabled] = useState(false);
  const [selectedWebhookIds, setSelectedWebhookIds] = useState<number[]>([]);
  const [autoExportEnabled, setAutoExportEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const STORAGE_KEY = "job_creation_draft";

  // Load draft on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const draft = JSON.parse(saved);
        if (draft.step !== undefined) setStep(draft.step);
        if (draft.name !== undefined) setName(draft.name);
        if (draft.query !== undefined) setQuery(draft.query);
        if (draft.location !== undefined) setLocation(draft.location);
        if (draft.maxShops !== undefined) setMaxShops(draft.maxShops);
        if (draft.selectedFields !== undefined) setSelectedFields(draft.selectedFields);
        if (draft.mode !== undefined) setMode(draft.mode);
        if (draft.scheduleEnabled !== undefined) setScheduleEnabled(draft.scheduleEnabled);
        if (draft.webhookEnabled !== undefined) setWebhookEnabled(draft.webhookEnabled);
        if (draft.selectedWebhookIds !== undefined) setSelectedWebhookIds(draft.selectedWebhookIds);
        if (draft.autoExportEnabled !== undefined) setAutoExportEnabled(draft.autoExportEnabled);
      } catch (e) {
        console.error("Failed to load draft:", e);
      }
    }
  }, []);

  // Save draft on changes
  useEffect(() => {
    const draft = {
      step, name, query, location, maxShops,
      selectedFields, mode, scheduleEnabled,
      webhookEnabled, selectedWebhookIds, autoExportEnabled
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
  }, [
    step, name, query, location, maxShops,
    selectedFields, mode, scheduleEnabled,
    webhookEnabled, selectedWebhookIds, autoExportEnabled
  ]);

  const navigate = useNavigate();
  const { data: webhooks } = useQuery({
    queryKey: ["webhooks"],
    queryFn: () => api.getWebhooks(),
  });

  const { toast } = useToast();
  const activeWebhooks = webhooks?.filter(wh => wh.is_active) || [];

  const handleStartJob = async () => {
    if (!activeWorkspace) {
      toast({
        variant: "destructive",
        title: "No workspace selected",
        description: "Please select a workspace before starting a job.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const config = {
        name,
        fields: selectedFields,
        mode,
        schedule: scheduleEnabled,
        webhook: webhookEnabled,
        auto_export: autoExportEnabled,
        headless: true // Default for SaaS
      };
      const whIds = webhookEnabled ? selectedWebhookIds : [];
      await api.createJob(query, location, activeWorkspace.id, maxShops, config, whIds);

      // Clear draft on success
      localStorage.removeItem(STORAGE_KEY);

      toast({
        title: "Job started",
        description: "Your scraping job has been queued.",
      });
      navigate("/dashboard/jobs");
    } catch (err: unknown) {
      const error = err as Error;
      toast({
        variant: "destructive",
        title: "Failed to start job",
        description: error.message || "An unexpected error occurred.",
      });
    }
    finally {
      setIsLoading(false);
    }
  };

  const toggleField = (field: string) => {
    setSelectedFields(prev =>
      prev.includes(field) ? prev.filter(f => f !== field) : [...prev, field]
    );
  };

  const toggleWebhook = (id: number) => {
    setSelectedWebhookIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };


  return (
    <div className="p-6 max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/dashboard/jobs"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-xl font-bold tracking-tight">Create Job</h1>
          <p className="text-sm text-muted-foreground">Step {step + 1} of {steps.length}: {steps[step]}</p>
        </div>
      </div>

      {/* Progress */}
      <div className="flex gap-2">
        {steps.map((s, i) => (
          <button key={s} onClick={() => setStep(i)} className="flex-1">
            <div className={`h-1.5 rounded-full transition-colors ${i <= step ? "bg-primary" : "bg-muted"}`} />
            <p className={`text-xs mt-1.5 ${i === step ? "text-foreground font-medium" : "text-muted-foreground"}`}>{s}</p>
          </button>
        ))}
      </div>

      {/* Step content */}
      <div className="rounded-xl border bg-card p-6 shadow-sm">
        {step === 0 && (
          <div className="space-y-5">
            <div className="space-y-2">
              <Label>Job name</Label>
              <Input
                placeholder="e.g. Moscow restaurants"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label>Keywords</Label>
              <Input
                placeholder="restaurants, cafes, кафе"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Comma-separated. Supports Cyrillic.</p>
            </div>
            <div className="space-y-2">
              <Label>Location</Label>
              <Input
                placeholder="Moscow, Russia"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-5">
            <div>
              <Label className="mb-3 block">Fields to extract</Label>
              <div className="grid grid-cols-2 gap-3">
                {["Name", "Address", "Phone", "Website", "Rating", "Reviews", "Hours", "Category", "Social Media"].map((f) => (
                  <label key={f} className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedFields.includes(f)}
                      onChange={() => toggleField(f)}
                      className="rounded border-border"
                    />
                    <span>{f}</span>
                    {(f === "Phone" || f === "Hours" || f === "Social Media") && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-warning/10 text-warning font-medium">best-effort</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between mb-1">
                  <Label>Max results</Label>
                  <label className="flex items-center gap-1.5 cursor-pointer select-none">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-tighter">Unlimited</span>
                    <Switch 
                      className="scale-75"
                      checked={maxShops === 0} 
                      onCheckedChange={(checked) => setMaxShops(checked ? 0 : 100)} 
                    />
                  </label>
                </div>
                <Input
                  type="number"
                  disabled={maxShops === 0}
                  placeholder={maxShops === 0 ? "No limit (All available)" : "100"}
                  value={maxShops === 0 ? "" : maxShops}
                  onChange={(e) => setMaxShops(parseInt(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-2">
                <Label>Mode</Label>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  <option value="Adaptive">Adaptive (recommended)</option>
                  <option value="Fast">Fast</option>
                  <option value="Thorough">Thorough</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <Label>Schedule this job</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Run automatically on a recurring schedule</p>
              </div>
              <Switch checked={scheduleEnabled} onCheckedChange={setScheduleEnabled} />
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Webhook notifications</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">Send results to your endpoints on lifecycle events</p>
                </div>
                <Switch checked={webhookEnabled} onCheckedChange={setWebhookEnabled} />
              </div>

              {webhookEnabled && (
                <div className="space-y-3 pl-4 border-l-2 border-primary/20 animate-in fade-in slide-in-from-left-2 duration-300">
                  {activeWebhooks.length === 0 ? (
                    <div className="text-xs text-muted-foreground italic bg-muted/30 p-3 rounded-lg border">
                      No active webhooks found. <Link to="/dashboard/webhooks" className="text-primary hover:underline">Create one first</Link>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label className="text-[10px] uppercase font-bold text-muted-foreground">Select Endpoints ({selectedWebhookIds.length})</Label>
                      <div className="grid gap-2">
                        {activeWebhooks.map(wh => (
                          <div
                            key={wh.id}
                            className={`flex items-center gap-3 p-2 rounded-md border transition-colors cursor-pointer ${selectedWebhookIds.includes(wh.id) ? 'bg-primary/5 border-primary/20' : 'bg-background hover:bg-muted/50'}`}
                            onClick={() => toggleWebhook(wh.id)}
                          >
                            <Checkbox
                              checked={selectedWebhookIds.includes(wh.id)}
                              onCheckedChange={() => toggleWebhook(wh.id)}
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5 overflow-hidden">
                                {wh.provider === 'discord' ? <MessageSquareText className="h-3 w-3 text-indigo-500 shrink-0" /> : <Globe className="h-3 w-3 text-primary shrink-0" />}
                                <code className="text-[10px] font-mono truncate opacity-80">{wh.url}</code>
                              </div>
                              <div className="flex gap-1 mt-0.5">
                                {wh.events.slice(0, 2).map(e => <Badge key={e} variant="outline" className="text-[8px] h-3 px-1">{e.split('.')[1]}</Badge>)}
                                {wh.events.length > 2 && <span className="text-[8px] text-muted-foreground">+{wh.events.length - 2}</span>}
                              </div>
                            </div>
                            {wh.provider === 'discord' && <Badge className="text-[8px] bg-indigo-500 scale-75 origin-right">DISCORD</Badge>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
            <div className="flex items-center justify-between">
              <div>
                <Label>Auto-export</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Automatically export results as CSV</p>
              </div>
              <Switch checked={autoExportEnabled} onCheckedChange={setAutoExportEnabled} />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5">
            <div className="text-center mb-2">
              <h3 className="text-lg font-bold">Run Preview</h3>
              <p className="text-sm text-muted-foreground">Review before you run</p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-lg border p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><Database className="h-3.5 w-3.5" /> Estimated Results</div>
                <p className="text-xl font-bold">{maxShops === 0 ? "All Available" : `${Math.floor(maxShops * 0.8)}–${maxShops}`}</p>
                <p className="text-xs text-muted-foreground">{maxShops === 0 ? "Maximum coverage" : "places"}</p>
              </div>
              <div className="rounded-lg border p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs text-muted-foreground"><DollarSign className="h-3.5 w-3.5" /> Estimated Cost</div>
                <p className="text-xl font-bold">{maxShops === 0 ? "Variable" : `$${(maxShops * 0.001).toFixed(2)}–$${(maxShops * 0.0015).toFixed(2)}`}</p>
                <p className="text-xs text-muted-foreground">{maxShops === 0 ? "Depends on total count" : "based on depth + retries"}</p>
              </div>
            </div>

            <div className="rounded-lg border p-4 space-y-3">
              <h4 className="text-sm font-medium">Completeness Preview</h4>
              <div className="space-y-2">
                {[
                  { field: "Phone", label: "Best-effort", note: "Gated on some listings", color: "warning" },
                  { field: "Hours", label: "Best-effort", note: "Available ~69% of time", color: "warning" },
                  { field: "Website", label: "Best-effort", note: "Available ~72% of time", color: "warning" },
                ].map((f) => (
                  <div key={f.field} className="flex items-center gap-3 text-sm">
                    <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0" />
                    <span className="font-medium w-20">{f.field}</span>
                    <span className={`text-xs px-2 py-0.5 rounded-full bg-${f.color}/10 text-${f.color}`}>{f.label}</span>
                    <span className="text-xs text-muted-foreground">{f.note}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
              <div className="flex items-start gap-3">
                <Zap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <div className="text-sm">
                  <p className="font-medium">Mode: {mode}</p>
                  <p className="text-muted-foreground text-xs mt-0.5">
                    {mode === "Adaptive"
                      ? "If block rate exceeds threshold, the job auto-pauses and suggests safer options. No surprise bills."
                      : mode === "Fast"
                        ? "Prioritizes speed over data richness. Best for quick bulk exports."
                        : "Deeper extraction including individual review maps and photo metadata."
                    }
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button variant="outline" onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0 || isLoading}>
          <ArrowLeft className="h-4 w-4 mr-2" /> Back
        </Button>
        {step < steps.length - 1 ? (
          <Button onClick={() => setStep(step + 1)}>
            Next <ArrowRight className="h-4 w-4 ml-2" />
          </Button>
        ) : (
          <Button className="gap-2" onClick={handleStartJob} disabled={isLoading}>
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            Start Job
          </Button>
        )}
      </div>
    </div>
  );
}
