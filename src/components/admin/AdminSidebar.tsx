import { NavLink } from '@/components/NavLink';
import { useAuth } from '@/contexts/AuthContext';
import { 
  LayoutDashboard, 
  FileText, 
  Calendar, 
  Users, 
  Shield, 
  LogOut,
  GraduationCap,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Send,
  ClipboardList,
  Settings,
  Headphones,
  BookOpen,
  PenTool,
  CalendarClock
} from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/utils';

const navItems = [
  { title: 'Dashboard', url: '/admin', icon: LayoutDashboard },
  { title: 'Free Assessment Submissions', url: '/admin/free-assessments', icon: ClipboardList },
  { title: 'Mock Assessments', url: '/admin/assessments', icon: FileText },
  { title: 'Scheduler', url: '/admin/scheduler', icon: CalendarClock },
  { title: 'Bookings', url: '/admin/bookings', icon: Calendar },
  { title: 'Users', url: '/admin/users', icon: Users },
  { title: 'Submissions', url: '/admin/submissions', icon: Send },
  { title: 'Roles', url: '/admin/roles', icon: Shield },
];

const manageAssessmentItems = [
  { title: 'General Listening', url: '/admin/manage-free-assessment/listening/general', icon: Headphones },
  { title: 'Academic Listening', url: '/admin/manage-free-assessment/listening/academic', icon: Headphones },
  { title: 'General Reading', url: '/admin/manage-free-assessment/reading/general', icon: BookOpen },
  { title: 'Academic Reading', url: '/admin/manage-free-assessment/reading/academic', icon: BookOpen },
  { title: 'General Writing', url: '/admin/manage-free-assessment/writing/general', icon: PenTool },
  { title: 'Academic Writing', url: '/admin/manage-free-assessment/writing/academic', icon: PenTool },
];

interface AdminSidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export const AdminSidebar = ({ collapsed, setCollapsed }: AdminSidebarProps) => {
  const { logout, user } = useAuth();
  const [manageExpanded, setManageExpanded] = useState(false);

  return (
    <aside 
      className={cn(
        "fixed left-0 top-0 h-screen glass border-r border-border/50 flex flex-col transition-all duration-300 z-50",
        collapsed ? "w-20" : "w-64"
      )}
    >
      {/* Logo */}
      <div className="p-6 border-b border-border/50">
        <div className="flex items-center gap-3">
          <img src="/ekelogo.png" alt="EKE Logo" className="w-10 h-10 object-contain" />
          {!collapsed && (
            <div className="animate-fade-in">
              <h1 className="font-semibold text-foreground">IELTS Admin</h1>
              <p className="text-xs text-muted-foreground">Mock Assessment</p>
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.url}
            to={item.url}
            end={item.url === '/admin'}
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all duration-200",
              collapsed && "justify-center px-3"
            )}
            activeClassName="bg-primary/10 text-primary border border-primary/20"
          >
            <item.icon className="w-5 h-5 shrink-0" />
            {!collapsed && <span className="font-medium">{item.title}</span>}
          </NavLink>
        ))}

        {/* Manage Free Assessment Section */}
        <div className="pt-2">
          <button
            onClick={() => setManageExpanded(!manageExpanded)}
            className={cn(
              "flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all duration-200 w-full",
              collapsed && "justify-center px-3",
              manageExpanded && "bg-secondary/30 text-foreground"
            )}
          >
            <Settings className="w-5 h-5 shrink-0" />
            {!collapsed && (
              <>
                <span className="font-medium flex-1 text-left">Manage Free Assessment</span>
                <ChevronDown className={cn(
                  "w-4 h-4 transition-transform",
                  manageExpanded && "rotate-180"
                )} />
              </>
            )}
          </button>

          {/* Sub-menu */}
          {manageExpanded && !collapsed && (
            <div className="ml-4 mt-1 space-y-1 border-l border-border/50 pl-2">
              {manageAssessmentItems.map((item) => (
                <NavLink
                  key={item.url}
                  to={item.url}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200",
                    "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                  )}
                  activeClassName="bg-primary/10 text-primary"
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span>{item.title}</span>
                </NavLink>
              ))}
            </div>
          )}
        </div>
      </nav>

      {/* User & Logout */}
      <div className="p-4 border-t border-border/50 space-y-3">
        {!collapsed && user && (
          <div className="px-4 py-2 animate-fade-in">
            <p className="text-sm font-medium text-foreground">{user.name}</p>
            <p className="text-xs text-muted-foreground">{user.email}</p>
          </div>
        )}
        <button
          onClick={logout}
          className={cn(
            "flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all duration-200 w-full",
            collapsed && "justify-center px-3"
          )}
        >
          <LogOut className="w-5 h-5 shrink-0" />
          {!collapsed && <span className="font-medium">Logout</span>}
        </button>
      </div>

      {/* Collapse Toggle */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-secondary border border-border flex items-center justify-center hover:bg-primary hover:text-primary-foreground transition-colors"
      >
        {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
      </button>
    </aside>
  );
};
