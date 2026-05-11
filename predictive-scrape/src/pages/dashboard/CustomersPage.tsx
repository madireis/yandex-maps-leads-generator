import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { 
  Users, 
  Search, 
  UserCheck, 
  UserMinus, 
  ShoppingCart, 
  Mail, 
  Phone, 
  Building2, 
  MoreHorizontal,
  Edit,
  Trash2,
  Filter,
  Download,
  Plus,
  Loader2,
  ChevronDown,
  ExternalLink,
  CheckCircle2,
  Clock,
  XCircle
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuLabel,
  DropdownMenuSeparator
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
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
import { toast } from "sonner";
import { DeleteConfirmDialog } from "@/components/dashboard/DeleteConfirmDialog";

import { useNavigate } from "react-router-dom";
import { Checkbox } from "@/components/ui/checkbox";
import { api } from "@/lib/api-client";

// Functions moved to ApiClient

export default function CustomersPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([]);

  const { data: customers, isLoading } = useQuery({
    queryKey: ["customers"],
    queryFn: () => api.getCustomers(),
  });

  const statusMutation = useMutation({
    mutationFn: (data: { id: string, status: string }) => api.updateCustomerStatus(data.id, data.status),
    onSuccess: () => {
      toast.success("Status updated");
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["playground-datasets"] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to update status");
    }
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "reached":
        return <Badge variant="secondary" className="bg-blue-500/10 text-blue-500 border-blue-500/20 gap-1.5"><Clock className="h-3 w-3" /> Reached</Badge>;
      case "sold":
        return <Badge variant="secondary" className="bg-green-500/10 text-green-500 border-green-500/20 gap-1.5"><CheckCircle2 className="h-3 w-3" /> Sold</Badge>;
      case "not_reached":
        return <Badge variant="outline" className="bg-muted/50 text-muted-foreground gap-1.5"><XCircle className="h-3 w-3" /> Not Reached</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const filteredCustomers = (customers || []).filter((c: any) => {
    const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          c.phone.includes(searchQuery) || 
                          (c.company && c.company.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const toggleSelectAll = () => {
    if (selectedCustomers.length === filteredCustomers.length) {
      setSelectedCustomers([]);
    } else {
      setSelectedCustomers(filteredCustomers.map((c: any) => c.id));
    }
  };

  const toggleSelectCustomer = (id: string) => {
    if (selectedCustomers.includes(id)) {
      setSelectedCustomers(selectedCustomers.filter(c => c !== id));
    } else {
      setSelectedCustomers([...selectedCustomers, id]);
    }
  };

  const handleSendWhatsApp = () => {
    const selectedData = filteredCustomers.filter((c: any) => selectedCustomers.includes(c.id));
    if (selectedData.length === 0) {
      toast.error("Please select at least one customer");
      return;
    }
    
    // Prepare data for WhatsApp page
    const contacts = selectedData.map((c: any) => ({
      name: c.name,
      phone: c.phone
    }));

    navigate("/dashboard/whatsapp", { state: { prefilledContacts: contacts } });
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6 bg-background/50 min-h-full backdrop-blur-sm">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
            <Users className="h-8 w-8 text-primary" />
            CRM & Customers
          </h1>
          <p className="text-muted-foreground mt-1">
            Manage your leads, track conversations, and monitor sales progress.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {selectedCustomers.length > 0 && (
            <>
              <DeleteConfirmDialog
                title="Delete Leads"
                description={`Are you sure you want to delete ${selectedCustomers.length} leads? This action cannot be undone.`}
                onConfirm={async () => {
                  await api.bulkDeleteCustomers(selectedCustomers);
                  toast.success("Leads deleted");
                  setSelectedCustomers([]);
                  queryClient.invalidateQueries({ queryKey: ["customers"] });
                }}
                trigger={
                  <Button variant="destructive" className="gap-2">
                    <Trash2 className="h-4 w-4" /> Delete ({selectedCustomers.length})
                  </Button>
                }
              />
              <Button 
                variant="secondary" 
                className="gap-2 bg-green-500/10 text-green-500 border-green-500/20 hover:bg-green-500/20"
                onClick={handleSendWhatsApp}
              >
                <Phone className="h-4 w-4" /> Send WhatsApp ({selectedCustomers.length})
              </Button>
            </>
          )}
          <Button 
            variant="outline"
            className="gap-2 border-green-500/20 text-green-500 hover:bg-green-500/10"
            onClick={() => {
              if (filteredCustomers.length === 0) {
                toast.error("No customers to outreach");
                return;
              }
              const contacts = filteredCustomers.map((c: any) => ({
                name: c.name,
                phone: c.phone
              }));
              navigate("/dashboard/whatsapp", { state: { prefilledContacts: contacts } });
            }}
          >
            <Phone className="h-4 w-4" /> Outreach All
          </Button>

          <Dialog>
            <DialogTrigger asChild>
              <Button className="gap-2 shadow-lg shadow-primary/20">
                <Plus className="h-4 w-4" /> Add Customer
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card/90 backdrop-blur-xl border-primary/10">
              <DialogHeader>
                <DialogTitle>Add New Customer</DialogTitle>
                <DialogDescription>Enter customer details manually to your CRM.</DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="cust-name">Full Name</Label>
                  <Input id="cust-name" placeholder="John Doe" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cust-phone">Phone Number</Label>
                  <Input id="cust-phone" placeholder="+1234567890" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="cust-company">Company (Optional)</Label>
                  <Input id="cust-company" placeholder="Acme Inc." />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => {}}>Cancel</Button>
                <Button onClick={() => {
                  const name = (document.getElementById('cust-name') as HTMLInputElement).value;
                  const phone = (document.getElementById('cust-phone') as HTMLInputElement).value;
                  const company = (document.getElementById('cust-company') as HTMLInputElement).value;
                  if (!name || !phone) {
                    toast.error("Name and Phone are required");
                    return;
                  }
                  api.bulkCreateCustomers([{ name, phone, company }]).then(() => {
                    toast.success("Customer added");
                    queryClient.invalidateQueries({ queryKey: ["customers"] });
                  });
                }}>Save Customer</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
          <Button variant="outline" size="icon" onClick={() => {
            // Simple CSV export
            const data = filteredCustomers.map((c: any) => `${c.name},${c.phone},${c.company || ''}`).join('\n');
            const blob = new Blob([`Name,Phone,Company\n${data}`], { type: 'text/csv' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `customers_${new Date().toISOString()}.csv`;
            a.click();
          }}>
            <Download className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/20 backdrop-blur-md border-primary/5">
          <CardHeader className="py-4">
            <CardDescription className="uppercase tracking-widest text-[10px] font-bold text-muted-foreground">Total Leads</CardDescription>
            <CardTitle className="text-3xl">{(customers || []).length}</CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-card/20 backdrop-blur-md border-green-500/10">
          <CardHeader className="py-4">
            <CardDescription className="uppercase tracking-widest text-[10px] font-bold text-green-500/70">Conversion Rate</CardDescription>
            <CardTitle className="text-3xl text-green-500">
              {customers?.length ? Math.round(((customers.filter((c: any) => c.status === 'sold').length) / customers.length) * 100) : 0}%
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-card/20 backdrop-blur-md border-blue-500/10">
          <CardHeader className="py-4">
            <CardDescription className="uppercase tracking-widest text-[10px] font-bold text-blue-500/70">Pending Outreach</CardDescription>
            <CardTitle className="text-3xl text-blue-500">
              {customers?.filter((c: any) => c.status === 'not_reached').length || 0}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search by name, phone or company..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 bg-card/30 border-primary/10 focus:border-primary/30 backdrop-blur-md"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px] bg-card/30 border-primary/10 backdrop-blur-md">
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent className="bg-card/90 backdrop-blur-xl">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="not_reached">Not Reached</SelectItem>
              <SelectItem value="reached">Reached</SelectItem>
              <SelectItem value="sold">Sold</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-xl border border-primary/10 bg-card/20 backdrop-blur-xl overflow-hidden shadow-2xl">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-[400px]">
              <Loader2 className="h-10 w-10 text-primary animate-spin mb-4" />
              <p className="text-muted-foreground">Hydrating leads data...</p>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[400px] text-center p-6">
              <div className="h-20 w-20 rounded-full bg-primary/5 flex items-center justify-center mb-4">
                <Users className="h-10 w-10 text-muted-foreground/30" />
              </div>
              <h3 className="text-xl font-semibold">No customers found</h3>
              <p className="text-muted-foreground max-w-sm mt-2">
                Your customer list is currently empty or no matches found for your filter. Try adding a new customer or changing filters.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="border-b border-primary/10 bg-primary/5">
                    <th className="px-6 py-4 w-[50px]">
                      <Checkbox 
                        checked={selectedCustomers.length === filteredCustomers.length && filteredCustomers.length > 0}
                        onCheckedChange={toggleSelectAll}
                      />
                    </th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Customer</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Contact Info</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Company</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider">Status</th>
                    <th className="px-6 py-4 font-semibold text-xs uppercase tracking-wider text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence mode="popLayout">
                    {filteredCustomers.map((customer: any, idx: number) => (
                      <motion.tr 
                        layout
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        key={customer.id}
                        className={`border-b border-primary/5 hover:bg-primary/5 transition-colors group ${selectedCustomers.includes(customer.id) ? 'bg-primary/5' : ''}`}
                      >
                        <td className="px-6 py-4">
                          <Checkbox 
                            checked={selectedCustomers.includes(customer.id)}
                            onCheckedChange={() => toggleSelectCustomer(customer.id)}
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3">
                            <div className="h-9 w-9 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-bold text-xs">
                              {customer.name.substring(0, 2).toUpperCase()}
                            </div>
                            <div>
                              <p className="font-semibold text-sm">{customer.name}</p>
                              <p className="text-[10px] text-muted-foreground mt-0.5">Added {new Date(customer.created_at).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 space-y-1">
                          <div className="flex items-center gap-1.5 text-xs">
                            <Phone className="h-3 w-3 text-muted-foreground" />
                            <span className="font-mono">{customer.phone}</span>
                          </div>
                          {customer.email && (
                            <div className="flex items-center gap-1.5 text-xs">
                              <Mail className="h-3 w-3 text-muted-foreground" />
                              <span className="truncate max-w-[150px]">{customer.email}</span>
                            </div>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          {customer.company ? (
                            <div className="flex items-center gap-1.5">
                              <Building2 className="h-3 w-3 text-muted-foreground" />
                              <span className="font-medium text-sm">{customer.company}</span>
                            </div>
                          ) : (
                            <span className="text-muted-foreground italic text-xs">No company</span>
                          )}
                        </td>
                        <td className="px-6 py-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" className="h-auto p-0 hover:bg-transparent">
                                {getStatusBadge(customer.status)}
                                <ChevronDown className="h-3 w-3 ml-1 text-muted-foreground" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent className="bg-card/90 backdrop-blur-xl border-primary/10">
                              <DropdownMenuItem onClick={() => statusMutation.mutate({ id: customer.id, status: "not_reached" })}>
                                <XCircle className="mr-2 h-4 w-4" /> Not Reached
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => statusMutation.mutate({ id: customer.id, status: "reached" })}>
                                <Clock className="mr-2 h-4 w-4" /> Reached
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => statusMutation.mutate({ id: customer.id, status: "sold" })}>
                                <ShoppingCart className="mr-2 h-4 w-4" /> Sold
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-primary transition-colors">
                              <Edit className="h-4 w-4" />
                            </Button>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="bg-card/90 backdrop-blur-xl border-primary/10">
                                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                <DropdownMenuSeparator className="bg-primary/10" />
                                <DropdownMenuItem className="gap-2">
                                  <Phone className="h-4 w-4" /> Call Client
                                </DropdownMenuItem>
                                <DropdownMenuItem className="gap-2">
                                  <ExternalLink className="h-4 w-4" /> View Map Listing
                                </DropdownMenuItem>
                                <DropdownMenuSeparator className="bg-primary/10" />
                                <DeleteConfirmDialog
                                  title="Delete Lead"
                                  description="Are you sure you want to delete this lead? This action cannot be undone."
                                  onConfirm={async () => {
                                    await api.deleteCustomer(customer.id);
                                    toast.success("Lead deleted");
                                    queryClient.invalidateQueries({ queryKey: ["customers"] });
                                  }}
                                  trigger={
                                    <div className="flex items-center gap-2 text-destructive px-2 py-1.5 text-sm hover:bg-destructive/10 cursor-pointer rounded-sm">
                                      <Trash2 className="h-4 w-4" /> Delete Lead
                                    </div>
                                  }
                                />
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
