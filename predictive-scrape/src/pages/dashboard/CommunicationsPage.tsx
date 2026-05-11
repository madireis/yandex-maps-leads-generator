import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  MessageSquare,
  Send,
  Wifi,
  WifiOff,
  Plus,
  Trash2,
  Play,
  Pause,
  Eye,
  Edit2,
  CheckCircle2,
  XCircle,
  Clock,
  Loader2,
  Smartphone,
  FileText,
  Zap,
  BarChart3,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { api } from "@/lib/api-client";
import { toast } from "sonner";

// ─── Template Editor ─────────────────────────────────────────

function TemplateEditor({
  onSaved,
  editTemplate,
}: {
  onSaved: () => void;
  editTemplate?: any;
}) {
  const [name, setName] = useState(editTemplate?.name || "");
  const [body, setBody] = useState(editTemplate?.body || "");
  const [open, setOpen] = useState(false);

  const createMutation = useMutation({
    mutationFn: () =>
      editTemplate
        ? api.updateTemplate(editTemplate.id, { name, body })
        : api.createTemplate({ name, body }),
    onSuccess: () => {
      toast.success(editTemplate ? "Template updated" : "Template created");
      setOpen(false);
      setName("");
      setBody("");
      onSaved();
    },
    onError: (e: any) => toast.error(e.message),
  });

  const tags = ["{name}", "{phone}", "{website}", "{rating}", "{address}"];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {editTemplate ? (
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <Edit2 className="h-4 w-4" />
          </Button>
        ) : (
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" /> New Template
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>
            {editTemplate ? "Edit Template" : "Create Template"}
          </DialogTitle>
          <DialogDescription>
            Use tags to personalize each message for every lead.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Template Name</Label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cold Outreach v1"
            />
          </div>
          <div className="space-y-2">
            <Label>Message Body</Label>
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Hello {name}, I saw your business..."
              className="min-h-[140px] font-mono text-sm"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Button
                key={tag}
                variant="outline"
                size="sm"
                className="text-xs font-mono h-7 border-primary/20 hover:bg-primary/10"
                onClick={() => setBody((b: string) => b + tag)}
              >
                {tag}
              </Button>
            ))}
          </div>
          {body && (
            <div className="rounded-lg bg-muted/50 p-3 text-sm border">
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-1">
                Preview
              </p>
              <p className="whitespace-pre-wrap">
                {body
                  .replace("{name}", "Ali's Butik")
                  .replace("{phone}", "+90 555 123 4567")
                  .replace("{website}", "alibutik.com")
                  .replace("{rating}", "4.8")
                  .replace("{address}", "İstanbul, Beyoğlu")}
              </p>
            </div>
          )}
        </div>
        <DialogFooter>
          <Button
            onClick={() => createMutation.mutate()}
            disabled={!name || !body || createMutation.isPending}
          >
            {createMutation.isPending && (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            )}
            {editTemplate ? "Save Changes" : "Create Template"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Main Page ───────────────────────────────────────────────

export default function CommunicationsPage() {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<
    "templates" | "campaigns" | "session"
  >("templates");
  const [newCampaignOpen, setNewCampaignOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);

  // Campaign form state
  const [campaignName, setCampaignName] = useState("");
  const [campaignTemplate, setCampaignTemplate] = useState("");
  const [campaignDataset, setCampaignDataset] = useState("");
  const [delayMin, setDelayMin] = useState(60);
  const [delayMax, setDelayMax] = useState(150);

  const { data: templates } = useQuery({
    queryKey: ["outreach-templates"],
    queryFn: () => api.getTemplates(),
  });

  const { data: campaigns } = useQuery({
    queryKey: ["outreach-campaigns"],
    queryFn: () => api.getOutreachCampaigns(),
  });

  const { data: waStatus } = useQuery({
    queryKey: ["wa-status"],
    queryFn: () => api.getWhatsAppSessionStatus(),
    refetchInterval: 30000,
  });

  const { data: datasets } = useQuery({
    queryKey: ["playground-datasets"],
    queryFn: () => api.getPlaygroundDatasets(),
  });

  const { data: campaignLogs } = useQuery({
    queryKey: ["campaign-logs", selectedCampaign],
    queryFn: () => api.getCampaignLogs(selectedCampaign!),
    enabled: !!selectedCampaign,
    refetchInterval: 5000,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.deleteTemplate(id),
    onSuccess: () => {
      toast.success("Template deleted");
      queryClient.invalidateQueries({ queryKey: ["outreach-templates"] });
    },
  });

  const syncMutation = useMutation({
    mutationFn: () => api.syncWhatsApp(),
    onSuccess: () => {
      toast.success("QR sync started — scan with your phone");
      queryClient.invalidateQueries({ queryKey: ["wa-status"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const disconnectMutation = useMutation({
    mutationFn: () => api.disconnectWhatsApp(),
    onSuccess: () => {
      toast.success("WhatsApp disconnected");
      queryClient.invalidateQueries({ queryKey: ["wa-status"] });
    },
  });

  const createCampaignMutation = useMutation({
    mutationFn: () =>
      api.createCampaign({
        name: campaignName,
        template_id: campaignTemplate,
        dataset_id: campaignDataset,
        delay_min: delayMin,
        delay_max: delayMax,
      }),
    onSuccess: () => {
      toast.success("Campaign created");
      setNewCampaignOpen(false);
      queryClient.invalidateQueries({ queryKey: ["outreach-campaigns"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const startMutation = useMutation({
    mutationFn: (id: string) => api.startCampaign(id),
    onSuccess: () => {
      toast.success("Campaign started");
      queryClient.invalidateQueries({ queryKey: ["outreach-campaigns"] });
    },
    onError: (e: any) => toast.error(e.message),
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => api.pauseCampaign(id),
    onSuccess: () => {
      toast.success("Campaign paused");
      queryClient.invalidateQueries({ queryKey: ["outreach-campaigns"] });
    },
  });

  const isConnected = waStatus?.connected;

  const tabs = [
    { id: "templates" as const, label: "Templates", icon: FileText },
    { id: "campaigns" as const, label: "Campaigns", icon: Zap },
    { id: "session" as const, label: "WhatsApp", icon: Smartphone },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 min-h-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-3">
            <MessageSquare className="h-7 w-7 text-primary" />
            Communications
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage templates, launch campaigns, and sync your WhatsApp session.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className={
              isConnected
                ? "bg-green-500/10 text-green-500 border-green-500/20 gap-1.5"
                : "bg-red-500/10 text-red-500 border-red-500/20 gap-1.5"
            }
          >
            {isConnected ? (
              <Wifi className="h-3 w-3" />
            ) : (
              <WifiOff className="h-3 w-3" />
            )}
            {isConnected ? "WhatsApp Connected" : "Not Connected"}
          </Badge>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 bg-card/30 backdrop-blur-md p-1 rounded-xl border border-primary/10 w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
              activeTab === tab.id
                ? "bg-primary text-primary-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* ─── Templates Tab ─────────────────────────────────── */}
      {activeTab === "templates" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Message Templates</h2>
            <TemplateEditor
              onSaved={() =>
                queryClient.invalidateQueries({
                  queryKey: ["outreach-templates"],
                })
              }
            />
          </div>

          {!templates || templates.length === 0 ? (
            <Card className="border-dashed border-primary/20 bg-card/20">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FileText className="h-10 w-10 text-muted-foreground mb-3" />
                <h3 className="font-semibold">No Templates Yet</h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">
                  Create a template with personalized tags like{" "}
                  <code className="text-primary">{"{name}"}</code> to start
                  sending targeted messages.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {templates.map((t: any) => (
                <Card
                  key={t.id}
                  className="bg-card/30 backdrop-blur-md border-primary/10 hover:border-primary/30 transition-colors"
                >
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">{t.name}</CardTitle>
                      <div className="flex items-center gap-1">
                        <TemplateEditor
                          editTemplate={t}
                          onSaved={() =>
                            queryClient.invalidateQueries({
                              queryKey: ["outreach-templates"],
                            })
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteMutation.mutate(t.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap line-clamp-4 font-mono">
                      {t.body}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── Campaigns Tab ─────────────────────────────────── */}
      {activeTab === "campaigns" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Campaigns</h2>
            <Dialog open={newCampaignOpen} onOpenChange={setNewCampaignOpen}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-2">
                  <Plus className="h-4 w-4" /> New Campaign
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create Campaign</DialogTitle>
                  <DialogDescription>
                    Select a template and dataset to start a bulk outreach
                    campaign.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label>Campaign Name</Label>
                    <Input
                      value={campaignName}
                      onChange={(e) => setCampaignName(e.target.value)}
                      placeholder="e.g. Istanbul Clothing Stores"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Template</Label>
                    <Select
                      value={campaignTemplate}
                      onValueChange={setCampaignTemplate}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a template" />
                      </SelectTrigger>
                      <SelectContent>
                        {templates?.map((t: any) => (
                          <SelectItem key={t.id} value={t.id}>
                            {t.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Target Dataset</Label>
                    <Select
                      value={campaignDataset}
                      onValueChange={setCampaignDataset}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select a dataset" />
                      </SelectTrigger>
                      <SelectContent>
                        {datasets?.map((d: any) => (
                          <SelectItem key={d.id} value={d.id}>
                            {d.name} ({d.record_count} leads)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Min Delay (s)</Label>
                      <Input
                        type="number"
                        value={delayMin}
                        onChange={(e) => setDelayMin(parseInt(e.target.value))}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Max Delay (s)</Label>
                      <Input
                        type="number"
                        value={delayMax}
                        onChange={(e) => setDelayMax(parseInt(e.target.value))}
                      />
                    </div>
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={() => createCampaignMutation.mutate()}
                    disabled={
                      !campaignName ||
                      !campaignTemplate ||
                      !campaignDataset ||
                      createCampaignMutation.isPending
                    }
                  >
                    {createCampaignMutation.isPending && (
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    )}
                    Create Campaign
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          {!campaigns || campaigns.length === 0 ? (
            <Card className="border-dashed border-primary/20 bg-card/20">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Zap className="h-10 w-10 text-muted-foreground mb-3" />
                <h3 className="font-semibold">No Campaigns</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Create a campaign to start reaching your leads.
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {campaigns.map((c: any) => (
                <Card
                  key={c.id}
                  className="bg-card/30 backdrop-blur-md border-primary/10"
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`h-3 w-3 rounded-full ${
                            c.status === "running"
                              ? "bg-green-500 animate-pulse shadow-[0_0_8px_rgba(34,197,94,0.6)]"
                              : c.status === "completed"
                              ? "bg-blue-500"
                              : c.status === "failed"
                              ? "bg-red-500"
                              : c.status === "paused"
                              ? "bg-yellow-500"
                              : "bg-muted"
                          }`}
                        />
                        <div>
                          <h3 className="font-semibold text-sm">{c.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            {c.sent_count}/{c.total_recipients} sent
                            {c.failed_count > 0 &&
                              ` · ${c.failed_count} failed`}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className="capitalize text-xs"
                        >
                          {c.status}
                        </Badge>
                        {c.status === "draft" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8"
                            onClick={() => startMutation.mutate(c.id)}
                            disabled={!isConnected}
                          >
                            <Play className="h-3 w-3" /> Start
                          </Button>
                        )}
                        {c.status === "running" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8"
                            onClick={() => pauseMutation.mutate(c.id)}
                          >
                            <Pause className="h-3 w-3" /> Pause
                          </Button>
                        )}
                        {c.status === "paused" && (
                          <Button
                            size="sm"
                            variant="outline"
                            className="gap-1 h-8"
                            onClick={() => startMutation.mutate(c.id)}
                            disabled={!isConnected}
                          >
                            <Play className="h-3 w-3" /> Resume
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          className="gap-1 h-8"
                          onClick={() =>
                            setSelectedCampaign(
                              selectedCampaign === c.id ? null : c.id
                            )
                          }
                        >
                          <Eye className="h-3 w-3" /> Logs
                        </Button>
                      </div>
                    </div>

                    {/* Campaign Logs (expandable) */}
                    {selectedCampaign === c.id && campaignLogs && (
                      <div className="mt-4 border-t border-primary/10 pt-3">
                        <div className="max-h-[300px] overflow-y-auto space-y-1">
                          {campaignLogs.map((log: any) => (
                            <div
                              key={log.id}
                              className="flex items-center justify-between text-xs py-1.5 px-2 rounded hover:bg-muted/30"
                            >
                              <div className="flex items-center gap-2">
                                {log.status === "sent" ? (
                                  <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                                ) : log.status === "failed" ? (
                                  <XCircle className="h-3.5 w-3.5 text-red-500" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                )}
                                <span className="font-mono">
                                  {log.phone}
                                </span>
                                <span className="text-muted-foreground">
                                  {log.recipient_name}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                {log.error_message && (
                                  <span className="text-red-400 truncate max-w-[200px]">
                                    {log.error_message}
                                  </span>
                                )}
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] capitalize ${
                                    log.status === "sent"
                                      ? "text-green-500 border-green-500/20"
                                      : log.status === "failed"
                                      ? "text-red-500 border-red-500/20"
                                      : ""
                                  }`}
                                >
                                  {log.status}
                                </Badge>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ─── WhatsApp Session Tab ──────────────────────────── */}
      {activeTab === "session" && (
        <div className="max-w-lg mx-auto space-y-6">
          <Card className="bg-card/30 backdrop-blur-md border-primary/10">
            <CardHeader className="text-center">
              <div
                className={`mx-auto h-16 w-16 rounded-full flex items-center justify-center mb-2 ${
                  isConnected
                    ? "bg-green-500/10 text-green-500"
                    : "bg-muted/50 text-muted-foreground"
                }`}
              >
                <Smartphone className="h-8 w-8" />
              </div>
              <CardTitle>
                {isConnected ? "WhatsApp Connected" : "WhatsApp Not Connected"}
              </CardTitle>
              <CardDescription>
                {isConnected
                  ? "Your session is active. You can send campaigns."
                  : "Scan the QR code with your phone to connect."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              {isConnected ? (
                <>
                  <div className="text-sm text-muted-foreground">
                    Last heartbeat:{" "}
                    {waStatus?.last_heartbeat
                      ? new Date(waStatus.last_heartbeat).toLocaleTimeString()
                      : "N/A"}
                  </div>
                  <Button
                    variant="destructive"
                    onClick={() => disconnectMutation.mutate()}
                    disabled={disconnectMutation.isPending}
                    className="gap-2"
                  >
                    <WifiOff className="h-4 w-4" /> Disconnect
                  </Button>
                </>
              ) : (
                <>
                  <p className="text-sm text-center text-muted-foreground max-w-sm">
                    Click "Sync" below. A browser window will open on the
                    server. Use your WhatsApp to scan the QR code displayed
                    there.
                  </p>
                  <Button
                    onClick={() => syncMutation.mutate()}
                    disabled={syncMutation.isPending}
                    className="gap-2"
                  >
                    {syncMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Wifi className="h-4 w-4" />
                    )}
                    Sync WhatsApp
                  </Button>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
