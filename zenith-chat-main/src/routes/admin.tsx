import { createFileRoute, Link } from "@tanstack/react-router";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Users, MessageSquare, AlertTriangle, Activity, TrendingUp, TrendingDown,
  Search, MoreVertical, Shield, Ban, Trash2, Eye, MapPin, Smartphone,
  LayoutDashboard, UserCog, Flag, FileWarning, ScrollText, ArrowUpRight,
} from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin · NebulaChat" }, { name: "description", content: "Admin dashboard" }] }),
  component: Admin,
});

const stats = [
  { label: "Total users", value: "184,392", delta: "+12.4%", up: true, icon: Users, color: "from-[var(--neon)] to-[var(--primary)]" },
  { label: "Active now", value: "42,118", delta: "+3.1%", up: true, icon: Activity, color: "from-[var(--neon-2)] to-[var(--neon)]" },
  { label: "Messages today", value: "8.4M", delta: "+18%", up: true, icon: MessageSquare, color: "from-[var(--primary)] to-[var(--neon-2)]" },
  { label: "Open reports", value: "27", delta: "-22%", up: false, icon: AlertTriangle, color: "from-destructive to-[var(--neon)]" },
];

const users = [
  { name: "Aurora Lin", email: "aurora@nebula.chat", role: "User", status: "Active", joined: "Jan 12, 2024", country: "US" },
  { name: "Kai Nakamura", email: "kai@nebula.chat", role: "Pro", status: "Active", joined: "Mar 4, 2024", country: "JP" },
  { name: "Mira Cohen", email: "mira@nebula.chat", role: "Admin", status: "Active", joined: "Aug 1, 2023", country: "IL" },
  { name: "Sienna Park", email: "sienna@nebula.chat", role: "User", status: "Suspended", joined: "Feb 22, 2024", country: "KR" },
  { name: "Theo Castillo", email: "theo@nebula.chat", role: "User", status: "Active", joined: "Jun 9, 2024", country: "MX" },
  { name: "Liam O'Brien", email: "liam@nebula.chat", role: "Pro", status: "Banned", joined: "Sep 14, 2024", country: "IE" },
];

const reports = [
  { user: "Anonymous", target: "@spamuser24", reason: "Spam / promotional", severity: "high", time: "5m ago" },
  { user: "Aurora Lin", target: "@trolll", reason: "Harassment", severity: "high", time: "1h ago" },
  { user: "Kai Nakamura", target: "Group: Crypto Hub", reason: "Illegal content", severity: "medium", time: "2h ago" },
  { user: "Mira Cohen", target: "@adbot", reason: "Bot behavior", severity: "low", time: "1d ago" },
];

const navItems = [
  { id: "overview", icon: LayoutDashboard, label: "Overview" },
  { id: "users", icon: UserCog, label: "Users" },
  { id: "reports", icon: Flag, label: "Reports" },
  { id: "moderation", icon: Shield, label: "Moderation" },
  { id: "logs", icon: ScrollText, label: "Login logs" },
  { id: "spam", icon: FileWarning, label: "Spam detection" },
];

