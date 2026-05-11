import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "react-router-dom";
import { 
  MessageSquare, 
  Send, 
  Image as ImageIcon, 
  History, 
  Clock, 
  UserPlus, 
  Zap, 
  Hand,
  Loader2,
  CheckCircle2,
  XCircle,
  Terminal,
  RefreshCcw,
  Phone
} from "lucide-react";
import { api } from "@/lib/api-client";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";

export default function WhatsAppPage() {
  const queryClient = useQueryClient();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState("campaign");
  const [mode, setMode] = useState("manual");
  const [message, setMessage] = useState("");
  const [imagePath, setImagePath] = useState("");
  const [campaignName, setCampaignName] = useState(`Campaign ${new Date().toLocaleDateString()}`);
  const [contactsRaw, setContactsRaw] = useState("");
  const [delay, setDelay] = useState("30");
  const [selectedCampaign, setSelectedCampaign] = useState<string | null>(null);

  // Handle pre-filled contacts from navigation state
  useEffect(() => {
    if (location.state?.prefilledContacts) {
      const contacts = location.state.prefilledContacts;
      const formatted = contacts.map((c: any) => `${c.name}, ${c.phone}`).join("\n");
      setContactsRaw(formatted);
      toast.success(`Imported ${contacts.length} contacts from CRM`);
      // Clear state to avoid re-importing on refresh
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const { data: campaigns } = useQuery({
    queryKey: ["whatsapp-campaigns"],
    queryFn: () => api.getWhatsAppCampaigns(),
  });

  const { data: logsData, isLoading: loadingLogs } = useQuery({
    queryKey: ["whatsapp-logs", selectedCampaign],
    queryFn: () => selectedCampaign ? api.getWhatsAppCampaignLogs(selectedCampaign) : Promise.resolve({ logs: [] }),
    enabled: !!selectedCampaign,
    refetchInterval: (query) => {
      const campaign = campaigns?.find((c: any) => c.id === selectedCampaign);
      return campaign?.status === 'running' ? 3000 : false;
    }
  });

  const startCampaignMutation = useMutation({
    mutationFn: (payload: any) => api.startWhatsAppCampaign(payload),
    onSuccess: (data) => {
      toast.success("Campaign started successfully!");
      setActiveTab("history");
      setSelectedCampaign(data.campaign_id);
      queryClient.invalidateQueries({ queryKey: ["whatsapp-campaigns"] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to start campaign");
    }
  });

  const handleStartCampaign = () => {
    if (!campaignName || !message || !contactsRaw) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      let contacts = [];
      try {
        contacts = JSON.parse(contactsRaw);
      } catch {
        contacts = contactsRaw.split("\n").filter(line => line.trim()).map(line => {
          const parts = line.split(",");
          return { name: parts[0]?.trim() || "Unknown", phone: parts[1]?.trim() || parts[0]?.trim() };
        });
      }

      startCampaignMutation.mutate({
        name: campaignName,
        mode,
        message,
        contacts,
        image_path: imagePath,
        delay: parseInt(delay)
      });
    } catch (e) {
      toast.error("Invalid contacts format");
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge className="bg-green-500/10 text-green-500 border-green-500/20">Completed</Badge>;
      case "running":
        return <Badge className="bg-blue-500/10 text-blue-500 border-blue-500/20 animate-pulse">Running</Badge>;
      case "pending":
        return <Badge variant="outline">Pending</Badge>;
      default:
        return <Badge variant="destructive">{status}</Badge>;
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <MessageSquare className="h-8 w-8 text-green-500" />
            WhatsApp Automation
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your automated outreach and campaigns.
          </p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-card p-1 border">
          <TabsTrigger value="campaign" className="gap-2 px-6">
            <Zap className="h-4 w-4" />
            New Campaign
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2 px-6">
            <History className="h-4 w-4" />
            History & Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="campaign">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Campaign Configuration</CardTitle>
                  <CardDescription>Setup your message and delivery method</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Campaign Name</Label>
                      <Input 
                        id="name" 
                        value={campaignName}
                        onChange={(e) => setCampaignName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Automation Mode</Label>
                      <RadioGroup value={mode} onValueChange={setMode} className="flex gap-4 pt-2">
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="manual" id="mode-manual" />
                          <Label htmlFor="mode-manual" className="flex items-center gap-1 cursor-pointer">
                            <Hand className="h-3 w-3" /> Manual
                          </Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="pywhatkit" id="mode-kit" />
                          <Label htmlFor="mode-kit" className="flex items-center gap-1 cursor-pointer">
                            <Zap className="h-3 w-3 text-yellow-500" /> PyWhatKit
                          </Label>
                        </div>
                      </RadioGroup>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="message">Message Template</Label>
                    <Textarea 
                      id="message" 
                      className="min-h-[150px]"
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label htmlFor="image">Image Path (Optional)</Label>
                      <Input 
                        id="image" 
                        value={imagePath}
                        onChange={(e) => setImagePath(e.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="delay">Delay (seconds)</Label>
                      <Input 
                        id="delay" 
                        type="number" 
                        value={delay}
                        onChange={(e) => setDelay(e.target.value)}
                      />
                    </div>
                  </div>

                  <Button 
                    className="w-full h-12 bg-green-600 hover:bg-green-500"
                    onClick={handleStartCampaign}
                    disabled={startCampaignMutation.isPending}
                  >
                    {startCampaignMutation.isPending ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Send className="mr-2 h-5 w-5" />}
                    Launch Campaign
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-md flex items-center gap-2">
                    <UserPlus className="h-4 w-4" />
                    Contacts
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea 
                    placeholder='Name, Phone per line'
                    className="h-[300px] font-mono text-xs"
                    value={contactsRaw}
                    onChange={(e) => setContactsRaw(e.target.value)}
                  />
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <Card className="lg:col-span-1 overflow-hidden">
              <CardHeader className="py-4 border-b">
                <CardTitle className="text-sm font-bold flex items-center justify-between">
                  Campaigns
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => {
                    queryClient.invalidateQueries({ queryKey: ["whatsapp-campaigns"] });
                    if (selectedCampaign) {
                      queryClient.invalidateQueries({ queryKey: ["whatsapp-logs", selectedCampaign] });
                    }
                    toast.success("Refreshing...");
                  }}>
                    <RefreshCcw className="h-3 w-3" />
                  </Button>
                </CardTitle>
              </CardHeader>
              <div className="overflow-y-auto max-h-[500px]">
                {campaigns?.map((c: any) => (
                  <div 
                    key={c.id} 
                    onClick={() => setSelectedCampaign(c.id)}
                    className={`p-4 border-b cursor-pointer hover:bg-muted ${selectedCampaign === c.id ? 'bg-muted border-r-2 border-primary' : ''}`}
                  >
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-semibold text-xs truncate">{c.name}</p>
                      {getStatusBadge(c.status)}
                    </div>
                    <p className="text-[10px] text-muted-foreground">{new Date(c.created_at).toLocaleString()}</p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-3 min-h-[400px]">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Logs</CardTitle>
                  <CardDescription>
                    {selectedCampaign ? `Logs for campaign ${selectedCampaign.substring(0, 8)}` : 'Select a campaign'}
                  </CardDescription>
                </div>
                {selectedCampaign && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    onClick={() => {
                      const logs = logsData?.logs || [];
                      const contacts = logs.map((l: any) => ({ name: l.customer_name, phone: l.phone_number }));
                      api.bulkCreateCustomers(contacts).then(() => {
                        toast.success("Transferred to CRM");
                        queryClient.invalidateQueries({ queryKey: ["customers"] });
                      });
                    }}
                  >
                    Transfer to CRM
                  </Button>
                )}
              </CardHeader>
              <CardContent>
                {!selectedCampaign ? (
                  <div className="flex flex-col items-center justify-center h-[200px] text-muted-foreground">
                    <Terminal className="h-8 w-8 mb-2 opacity-50" />
                    <p>Select a campaign to view logs</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead>
                        <tr className="border-b bg-muted/50 font-mono text-[10px]">
                          <th className="px-4 py-2">Contact</th>
                          <th className="px-4 py-2">Phone</th>
                          <th className="px-4 py-2">Status</th>
                          <th className="px-4 py-2">Error</th>
                        </tr>
                      </thead>
                      <tbody>
                        {logsData?.logs?.map((log: any) => (
                          <tr key={log.id} className="border-b hover:bg-muted/30">
                            <td className="px-4 py-2">{log.customer_name}</td>
                            <td className="px-4 py-2">{log.phone_number}</td>
                            <td className="px-4 py-2">
                              {log.status === 'reached' ? <Badge className="bg-green-500/10 text-green-500">Sent</Badge> : <Badge variant="outline">{log.status}</Badge>}
                            </td>
                            <td className="px-4 py-2 text-destructive text-[10px]">{log.error_message || "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
