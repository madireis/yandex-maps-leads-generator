import { Bell, ChevronDown, Plus, Search, User, LogOut, Settings as SettingsIcon, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useWorkspaces } from "@/contexts/WorkspaceContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { ScrollArea } from "@/components/ui/scroll-area";

export function TopBar() {
  const { user, logout } = useAuth();
  const { activeWorkspace, workspaces, setActiveWorkspace, addWorkspace } = useWorkspaces();
  const [searchQuery, setSearchQuery] = useState("");
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const navigate = useNavigate();

  const queryClient = useQueryClient();
  const { data: realNotifications = [] } = useQuery({
    queryKey: ["notifications"],
    queryFn: () => api.getNotifications(),
    refetchInterval: 10000,
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => api.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => api.markAllNotificationsRead(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/dashboard/jobs?q=${encodeURIComponent(searchQuery)}`);
  };

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkspaceName.trim()) return;
    try {
      await addWorkspace(newWorkspaceName);
      setNewWorkspaceName("");
      setIsDialogOpen(false);
      toast.success(`Workspace "${newWorkspaceName}" created successfully!`);
    } catch (err) {
      toast.error("Failed to create workspace");
    }
  };

  const unreadCount = realNotifications.filter(n => !n.is_read).length;

  const initials = user?.email?.substring(0, 2).toUpperCase() || "??";

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-card/80 backdrop-blur-sm px-4">
      <SidebarTrigger />

      {/* Workspace selector */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm font-medium hover:bg-muted transition-all active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-primary/20 shadow-sm bg-background/50 backdrop-blur-sm">
            <span className="flex h-5 w-5 items-center justify-center rounded bg-primary text-primary-foreground text-[10px] font-bold shadow-sm">
              {activeWorkspace?.name?.charAt(0) || "W"}
            </span>
            <span className="max-w-[100px] truncate">{activeWorkspace?.name || "Loading..."}</span>
            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground/60 transition-transform data-[state=open]:rotate-180" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-56 glass animate-in fade-in zoom-in-95 duration-200">
          <DropdownMenuLabel className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-widest px-3 py-2">
            Workspaces
          </DropdownMenuLabel>
          <DropdownMenuSeparator className="opacity-50" />
          {workspaces.map((ws) => (
            <DropdownMenuItem
              key={ws.id}
              onClick={() => setActiveWorkspace(ws)}
              className="group cursor-pointer flex items-center gap-3 px-3 py-2.5 rounded-md mx-1 my-0.5 focus:bg-primary/5 focus:text-primary transition-colors"
            >
              <div className={`flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-bold transition-all shadow-sm ${ws.id === activeWorkspace?.id ? 'bg-primary text-primary-foreground scale-100' : 'bg-muted text-muted-foreground group-hover:bg-primary/10'}`}>
                {ws.name.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className={`text-sm ${ws.id === activeWorkspace?.id ? 'font-semibold text-primary' : 'font-medium'}`}>{ws.name}</span>
                <span className="text-[10px] text-muted-foreground/60 capitalize">Member</span>
              </div>
              {ws.id === activeWorkspace?.id && (
                <div className="ml-auto">
                  <div className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                </div>
              )}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator className="opacity-50" />

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <DropdownMenuItem
                onSelect={(e) => e.preventDefault()}
                className="cursor-pointer text-primary font-semibold flex items-center gap-2 px-3 py-2.5 mx-1 focus:bg-primary/5 rounded-md"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/10">
                  <Plus className="h-3.5 w-3.5" />
                </div>
                <span className="text-sm">New Workspace</span>
              </DropdownMenuItem>
            </DialogTrigger>
            <DialogContent className="glass sm:max-w-[425px]">
              <form onSubmit={handleCreateWorkspace}>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    <Plus className="h-5 w-5 text-primary" />
                    Create Workspace
                  </DialogTitle>
                  <DialogDescription>
                    Workspaces help you organize your jobs and datasets by project or client.
                  </DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  <div className="grid gap-2">
                    <Label htmlFor="name">Workspace Name</Label>
                    <Input
                      id="name"
                      placeholder="e.g. Restaurant Prospecting"
                      value={newWorkspaceName}
                      onChange={(e) => setNewWorkspaceName(e.target.value)}
                      className="bg-background/50"
                      autoFocus
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" disabled={!newWorkspaceName.trim()}>Create Workspace</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </DropdownMenuContent>
      </DropdownMenu>

      <div className="flex-1" />

      {/* Search */}
      <form
        onSubmit={handleSearch}
        className="hidden md:flex items-center gap-2 rounded-md border bg-muted/30 px-3 py-1.5 text-sm text-muted-foreground w-64 focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/20 transition-all"
      >
        <Search className="h-4 w-4 shrink-0" />
        <input
          type="text"
          placeholder="Search jobs, datasets..."
          className="bg-transparent border-none outline-none w-full placeholder:text-muted-foreground/60"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <kbd className="ml-auto text-[10px] font-mono bg-muted/80 border px-1.5 py-0.5 rounded shadow-sm">↵</kbd>
      </form>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="relative rounded-md p-2 hover:bg-muted transition-colors outline-none">
            <Bell className="h-4 w-4 text-muted-foreground" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-primary animate-pulse shadow-[0_0_8px_rgba(37,99,235,0.5)]" />
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 glass p-0 overflow-hidden">
          <div className="p-4 border-b bg-muted/20">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Notifications</h3>
              {unreadCount > 0 && (
                <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-bold uppercase">
                  {unreadCount} New
                </span>
              )}
            </div>
          </div>
          <ScrollArea className="h-[300px]">
            <div className="flex flex-col">
              {realNotifications.length === 0 ? (
                <div className="p-8 text-center text-xs text-muted-foreground">
                  No notifications yet.
                </div>
              ) : realNotifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => !n.is_read && markReadMutation.mutate(n.id)}
                  className={`p-4 border-b last:border-0 hover:bg-muted/30 transition-colors cursor-pointer relative ${!n.is_read ? 'bg-primary/[0.02]' : ''}`}
                >
                  {!n.is_read && <div className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1 h-8 bg-primary rounded-full" />}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <span className={`text-sm ${!n.is_read ? 'font-bold' : 'font-medium'}`}>{n.title}</span>
                      <span className="text-[10px] text-muted-foreground">{new Date(n.created_at).toLocaleDateString()}</span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                    {n.link && (
                      <Link to={n.link} className="text-[10px] text-primary hover:underline mt-1 inline-block">
                        View details
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          <div className="p-2 border-t bg-muted/10 text-center">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs text-muted-foreground hover:text-primary"
              onClick={() => markAllReadMutation.mutate()}
              disabled={unreadCount === 0 || markAllReadMutation.isPending}
            >
              {markAllReadMutation.isPending ? "Marking all as read..." : "Mark all as read"}
            </Button>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground text-xs font-medium hover:ring-2 hover:ring-primary/20 transition-all outline-none">
            <Avatar className="h-8 w-8">
              <AvatarFallback className="bg-primary text-primary-foreground text-[10px]">{initials}</AvatarFallback>
            </Avatar>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">Account</p>
              <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild>
            <Link to="/dashboard/settings" className="cursor-pointer w-full flex items-center">
              <SettingsIcon className="mr-2 h-4 w-4" />
              <span>Settings</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link to="/dashboard/api-keys" className="cursor-pointer w-full flex items-center">
              <User className="mr-2 h-4 w-4" />
              <span>Profile & Keys</span>
            </Link>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={logout} className="text-destructive focus:text-destructive cursor-pointer">
            <LogOut className="mr-2 h-4 w-4" />
            <span>Log out</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
