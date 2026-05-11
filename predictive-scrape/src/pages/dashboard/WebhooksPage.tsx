import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, RotateCcw, Trash2, Loader2, Globe, Check, Edit2, ShieldCheck, Activity } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, Webhook } from "@/lib/api-client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { EmptyState } from "@/components/dashboard/EmptyState";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { MessageSquareText } from "lucide-react";

const AVAILABLE_EVENTS = [
  { id: "job.created", label: "Job Created", description: "Triggered when a job is first initialized" },
  { id: "job.running", label: "Job Started", description: "Triggered when the scraper starts running" },
  { id: "job.completed", label: "Job Completed", description: "Triggered when all tasks are finished" },
  { id: "job.failed", label: "Job Failed", description: "Triggered if a critical error occurs" },
];

export default function WebhooksPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingWebhook, setEditingWebhook] = useState<Webhook | null>(null);
  const [url, setUrl] = useState("");
  const [provider, setProvider] = useState<string>("generic");
  const [selectedEvents, setSelectedEvents] = useState<string[]>(["job.completed", "job.failed"]);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  const queryClient = useQueryClient();

  const { data: webhooks, isLoading } = useQuery({
    queryKey: ["webhooks"],
    queryFn: () => api.getWebhooks(),
  });

  const createMutation = useMutation({
    mutationFn: (data: { url: string, events: string[], provider: string }) => api.createWebhook(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["webhooks"] });
      closeDialog();
      toast.success("Webhook created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create webhook");
    }
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number, data: Partial<Webhook> }) => api.updateWebhook(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["webhooks"] });
      closeDialog();
      toast.success("Webhook updated");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to update webhook");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteWebhook(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["webhooks"] });
      toast.success("Webhook deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete webhook");
    }
  });

  const openCreateDialog = () => {
    setEditingWebhook(null);
    setUrl("");
    setProvider("generic");
    setSelectedEvents(["job.completed", "job.failed"]);
    setIsDialogOpen(true);
  };

  const openEditDialog = (wh: Webhook) => {
    setEditingWebhook(wh);
    setUrl(wh.url);
    setProvider(wh.provider || "generic");
    setSelectedEvents(wh.events);
    setIsDialogOpen(true);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setEditingWebhook(null);
    setUrl("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim() || selectedEvents.length === 0) return;

    if (editingWebhook) {
      updateMutation.mutate({
        id: editingWebhook.id,
        data: { url: url.trim(), events: selectedEvents, provider }
      });
    } else {
      createMutation.mutate({ url: url.trim(), events: selectedEvents, provider });
    }
  };

  const toggleEvent = (eventId: string) => {
    setSelectedEvents(prev =>
      prev.includes(eventId)
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  };

  const copySecret = (id: number, secret: string) => {
    navigator.clipboard.writeText(secret);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl text-foreground">
      <div className="flex items-center justify-between pb-2 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Webhooks</h1>
          <p className="text-sm text-muted-foreground mt-1 text-balance">Receive real-time notifications for job events automated in your workflow.</p>
        </div>

        {webhooks && webhooks.length > 0 && (
          <Button onClick={openCreateDialog} className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm">
            <Plus className="h-4 w-4" /> Add Endpoint
          </Button>
        )}
      </div>

      <Dialog open={isDialogOpen} onOpenChange={(open) => !open && closeDialog()}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>{editingWebhook ? "Edit Webhook" : "Add Webhook Endpoint"}</DialogTitle>
            <DialogDescription>
              {editingWebhook
                ? "Update your existing webhook configuration."
                : "Configure a URL to receive POST requests when events occur."}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-6 py-4">
            <div className="space-y-2">
              <Label htmlFor="url">Payload URL</Label>
              <Input
                id="url"
                placeholder="https://your-api.com/webhook"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                className="font-mono text-sm"
              />
              <p className="text-[10px] text-muted-foreground italic">Must be an HTTPS endpoint for production security.</p>
            </div>

            <div className="space-y-3">
              <Label>Provider Type</Label>
              <RadioGroup value={provider} onValueChange={setProvider} className="flex gap-4">
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="generic" id="generic" />
                  <Label htmlFor="generic" className="font-normal cursor-pointer">Generic JSON</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="discord" id="discord" />
                  <Label htmlFor="discord" className="font-normal cursor-pointer flex items-center gap-1.5">
                    <MessageSquareText className="h-3.5 w-3.5 text-indigo-500" />
                    Discord Embed
                  </Label>
                </div>
              </RadioGroup>
              <p className="text-[10px] text-muted-foreground">Discord embeds are formatted automatically for rich notifications.</p>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="text-base">Events to subscribe</Label>
                <Badge variant="outline" className="text-[10px] uppercase font-bold text-muted-foreground">Select {selectedEvents.length}</Badge>
              </div>
              <div className="space-y-3">
                {AVAILABLE_EVENTS.map(event => (
                  <div key={event.id} className="flex items-start space-x-3 p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors" >
                    <Checkbox
                      id={event.id}
                      checked={selectedEvents.includes(event.id)}
                      onCheckedChange={(checked) => {
                        toggleEvent(event.id);
                      }}
                      className="mt-1"
                    />
                    <div className="space-y-1">
                      <label htmlFor={event.id} className="text-sm font-semibold leading-none cursor-pointer">
                        {event.label}
                      </label>
                      <p className="text-xs text-muted-foreground">{event.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <DialogFooter className="pt-4 border-t">
              <Button type="button" variant="ghost" onClick={closeDialog}>Cancel</Button>
              <Button type="submit" disabled={createMutation.isPending || updateMutation.isPending || !url.trim() || selectedEvents.length === 0} className="min-w-[120px]">
                {(createMutation.isPending || updateMutation.isPending) && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingWebhook ? "Update Webhook" : "Create Webhook"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : !webhooks || webhooks.length === 0 ? (
          <EmptyState
            icon={Globe}
            title="Add webhooks for real-time updates"
            description="Configure your first endpoint to receive instant notifications when jobs start, complete, or fail."
            actionLabel="Add Webhook Endpoint"
            onAction={openCreateDialog}
          />
        ) : (
          webhooks.map((wh) => (
            <div key={wh.id} className="rounded-xl border bg-card shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-500 group border-l-4 border-l-indigo-500">
              <div className="p-5 border-b">
                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      {wh.provider === "discord" ? (
                        <MessageSquareText className="h-4 w-4 text-indigo-500" />
                      ) : (
                        <Globe className="h-4 w-4 text-indigo-500" />
                      )}
                      <code className="text-sm font-mono text-indigo-600 font-bold break-all">{wh.url}</code>
                      {wh.provider === "discord" && (
                        <Badge variant="outline" className="text-[9px] uppercase font-black tracking-tighter bg-indigo-500 text-white border-none py-0 h-4">Discord</Badge>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {wh.events.map((e) => (
                        <Badge key={e} variant="secondary" className="text-[10px] uppercase font-bold px-2 py-0.5 rounded shadow-none border-none bg-indigo-50 text-indigo-600">
                          {e.split('.')[1] || e}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="hidden sm:flex items-center gap-1.5 mr-2">
                      <Activity className="h-3 w-3 text-success animate-pulse" />
                      <span className="text-[10px] text-success font-bold uppercase tracking-wider">Listening</span>
                    </div>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8 border-indigo-100 text-indigo-600 hover:bg-indigo-50"
                      onClick={() => openEditDialog(wh)}
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="text-destructive h-8 w-8 hover:bg-destructive/10"
                      onClick={() => deleteMutation.mutate(wh.id)}
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
              <div className="bg-muted/20 p-3 px-5 flex flex-wrap items-center justify-between text-xs gap-4 transition-colors group-hover:bg-muted/40">
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 py-1 px-2 rounded-md bg-white border border-indigo-50 shadow-sm">
                    <ShieldCheck className="h-3.5 w-3.5 text-indigo-400" />
                    <span className="text-muted-foreground font-medium">Signing Secret:</span>
                    <code className="font-mono text-indigo-600 font-bold opacity-70">whsec_••••••••••••</code>
                    <Button variant="ghost" size="icon" className="h-6 w-6 ml-1 hover:bg-indigo-50" onClick={() => copySecret(wh.id, wh.secret)}>
                      {copiedId === wh.id ? <Check className="h-3.5 w-3.5 text-success" /> : <RotateCcw className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
                <div className="text-muted-foreground flex items-center gap-1.5 ml-auto">
                  <span className="inline-block h-1.5 w-1.5 rounded-full bg-success mb-0.5"></span>
                  <span className="italic">Standard signed payload enabled</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
