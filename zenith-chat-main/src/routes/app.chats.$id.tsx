import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ChatListPanel } from "./app";
import {
  Phone, Video, MoreVertical, Pin, Search, Smile, Paperclip, Image as ImageIcon,
  Mic, Send, Reply, Forward, Check, CheckCheck, Play, Sparkles, X, StopCircle, User, FileText,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { useSocket } from "../context/SocketContext";
import { useAuth } from "../context/AuthContext";
import EmojiPicker from 'emoji-picker-react';

export const Route = createFileRoute("/app/chats/$id")({
  component: ChatRoom,
});

function ChatRoom() {
  const { id } = Route.useParams();
  const nav = useNavigate();
  const [chatUser, setChatUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [draft, setDraft] = useState("");
  const [showInfo, setShowInfo] = useState(true);
  const [showProfile, setShowProfile] = useState(false);
  const [remoteTyping, setRemoteTyping] = useState(false);
  const [replyingTo, setReplyingTo] = useState<any>(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isUploading, setIsUploading] = useState(false);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { socket, onlineUsers } = useSocket();
  const { user: currentUser } = useAuth();

  useEffect(() => {
    // Fetch chat user info
    axios.get(`/users/${id}`).then(res => setChatUser(res.data)).catch(console.error);
    // Fetch messages
    axios.get(`/messages/${id}`).then(res => setMessages(res.data)).catch(console.error);
    // Mark seen on load and emit socket event so sidebar updates
    axios.post(`/messages/seen/${id}`).then(() => {
      // Notify socket listeners (sidebar) that we've read this user's messages
      if (socket) {
        socket.emit("markedSeen", { senderId: id });
      }
    }).catch(console.error);
  }, [id, socket]);

  useEffect(() => {
    if (!socket) return;

    const handleNewMessage = (newMessage: any) => {
      // Use String() to avoid ObjectId vs string type mismatch issues
      const msgSenderId = String(newMessage.senderId);
      const msgReceiverId = String(newMessage.receiverId);
      const chatId = String(id);
      const myId = String(currentUser?._id);

      // Message belongs to THIS chat if it's between us and the chatted user
      const isFromThem = msgSenderId === chatId && msgReceiverId === myId;
      const isFromMe = msgSenderId === myId && msgReceiverId === chatId;

      if (isFromThem || isFromMe) {
        setMessages(prev => {
          // Avoid duplicates
          if (prev.some(m => String(m._id) === String(newMessage._id))) return prev;
          return [...prev, newMessage];
        });
        // If they sent it to us and we're actively in this chat → auto mark seen
        if (isFromThem) {
          axios.post(`/messages/seen/${id}`).then(() => {
            if (socket) socket.emit("markedSeen", { senderId: id });
          }).catch(console.error);
        }
      }
    };

    const handleMessagesSeen = ({ receiverId }: { receiverId: string }) => {
      // Sender receives this: receiverId = the person who read our messages
      if (String(receiverId) === String(id)) {
        setMessages(prev =>
          prev.map(m =>
            String(m.senderId) === String(currentUser?._id) && m.status !== "seen"
              ? { ...m, status: "seen", updatedAt: new Date().toISOString() }
              : m
          )
        );
      }
    };

    const handleTyping = ({ senderId }: { senderId: string }) => {
      if (senderId === id) setRemoteTyping(true);
    };

    const handleStopTyping = ({ senderId }: { senderId: string }) => {
      if (senderId === id) setRemoteTyping(false);
    };

    socket.on("newMessage", handleNewMessage);
    socket.on("messagesSeen", handleMessagesSeen);
    socket.on("typing", handleTyping);
    socket.on("stopTyping", handleStopTyping);

    return () => {
      socket.off("newMessage", handleNewMessage);
      socket.off("messagesSeen", handleMessagesSeen);
      socket.off("typing", handleTyping);
      socket.off("stopTyping", handleStopTyping);
    };
  }, [socket, id, currentUser]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        nav({ to: "/app" });
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [nav]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, remoteTyping]);

  const handleDraftChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setDraft(e.target.value);
    
    if (socket) {
      socket.emit("typing", { receiverId: id });
      
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = setTimeout(() => {
        socket.emit("stopTyping", { receiverId: id });
      }, 2000);
    }
  };

  const handleSend = async () => {
    if (!draft.trim()) return;
    try {
      const payload = { message: draft, replyTo: replyingTo?._id || null };
      const res = await axios.post(`/messages/send/${id}`, payload);
      setMessages(prev => [...prev, res.data]);
      setDraft("");
      setReplyingTo(null);
      setShowEmoji(false);
      if (socket) socket.emit("stopTyping", { receiverId: id });
    } catch (error) {
      console.error("Failed to send message", error);
    }
  };

  // Upload file (image or file attachment) to backend → Cloudinary
  const uploadAndSend = useCallback(async (file: File, messageType: string) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await axios.post("/messages/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const { url, type } = uploadRes.data;
      const payload = {
        message: file.name,
        messageType: type || messageType,
        media: url,
        replyTo: replyingTo?._id || null,
      };
      const res = await axios.post(`/messages/send/${id}`, payload);
      setMessages(prev => [...prev, res.data]);
      setReplyingTo(null);
    } catch (error) {
      console.error("Upload failed", error);
    } finally {
      setIsUploading(false);
    }
  }, [id, replyingTo, socket]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadAndSend(file, "image");
    e.target.value = "";
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadAndSend(file, "file");
    e.target.value = "";
  };

  // Voice recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];
      setRecordingTime(0);
      setIsRecording(true);

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const audioFile = new File([audioBlob], `voice_${Date.now()}.webm`, { type: "audio/webm" });
        stream.getTracks().forEach(t => t.stop());
        await uploadAndSend(audioFile, "voice");
      };

      mediaRecorder.start();

      // Recording timer
      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(t => t + 1);
      }, 1000);
    } catch (err) {
      console.error("Mic access denied", err);
      alert("Please allow microphone access to record voice messages.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    }
  };

  const formatRecordingTime = (s: number) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

  const onEmojiClick = (emojiObject: any) => {
    setDraft(prev => prev + emojiObject.emoji);
  };

  if (!chatUser) return <div className="flex-1 flex items-center justify-center">Loading...</div>;

  const isOnline = onlineUsers.includes(id);

  return (
    <>
      {/* Hidden file inputs */}
      <input ref={imageInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageSelect} />
      <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt,.zip" className="hidden" onChange={handleFileSelect} />

      {/* Profile Modal */}
      {showProfile && chatUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setShowProfile(false)}>
          <div className="glass-strong rounded-3xl p-8 w-full max-w-sm text-center shadow-2xl animate-slide-up" onClick={e => e.stopPropagation()}>
            <button onClick={() => setShowProfile(false)} className="absolute top-4 right-4 h-8 w-8 rounded-full hover:bg-accent flex items-center justify-center"><X className="h-4 w-4" /></button>
            <div className="relative inline-block">
              <img src={chatUser.avatar} className="h-24 w-24 rounded-full ring-4 ring-[var(--neon)]/40" alt={chatUser.name} />
              {isOnline && <span className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-[var(--success)] ring-2 ring-card" />}
            </div>
            <h2 className="mt-4 text-2xl font-bold">{chatUser.name}</h2>
            <p className="text-sm text-muted-foreground">@{chatUser.username}</p>
            <div className="mt-2">
              <span className={`inline-flex items-center gap-1.5 text-xs px-3 py-1 rounded-full ${ isOnline ? 'bg-[var(--success)]/20 text-[var(--success)]' : 'bg-muted text-muted-foreground'}`}>
                <span className={`h-1.5 w-1.5 rounded-full ${isOnline ? 'bg-[var(--success)]' : 'bg-muted-foreground'}`} />
                {isOnline ? 'Online' : 'Offline'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 mt-6">
              <button className="flex flex-col items-center gap-1.5 p-3 glass rounded-xl hover:glow-neon transition">
                <Phone className="h-5 w-5" /><span className="text-[10px]">Call</span>
              </button>
              <button className="flex flex-col items-center gap-1.5 p-3 glass rounded-xl hover:glow-neon transition">
                <Video className="h-5 w-5" /><span className="text-[10px]">Video</span>
              </button>
              <button className="flex flex-col items-center gap-1.5 p-3 glass rounded-xl hover:glow-neon transition">
                <Search className="h-5 w-5" /><span className="text-[10px]">Search</span>
              </button>
            </div>
          </div>
        </div>
      )}
      <div className="hidden md:block"><ChatListPanel active={id} /></div>

      <main className="flex-1 flex flex-col min-w-0 relative">
        {/* Header */}
        <header className="h-16 px-4 flex items-center justify-between glass border-b border-border/50 z-10">
          <div className="flex items-center gap-3 min-w-0 cursor-pointer" onClick={() => setShowProfile(true)}>
            <div className="relative">
              <img src={chatUser.avatar} className="h-10 w-10 rounded-full" alt={chatUser.name} />
              {isOnline && <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-[var(--success)] ring-2 ring-card" />}
            </div>
            <div className="min-w-0">
              <div className="font-semibold truncate hover:text-[var(--neon)] transition">{chatUser.name}</div>
              <div className="text-xs text-muted-foreground flex items-center gap-1">
                {remoteTyping ? (
                  <span className="text-[var(--neon)] animate-pulse">typing…</span>
                ) : isOnline ? (
                  <span className="flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-[var(--success)] inline-block animate-pulse" />
                    <span className="text-[var(--success)]">Online</span>
                  </span>
                ) : (
                  <span className="text-muted-foreground/70">Offline</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <IconBtn icon={Search} />
            <IconBtn icon={Phone} />
            <IconBtn icon={Video} />
            <IconBtn icon={Pin} />
            <IconBtn icon={MoreVertical} onClick={() => setShowInfo(s => !s)} />
          </div>
        </header>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto scrollbar-thin px-4 md:px-8 py-6 space-y-1">
          {messages.map((m, i) => (
            <Bubble key={m._id} m={m} prev={messages[i - 1]} currentUser={currentUser} chatUser={chatUser} onReply={setReplyingTo} />
          ))}

          {/* Typing indicator */}
          {remoteTyping && (
            <div className="flex gap-3 items-end mt-4 animate-fade-in">
              <img src={chatUser.avatar} className="h-7 w-7 rounded-full" alt="" />
              <div className="glass rounded-2xl rounded-bl-sm px-4 py-3 inline-flex gap-1">
                {[0,1,2].map(i => (
                  <span key={i} className="h-1.5 w-1.5 rounded-full bg-foreground/60 animate-typing" style={{ animationDelay: `${i * 0.15}s` }} />
                ))}
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 md:p-5 pb-20 md:pb-5 relative">
          {showEmoji && (
            <div className="absolute bottom-full mb-2 left-4 z-50 animate-fade-in shadow-2xl">
              <EmojiPicker onEmojiClick={onEmojiClick} theme={"dark" as any} />
            </div>
          )}
          {replyingTo && (
            <div className="mb-2 glass-strong rounded-xl p-3 flex items-center justify-between border-l-4 border-[var(--neon)]">
              <div className="min-w-0">
                <div className="text-xs text-[var(--neon)] font-medium mb-0.5">Replying to {replyingTo.senderId === currentUser?._id ? "yourself" : chatUser.name}</div>
                <div className="text-sm truncate text-muted-foreground">{replyingTo.message}</div>
              </div>
              <button onClick={() => setReplyingTo(null)} className="h-6 w-6 rounded-full hover:bg-accent flex items-center justify-center shrink-0">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <div className="glass-strong rounded-2xl p-2 flex items-end gap-2 relative z-10">
            <IconBtn icon={Smile} onClick={() => setShowEmoji(!showEmoji)} />
            <IconBtn icon={Paperclip} onClick={() => fileInputRef.current?.click()} />
            <IconBtn icon={ImageIcon} onClick={() => imageInputRef.current?.click()} />
            {isUploading ? (
              <div className="flex-1 flex items-center gap-2 px-2 py-2.5">
                <div className="animate-spin h-4 w-4 border-2 border-[var(--neon)] border-t-transparent rounded-full" />
                <span className="text-xs text-muted-foreground">Uploading...</span>
              </div>
            ) : isRecording ? (
              <div className="flex-1 flex items-center gap-3 px-3 py-2">
                <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                <span className="text-sm text-red-400 font-mono">{formatRecordingTime(recordingTime)}</span>
                <span className="text-xs text-muted-foreground flex-1">Recording...</span>
              </div>
            ) : (
              <textarea
                rows={1}
                value={draft}
                onChange={handleDraftChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Type a message…"
                className="flex-1 resize-none bg-transparent outline-none px-2 py-2.5 text-sm placeholder:text-muted-foreground max-h-32"
              />
            )}
            {isRecording ? (
              <button
                onClick={stopRecording}
                className="h-10 w-10 rounded-xl bg-red-500 text-white hover:scale-105 active:scale-95 transition flex items-center justify-center animate-pulse"
              >
                <StopCircle className="h-5 w-5" />
              </button>
            ) : (
              <>
                {!draft.trim() && (
                  <IconBtn icon={Mic} onClick={startRecording} />
                )}
                <button
                  onClick={handleSend}
                  disabled={!draft.trim() && !isUploading}
                  className="h-10 w-10 rounded-xl bg-gradient-to-br from-[var(--neon)] via-[var(--primary)] to-[var(--neon-2)] text-white glow-primary hover:scale-105 active:scale-95 transition flex items-center justify-center disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
          <div className="mt-2 flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
            <Sparkles className="h-3 w-3 text-[var(--neon)]" /> AI smart replies enabled
          </div>
        </div>
      </main>

      {/* Right info panel */}
      {showInfo && (
        <aside className="hidden xl:flex w-80 flex-col glass border-l border-border/50 overflow-y-auto scrollbar-thin">
          <div className="p-6 text-center border-b border-border/50">
            <img src={chatUser.avatar} className="h-24 w-24 rounded-full mx-auto ring-4 ring-[var(--neon)]/30" alt="" />
            <h3 className="mt-3 font-semibold text-lg">{chatUser.name}</h3>
            <p className="text-xs text-muted-foreground">@{chatUser.username}</p>
            <p className="text-xs mt-2 text-muted-foreground">Joined recently ✨</p>
            <div className="grid grid-cols-3 gap-2 mt-5">
              {[Phone, Video, Search].map((Icon, i) => (
                <button key={i} className="h-12 rounded-xl glass hover:glow-neon transition flex items-center justify-center"><Icon className="h-4 w-4" /></button>
              ))}
            </div>
          </div>
          <div className="p-5">
            <SectionTitle>Shared media</SectionTitle>
            <div className="grid grid-cols-3 gap-1.5 mt-3">
              {[1,2,3,4,5,6].map(i => (
                <div key={i} className="aspect-square rounded-lg bg-gradient-to-br from-[var(--neon)]/30 via-[var(--primary)]/30 to-[var(--neon-2)]/30" />
              ))}
            </div>
          </div>
          <div className="p-5 border-t border-border/50">
            <SectionTitle>Files</SectionTitle>
            {["design-v3.fig", "research-notes.pdf", "moodboard.zip"].map(f => (
              <div key={f} className="flex items-center gap-3 py-2 text-sm">
                <div className="h-9 w-9 rounded-lg bg-accent flex items-center justify-center"><Paperclip className="h-4 w-4" /></div>
                <span className="truncate flex-1">{f}</span>
              </div>
            ))}
          </div>
        </aside>
      )}
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <div className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">{children}</div>;
}

function IconBtn({ icon: Icon, onClick }: { icon: typeof Pin; onClick?: () => void }) {
  return (
    <button onClick={onClick} className="h-10 w-10 rounded-xl text-muted-foreground hover:bg-accent hover:text-foreground transition flex items-center justify-center">
      <Icon className="h-4 w-4" />
    </button>
  );
}

function timeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  
  if (diffInSeconds < 60) return "just now";
  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
}

function Bubble({ m, prev, currentUser, chatUser, onReply }: { m: any; prev?: any; currentUser: any; chatUser: any; onReply: (m: any) => void }) {
  const me = m.senderId === currentUser?._id;
  const sameAuthor = prev?.senderId === m.senderId;
  const time = new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

  return (
    <div className={`flex gap-2.5 group ${me ? "justify-end" : ""} ${sameAuthor ? "mt-0.5" : "mt-3"}`}>
      {!me && (sameAuthor ? <div className="w-8" /> : <img src={chatUser.avatar} className="h-8 w-8 rounded-full" alt="" />)}
      <div className={`max-w-md ${me ? "items-end" : "items-start"} flex flex-col`}>
        {m.replyTo && (
          <div className={`text-xs glass rounded-lg px-3 py-1.5 border-l-2 border-[var(--neon)] mb-1 ${me ? "self-end" : ""}`}>
            <div className="text-[var(--neon)] font-medium">Replying to {m.replyTo.senderId === currentUser?._id ? "yourself" : chatUser.name}</div>
            <div className="text-muted-foreground truncate opacity-80">{m.replyTo.message || "Attachment"}</div>
          </div>
        )}
        <div className={`relative px-4 py-2.5 text-sm shadow-sm animate-fade-in ${
          me
            ? "bg-gradient-to-br from-[var(--neon)] via-[var(--primary)] to-[var(--neon-2)] text-white rounded-2xl rounded-br-sm"
            : "glass rounded-2xl rounded-bl-sm"
        }`}>
          {m.messageType === "image" && m.media && (
            <img src={m.media} className="rounded-xl max-w-xs max-h-60 object-cover -mx-1 mb-1 cursor-pointer" alt="image" onClick={() => window.open(m.media, '_blank')} />
          )}
          {m.messageType === "voice" && m.media && (
            <div className="flex items-center gap-2 py-1 min-w-[180px]">
              <Play className="h-4 w-4 shrink-0" />
              <audio controls src={m.media} className="h-8 w-full max-w-[200px]" style={{ filter: "invert(0.8)" }} />
            </div>
          )}
          {m.messageType === "file" && m.media && (
            <a href={m.media} target="_blank" rel="noreferrer" className={`flex items-center gap-2 py-1 hover:opacity-80 transition min-w-[180px] ${me ? 'text-white' : 'text-foreground'}`}>
              <FileText className="h-5 w-5 shrink-0" />
              <span className="text-xs truncate max-w-[160px]">{m.message || "File"}</span>
            </a>
          )}
          {m.messageType === "text" && m.message && <p className="leading-relaxed whitespace-pre-wrap">{m.message}</p>}
          <div className={`text-[10px] mt-1.5 flex items-center gap-1 ${me ? "text-white/80 justify-end" : "text-muted-foreground"}`}>
            {time}
            {me && (
              <>
                {m.status === "seen" ? (
                  <span className="flex items-center gap-1 ml-1 text-white/90">
                    <CheckCheck className="h-3 w-3" /> Seen {timeAgo(m.updatedAt)}
                  </span>
                ) : m.status === "delivered" ? (
                  <CheckCheck className="h-3 w-3 opacity-60 ml-1" />
                ) : (
                  <Check className="h-3 w-3 opacity-60 ml-1" />
                )}
              </>
            )}
          </div>

          {/* hover actions */}
          <div className={`absolute ${me ? "right-full mr-2" : "left-full ml-2"} top-1/2 -translate-y-1/2 hidden group-hover:flex glass-strong rounded-full p-1 gap-0.5`}>
            <button className="h-7 w-7 rounded-full hover:bg-accent flex items-center justify-center text-foreground"><Smile className="h-3.5 w-3.5" /></button>
            <button onClick={() => onReply(m)} className="h-7 w-7 rounded-full hover:bg-accent flex items-center justify-center text-foreground"><Reply className="h-3.5 w-3.5" /></button>
            <button className="h-7 w-7 rounded-full hover:bg-accent flex items-center justify-center text-foreground"><Forward className="h-3.5 w-3.5" /></button>
          </div>
        </div>
        {m.reactions && (
          <div className={`flex gap-1 mt-1 ${me ? "self-end" : ""}`}>
            {m.reactions.map((r: any, i: number) => (
              <span key={i} className="glass text-xs rounded-full px-2 py-0.5">{r.emoji} {r.count}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
