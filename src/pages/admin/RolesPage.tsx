import { useState } from 'react';
import { AdminLayout } from '@/components/admin/AdminLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Plus, Shield, Pencil, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';

interface Permission {
  id: string;
  name: string;
  description: string;
}

interface Role {
  id: string;
  name: string;
  description: string;
  color: string;
  permissions: string[];
  usersCount: number;
}

const allPermissions: Permission[] = [
  { id: 'manage_assessments', name: 'Manage Assessments', description: 'Create, edit, delete assessments' },
  { id: 'view_bookings', name: 'View Bookings', description: 'View all bookings' },
  { id: 'manage_bookings', name: 'Manage Bookings', description: 'Edit and cancel bookings' },
  { id: 'view_users', name: 'View Users', description: 'View user list' },
  { id: 'manage_users', name: 'Manage Users', description: 'Edit user status and roles' },
  { id: 'manage_roles', name: 'Manage Roles', description: 'Create and edit roles' },
  { id: 'view_analytics', name: 'View Analytics', description: 'Access dashboard analytics' },
  { id: 'manage_settings', name: 'Manage Settings', description: 'Edit platform settings' },
];

const initialRoles: Role[] = [
  { 
    id: '1', 
    name: 'Admin', 
    description: 'Full access to all features',
    color: 'primary',
    permissions: allPermissions.map(p => p.id),
    usersCount: 2
  },
  { 
    id: '2', 
    name: 'Moderator', 
    description: 'Can manage bookings and view users',
    color: 'warning',
    permissions: ['view_bookings', 'manage_bookings', 'view_users', 'view_analytics'],
    usersCount: 3
  },
  { 
    id: '3', 
    name: 'Content Manager', 
    description: 'Can manage assessments only',
    color: 'success',
    permissions: ['manage_assessments', 'view_analytics'],
    usersCount: 2
  },
];

const RolesPage = () => {
  const [roles, setRoles] = useState<Role[]>(initialRoles);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    permissions: [] as string[],
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingRole) {
      setRoles(prev => prev.map(r => 
        r.id === editingRole.id 
          ? { ...r, ...formData }
          : r
      ));
      toast.success('Role updated successfully');
    } else {
      const newRole: Role = {
        id: Date.now().toString(),
        ...formData,
        color: 'primary',
        usersCount: 0,
      };
      setRoles(prev => [...prev, newRole]);
      toast.success('Role created successfully');
    }
    
    setIsDialogOpen(false);
    setEditingRole(null);
    setFormData({ name: '', description: '', permissions: [] });
  };

  const handleEdit = (role: Role) => {
    setEditingRole(role);
    setFormData({
      name: role.name,
      description: role.description,
      permissions: role.permissions,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = (id: string) => {
    setRoles(prev => prev.filter(r => r.id !== id));
    toast.success('Role deleted successfully');
  };

  const togglePermission = (permissionId: string) => {
    setFormData(prev => ({
      ...prev,
      permissions: prev.permissions.includes(permissionId)
        ? prev.permissions.filter(p => p !== permissionId)
        : [...prev.permissions, permissionId]
    }));
  };

  const getColorClass = (color: string) => {
    const colors: Record<string, string> = {
      primary: 'bg-primary/20 text-primary border-primary/30',
      warning: 'bg-warning/20 text-warning border-warning/30',
      success: 'bg-success/20 text-success border-success/30',
    };
    return colors[color] || colors.primary;
  };

  return (
    <AdminLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-foreground">Role Management</h1>
            <p className="text-muted-foreground mt-1">Manage roles and permissions</p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={() => { setEditingRole(null); setFormData({ name: '', description: '', permissions: [] }); }}>
                <Plus className="w-4 h-4 mr-2" />
                Add Role
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg glass border-border/50">
              <DialogHeader>
                <DialogTitle>{editingRole ? 'Edit Role' : 'Create New Role'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-6 mt-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Role Name</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                    className="bg-secondary/50"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={formData.description}
                    onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                    className="bg-secondary/50"
                    required
                  />
                </div>
                <div className="space-y-3">
                  <Label>Permissions</Label>
                  <div className="grid grid-cols-1 gap-3 max-h-60 overflow-y-auto pr-2">
                    {allPermissions.map((permission) => (
                      <div 
                        key={permission.id} 
                        className="flex items-start gap-3 p-3 rounded-lg bg-secondary/30 hover:bg-secondary/50 transition-colors"
                      >
                        <Checkbox
                          id={permission.id}
                          checked={formData.permissions.includes(permission.id)}
                          onCheckedChange={() => togglePermission(permission.id)}
                        />
                        <div className="grid gap-0.5">
                          <Label htmlFor={permission.id} className="text-sm font-medium cursor-pointer">
                            {permission.name}
                          </Label>
                          <p className="text-xs text-muted-foreground">{permission.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex justify-end gap-3 pt-4">
                  <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">
                    {editingRole ? 'Update' : 'Create'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Roles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {roles.map((role) => (
            <Card key={role.id} className="glass border-border/50 hover:border-primary/30 transition-colors">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${getColorClass(role.color)}`}>
                      <Shield className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-lg">{role.name}</CardTitle>
                      <CardDescription className="text-xs">{role.description}</CardDescription>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" onClick={() => handleEdit(role)}>
                      <Pencil className="w-4 h-4" />
                    </Button>
                    {role.name !== 'Admin' && (
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(role.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Users className="w-4 h-4" />
                  <span>{role.usersCount} users</span>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-2">Permissions ({role.permissions.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {role.permissions.slice(0, 4).map((permId) => {
                      const perm = allPermissions.find(p => p.id === permId);
                      return (
                        <span 
                          key={permId}
                          className="px-2 py-0.5 text-xs bg-secondary rounded-full text-muted-foreground"
                        >
                          {perm?.name}
                        </span>
                      );
                    })}
                    {role.permissions.length > 4 && (
                      <span className="px-2 py-0.5 text-xs bg-primary/20 text-primary rounded-full">
                        +{role.permissions.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </AdminLayout>
  );
};

export default RolesPage;
