import { useState, useEffect } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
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
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { FlaskConical, Loader2, Plus } from "lucide-react";

interface TransferToPlaygroundDialogProps {
  jobId: string;
  trigger?: React.ReactNode;
}

export function TransferToPlaygroundDialog({ jobId, trigger }: TransferToPlaygroundDialogProps) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedDataset, setSelectedDataset] = useState<string>("new");
  const [isTransferring, setIsTransferring] = useState(false);

  const { data: datasets, isLoading } = useQuery({
    queryKey: ["playground-datasets"],
    queryFn: () => api.getPlaygroundDatasets(),
    enabled: open,
  });

  // Default to the most recent dataset if available
  useEffect(() => {
    if (datasets && datasets.length > 0 && selectedDataset === "new") {
      const sorted = [...datasets].sort((a, b) => 
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
      );
      setSelectedDataset(sorted[0].id);
    }
  }, [datasets, open]);

  const handleTransfer = async () => {
    setIsTransferring(true);
    try {
      const datasetId = selectedDataset === "new" ? undefined : selectedDataset;
      const data = await api.transferToPlayground(jobId, datasetId);
      toast.success(data.message);
      
      // Invalidate so changes show up
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
      if (datasetId) {
        queryClient.invalidateQueries({ queryKey: ["playground-records", datasetId] });
      }
      
      setOpen(false);
    } catch (error: any) {
      toast.error(error.message || "Failed to transfer data");
    } finally {
      setIsTransferring(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" size="sm" className="gap-1.5">
            <FlaskConical className="h-3.5 w-3.5" /> Playground
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Transfer Data to Playground</DialogTitle>
          <DialogDescription>
            Choose where you want to send this job's results for cleaning and filtering.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Target Dataset</Label>
            <Select value={selectedDataset} onValueChange={setSelectedDataset}>
              <SelectTrigger>
                <SelectValue placeholder="Select target dataset" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="new">
                  <div className="flex items-center gap-2">
                    <Plus className="h-4 w-4" /> Create New Dataset
                  </div>
                </SelectItem>
                {datasets?.map((ds: any) => (
                  <SelectItem key={ds.id} value={ds.id}>
                    {ds.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {isLoading && <p className="text-xs text-muted-foreground animate-pulse">Loading datasets...</p>}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleTransfer} disabled={isTransferring}>
            {isTransferring ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <FlaskConical className="h-4 w-4 mr-2" />}
            Transfer Now
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
