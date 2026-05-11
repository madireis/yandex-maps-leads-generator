import { StatCard } from "@/components/dashboard/StatCard";
import { CreditCard, TrendingUp, AlertTriangle, Zap } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const usageOverTime = [
  { date: "Mar 1", credits: 420 },
  { date: "Mar 5", credits: 1200 },
  { date: "Mar 10", credits: 2800 },
  { date: "Mar 15", credits: 4100 },
  { date: "Mar 20", credits: 6500 },
  { date: "Mar 25", credits: 8620 },
];

const jobBreakdown = [
  { name: "Moscow restaurants full scan", credits: 2400, cost: "$4.20" },
  { name: "SPB hotels with reviews", credits: 1800, cost: "$3.10" },
  { name: "Vladivostok all businesses", credits: 1600, cost: "$11.40" },
  { name: "Sochi hotels premium", credits: 1200, cost: "$5.80" },
  { name: "Krasnodar restaurants", credits: 900, cost: "$3.60" },
  { name: "Other (3 jobs)", credits: 720, cost: "$2.40" },
];

export default function UsagePage() {
  return (
    <div className="p-6 space-y-6 max-w-7xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Usage & Billing</h1>
        <p className="text-sm text-muted-foreground mt-1">Track your credit consumption and costs</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard icon={CreditCard} label="Credits Used" value="8,620" change="of 60,000 included" changeType="neutral" />
        <StatCard icon={TrendingUp} label="Credits Remaining" value="51,380" change="Resets in 6 days" changeType="positive" />
        <StatCard icon={AlertTriangle} label="Overages" value="$0.00" change="No overages this period" changeType="positive" />
        <StatCard icon={Zap} label="Current Spend" value="$30.50" change="Pro plan: $299/mo" changeType="neutral" />
      </div>

      {/* Usage chart */}
      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <h3 className="text-sm font-medium mb-4">Credit usage over time</h3>
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={usageOverTime}>
            <defs>
              <linearGradient id="usageGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(221, 83%, 53%)" stopOpacity={0.15} />
                <stop offset="95%" stopColor="hsl(221, 83%, 53%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(214, 32%, 91%)" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} stroke="hsl(215, 16%, 47%)" />
            <YAxis tick={{ fontSize: 12 }} stroke="hsl(215, 16%, 47%)" />
            <Tooltip />
            <Area type="monotone" dataKey="credits" stroke="hsl(221, 83%, 53%)" fill="url(#usageGrad)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Per-job breakdown */}
      <div className="rounded-xl border bg-card shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b bg-muted/30">
          <h3 className="text-sm font-medium">Usage breakdown by job</h3>
        </div>
        <div className="divide-y">
          {jobBreakdown.map((j) => (
            <div key={j.name} className="flex items-center px-4 py-3">
              <span className="text-sm font-medium flex-1">{j.name}</span>
              <span className="text-sm font-mono mr-6">{j.credits.toLocaleString()} credits</span>
              <span className="text-sm font-medium w-20 text-right">{j.cost}</span>
            </div>
          ))}
        </div>
      </div>

      {/* How credits work */}
      <div className="rounded-xl border bg-card p-5 shadow-sm">
        <h3 className="text-sm font-medium mb-3">How credits work</h3>
        <div className="text-sm text-muted-foreground space-y-2">
          <p>• <strong className="text-foreground">1 standard place = 1 credit.</strong> Most listings use 1 credit.</p>
          <p>• <strong className="text-foreground">High-friction places = 3 credits.</strong> Flagged in preview when possible.</p>
          <p>• <strong className="text-foreground">Reviews are billed separately.</strong> 1 credit per 100 reviews.</p>
          <p>• <strong className="text-foreground">Overages:</strong> $6 per extra 10k places (Pro plan).</p>
        </div>
      </div>
    </div>
  );
}
