import { createFileRoute } from "@tanstack/react-router";
import { chats } from "@/lib/mock-data";
import { Users, Plus, Hash, Lock, BellRing } from "lucide-react";

export const Route = createFileRoute("/app/groups")({
  component: GroupsPage,
});

const groups = chats.filter(c => c.type === "group");

function GroupsPage() {
  return (
    <main className="flex-1 overflow-y-auto scrollbar-thin">
      <div className="max-w-6xl mx-auto p-6 md:p-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Groups</h1>
            <p className="text-muted-foreground mt-1">Spaces for teams, friends, and communities.</p>
          </div>
          <button className="inline-flex h-11 items-center gap-2 px-5 rounded-full bg-gradient-to-r from-[var(--neon)] to-[var(--primary)] text-white text-sm glow-primary">
            <Plus className="h-4 w-4" /> New group
          </button>
        </div>

        {/* Featured group banner */}
        <div className="relative rounded-3xl overflow-hidden glass-strong p-8 md:p-10 mb-8">
          <div className="absolute inset-0 gradient-mesh opacity-50" />
          <div className="relative flex flex-col md:flex-row md:items-end gap-6 justify-between">
            <div>
              <div className="text-xs text-[var(--neon)] uppercase tracking-wider font-semibold">Featured</div>
              <h2 className="text-3xl font-bold mt-2">Design Crew</h2>
              <p className="text-muted-foreground mt-2 max-w-md">A close-knit space for designers shipping beautiful products. 24 members · 3 online</p>
              <div className="flex -space-x-2 mt-4">
                {[1,2,3,4,5].map(i => (
                  <img key={i} src={`https://api.dicebear.com/7.x/avataaars/svg?seed=g${i}`} className="h-9 w-9 rounded-full ring-2 ring-card" alt="" />
                ))}
                <div className="h-9 w-9 rounded-full glass ring-2 ring-card flex items-center justify-center text-xs">+19</div>
              </div>
            </div>
            <button className="inline-flex h-11 items-center gap-2 px-5 rounded-full bg-foreground text-background text-sm">
              <Users className="h-4 w-4" /> Open group
            </button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map(g => (
            <div key={g.id} className="glass rounded-2xl p-5 hover:glow-neon transition group">
              <div className="flex items-start gap-3">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[var(--neon)]/40 to-[var(--neon-2)]/40 flex items-center justify-center">
                  <Hash className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold truncate">{g.name}</div>
                  <div className="text-xs text-muted-foreground truncate">{g.lastMessage}</div>
                </div>
                {g.unread > 0 && <span className="text-[10px] font-semibold bg-gradient-to-br from-[var(--neon)] to-[var(--primary)] text-white rounded-full h-5 min-w-5 px-1.5 flex items-center justify-center">{g.unread}</span>}
              </div>
              <div className="flex gap-3 mt-4 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1"><Users className="h-3 w-3" /> 24</span>
                <span className="inline-flex items-center gap-1"><Lock className="h-3 w-3" /> Private</span>
                <span className="inline-flex items-center gap-1"><BellRing className="h-3 w-3" /> Muted</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
