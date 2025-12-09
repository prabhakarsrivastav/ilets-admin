import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { DataTable } from '@/components/admin/DataTable';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Search, MoreHorizontal, Mail, Ban, CheckCircle } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  joinedDate: string;
  testsCompleted: number;
  status: 'active' | 'inactive';
}

const usersData: User[] = [
  { id: '1', name: 'John Doe', email: 'john@example.com', role: 'Student', joinedDate: '2024-01-01', testsCompleted: 5, status: 'active' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', role: 'Student', joinedDate: '2024-01-05', testsCompleted: 3, status: 'active' },
  { id: '3', name: 'Mike Johnson', email: 'mike@example.com', role: 'Student', joinedDate: '2024-01-08', testsCompleted: 8, status: 'active' },
  { id: '4', name: 'Sarah Williams', email: 'sarah@example.com', role: 'Student', joinedDate: '2024-01-10', testsCompleted: 2, status: 'inactive' },
  { id: '5', name: 'Alex Brown', email: 'alex@example.com', role: 'Student', joinedDate: '2024-01-12', testsCompleted: 0, status: 'active' },
  { id: '6', name: 'Emily Davis', email: 'emily@example.com', role: 'Premium', joinedDate: '2023-12-15', testsCompleted: 12, status: 'active' },
  { id: '7', name: 'Chris Wilson', email: 'chris@example.com', role: 'Premium', joinedDate: '2023-12-20', testsCompleted: 15, status: 'active' },
  { id: '8', name: 'Lisa Anderson', email: 'lisa@example.com', role: 'Student', joinedDate: '2024-01-14', testsCompleted: 1, status: 'active' },
];

const UsersPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [users, setUsers] = useState(usersData);

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    user.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const toggleStatus = (userId: string) => {
    setUsers(prev => prev.map(user => 
      user.id === userId 
        ? { ...user, status: user.status === 'active' ? 'inactive' : 'active' as const }
        : user
    ));
    toast.success('User status updated');
  };

  const columns = [
    { 
      key: 'name', 
      header: 'User',
      render: (item: User) => (
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/20 text-primary text-xs">
              {item.name.split(' ').map(n => n[0]).join('')}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-foreground">{item.name}</p>
            <p className="text-xs text-muted-foreground">{item.email}</p>
          </div>
        </div>
      )
    },
    { 
      key: 'role', 
      header: 'Role',
      render: (item: User) => (
        <span className={`text-sm ${item.role === 'Premium' ? 'text-primary font-medium' : 'text-muted-foreground'}`}>
          {item.role}
        </span>
      )
    },
    { key: 'joinedDate', header: 'Joined' },
    { key: 'testsCompleted', header: 'Tests Completed' },
    { 
      key: 'status', 
      header: 'Status',
      render: (item: User) => <StatusBadge status={item.status} />
    },
    {
      key: 'actions',
      header: '',
      render: (item: User) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="glass">
            <DropdownMenuItem className="cursor-pointer">
              <Mail className="w-4 h-4 mr-2" />
              Send Email
            </DropdownMenuItem>
            <DropdownMenuItem 
              className="cursor-pointer"
              onClick={() => toggleStatus(item.id)}
            >
              {item.status === 'active' ? (
                <>
                  <Ban className="w-4 h-4 mr-2" />
                  Deactivate
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Activate
                </>
              )}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-foreground">Users</h1>
          <p className="text-muted-foreground mt-1">Manage registered users</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="glass rounded-lg p-4">
            <p className="text-2xl font-bold text-foreground">{users.length}</p>
            <p className="text-sm text-muted-foreground">Total Users</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-2xl font-bold text-success">{users.filter(u => u.status === 'active').length}</p>
            <p className="text-sm text-muted-foreground">Active</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-2xl font-bold text-primary">{users.filter(u => u.role === 'Premium').length}</p>
            <p className="text-sm text-muted-foreground">Premium</p>
          </div>
          <div className="glass rounded-lg p-4">
            <p className="text-2xl font-bold text-foreground">{users.reduce((acc, u) => acc + u.testsCompleted, 0)}</p>
            <p className="text-sm text-muted-foreground">Total Tests</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search users..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 bg-secondary/50"
          />
        </div>

        {/* Table */}
        <DataTable data={filteredUsers} columns={columns} />
      </div>
    </AdminLayout>
  );
};

export default UsersPage;
