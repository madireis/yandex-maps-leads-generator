import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Copy, Trash2, Check, Loader2, Key } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, ApiKey } from "@/lib/api-client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { format } from "date-fns";
import { EmptyState } from "@/components/dashboard/EmptyState";

export default function ApiKeysPage() {
  const [copied, setCopied] = useState<number | null>(null);
  const [newKeyName, setNewKeyName] = useState("");
  const [createdKey, setCreatedKey] = useState<ApiKey | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const queryClient = useQueryClient();

  const { data: keys, isLoading } = useQuery({
    queryKey: ["api-keys"],
    queryFn: () => api.getApiKeys(),
  });

  const createMutation = useMutation({
    mutationFn: (name: string) => api.createApiKey(name),
    onSuccess: (newKey) => {
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
      setCreatedKey(newKey);
      setNewKeyName("");
      toast.success("API key created");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to create API key");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteApiKey(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["api-keys"] });
      toast.success("API key deleted");
    },
    onError: (error: Error) => {
      toast.error(error.message || "Failed to delete API key");
    }
  });

  const handleCopy = (id: number, key: string) => {
    navigator.clipboard.writeText(key);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    createMutation.mutate(newKeyName);
  };

  return (
    <div className="p-6 space-y-6 max-w-4xl text-foreground">
      <div className="flex items-center justify-between pb-2 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">API Keys</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your API access credentials</p>
        </div>

        {keys && keys.length > 0 && (
          <Dialog open={isDialogOpen} onOpenChange={(open) => {
            setIsDialogOpen(open);
            if (!open) setCreatedKey(null);
          }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
                <Plus className="h-4 w-4" /> Create Key
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{createdKey ? "API Key Created" : "Create API Key"}</DialogTitle>
                <DialogDescription>
                  {createdKey
                    ? "Copy this key now. For security reasons, you won't be able to see it again."
                    : "Give your key a name to identify it later."}
                </DialogDescription>
              </DialogHeader>

              {createdKey ? (
                <div className="space-y-4 py-4">
                  <div className="flex items-center gap-2 p-3 bg-muted rounded-lg border border-primary/20">
                    <code className="text-sm font-mono break-all flex-1">{createdKey.key}</code>
                    <Button size="icon" variant="ghost" onClick={() => handleCopy(createdKey.id, createdKey.key)}>
                      {copied === createdKey.id ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreate} className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="keyName">Key Name</Label>
                    <Input
                      id="keyName"
                      placeholder="e.g. Production Website"
                      value={newKeyName}
                      onChange={(e) => setNewKeyName(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <DialogFooter className="mt-4">
                    <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                    <Button type="submit" disabled={createMutation.isPending || !newKeyName.trim()}>
                      {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Generate Key
                    </Button>
                  </DialogFooter>
                </form>
              )}

              {createdKey && (
                <DialogFooter>
                  <Button onClick={() => setIsDialogOpen(false)}>I've copied it</Button>
                </DialogFooter>
              )}
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <div className="p-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : !keys || keys.length === 0 ? (
        <Dialog open={isDialogOpen} onOpenChange={(open) => {
          setIsDialogOpen(open);
          if (!open) setCreatedKey(null);
        }}>
          <EmptyState
            icon={Key}
            title="Create your first API key"
            description="API keys allow you to integrate MapExtract into your own applications and workflows."
            actionLabel="Generate API Key"
            onAction={() => setIsDialogOpen(true)}
          />
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>{createdKey ? "API Key Created" : "Create API Key"}</DialogTitle>
              <DialogDescription>
                {createdKey
                  ? "Copy this key now. For security reasons, you won't be able to see it again."
                  : "Give your key a name to identify it later."}
              </DialogDescription>
            </DialogHeader>

            {createdKey ? (
              <div className="space-y-4 py-4">
                <div className="flex items-center gap-2 p-3 bg-muted rounded-lg border border-primary/20">
                  <code className="text-sm font-mono break-all flex-1">{createdKey.key}</code>
                  <Button size="icon" variant="ghost" onClick={() => handleCopy(createdKey.id, createdKey.key)}>
                    {copied === createdKey.id ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleCreate} className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="keyNameEmpty">Key Name</Label>
                  <Input
                    id="keyNameEmpty"
                    placeholder="e.g. My Website"
                    value={newKeyName}
                    onChange={(e) => setNewKeyName(e.target.value)}
                    autoFocus
                  />
                </div>
                <DialogFooter className="mt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={createMutation.isPending || !newKeyName.trim()}>
                    {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Generate Key
                  </Button>
                </DialogFooter>
              </form>
            )}

            {createdKey && (
              <DialogFooter>
                <Button onClick={() => setIsDialogOpen(false)}>I've copied it</Button>
              </DialogFooter>
            )}
          </DialogContent>
        </Dialog>
      ) : (
        <div className="rounded-xl border bg-card shadow-sm overflow-hidden divide-y animate-in fade-in duration-500">
          {keys.map((k) => (
            <div key={k.id} className="p-4 hover:bg-muted/30 transition-colors group">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">{k.name}</p>
                  <div className="flex items-center gap-3 mt-1">
                    <code className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">{k.key_masked}</code>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteMutation.mutate(k.id)}
                    disabled={deleteMutation.isPending}
                    className="text-destructive hover:text-destructive h-8 w-8 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
              <div className="flex gap-4 mt-2 text-xs text-muted-foreground">
                <span>Created: {format(new Date(k.created_at.endsWith('Z') ? k.created_at : k.created_at + "Z"), "MMM d, yyyy")}</span>
                <span className="text-indigo-600 font-medium">Full access</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
