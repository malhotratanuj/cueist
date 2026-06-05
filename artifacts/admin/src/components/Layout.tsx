import { Link, useLocation } from "wouter";
import { clearToken } from "@/lib/auth";
import {
  LayoutDashboard, Package, GitBranch, BookOpen, HelpCircle,
  Sparkles, Award, Library, Users, LogOut, ChevronRight,
} from "lucide-react";

const navItems = [
  { href: "/", label: "Review Queue", icon: LayoutDashboard },
  { href: "/products", label: "Products", icon: Package },
  { href: "/mindmap", label: "Mind Map Structure", icon: GitBranch },
  { href: "/concept-cards", label: "Concept Cards", icon: BookOpen },
  { href: "/mcqs", label: "MCQs", icon: HelpCircle },
  { href: "/ai-generate", label: "AI Generation", icon: Sparkles },
  { href: "/badges", label: "Badges", icon: Award },
  { href: "/resources", label: "Resources", icon: Library },
  { href: "/users", label: "Users", icon: Users },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();

  function handleLogout() {
    clearToken();
    window.location.reload();
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <aside className="w-56 bg-slate-900 flex flex-col shrink-0">
        <div className="px-4 py-5 border-b border-slate-700">
          <h1 className="text-white font-bold text-lg">cueist Admin</h1>
          <p className="text-slate-400 text-xs mt-0.5">Content Management</p>
        </div>

        <nav className="flex-1 px-2 py-3 overflow-y-auto">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? location === "/" : location.startsWith(href);
            return (
              <Link key={href} href={href}>
                <a className={`flex items-center gap-2.5 px-3 py-2 rounded-md mb-0.5 text-sm transition-colors ${
                  active
                    ? "bg-blue-600 text-white"
                    : "text-slate-300 hover:bg-slate-700 hover:text-white"
                }`}>
                  <Icon size={16} />
                  <span>{label}</span>
                  {active && <ChevronRight size={14} className="ml-auto" />}
                </a>
              </Link>
            );
          })}
        </nav>

        <div className="px-2 py-3 border-t border-slate-700">
          <button
            onClick={handleLogout}
            className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm text-slate-300 hover:bg-slate-700 hover:text-white w-full transition-colors"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
