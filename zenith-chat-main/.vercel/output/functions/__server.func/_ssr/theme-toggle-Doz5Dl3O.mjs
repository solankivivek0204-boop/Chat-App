import { j as jsxRuntimeExports, r as reactExports } from "../_libs/react.mjs";
import { L as Link } from "../_libs/tanstack__react-router.mjs";
import { M as MessageCircle, v as Sun, w as Moon } from "../_libs/lucide-react.mjs";
function Logo({ withText = true }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(Link, { to: "/", className: "flex items-center gap-2 group", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative h-9 w-9 rounded-xl bg-gradient-to-br from-[var(--neon)] via-[var(--primary)] to-[var(--neon-2)] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(MessageCircle, { className: "h-4 w-4 text-white", strokeWidth: 2.5 }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 rounded-xl blur-md opacity-60 bg-gradient-to-br from-[var(--neon)] to-[var(--neon-2)] -z-10" })
    ] }),
    withText && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-display text-lg font-bold tracking-tight", children: [
      "Nebula",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-gradient", children: "Chat" })
    ] })
  ] });
}
function ThemeToggle({ className = "" }) {
  const [dark, setDark] = reactExports.useState(true);
  reactExports.useEffect(() => {
    const stored = localStorage.getItem("theme");
    const isDark = stored ? stored === "dark" : true;
    setDark(isDark);
    document.documentElement.classList.toggle("dark", isDark);
  }, []);
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      onClick: toggle,
      "aria-label": "Toggle theme",
      className: `relative h-9 w-9 inline-flex items-center justify-center rounded-full glass hover:glow-neon transition-all duration-300 ${className}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Sun, { className: `h-4 w-4 absolute transition-all ${dark ? "opacity-0 rotate-90 scale-50" : "opacity-100 rotate-0 scale-100"}` }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(Moon, { className: `h-4 w-4 absolute transition-all ${dark ? "opacity-100 rotate-0 scale-100" : "opacity-0 -rotate-90 scale-50"}` })
      ]
    }
  );
}
export {
  Logo as L,
  ThemeToggle as T
};
