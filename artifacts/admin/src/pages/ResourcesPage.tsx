import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Plus, Pencil, Trash2, Link, Star } from "lucide-react";

type Resource = { id: number; title: string; url: string; type: string; author: string | null };
type ConceptTag = {
  id: number; conceptLevelId: number; conceptName: string; levelNumber: number;
  bestForLevel: boolean; resource: Resource;
};
type Concept = { id: number; name: string };
type ConceptLevel = { id: number; levelNumber: number };

const EMPTY = { title: "", url: "", type: "newsletter" as const, author: "" };
const TYPES = ["newsletter", "podcast", "article", "video", "book"] as const;

export function ResourcesPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<"library" | "tags">("library");

  const { data: resources = [], isLoading } = useQuery<Resource[]>({ queryKey: ["admin-resources"], queryFn: () => api.get("/admin/resources") });
  const { data: tags = [], isLoading: tagsLoading } = useQuery<ConceptTag[]>({ queryKey: ["admin-concept-resources"], queryFn: () => api.get("/admin/concept-resources") });
  const { data: concepts = [] } = useQuery<Concept[]>({ queryKey: ["admin-concepts"], queryFn: () => api.get("/admin/concepts") });

  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState<number | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [typeFilter, setTypeFilter] = useState("all");

  const [tagForm, setTagForm] = useState({ conceptLevelId: "", resourceId: "", bestForLevel: false });
  const [conceptForTag, setConceptForTag] = useState("");
  const { data: levelsForTag = [] } = useQuery<ConceptLevel[]>({
    queryKey: ["admin-concept-levels-for-tag", conceptForTag],
    queryFn: () => api.get<ConceptLevel[]>(`/admin/concepts/${conceptForTag}/levels`),
    enabled: !!conceptForTag,
  });

  const createMutation = useMutation({
    mutationFn: (d: typeof form) => api.post("/admin/resources", d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-resources"] }); setShowForm(false); setForm(EMPTY); },
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, d }: { id: number; d: typeof form }) => api.put(`/admin/resources/${id}`, d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-resources"] }); setShowForm(false); setEditId(null); setForm(EMPTY); },
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/resources/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-resources"] }),
  });

  const createTagMutation = useMutation({
    mutationFn: (d: { conceptLevelId: number; resourceId: number; bestForLevel: boolean }) => api.post("/admin/concept-resources", d),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-concept-resources"] }); setTagForm({ conceptLevelId: "", resourceId: "", bestForLevel: false }); setConceptForTag(""); },
  });
  const toggleBestMutation = useMutation({
    mutationFn: ({ id, bestForLevel }: { id: number; bestForLevel: boolean }) => api.put(`/admin/concept-resources/${id}`, { bestForLevel }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-concept-resources"] }),
  });
  const deleteTagMutation = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/concept-resources/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-concept-resources"] }),
  });

  function openEdit(r: Resource) { setForm({ title: r.title, url: r.url, type: r.type as typeof EMPTY.type, author: r.author ?? "" }); setEditId(r.id); setShowForm(true); }
  function handleSubmit(e: React.FormEvent) { e.preventDefault(); editId ? updateMutation.mutate({ id: editId, d: form }) : createMutation.mutate(form); }
  function handleTagSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!tagForm.conceptLevelId || !tagForm.resourceId) return;
    createTagMutation.mutate({ conceptLevelId: Number(tagForm.conceptLevelId), resourceId: Number(tagForm.resourceId), bestForLevel: tagForm.bestForLevel });
  }

  const typeColor = (t: string) => ({ newsletter: "bg-blue-50 text-blue-700", podcast: "bg-purple-50 text-purple-700", article: "bg-green-50 text-green-700", video: "bg-red-50 text-red-700", book: "bg-amber-50 text-amber-700" }[t] ?? "bg-gray-100 text-gray-600");
  const filtered = typeFilter === "all" ? resources : resources.filter(r => r.type === typeFilter);

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900">Resources</h1>
        <div className="flex gap-2">
          {tab === "library" && (
            <>
              <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="all">All types</option>
                {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
              <button onClick={() => { setForm(EMPTY); setEditId(null); setShowForm(true); }} className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                <Plus size={16} />New Resource
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex gap-1 mb-5 border-b">
        {(["library", "tags"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === t ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 hover:text-gray-700"}`}>
            {t === "library" ? "Resource Library" : "Concept Tags"}
          </button>
        ))}
      </div>

      {tab === "library" && (
        <>
          {showForm && (
            <form onSubmit={handleSubmit} className="bg-white border rounded-xl p-4 mb-5 space-y-3">
              <h2 className="font-semibold text-gray-800 text-sm">{editId ? "Edit Resource" : "New Resource"}</h2>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="block text-xs text-gray-500 mb-1">Title</label><input required value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
                <div><label className="block text-xs text-gray-500 mb-1">Author</label><input value={form.author} onChange={e => setForm(f => ({ ...f, author: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              </div>
              <div><label className="block text-xs text-gray-500 mb-1">URL</label><input required type="url" value={form.url} onChange={e => setForm(f => ({ ...f, url: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" /></div>
              <div><label className="block text-xs text-gray-500 mb-1">Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as typeof EMPTY.type }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="flex gap-2 pt-1">
                <button type="submit" className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">Save</button>
                <button type="button" onClick={() => setShowForm(false)} className="px-4 py-1.5 border rounded-lg text-sm">Cancel</button>
              </div>
            </form>
          )}

          <div className="bg-white border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b"><tr>
                {["Title","Author","Type","URL",""].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y">
                {isLoading && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
                {filtered.map(r => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-900 max-w-[200px]"><p className="truncate">{r.title}</p></td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{r.author ?? "—"}</td>
                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${typeColor(r.type)}`}>{r.type}</span></td>
                    <td className="px-4 py-3"><a href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-blue-600 hover:underline text-xs truncate max-w-[200px]"><Link size={12} />{r.url.replace(/^https?:\/\//, "").slice(0, 40)}</a></td>
                    <td className="px-4 py-3"><div className="flex gap-1 justify-end">
                      <button onClick={() => openEdit(r)} className="p-1.5 rounded hover:bg-gray-100 text-gray-500"><Pencil size={14} /></button>
                      <button onClick={() => { if (confirm("Delete resource?")) deleteMutation.mutate(r.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-500 hover:text-red-600"><Trash2 size={14} /></button>
                    </div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === "tags" && (
        <>
          <form onSubmit={handleTagSubmit} className="bg-white border rounded-xl p-4 mb-5 space-y-3">
            <h2 className="font-semibold text-gray-800 text-sm">Tag a resource to a concept level</h2>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Concept</label>
                <select value={conceptForTag} onChange={e => { setConceptForTag(e.target.value); setTagForm(f => ({ ...f, conceptLevelId: "" })); }} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select concept…</option>
                  {concepts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Level</label>
                <select value={tagForm.conceptLevelId} onChange={e => setTagForm(f => ({ ...f, conceptLevelId: e.target.value }))} disabled={!conceptForTag} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50 disabled:text-gray-400">
                  <option value="">Select level…</option>
                  {levelsForTag.map(l => <option key={l.id} value={l.id}>Level {l.levelNumber}</option>)}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">Resource</label>
              <select value={tagForm.resourceId} onChange={e => setTagForm(f => ({ ...f, resourceId: e.target.value }))} className="w-full border rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select resource…</option>
                {resources.map(r => <option key={r.id} value={r.id}>{r.title} ({r.type})</option>)}
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={tagForm.bestForLevel} onChange={e => setTagForm(f => ({ ...f, bestForLevel: e.target.checked }))} className="w-4 h-4 rounded text-blue-600" />
              <span className="text-sm text-gray-700">Best for this level <span className="text-xs text-gray-400">(highlighted to learners as the top pick)</span></span>
            </label>
            <button type="submit" disabled={!tagForm.conceptLevelId || !tagForm.resourceId || createTagMutation.isPending} className="px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50">
              Add Tag
            </button>
          </form>

          <div className="bg-white border rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b"><tr>
                {["Resource","Concept","Level","Best for Level",""].map(h => <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>)}
              </tr></thead>
              <tbody className="divide-y">
                {tagsLoading && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">Loading…</td></tr>}
                {tags.map(t => (
                  <tr key={t.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900 text-sm truncate max-w-[200px]">{t.resource.title}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{t.resource.type}</p>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{t.conceptName}</td>
                    <td className="px-4 py-3 text-gray-500">Level {t.levelNumber}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleBestMutation.mutate({ id: t.id, bestForLevel: !t.bestForLevel })}
                        className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium transition-colors ${t.bestForLevel ? "bg-amber-100 text-amber-700 hover:bg-amber-200" : "bg-gray-100 text-gray-500 hover:bg-gray-200"}`}
                      >
                        <Star size={11} fill={t.bestForLevel ? "currentColor" : "none"} />
                        {t.bestForLevel ? "Best pick" : "Mark as best"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { if (confirm("Remove this tag?")) deleteTagMutation.mutate(t.id); }} className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-600"><Trash2 size={14} /></button>
                    </td>
                  </tr>
                ))}
                {!tagsLoading && tags.length === 0 && (
                  <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">No concept tags yet. Use the form above to tag resources to concept levels.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
