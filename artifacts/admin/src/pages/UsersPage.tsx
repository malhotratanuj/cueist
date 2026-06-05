import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Ban, RotateCcw, UserCheck, Search, ChevronLeft, ChevronRight } from "lucide-react";

type User = {
  id: string; username: string; email: string; createdAt: string;
  totalPoints: number; bannedAt: string | null; banReason: string | null;
  badgeCount: number; conceptsCompleted: number;
};

type UsersResponse = {
  users: User[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
};

export function UsersPage() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);

  function handleSearch(value: string) {
    setSearch(value);
    setPage(1);
    clearTimeout((window as unknown as { _searchTimer?: number })._searchTimer);
    (window as unknown as { _searchTimer?: number })._searchTimer = window.setTimeout(() => setDebouncedSearch(value), 300);
  }

  const { data, isLoading } = useQuery<UsersResponse>({
    queryKey: ["admin-users", debouncedSearch, page],
    queryFn: () => api.get(`/admin/users?search=${encodeURIComponent(debouncedSearch)}&page=${page}`),
  });

  const { users = [], total = 0, totalPages = 1 } = data ?? {};

  const banMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => api.post(`/admin/users/${id}/ban`, { reason }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
  const unbanMutation = useMutation({
    mutationFn: (id: string) => api.post(`/admin/users/${id}/unban`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });
  const resetMutation = useMutation({
    mutationFn: (id: string) => api.post(`/admin/users/${id}/reset`, {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-users"] }),
  });

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Users</h1>
          <p className="text-sm text-gray-500 mt-0.5">{total} registered users</p>
        </div>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="pl-8 pr-3 py-1.5 border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
          />
        </div>
      </div>

      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b"><tr>
            {["User","Email","Points","Badges","Concepts","Joined","Status","Actions"].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
            {users.map(u => (
              <tr key={u.id} className={`hover:bg-gray-50 ${u.bannedAt ? "bg-red-50/40" : ""}`}>
                <td className="px-4 py-3">
                  <p className="font-medium text-gray-900 text-sm">{u.username}</p>
                  <p className="text-xs text-gray-400 truncate max-w-[100px]">{u.id.slice(0, 12)}…</p>
                </td>
                <td className="px-4 py-3 text-gray-600 text-xs max-w-[140px] truncate">{u.email}</td>
                <td className="px-4 py-3 font-mono text-sm text-gray-800">{u.totalPoints.toLocaleString()}</td>
                <td className="px-4 py-3 text-center text-gray-700">{u.badgeCount}</td>
                <td className="px-4 py-3 text-center text-gray-700">{u.conceptsCompleted}</td>
                <td className="px-4 py-3 text-xs text-gray-400">{new Date(u.createdAt).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  {u.bannedAt
                    ? <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-medium">Banned</span>
                    : <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">Active</span>}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-1 items-center">
                    {u.bannedAt ? (
                      <button title="Unban" onClick={() => unbanMutation.mutate(u.id)} className="p-1.5 rounded hover:bg-green-50 text-gray-400 hover:text-green-600">
                        <UserCheck size={14} />
                      </button>
                    ) : (
                      <button title="Ban" onClick={() => {
                        const reason = prompt("Reason for ban (optional):") ?? undefined;
                        banMutation.mutate({ id: u.id, reason });
                      }} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600">
                        <Ban size={14} />
                      </button>
                    )}
                    <button title="Reset progress" onClick={() => { if (confirm(`Reset all progress for ${u.username}? This cannot be undone.`)) resetMutation.mutate(u.id); }} className="p-1.5 rounded hover:bg-amber-50 text-gray-400 hover:text-amber-600">
                      <RotateCcw size={14} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && users.length === 0 && (
              <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-400 text-sm">No users found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-gray-500">
            Page {page} of {totalPages} — {total} total users
          </p>
          <div className="flex gap-1">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="p-1.5 rounded border text-gray-500 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              const pageNum = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
              return (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-8 h-8 rounded border text-sm font-medium ${pageNum === page ? "bg-blue-600 text-white border-blue-600" : "text-gray-600 hover:bg-gray-50"}`}
                >
                  {pageNum}
                </button>
              );
            })}
            <button
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="p-1.5 rounded border text-gray-500 hover:bg-gray-50 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
