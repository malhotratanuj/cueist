import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Plus, Pencil, Trash2, ChevronDown, ChevronRight } from "lucide-react";

type Product = { id: number; name: string };
type Branch = { id: number; productId: number; name: string; description: string; icon: string; displayOrder: number };
type Concept = { id: number; branchId: number; name: string; displayOrder: number; levels?: ConceptLevel[] };
type ConceptLevel = { id: number; conceptId: number; levelNumber: number; reviewStatus: string };

export function MindMapPage() {
  const qc = useQueryClient();
  const { data: products = [] } = useQuery<Product[]>({ queryKey: ["admin-products"], queryFn: () => api.get("/admin/products") });
  const [selectedProductId, setSelectedProductId] = useState<number | null>(null);
  const [expandedBranches, setExpandedBranches] = useState<Set<number>>(new Set());

  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ["admin-branches", selectedProductId],
    queryFn: () => api.get(`/admin/branches?productId=${selectedProductId}`),
    enabled: !!selectedProductId,
  });

  const branchConcepts = useQuery<Record<number, Concept[]>>({
    queryKey: ["admin-branch-concepts", branches.map(b => b.id).join(",")],
    queryFn: async () => {
      const result: Record<number, Concept[]> = {};
      await Promise.all(branches.map(async b => {
        result[b.id] = await api.get<Concept[]>(`/admin/branches/${b.id}/concepts`);
      }));
      return result;
    },
    enabled: branches.length > 0,
  });

  const [branchForm, setBranchForm] = useState({ name: "", description: "", icon: "📋", displayOrder: 0 });
  const [editBranchId, setEditBranchId] = useState<number | null>(null);
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [conceptForms, setConceptForms] = useState<Record<number, { name: string; displayOrder: number; show: boolean }>>({});

  const createBranch = useMutation({
    mutationFn: (d: typeof branchForm) => api.post("/admin/branches", { ...d, productId: selectedProductId }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-branches"] }); setShowBranchForm(false); setBranchForm({ name: "", description: "", icon: "📋", displayOrder: 0 }); },
  });
  const updateBranch = useMutation({
    mutationFn: ({ id, d }: { id: number; d: typeof branchForm }) => api.put(`/admin/branches/${id}`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-branches"] }); setShowBranchForm(false); setEditBranchId(null); },
  });
  const deleteBranch = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/branches/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-branches"] }),
  });
  const createConcept = useMutation({
    mutationFn: ({ branchId, name, displayOrder }: { branchId: number; name: string; displayOrder: number }) =>
      api.post("/admin/concepts", { branchId, name, displayOrder }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-branch-concepts"] }),
  });
  const deleteConcept = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/concepts/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-branch-concepts"] }),
  });

  const toggleBranch = (id: number) => setExpandedBranches(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const rsColor = (s: string) => s === "approved" ? "bg-green-100 text-green-700" : s === "pending_review" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700";

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">Mind Map Structure</h1>
        <select value={selectedProductId ?? ""} onChange={e => setSelectedProductId(Number(e.target.value) || null)} className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="">Select product…</option>
          {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>

      {selectedProductId && (
        <>
          <div className="flex justify-end mb-3">
            <button onClick={() => { setBranchForm({ name: "", description: "", icon: "📋", displayOrder: branches.length }); setEditBranchId(null); setShowBranchForm(true); }} className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700">
              <Plus size={14} />Add Branch
            </button>
          </div>

          {showBranchForm && (
            <form onSubmit={e => { e.preventDefault(); editBranchId ? updateBranch.mutate({ id: editBranchId, d: branchForm }) : createBranch.mutate(branchForm); }} className="bg-white border rounded-xl p-4 mb-4 space-y-3">
              <h3 className="font-semibold text-gray-800 text-sm">{editBranchId ? "Edit Branch" : "New Branch"}</h3>
              <div className="grid grid-cols-3 gap-3">
                <div><label className="block text-xs text-gray-500 mb-1">Name</label><input required value={branchForm.name} onChange={e => setBranchForm(f => ({ ...f, name: e.target.value }))} className="w-full border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-xs text-gray-500 mb-1">Icon (emoji)</label><input required value={branchForm.icon} onChange={e => setBranchForm(f => ({ ...f, icon: e.target.value }))} className="w-full border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-xs text-gray-500 mb-1">Display Order</label><input type="number" value={branchForm.displayOrder} onChange={e => setBranchForm(f => ({ ...f, displayOrder: Number(e.target.value) }))} className="w-full border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              </div>
              <div><label className="block text-xs text-gray-500 mb-1">Description</label><input required value={branchForm.description} onChange={e => setBranchForm(f => ({ ...f, description: e.target.value }))} className="w-full border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div className="flex gap-2">
                <button type="submit" className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm">Save</button>
                <button type="button" onClick={() => setShowBranchForm(false)} className="px-3 py-1.5 border rounded-lg text-sm">Cancel</button>
              </div>
            </form>
          )}

          <div className="space-y-2">
            {branches.map(branch => {
              const open = expandedBranches.has(branch.id);
              const concepts = branchConcepts.data?.[branch.id] ?? [];
              const cf = conceptForms[branch.id] ?? { name: "", displayOrder: 0, show: false };
              return (
                <div key={branch.id} className="bg-white border rounded-xl overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50" onClick={() => toggleBranch(branch.id)}>
                    {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    <span className="text-lg">{branch.icon}</span>
                    <div className="flex-1">
                      <span className="font-medium text-gray-900 text-sm">{branch.name}</span>
                      <span className="ml-2 text-xs text-gray-400">{concepts.length} concepts</span>
                    </div>
                    <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      <button onClick={() => { setBranchForm({ name: branch.name, description: branch.description, icon: branch.icon, displayOrder: branch.displayOrder }); setEditBranchId(branch.id); setShowBranchForm(true); }} className="p-1.5 rounded hover:bg-gray-100 text-gray-400"><Pencil size={13} /></button>
                      <button onClick={() => { if (confirm("Delete branch and all concepts?")) deleteBranch.mutate(branch.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={13} /></button>
                    </div>
                  </div>

                  {open && (
                    <div className="border-t bg-gray-50 px-4 py-3">
                      <div className="space-y-1.5 mb-3">
                        {concepts.map(c => (
                          <div key={c.id} className="flex items-center gap-2 bg-white border rounded-lg px-3 py-2">
                            <span className="text-sm text-gray-800 flex-1">{c.name}</span>
                            <div className="flex gap-1">
                              {(c.levels ?? []).map(l => (
                                <span key={l.id} className={`px-1.5 py-0.5 rounded text-xs font-medium ${rsColor(l.reviewStatus)}`}>L{l.levelNumber}</span>
                              ))}
                            </div>
                            <button onClick={() => { if (confirm("Delete concept?")) deleteConcept.mutate(c.id); }} className="p-1 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={12} /></button>
                          </div>
                        ))}
                      </div>
                      {cf.show ? (
                        <form onSubmit={e => { e.preventDefault(); createConcept.mutate({ branchId: branch.id, name: cf.name, displayOrder: cf.displayOrder }); setConceptForms(m => ({ ...m, [branch.id]: { name: "", displayOrder: 0, show: false } })); }} className="flex gap-2">
                          <input autoFocus required value={cf.name} onChange={e => setConceptForms(m => ({ ...m, [branch.id]: { ...cf, name: e.target.value } }))} placeholder="Concept name" className="flex-1 border rounded-lg px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          <button type="submit" className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm">Add</button>
                          <button type="button" onClick={() => setConceptForms(m => ({ ...m, [branch.id]: { ...cf, show: false } }))} className="px-3 py-1.5 border rounded-lg text-sm">Cancel</button>
                        </form>
                      ) : (
                        <button onClick={() => setConceptForms(m => ({ ...m, [branch.id]: { name: "", displayOrder: concepts.length, show: true } }))} className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700">
                          <Plus size={14} />Add concept
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
      {!selectedProductId && <div className="text-center py-16 text-gray-400 text-sm">Select a product to manage its mind map structure.</div>}
    </div>
  );
}
