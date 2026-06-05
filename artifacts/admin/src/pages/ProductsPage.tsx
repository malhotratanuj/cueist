import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Product = { id: number; name: string; description: string; coverImage: string | null; tier: "free" | "paid"; status: "active" | "coming_soon" | "archived" };
type ProductForm = { name: string; description: string; coverImage: string; tier: "free" | "paid"; status: "active" | "coming_soon" | "archived" };

const emptyForm: ProductForm = { name: "", description: "", coverImage: "", tier: "free", status: "active" };

export function ProductsPage() {
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useQuery<Product[]>({ queryKey: ["admin-products"], queryFn: () => api.get("/admin/products") });
  const [form, setForm] = useState<ProductForm>(emptyForm);
  const [editId, setEditId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);

  const createMutation = useMutation({
    mutationFn: (data: ProductForm) => api.post("/admin/products", data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-products"] }); setShowForm(false); setForm(emptyForm); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: ProductForm }) => api.put(`/admin/products/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-products"] }); setShowForm(false); setEditId(null); setForm(emptyForm); },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/products/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-products"] }),
  });

  function openEdit(p: Product) { setForm({ name: p.name, description: p.description, coverImage: p.coverImage ?? "", tier: p.tier, status: p.status }); setEditId(p.id); setShowForm(true); }
  function handleSubmit(e: React.FormEvent) { e.preventDefault(); editId ? updateMutation.mutate({ id: editId, data: form }) : createMutation.mutate(form); }

  const statusColor = (s: string) => s === "active" ? "text-green-600 bg-green-50" : s === "archived" ? "text-gray-500 bg-gray-100" : "text-amber-600 bg-amber-50";

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">Products</h1>
        <button onClick={() => { setForm(emptyForm); setEditId(null); setShowForm(true); }} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} />New Product
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 mb-5 space-y-3">
          <h2 className="font-semibold text-gray-800">{editId ? "Edit Product" : "New Product"}</h2>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">Name</label><input required value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
            <div><label className="block text-xs text-gray-500 mb-1">Cover Image URL</label><input value={form.coverImage} onChange={e => setForm(f => ({ ...f, coverImage: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          </div>
          <div><label className="block text-xs text-gray-500 mb-1">Description</label><textarea required rows={2} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">Tier</label>
              <select value={form.tier} onChange={e => setForm(f => ({ ...f, tier: e.target.value as "free" | "paid" }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="free">Free</option><option value="paid">Paid</option>
              </select></div>
            <div><label className="block text-xs text-gray-500 mb-1">Status</label>
              <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value as "active" | "coming_soon" | "archived" }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="active">Active</option><option value="coming_soon">Coming Soon</option><option value="archived">Archived</option>
              </select></div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save</button>
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-1.5 border rounded-lg text-sm hover:bg-gray-50">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b"><tr>{["Name","Tier","Status","Cover",""].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}</tr></thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
            {products.map(p => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="px-4 py-3"><p className="font-medium text-gray-900">{p.name}</p><p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{p.description}</p></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${p.tier === "paid" ? "bg-purple-50 text-purple-700" : "bg-blue-50 text-blue-700"}`}>{p.tier}</span></td>
                <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor(p.status)}`}>{p.status.replace("_", " ")}</span></td>
                <td className="px-4 py-3 text-xs text-gray-400 truncate max-w-[140px]">{p.coverImage || "—"}</td>
                <td className="px-4 py-3"><div className="flex gap-1 justify-end">
                  <button onClick={() => openEdit(p)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Pencil size={14} /></button>
                  <button onClick={() => { if (confirm("Delete product?")) deleteMutation.mutate(p.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                </div></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
