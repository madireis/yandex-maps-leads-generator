import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuth } from "@/contexts/AuthContext";
import { LogOut, User, Shield, HardDrive, Save, Loader2, Check } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { user, logout, updateUser } = useAuth();
  const [fullName, setFullName] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [hasSavedProfile, setHasSavedProfile] = useState(false);

  useEffect(() => {
    if (user?.full_name) {
      setFullName(user.full_name);
    }
  }, [user]);

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await updateUser({ full_name: fullName });
      setHasSavedProfile(true);
      toast.success("Profile updated successfully");
      setTimeout(() => setHasSavedProfile(false), 2000);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update profile";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-3xl text-foreground">
      <div className="flex items-center justify-between pb-2 border-b">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage your account and workspace</p>
        </div>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile" className="gap-2"><User className="h-4 w-4" /> Profile</TabsTrigger>
          <TabsTrigger value="workspace" className="gap-2"><Shield className="h-4 w-4" /> Workspace</TabsTrigger>
          <TabsTrigger value="retention" className="gap-2"><HardDrive className="h-4 w-4" /> Data Retention</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6 mt-6">
          <form onSubmit={handleUpdateProfile} className="rounded-xl border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Profile Information</h3>
              <Button type="submit" size="sm" disabled={isSaving || fullName === user?.full_name} className="gap-2">
                {isSaving ? <Loader2 className="h-3 w-3 animate-spin" /> : hasSavedProfile ? <Check className="h-3 w-3" /> : <Save className="h-3 w-3" />}
                {hasSavedProfile ? "Saved" : "Save Changes"}
              </Button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>ID</Label>
                <Input defaultValue={user?.id.toString() || ""} disabled className="bg-muted/50" />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input defaultValue={user?.email || ""} disabled className="bg-muted/50" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your display name"
                />
              </div>
            </div>
            <p className="text-xs text-muted-foreground italic">Update your public profile information.</p>
          </form>

          <div className="rounded-xl border border-destructive/20 bg-destructive/5 p-6 shadow-sm space-y-5">
            <h3 className="text-sm font-medium text-destructive">Danger Zone</h3>
            <p className="text-sm text-muted-foreground">Once you delete your account, there is no going back. Please be certain.</p>
            <Button variant="destructive" size="sm" disabled>Delete Account</Button>
          </div>
        </TabsContent>

        <TabsContent value="workspace" className="space-y-6 mt-6">
          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Workspace Settings</h3>
              <Button size="sm" variant="outline" className="gap-2" disabled>
                <Shield className="h-3 w-3" />
                Manage Members
              </Button>
            </div>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Workspace Name</Label>
                <Input defaultValue={`${(user?.email || "User").split('@')[0]}'s Workspace`} />
              </div>
              <div className="space-y-2">
                <Label>Workspace ID</Label>
                <code className="text-xs font-mono text-muted-foreground bg-muted p-3 rounded block uppercase border">
                  {user?.id ? `WS-USER-${user.id}` : "GENERIC-WS"}
                </code>
              </div>
            </div>
            <div className="pt-2 border-t mt-4 flex justify-end">
              <Button size="sm" className="gap-2">
                <Save className="h-3 w-3" />
                Save Workspace
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="retention" className="space-y-6 mt-6">
          <div className="rounded-xl border bg-card p-6 shadow-sm space-y-5 border-blue-500/20 bg-blue-500/5">
            <h3 className="text-sm font-medium">Data Retention Policy</h3>
            <p className="text-sm text-muted-foreground">Configure how long extracted data is stored.</p>
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-blue-500/10 pb-4">
                <div>
                  <p className="text-sm font-medium">Dataset retention</p>
                  <p className="text-xs text-muted-foreground">How long datasets are kept after creation</p>
                </div>
                <select className="border rounded-md px-3 py-1.5 text-sm bg-background">
                  <option>7 days</option>
                  <option selected>30 days (default)</option>
                  <option>90 days</option>
                  <option>Unlimited (Enterprise)</option>
                </select>
              </div>
              <div className="flex items-center justify-between border-b border-blue-500/10 pb-4">
                <div>
                  <p className="text-sm font-medium">Auto-delete logs</p>
                  <p className="text-xs text-muted-foreground">Remove job logs after retention period</p>
                </div>
                <Switch defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Export redaction</p>
                  <p className="text-xs text-muted-foreground">Strip PII from exports automatically</p>
                </div>
                <Switch />
              </div>
            </div>
            <div className="pt-2 border-t border-blue-500/10 mt-4 flex justify-end">
              <Button size="sm" className="gap-2">
                <Save className="h-3 w-3" />
                Update Policy
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