function Admin() {
  const [section, setSection] = useState("overview");
  const [query, setQuery] = useState("");

  return (
    <div className="relative min-h-screen flex">
      <div className="pointer-events-none fixed inset-0 gradient-mesh opacity-30 -z-10" />

      <aside className="hidden md:flex w-64 flex-col glass border-r border-border/50 p-5 sticky top-0 h-screen">
        <Logo />
        <div className="mt-2 text-xs text-muted-foreground">Admin Console</div>
        <nav className="mt-8 flex-1 space-y-1">
          {navItems.map(n => (
            <button
              key={n.id}
              onClick={() => setSection(n.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition ${
                section === n.id ? "bg-gradient-to-r from-[var(--neon)]/20 to-[var(--primary)]/20 text-foreground" : "text-muted-foreground hover:bg-accent/50"
              }`}
            >
              <n.icon className="h-4 w-4" /> {n.label}
            </button>
          ))}
        </nav>
        <div className="space-y-2">
          <Link to="/" className="block text-xs text-muted-foreground hover:text-foreground">← Back to site</Link>
        </div>
      </aside>

      <main className="flex-1 min-w-0">
        <header className="sticky top-0 z-20 glass border-b border-border/50 px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold capitalize">{section}</h1>
            <p className="text-xs text-muted-foreground">Real-time view of platform health.</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search users, reports…"
                className="h-9 w-64 pl-9 pr-3 rounded-full bg-input/50 border border-border focus:border-[var(--neon)] focus:outline-none focus:ring-2 focus:ring-[var(--neon)]/30 text-sm"
              />
            </div>
            <ThemeToggle />
            <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=admin" className="h-9 w-9 rounded-full ring-2 ring-[var(--neon)]" alt="" />
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* Stats */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {stats.map(s => (
              <div key={s.label} className="glass rounded-2xl p-5 hover:glow-neon transition">
                <div className="flex items-start justify-between">
                  <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${s.color} text-white flex items-center justify-center`}>
                    <s.icon className="h-5 w-5" />
                  </div>
                  <span className={`text-xs inline-flex items-center gap-1 ${s.up ? "text-[var(--success)]" : "text-destructive"}`}>
                    {s.up ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />} {s.delta}
                  </span>
                </div>
                <div className="mt-4 text-2xl font-bold">{s.value}</div>
                <div className="text-xs text-muted-foreground mt-1">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold">Message volume</h3>
                  <p className="text-xs text-muted-foreground">Last 7 days</p>
                </div>
                <button className="text-xs text-[var(--neon)] inline-flex items-center gap-1 hover:underline">View report <ArrowUpRight className="h-3 w-3" /></button>
              </div>
              <AreaChart />
            </div>
            <div className="glass rounded-2xl p-6">
              <h3 className="font-semibold">Active users</h3>
              <p className="text-xs text-muted-foreground mb-4">By region</p>
              <div className="space-y-3">
                {[
                  { region: "Americas", v: 78, c: "from-[var(--neon)] to-[var(--primary)]" },
                  { region: "EMEA", v: 64, c: "from-[var(--neon-2)] to-[var(--neon)]" },
                  { region: "Asia Pacific", v: 92, c: "from-[var(--primary)] to-[var(--neon-2)]" },
                  { region: "Africa", v: 32, c: "from-destructive to-[var(--neon)]" },
                ].map(r => (
                  <div key={r.region}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-muted-foreground">{r.region}</span>
                      <span className="font-medium">{r.v}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-muted overflow-hidden">
                      <div className={`h-full rounded-full bg-gradient-to-r ${r.c}`} style={{ width: `${r.v}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Users table */}
          <div className="glass rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between p-5 border-b border-border/50">
              <div>
                <h3 className="font-semibold">User management</h3>
                <p className="text-xs text-muted-foreground">Manage accounts, roles, and access.</p>
              </div>
              <div className="flex gap-2">
                {["All", "Active", "Suspended", "Banned"].map((t, i) => (
                  <button key={t} className={`px-3 py-1.5 rounded-full text-xs transition ${i === 0 ? "bg-foreground text-background" : "glass"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground bg-muted/30">
                  <tr>
                    <Th>User</Th><Th>Role</Th><Th>Status</Th><Th>Country</Th><Th>Joined</Th><Th>Actions</Th>
                  </tr>
                </thead>
                <tbody>
                  {users.filter(u => u.name.toLowerCase().includes(query.toLowerCase()) || u.email.toLowerCase().includes(query.toLowerCase())).map(u => (
                    <tr key={u.email} className="border-t border-border/50 hover:bg-accent/30 transition">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=${u.name}`} className="h-9 w-9 rounded-full" alt="" />
                          <div>
                            <div className="font-medium">{u.name}</div>
                            <div className="text-xs text-muted-foreground">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3"><span className="text-xs glass rounded-full px-2 py-1">{u.role}</span></td>
                      <td className="px-5 py-3"><StatusPill status={u.status} /></td>
                      <td className="px-5 py-3 text-muted-foreground">{u.country}</td>
                      <td className="px-5 py-3 text-muted-foreground">{u.joined}</td>
                      <td className="px-5 py-3">
                        <div className="flex gap-1">
                          <IconAction icon={Eye} />
                          <IconAction icon={Ban} />
                          <IconAction icon={Trash2} danger />
                          <IconAction icon={MoreVertical} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Reports + login logs */}
          <div className="grid lg:grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-5">
              <h3 className="font-semibold mb-1">Recent reports</h3>
              <p className="text-xs text-muted-foreground mb-4">Content moderation queue</p>
              <div className="space-y-2">
                {reports.map((r, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent/40 transition">
                    <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                      r.severity === "high" ? "bg-destructive/20 text-destructive" :
                      r.severity === "medium" ? "bg-[var(--neon-2)]/20 text-[var(--neon-2)]" :
                      "bg-muted text-muted-foreground"
                    }`}>
                      <Flag className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{r.target}</div>
                      <div className="text-xs text-muted-foreground">{r.reason} · {r.time}</div>
                    </div>
                    <button className="text-xs px-3 py-1.5 rounded-full glass hover:bg-accent">Review</button>
                  </div>
                ))}
              </div>
            </div>
            <div className="glass rounded-2xl p-5">
              <h3 className="font-semibold mb-1">Login logs & devices</h3>
              <p className="text-xs text-muted-foreground mb-4">Recent sign-ins · IP tracking</p>
              <div className="space-y-2">
                {[
                  { user: "aurora@nebula.chat", ip: "172.58.41.22", loc: "San Francisco, US", device: "Chrome / macOS", suspicious: false },
                  { user: "kai@nebula.chat", ip: "203.0.113.42", loc: "Tokyo, JP", device: "Safari / iOS", suspicious: false },
                  { user: "spam24@nebula.chat", ip: "45.93.201.7", loc: "Unknown", device: "curl/8.4", suspicious: true },
                  { user: "theo@nebula.chat", ip: "189.244.12.5", loc: "Mexico City, MX", device: "Firefox / Linux", suspicious: false },
                ].map((l, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent/40 transition">
                    <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${l.suspicious ? "bg-destructive/20 text-destructive" : "bg-accent"}`}>
                      <Smartphone className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{l.user}</div>
                      <div className="text-xs text-muted-foreground inline-flex items-center gap-1.5">
                        <MapPin className="h-3 w-3" /> {l.loc} · {l.ip} · {l.device}
                      </div>
                    </div>
                    {l.suspicious && <span className="text-[10px] uppercase tracking-wider bg-destructive/20 text-destructive px-2 py-1 rounded-full">Flagged</span>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left font-medium px-5 py-3">{children}</th>;
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    Active: "bg-[var(--success)]/20 text-[var(--success)]",
    Suspended: "bg-[var(--neon-2)]/20 text-[var(--neon-2)]",
    Banned: "bg-destructive/20 text-destructive",
  };
  return <span className={`text-xs rounded-full px-2.5 py-1 ${map[status] ?? "glass"}`}>{status}</span>;
}

function IconAction({ icon: Icon, danger }: { icon: typeof Eye; danger?: boolean }) {
  return (
    <button className={`h-8 w-8 rounded-lg hover:bg-accent transition flex items-center justify-center ${danger ? "text-destructive" : "text-muted-foreground hover:text-foreground"}`}>
      <Icon className="h-4 w-4" />
    </button>
  );
}

function AreaChart() {
  // simple SVG area chart
  const data = [42, 58, 51, 78, 64, 82, 95];
  const max = 100;
  const w = 600, h = 180, pad = 16;
  const step = (w - pad * 2) / (data.length - 1);
  const points = data.map((v, i) => `${pad + i * step},${h - pad - (v / max) * (h - pad * 2)}`);
  const path = `M ${points[0]} ${points.map(p => `L ${p}`).join(" ")}`;
  const area = `${path} L ${pad + (data.length - 1) * step},${h - pad} L ${pad},${h - pad} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-44">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="oklch(0.78 0.22 295)" stopOpacity="0.6" />
          <stop offset="100%" stopColor="oklch(0.78 0.22 295)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#g)" />
      <path d={path} fill="none" stroke="oklch(0.78 0.22 295)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => {
        const [x, y] = p.split(",").map(Number);
        return <circle key={i} cx={x} cy={y} r="3.5" fill="oklch(0.14 0.02 270)" stroke="oklch(0.78 0.22 295)" strokeWidth="2" />;
      })}
      {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
        <text key={i} x={pad + i * step} y={h - 2} textAnchor="middle" fontSize="10" fill="currentColor" opacity="0.5">{d}</text>
      ))}
    </svg>
  );
}
