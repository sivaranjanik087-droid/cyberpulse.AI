import React from 'react';
import { useApi } from '@/hooks/useApi';
import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';

function RoleBadge({ role }: { role: string }) {
  return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider bg-cyber-accent/10 text-cyber-accent border border-cyber-accent/25">{role}</span>;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    ACTIVE: 'bg-green-500/15 text-green-400 border border-green-500/25',
    SUSPENDED: 'bg-red-500/15 text-red-400 border border-red-500/25',
    LOCKED: 'bg-yellow-500/15 text-yellow-400 border border-yellow-500/25',
    INACTIVE: 'bg-gray-500/15 text-gray-400 border border-gray-500/25',
  };
  return <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${colors[status] || 'bg-gray-500/15 text-gray-400 border border-gray-500/25'}`}>{status}</span>;
}

export default function UsersPage() {
  const { data, loading } = useApi<any>('/users');

  if (loading) return (
    <div className="flex items-center justify-center py-24">
      <div className="flex flex-col items-center gap-4">
        <div className="w-10 h-10 border-2 border-cyber-accent/30 border-t-cyber-accent rounded-full animate-spin" />
        <p className="text-cyber-muted text-sm animate-pulse">Loading user management...</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 max-w-[1600px] mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-fade-in-up">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-blue-500/10 border border-blue-500/20">
            <Users className="w-5 h-5 text-blue-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-cyber-text">User Management</h2>
            <p className="text-xs text-cyber-muted/60">{data?.total || 0} users enrolled</p>
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto animate-fade-in-up stagger-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-[11px] text-cyber-muted/60 uppercase tracking-wider border-b border-cyber-border/30">
              <th className="text-left py-3.5 px-3 font-semibold">Name</th>
              <th className="text-left py-3.5 px-3 font-semibold">Email</th>
              <th className="text-left py-3.5 px-3 font-semibold">Role</th>
              <th className="text-left py-3.5 px-3 font-semibold">Department</th>
              <th className="text-left py-3.5 px-3 font-semibold">Status</th>
              <th className="text-left py-3.5 px-3 font-semibold">Last Login</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items || []).map((u: any) => (
              <tr key={u.id} className="border-b border-cyber-border/20 hover:bg-cyber-card/30 transition-colors group">
                <td className="py-3.5 px-3">
                  <Link to={`/users/${u.id}`} className="font-medium text-cyber-text group-hover:text-cyber-accent transition-colors">{u.name}</Link>
                </td>
                <td className="py-3.5 px-3 font-mono text-xs">{u.email}</td>
                <td className="py-3.5 px-3"><RoleBadge role={u.role} /></td>
                <td className="py-3.5 px-3 text-xs text-cyber-muted">{u.department || '-'}</td>
                <td className="py-3.5 px-3"><StatusBadge status={u.status} /></td>
                <td className="py-3.5 px-3 text-xs text-cyber-muted">{u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Never'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(!data?.items || data.items.length === 0) && (
          <div className="text-center py-12 text-cyber-muted text-sm">No users found</div>
        )}
      </div>
    </div>
  );
}
