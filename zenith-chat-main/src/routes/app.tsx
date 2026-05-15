import { createFileRoute, Link, Outlet, useRouterState } from "@tanstack/react-router";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Home, MessageCircle, Users, Phone, Bell, Settings, LogOut, Search,
} from "lucide-react";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "NebulaChat" }, { name: "description", content: "Your conversations" }] }),
  component: AppLayout,
});

type NavItem = { to: string; icon: typeof Home; label: string; exact?: boolean };
const navItems: NavItem[] = [
  { to: "/app", icon: Home, label: "Home", exact: true },
  { to: "/app/chats", icon: MessageCircle, label: "Chats" },
  { to: "/app/groups", icon: Users, label: "Groups" },
  { to: "/app/calls", icon: Phone, label: "Calls" },
  { to: "/app/notifications", icon: Bell, label: "Alerts" },
  { to: "/app/settings", icon: Settings, label: "Settings" },
];

import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";

function AppLayout() {
  const path = useRouterState({ select: s => s.location.pathname });
  const { user, loading, logout } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      nav({ to: "/login" });
    }
  }, [user, loading, nav]);

  if (loading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center glass">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-[var(--neon)]"></div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="relative h-screen flex overflow-hidden">
      <div className="pointer-events-none fixed inset-0 gradient-mesh opacity-30 -z-10" />

      {/* Left rail */}
      <aside className="hidden md:flex w-[76px] flex-col items-center py-5 glass border-r border-border/50 z-20">
        <Logo withText={false} />
        <nav className="mt-8 flex-1 flex flex-col gap-2">
          {navItems.map(item => {
            const active = item.exact ? path === item.to : path.startsWith(item.to);
            return (
              <Link
                key={item.to}
                to={item.to as any}
                className={`group relative h-11 w-11 flex items-center justify-center rounded-xl transition-all ${
                  active ? "bg-gradient-to-br from-[var(--neon)] to-[var(--primary)] text-white glow-primary" : "hover:bg-accent/50 text-muted-foreground hover:text-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="absolute left-full ml-3 px-2 py-1 rounded-md text-xs glass-strong opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition z-50">
                  {item.label}
                </span>
              </Link>
            );
          })}
        </nav>
        <div className="flex flex-col gap-2 items-center">
          <ThemeToggle />
          <button 
            onClick={() => { logout(); nav({ to: "/login" }); }}
            className="h-11 w-11 flex items-center justify-center rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition"
          >
            <LogOut className="h-5 w-5" />
          </button>
          <div className="relative">
            <img 
              src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} 
              alt={user.name} 
              className="h-9 w-9 rounded-full ring-2 ring-[var(--neon)] bg-muted" 
            />
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[var(--success)] ring-2 ring-background" />
          </div>
        </div>
      </aside>

      <Outlet />

      {/* Mobile bottom nav */}
      <nav className="md:hidden fixed bottom-3 left-3 right-3 z-40 glass-strong rounded-2xl px-2 py-2 flex justify-around">
        {navItems.slice(0, 5).map(item => {
          const active = item.exact ? path === item.to : path.startsWith(item.to);
          return (
            <Link key={item.to} to={item.to as any} className={`h-10 w-10 rounded-xl flex items-center justify-center transition ${active ? "bg-gradient-to-br from-[var(--neon)] to-[var(--primary)] text-white" : "text-muted-foreground"}`}>
              <item.icon className="h-5 w-5" />
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

import axios from "axios";
import { useSocket } from "../context/SocketContext";

export function ChatListPanel({ active }: { active?: string }) {
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const { onlineUsers, socket } = useSocket();

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await axios.get("/users");
        setUsers(res.data);
      } catch (error) {
        console.error("Failed to fetch users", error);
      }
    };
    fetchUsers();
  }, []);

  const { user: currentUser } = useAuth();

  // Request browser notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (newMessage: any) => {
      const senderId = String(newMessage.senderId);

      // Update the users list state locally — no API re-fetch needed
      setUsers(prev => {
        const exists = prev.some(u => String(u.id) === senderId);
        if (!exists) {
          // New sender not in list yet — re-fetch once
          axios.get("/users").then(res => setUsers(res.data)).catch(console.error);
          return prev;
        }

        return prev
          .map(u => {
            if (String(u.id) === senderId) {
              const isActiveChat = String(active) === senderId;
              return {
                ...u,
                lastMessage: newMessage.message || "📎 Attachment",
                time: new Date(newMessage.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
                unread: isActiveChat ? 0 : (u.unread || 0) + 1,
              };
            }
            return u;
          })
          // Move the sender to the top of the list
          .sort((a, b) => (String(a.id) === senderId ? -1 : String(b.id) === senderId ? 1 : 0));
      });

      // Fire browser notification if tab is not focused or not in that chat
      if (document.hidden || String(active) !== senderId) {
        const sender = users.find(u => String(u.id) === senderId);
        if (sender && "Notification" in window && Notification.permission === "granted") {
          new Notification(`New message from ${sender.name}`, {
            body: newMessage.message || "Sent an attachment",
            icon: sender.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${sender.username}`,
            tag: senderId,
          });
        }
      }
    };

    // When we open a chat and mark messages seen, clear the unread badge for that user
    const handleMarkedSeen = ({ senderId }: { senderId: string }) => {
      setUsers(prev => prev.map(u => u.id === senderId ? { ...u, unread: 0 } : u));
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("markedSeen", handleMarkedSeen);
    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("markedSeen", handleMarkedSeen);
    };
  }, [socket, active, users, currentUser]);

  useEffect(() => {
    if (active) {
      setUsers(prev => prev.map(u => u.id === active ? { ...u, unread: 0 } : u));
    }
  }, [active]);

  const filteredUsers = users.filter(u => {
    if (search.trim()) {
      return u.name.toLowerCase().includes(search.toLowerCase()) || u.username.toLowerCase().includes(search.toLowerCase());
    }
    // If no search, only show users we have chatted with
    return u.lastMessage || u.unread > 0;
  });

  return (
    <div className="w-full md:w-[340px] flex-shrink-0 glass border-r border-border/50 flex flex-col h-full">
      <div className="p-4 border-b border-border/50">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-xl font-semibold">Messages</h2>
          <button className="h-8 w-8 rounded-full bg-gradient-to-br from-[var(--neon)] to-[var(--primary)] text-white flex items-center justify-center text-lg leading-none">+</button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search people, messages…" 
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-input/50 border border-border focus:border-[var(--neon)] focus:outline-none focus:ring-2 focus:ring-[var(--neon)]/30 text-sm" 
          />
        </div>
        <div className="flex gap-2 mt-3 text-xs">
          {["All", "Unread", "Groups", "Pinned"].map((t, i) => (
            <button key={t} className={`px-3 py-1.5 rounded-full transition ${i === 0 ? "bg-foreground text-background" : "glass hover:bg-accent/50"}`}>{t}</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filteredUsers.length === 0 && (
          <div className="p-6 text-center text-sm text-muted-foreground">
            {search ? "No users found." : "No active chats. Search to start one!"}
          </div>
        )}
        {filteredUsers.map(c => {
          const isOnline = onlineUsers.includes(c.id);
          return (
            <Link
              key={c.id}
              to="/app/chats/$id"
              params={{ id: c.id }}
              className={`flex items-center gap-3 px-4 py-3 hover:bg-accent/50 transition border-l-2 ${active === c.id ? "bg-accent/50 border-[var(--neon)]" : "border-transparent"}`}
            >
              <div className="relative shrink-0">
                <img src={c.avatar} alt={c.name} className="h-12 w-12 rounded-full bg-muted" />
                {isOnline && <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[var(--success)] ring-2 ring-card" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium truncate">{c.name}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">{c.time}</span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5">
                  <span className={`text-xs truncate ${c.typing ? "text-[var(--neon)]" : "text-muted-foreground"}`}>
                    {c.typing ? "typing…" : (c.lastMessage || "Start a conversation")}
                  </span>
                  {c.unread > 0 && (
                    <span className="text-[10px] font-semibold bg-gradient-to-br from-[var(--neon)] to-[var(--primary)] text-white rounded-full h-5 min-w-5 px-1.5 flex items-center justify-center">{c.unread}</span>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
