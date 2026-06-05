import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CheckCircle, XCircle, Clock, Pencil } from "lucide-react";

type ConceptLevel = {
  id: number; conceptId: number; conceptName: string; branchName: string; levelNumber: number;
  analogy: string; bridge: string; formalDefinition: string; productExample: string;
  isNewAtThisLevel: boolean; pointsReward: number;
  reviewStatus: "pending_review" | "approved" | "rejected"; reviewNote: string | null; generatedAt: string | null;
};

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700"><CheckCircle size={11} />Approved</span>;
  if (status === "rejected") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700"><XCircle size={11} />Rejected</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700"><Clock size={11} />Pending</span>;
}

const EMPTY: Partial<ConceptLevel> = { analogy: "", bridge: "", formalDefinition: "", productExample: "", reviewStatus: "approved", reviewNote: "" };

export function ConceptCardsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [editItem, setEditItem] = useState<ConceptLevel | null>(null);
  const [form, setForm] = useState<Partial<ConceptLevel>>(EMPTY);

  const { data: items = [], isLoading } = useQuery<ConceptLevel[]>({
    queryKey: ["admin-concept-levels", statusFilter],
    queryFn: () => api.get(`/admin/concept-levels${statusFilter !== "all" ? `?reviewStatus=${statusFilter}` : ""}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<ConceptLevel> }) => api.put(`/admin/concept-levels/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-concept-levels"] }); setEditItem(null); },
  });

  function openEdit(item: ConceptLevel) { setEditItem(item); setForm({ analogy: item.analogy, bridge: item.bridge, formalDefinition: item.formalDefinition, productExample: item.productExample, reviewStatus: item.reviewStatus, reviewNote: item.reviewNote ?? "" }); }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">Concept Cards</h1>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
          <option value="all">All statuses</option>
          <option value="pending_review">Pending review</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
        </select>
      </div>

      {editItem && (
        <form onSubmit={e => { e.preventDefault(); updateMutation.mutate({ id: editItem.id, data: form }); }} className="bg-white border rounded-xl p-4 mb-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-gray-800 text-sm">{editItem.conceptName} — Level {editItem.levelNumber}</h2>
            <button type="button" onClick={() => setEditItem(null)} className="text-gray-400 hover:text-gray-600 text-lg">&times;</button>
          </div>
          {(["analogy", "bridge", "formalDefinition", "productExample"] as const).map(field => (
            <div key={field}>
              <label className="block text-xs text-gray-500 mb-1 capitalize">{field.replace(/([A-Z])/g, " $1")}</label>
              <textarea rows={2} value={(form[field] as string) ?? ""} onChange={e => setForm(f => ({ ...f, [field]: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">Review Status</label>
              <select value={form.reviewStatus} onChange={e => setForm(f => ({ ...f, reviewStatus: e.target.value as ConceptLevel["reviewStatus"] }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="pending_review">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
            <div><label className="block text-xs text-gray-500 mb-1">Review Note</label>
              <input value={(form.reviewNote as string) ?? ""} onChange={e => setForm(f => ({ ...f, reviewNote: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={updateMutation.isPending} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">Save</button>
            <button type="button" onClick={() => updateMutation.mutate({ id: editItem.id, data: { reviewStatus: "approved" } })} className="px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">Quick Approve</button>
            <button type="button" onClick={() => setEditItem(null)} className="px-4 py-1.5 border rounded-lg text-sm">Cancel</button>
          </div>
        </form>
      )}

      <div className="bg-white border rounded-xl overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b"><tr>
            {["Concept","Branch","Level","Preview","Status",""].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={6} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
            {items.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{item.conceptName}</td>
                <td className="px-4 py-3 text-gray-600">{item.branchName}</td>
                <td className="px-4 py-3 text-gray-600">Level {item.levelNumber}</td>
                <td className="px-4 py-3 text-gray-500 max-w-[240px]"><p className="line-clamp-2 text-xs">{item.analogy}</p></td>
                <td className="px-4 py-3"><StatusBadge status={item.reviewStatus} /></td>
                <td className="px-4 py-3 text-right"><button onClick={() => openEdit(item)} className="p-1.5 rounded hover:bg-gray-100 text-gray-400"><Pencil size={14} /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
