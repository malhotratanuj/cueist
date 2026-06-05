import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { CheckCircle, XCircle, Clock, RefreshCw, Pencil, Save, X, CheckSquare, Square } from "lucide-react";

type ReviewItem = {
  kind: "card" | "mcq";
  id: number;
  conceptLevelId?: number;
  conceptName: string;
  branchName: string;
  levelNumber: number;
  reviewStatus: string;
  reviewNote: string | null;
  generatedAt: string | null;
  preview: string;
  data: Record<string, string>;
};

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700"><CheckCircle size={12} />Approved</span>;
  if (status === "rejected") return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700"><XCircle size={12} />Rejected</span>;
  return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs bg-amber-100 text-amber-700"><Clock size={12} />Pending</span>;
}

const CARD_FIELDS = ["analogy", "bridge", "formalDefinition", "productExample"] as const;
const MCQ_OPTS = ["A", "B", "C", "D"] as const;

const key = (item: ReviewItem) => `${item.kind}-${item.id}`;

export function DashboardPage() {
  const qc = useQueryClient();
  const { data: items = [], isLoading, refetch } = useQuery<ReviewItem[]>({
    queryKey: ["review-queue"],
    queryFn: () => api.get("/admin/review-queue"),
  });

  const [noteMap, setNoteMap] = useState<Record<string, string>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Record<string, string>>({});

  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [bulkNote, setBulkNote] = useState("");
  const [showBulkRejectNote, setShowBulkRejectNote] = useState(false);

  const allKeys = items.map(key);
  const allSelected = allKeys.length > 0 && allKeys.every(k => selectedKeys.has(k));
  const someSelected = selectedKeys.size > 0;

  function toggleItem(k: string) {
    setSelectedKeys(prev => {
      const next = new Set(prev);
      next.has(k) ? next.delete(k) : next.add(k);
      return next;
    });
  }

  function toggleAll() {
    if (allSelected) {
      setSelectedKeys(new Set());
    } else {
      setSelectedKeys(new Set(allKeys));
    }
  }

  const saveMutation = useMutation({
    mutationFn: async ({ item, data }: { item: ReviewItem; data: Record<string, string> }) => {
      if (item.kind === "card") {
        return api.put(`/admin/concept-levels/${item.id}`, data);
      }
      return api.put(`/admin/mcqs/${item.id}`, {
        question: data.question,
        optionA: data.optionA,
        optionB: data.optionB,
        optionC: data.optionC,
        optionD: data.optionD,
        correctOption: data.correctOption,
        explanation: data.explanation,
      });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["review-queue"] }); setEditingId(null); },
  });

  const approveMutation = useMutation({
    mutationFn: async ({ item, note }: { item: ReviewItem; note?: string }) => {
      if (item.kind === "card") {
        return api.put(`/admin/concept-levels/${item.id}`, { reviewStatus: "approved", reviewNote: note ?? null });
      }
      return api.put(`/admin/mcqs/${item.id}`, { reviewStatus: "approved", reviewNote: note ?? null });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["review-queue"] }),
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ item, note }: { item: ReviewItem; note: string }) => {
      if (item.kind === "card") {
        return api.put(`/admin/concept-levels/${item.id}`, { reviewStatus: "rejected", reviewNote: note });
      }
      return api.put(`/admin/mcqs/${item.id}`, { reviewStatus: "rejected", reviewNote: note });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["review-queue"] }),
  });

  const bulkMutation = useMutation({
    mutationFn: async ({ action, note }: { action: "approve" | "reject"; note?: string }) => {
      const selected = items.filter(item => selectedKeys.has(key(item)));
      const conceptLevelIds = selected.filter(i => i.kind === "card").map(i => i.id);
      const mcqIds = selected.filter(i => i.kind === "mcq").map(i => i.id);
      return api.post("/admin/review-queue/bulk", { action, conceptLevelIds, mcqIds, note });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["review-queue"] });
      setSelectedKeys(new Set());
      setBulkNote("");
      setShowBulkRejectNote(false);
    },
  });

  function handleBulkApprove() {
    bulkMutation.mutate({ action: "approve" });
  }

  function handleBulkReject() {
    if (!showBulkRejectNote) {
      setShowBulkRejectNote(true);
      return;
    }
    if (!bulkNote.trim()) {
      alert("Please add a rejection note.");
      return;
    }
    bulkMutation.mutate({ action: "reject", note: bulkNote.trim() });
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Review Queue</h1>
          <p className="text-sm text-gray-500 mt-0.5">{items.length} items pending review</p>
        </div>
        <button onClick={() => refetch()} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 border rounded-lg px-3 py-1.5">
          <RefreshCw size={14} />Refresh
        </button>
      </div>

      {isLoading && <div className="text-center py-12 text-gray-400">Loading…</div>}
      {!isLoading && items.length === 0 && (
        <div className="text-center py-16 bg-white rounded-xl border">
          <CheckCircle size={32} className="mx-auto text-green-400 mb-3" />
          <p className="text-gray-500 font-medium">All clear! No items pending review.</p>
        </div>
      )}

      {!isLoading && items.length > 0 && (
        <div className="bg-white border rounded-xl mb-4 px-4 py-3 flex flex-wrap items-center gap-3">
          <button
            onClick={toggleAll}
            className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900"
          >
            {allSelected ? <CheckSquare size={16} className="text-blue-600" /> : <Square size={16} />}
            {allSelected ? "Deselect all" : "Select all"}
          </button>
          {someSelected && (
            <>
              <span className="text-xs text-gray-400">{selectedKeys.size} selected</span>
              <div className="flex items-center gap-2 ml-auto flex-wrap">
                {showBulkRejectNote && (
                  <input
                    type="text"
                    value={bulkNote}
                    onChange={e => setBulkNote(e.target.value)}
                    placeholder="Rejection note (required)…"
                    className="text-sm border border-gray-300 rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-red-400 w-64"
                    autoFocus
                  />
                )}
                <button
                  onClick={handleBulkApprove}
                  disabled={bulkMutation.isPending}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckCircle size={14} />Approve selected
                </button>
                <button
                  onClick={handleBulkReject}
                  disabled={bulkMutation.isPending}
                  className="flex items-center gap-1.5 px-4 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                >
                  <XCircle size={14} />{showBulkRejectNote ? "Confirm reject" : "Reject selected"}
                </button>
                {showBulkRejectNote && (
                  <button
                    onClick={() => { setShowBulkRejectNote(false); setBulkNote(""); }}
                    className="text-sm text-gray-500 hover:text-gray-700"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="space-y-3">
        {items.map(item => {
          const k = key(item);
          const note = noteMap[k] ?? "";
          const expanded = expandedId === k;
          const isEditing = editingId === k;
          const isChecked = selectedKeys.has(k);

          return (
            <div key={k} className={`bg-white border rounded-xl overflow-hidden ${isChecked ? "ring-2 ring-blue-300" : ""}`}>
              <div className="flex items-start gap-3 p-4">
                <button
                  onClick={e => { e.stopPropagation(); toggleItem(k); }}
                  className="mt-0.5 shrink-0 text-gray-400 hover:text-blue-600"
                >
                  {isChecked ? <CheckSquare size={18} className="text-blue-600" /> : <Square size={18} />}
                </button>
                <div
                  className="flex-1 min-w-0 cursor-pointer"
                  onClick={() => { setExpandedId(expanded ? null : k); if (!expanded) { setEditingId(null); } }}
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold uppercase tracking-wide text-blue-600 bg-blue-50 px-2 py-0.5 rounded">
                      {item.kind === "card" ? "Concept Card" : "MCQ"}
                    </span>
                    <StatusBadge status={item.reviewStatus} />
                    <span className="text-xs text-gray-400">{item.branchName} • {item.conceptName} • Level {item.levelNumber}</span>
                    {item.generatedAt && <span className="text-xs text-gray-400">Generated {new Date(item.generatedAt).toLocaleDateString()}</span>}
                  </div>
                  <p className="text-sm text-gray-700 mt-1 line-clamp-2">{item.preview}</p>
                </div>
                <span
                  className="text-gray-400 text-xs shrink-0 cursor-pointer"
                  onClick={() => { setExpandedId(expanded ? null : k); if (!expanded) { setEditingId(null); } }}
                >
                  {expanded ? "▲" : "▼"}
                </span>
              </div>

              {expanded && (
                <div className="border-t bg-gray-50 p-4 space-y-3">
                  <div className="flex justify-between items-center">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Content</p>
                    {!isEditing ? (
                      <button
                        onClick={e => { e.stopPropagation(); setEditingId(k); setEditData({ ...item.data }); }}
                        className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 border border-blue-200 rounded px-2 py-0.5 bg-white"
                      >
                        <Pencil size={11} />Edit before approving
                      </button>
                    ) : (
                      <div className="flex gap-1">
                        <button
                          onClick={() => saveMutation.mutate({ item, data: editData })}
                          disabled={saveMutation.isPending}
                          className="flex items-center gap-1 text-xs text-white bg-blue-600 hover:bg-blue-700 rounded px-2 py-0.5"
                        >
                          <Save size={11} />{saveMutation.isPending ? "Saving…" : "Save changes"}
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="flex items-center gap-1 text-xs text-gray-600 border rounded px-2 py-0.5 bg-white"
                        >
                          <X size={11} />Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {item.kind === "card" ? (
                    <div className="grid grid-cols-1 gap-3 text-sm">
                      {CARD_FIELDS.map(field => (
                        <div key={field}>
                          <p className="font-medium text-gray-500 capitalize text-xs mb-0.5">{field.replace(/([A-Z])/g, " $1")}</p>
                          {isEditing ? (
                            <textarea
                              rows={3}
                              value={editData[field] ?? ""}
                              onChange={e => setEditData(d => ({ ...d, [field]: e.target.value }))}
                              className="w-full text-sm border rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          ) : (
                            <p className="text-gray-800">{item.data[field]}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-sm space-y-2">
                      {isEditing ? (
                        <>
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">Question</p>
                            <textarea rows={2} value={editData.question ?? ""} onChange={e => setEditData(d => ({ ...d, question: e.target.value }))} className="w-full text-sm border rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                          {MCQ_OPTS.map(opt => {
                            const fk = `option${opt}`;
                            return (
                              <div key={opt} className="flex gap-2 items-center">
                                <label className="flex items-center gap-1 cursor-pointer text-xs shrink-0">
                                  <input type="radio" name={`correct-${k}`} checked={(editData.correctOption ?? "").toUpperCase() === opt} onChange={() => setEditData(d => ({ ...d, correctOption: opt }))} />
                                  <span className="font-mono">{opt}</span>
                                </label>
                                <input value={editData[fk] ?? ""} onChange={e => setEditData(d => ({ ...d, [fk]: e.target.value }))} className="flex-1 text-sm border rounded-lg px-3 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                              </div>
                            );
                          })}
                          <div>
                            <p className="text-xs text-gray-500 mb-0.5">Explanation</p>
                            <textarea rows={2} value={editData.explanation ?? ""} onChange={e => setEditData(d => ({ ...d, explanation: e.target.value }))} className="w-full text-sm border rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500" />
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="font-medium text-gray-800">{item.data.question}</p>
                          {MCQ_OPTS.map(opt => {
                            const fk = `option${opt}` as keyof typeof item.data;
                            const isCorrect = item.data.correctOption?.toUpperCase() === opt;
                            return (
                              <div key={opt} className={`px-3 py-1.5 rounded-lg text-sm ${isCorrect ? "bg-green-50 text-green-800 font-medium" : "text-gray-700"}`}>
                                <span className="font-mono mr-2">{opt}.</span>{item.data[fk]}{isCorrect && " ✓"}
                              </div>
                            );
                          })}
                          <p className="text-xs text-gray-500 italic mt-1">{item.data.explanation}</p>
                        </>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="text-xs text-gray-500 font-medium">Review note (optional for approve, required for reject)</label>
                    <textarea
                      value={note}
                      onChange={e => setNoteMap(m => ({ ...m, [k]: e.target.value }))}
                      rows={2}
                      className="mt-1 w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Add a note…"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => approveMutation.mutate({ item, note: note || undefined })}
                      disabled={approveMutation.isPending || isEditing}
                      title={isEditing ? "Save your edits first" : undefined}
                      className="flex items-center gap-1.5 px-4 py-1.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-50"
                    >
                      <CheckCircle size={14} />Approve
                    </button>
                    <button
                      onClick={() => { if (!note) { alert("Please add a rejection note."); return; } rejectMutation.mutate({ item, note }); }}
                      disabled={rejectMutation.isPending || isEditing}
                      title={isEditing ? "Save your edits first" : undefined}
                      className="flex items-center gap-1.5 px-4 py-1.5 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
                    >
                      <XCircle size={14} />Reject
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
