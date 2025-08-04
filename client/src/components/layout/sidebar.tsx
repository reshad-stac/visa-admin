import { Link, useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { 
  LayoutDashboard, 
  FileText, 
  Users, 
  FolderOpen, 
  BarChart3, 
  Settings,
  LogOut,
  ChevronDown,
  ChevronRight,
  StickyNote,
  GitBranch,
  Eye,
  ClipboardList,
  Layers,
  Globe
} from "lucide-react";
import { useState } from "react";
import { getCurrentUser, logout } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";

const navigation = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Applications", href: "/applications", icon: FileText },
  { name: "Visa Applications", href: "/visa-applications", icon: FileText },
  { name: "Clients", href: "/clients", icon: Users },
  { name: "Countries", href: "/countries", icon: Globe },
  { name: "Documents", href: "/documents", icon: FolderOpen },
  { name: "Reports", href: "/reports", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

const attributesMenuItems = [
  { name: "Notes", href: "/attributes/notes", icon: StickyNote },
  { name: "Visa Process", href: "/attributes/visa-process", icon: GitBranch },
  { name: "Visa Overview", href: "/attributes/visa-overview", icon: Eye },
  { name: "Required Documents", href: "/attributes/required-documents", icon: ClipboardList },
];

export default function Sidebar() {
  const [location, setLocation] = useLocation();
  const [isAttributesOpen, setIsAttributesOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const { toast } = useToast();
  
  const user = getCurrentUser();

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out.",
      });
      setLocation("/login");
    } catch (error) {
      console.error("Logout failed:", error);
      toast({
        title: "Logout Error",
        description: "There was an issue logging out. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <aside className="w-64 bg-white shadow-sm border-r border-slate-200 flex flex-col">
      {/* Logo and Brand */}
      <div className="p-6 border-b border-slate-200">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <FileText className="w-5 h-5 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-slate-900">VisaFlow</h1>
            <p className="text-xs text-slate-500">Admin Panel</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigation.map((item) => {
          const Icon = item.icon;
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          
          return (
            <Link 
              key={item.name} 
              href={item.href}
              className={cn(
                "flex items-center space-x-3 px-3 py-2 rounded-lg font-medium transition-colors duration-150",
                isActive
                  ? "bg-primary/10 text-primary-700"
                  : "text-slate-700 hover:bg-slate-100"
              )}
            >
              <Icon className="w-5 h-5" />
              <span>{item.name}</span>
            </Link>
          );
        })}

        {/* Attributes Dropdown */}
        <div className="space-y-1">
          <button 
            onClick={() => setIsAttributesOpen(!isAttributesOpen)}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2 rounded-lg font-medium transition-colors duration-150",
              location.startsWith("/attributes")
                ? "bg-primary/10 text-primary-700"
                : "text-slate-700 hover:bg-slate-100"
            )}
            data-testid="button-attributes-toggle"
          >
            <div className="flex items-center space-x-3">
              <Layers className="w-5 h-5" />
              <span>Attributes</span>
            </div>
            {isAttributesOpen ? (
              <ChevronDown className="w-4 h-4" />
            ) : (
              <ChevronRight className="w-4 h-4" />
            )}
          </button>
          
          {isAttributesOpen && (
            <div className="ml-6 space-y-1 border-l-2 border-slate-200 pl-4">
              {attributesMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.href;
                
                return (
                  <Link 
                    key={item.name} 
                    href={item.href}
                    className={cn(
                      "flex items-center space-x-3 px-3 py-2 rounded-lg font-medium transition-colors duration-150 text-sm",
                      isActive
                        ? "bg-primary/10 text-primary-700"
                        : "text-slate-600 hover:bg-slate-100"
                    )}
                    data-testid={`link-${item.name.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-slate-200">
        <div className="flex items-center space-x-3 px-3 py-2">
          <div className="w-8 h-8 bg-slate-300 rounded-full flex items-center justify-center">
            <span className="text-sm font-medium text-slate-600">
              {user?.username?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-slate-900">
              {user?.username || user?.email || 'User'}
            </p>
            <p className="text-xs text-slate-500">
              {user?.is_superuser ? 'Super Admin' : 'Administrator'}
            </p>
          </div>
          <button 
            className="text-slate-400 hover:text-slate-600 disabled:opacity-50"
            onClick={handleLogout}
            disabled={isLoggingOut}
            data-testid="button-logout"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
