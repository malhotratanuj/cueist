import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CheckCircle, XCircle, Clock, Pencil } from "lucide-react";

type Mcq = {
  id: number; conceptLevelId: number; conceptName: string; branchName: string; levelNumber: number;
  question: string; optionA: string; optionB: string; optionC: string; optionD: string;
  correctOption: "a" | "b" | "c" | "d"; explanation: string; pointsReward: number; displayOrder: number;
  reviewStatus: "pending_review" | "approved" | "rejected"; reviewNote: string | null;
};

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700"><CheckCircle size={11} />Approved</span>;
  if (status === "rejected") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700"><XCircle size={11} />Rejected</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700"><Clock size={11} />Pending</span>;
}

export function McqsPage() {
  const qc = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("all");
  const [editItem, setEditItem] = useState<Mcq | null>(null);
  const [form, setForm] = useState<Partial<Mcq>>({});

  const { data: items = [], isLoading } = useQuery<Mcq[]>({
    queryKey: ["admin-mcqs", statusFilter],
    queryFn: () => api.get(`/admin/mcqs${statusFilter !== "all" ? `?reviewStatus=${statusFilter}` : ""}`),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Mcq> }) => api.put(`/admin/mcqs/${id}`, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-mcqs"] }); setEditItem(null); },
  });

  function openEdit(item: Mcq) {
    setEditItem(item);
    setForm({ question: item.question, optionA: item.optionA, optionB: item.optionB, optionC: item.optionC, optionD: item.optionD, correctOption: item.correctOption, explanation: item.explanation, reviewStatus: item.reviewStatus, reviewNote: item.reviewNote ?? "" });
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">MCQs</h1>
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
            <h2 className="font-semibold text-gray-800 text-sm">Edit MCQ — {editItem.conceptName} L{editItem.levelNumber}</h2>
            <button type="button" onClick={() => setEditItem(null)} className="text-gray-400 text-lg">&times;</button>
          </div>
          <div><label className="block text-xs text-gray-500 mb-1">Question</label>
            <textarea rows={2} value={form.question ?? ""} onChange={e => setForm(f => ({ ...f, question: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(["A","B","C","D"] as const).map(opt => (
              <div key={opt}>
                <label className="block text-xs text-gray-500 mb-1">Option {opt}</label>
                <input value={(form[`option${opt}` as keyof typeof form] as string) ?? ""} onChange={e => setForm(f => ({ ...f, [`option${opt}`]: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="block text-xs text-gray-500 mb-1">Correct Option</label>
              <select value={form.correctOption ?? "a"} onChange={e => setForm(f => ({ ...f, correctOption: e.target.value as "a"|"b"|"c"|"d" }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {["a","b","c","d"].map(o => <option key={o} value={o}>{o.toUpperCase()}</option>)}
              </select>
            </div>
            <div><label className="block text-xs text-gray-500 mb-1">Review Status</label>
              <select value={form.reviewStatus ?? "approved"} onChange={e => setForm(f => ({ ...f, reviewStatus: e.target.value as Mcq["reviewStatus"] }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="pending_review">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>
          </div>
          <div><label className="block text-xs text-gray-500 mb-1">Explanation</label>
            <textarea rows={2} value={form.explanation ?? ""} onChange={e => setForm(f => ({ ...f, explanation: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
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
            {["Concept","Level","Question","Status",""].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}
          </tr></thead>
          <tbody className="divide-y">
            {isLoading && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
            {items.map(item => (
              <tr key={item.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium text-gray-900">{item.conceptName}</td>
                <td className="px-4 py-3 text-gray-600">L{item.levelNumber}</td>
                <td className="px-4 py-3 text-gray-700 max-w-[300px]"><p className="line-clamp-2 text-xs">{item.question}</p></td>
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
