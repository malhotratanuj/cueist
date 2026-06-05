import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Badge = { id: number; branchId: number; branchName: string; name: string; description: string; iconUrl: string | null; levelRequired: number };
type Branch = { id: number; name: string };

const EMPTY = { branchId: "", name: "", description: "", iconUrl: "", levelRequired: 1 };

export function BadgesPage() {
  const qc = useQueryClient();
  const { data: badges = [], isLoading } = useQuery<Badge[]>({ queryKey: ["admin-badges"], queryFn: () => api.get("/admin/badges") });
  const { data: branches = [] } = useQuery<Branch[]>({ queryKey: ["admin-branches-all"], queryFn: () => api.get("/admin/branches") });
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const createMutation = useMutation({
    mutationFn: (d: typeof form) => api.post("/admin/badges", { ...d, branchId: Number(d.branchId), levelRequired: Number(d.levelRequired) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-badges"] }); setShowForm(false); setForm(EMPTY); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, d }: { id: number; d: typeof form }) => api.put(`/admin/badges/${id}`, { ...d, branchId: Number(d.branchId), levelRequired: Number(d.levelRequired) }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-badges"] }); setShowForm(false); setEditId(null); setForm(EMPTY); },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/badges/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-badges"] }),
  });

  function openEdit(b: Badge) { setForm({ branchId: String(b.branchId), name: b.name, description: b.description, iconUrl: b.iconUrl ?? "", levelRequired: b.levelRequired }); setEditId(b.id); setShowForm(true); }
  function handleSubmit(e: React.FormEvent) { e.preventDefault(); editId ? updateMutation.mutate({ id: editId, d: form }) : createMutation.mutate(form); }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">Badges</h1>
        <button onClick={() => { setForm(EMPTY); setEditId(null); setShowForm(true); }} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} />New Badge
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 mb-5 space-y-3">
          <h2 className="font-semibold text-gray-800 text-sm">{editId ? "Edit Badge" : "New Badge"}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">Branch</label>
              <select required value={form.branchId} onChange={e => setForm(f => ({ ...f, branchId: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select branch…</option>
                {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select></div>
            <div><label className="block text-xs text-gray-500 mb-1">Level Required</label>
              <input type="number" min={1} value={form.levelRequired} onChange={e => setForm(f => ({ ...f, levelRequired: Number(e.target.value) }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">Name</label><input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div><label className="block text-xs text-gray-500 mb-1">Icon URL</label><input value={form.iconUrl} onChange={e => setForm(f => ({ ...f, iconUrl: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          </div>
          <div><label className="block text-xs text-gray-500 mb-1">Description</label><textarea required rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          <div className="flex gap-2 pt-1">
            <button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-1.5 border rounded-lg text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b"><tr>
            {["Name","Branch","Level","Icon","Description",""].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
            {badges.map(b => (
              <tr key={b.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{b.name}</td>
                <td className="px-4 py-3 text-gray-600">{b.branchName}</td>
                <td className="px-4 py-3 text-gray-600">Level {b.levelRequired}</td>
                <td className="px-4 py-3">{b.iconUrl ? <img src={b.iconUrl} alt="" className="w-6 h-6 rounded" /> : "—"}</td>
                <td className="px-4 py-3 text-gray-500 text-xs max-w-[200px] truncate">{b.description}</td>
                <td className="px-4 py-3"><div className="flex gap-1 justify-end">
                  <button onClick={() => openEdit(b)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Pencil size={14} /></button>
                  <button onClick={() => { if (confirm("Delete badge?")) deleteMutation.mutate(b.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
