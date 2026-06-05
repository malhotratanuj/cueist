import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { Sparkles, CheckCircle, AlertCircle } from "lucide-react";
import { useLocation } from "wouter";

type Product = { id: number; name: string };
type Branch = { id: number; name: string };
type Concept = { id: number; name: string };

export function AIGeneratePage() {
  const [, navigate] = useLocation();
  const [productId, setProductId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [conceptId, setConceptId] = useState("");
  const [levelNumber, setLevelNumber] = useState("1");
  const [result, setResult] = useState<{ conceptLevelId: number } | null>(null);
  const [error, setError] = useState("");

  const { data: products = [] } = useQuery<Product[]>({ queryKey: ["admin-products"], queryFn: () => api.get("/admin/products") });
  const { data: branches = [] } = useQuery<Branch[]>({
    queryKey: ["admin-branches", productId],
    queryFn: () => api.get(`/admin/branches?productId=${productId}`),
    enabled: !!productId,
  });
  const { data: concepts = [] } = useQuery<Concept[]>({
    queryKey: ["admin-concepts", branchId],
    queryFn: () => api.get(`/admin/concepts?branchId=${branchId}`),
    enabled: !!branchId,
  });

  const generateMutation = useMutation({
    mutationFn: () => api.post<{ conceptLevelId: number }>("/admin/generate", { conceptId: Number(conceptId), levelNumber: Number(levelNumber) }),
    onSuccess: (data) => { setResult(data); setError(""); },
    onError: (err: Error) => setError(err.message),
  });

  return (
    <div className="p-6 max-w-xl">
      <div className="mb-6">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Sparkles size={20} className="text-purple-500" />AI Generation</h1>
        <p className="text-sm text-gray-500 mt-1">Generate concept card + MCQ drafts using AI. All generated content starts as "pending review".</p>
      </div>

      <div className="bg-white border rounded-xl p-5 space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Product</label>
          <select value={productId} onChange={e => { setProductId(e.target.value); setBranchId(""); setConceptId(""); }} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="">Select product…</option>
            {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Branch</label>
          <select value={branchId} onChange={e => { setBranchId(e.target.value); setConceptId(""); }} disabled={!productId} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-50 disabled:text-gray-400">
            <option value="">Select branch…</option>
            {branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Concept</label>
          <select value={conceptId} onChange={e => setConceptId(e.target.value)} disabled={!branchId} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 disabled:bg-gray-50 disabled:text-gray-400">
            <option value="">Select concept…</option>
            {concepts.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Level Number</label>
          <select value={levelNumber} onChange={e => setLevelNumber(e.target.value)} className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-500">
            <option value="1">Level 1 (Beginner / ELI5)</option>
            <option value="2">Level 2 (Advanced)</option>
          </select>
        </div>

        {error && (
          <div className="flex items-start gap-2 text-red-700 bg-red-50 rounded-lg p-3 text-sm">
            <AlertCircle size={16} className="shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {result && (
          <div className="flex items-start gap-2 text-green-700 bg-green-50 rounded-lg p-3 text-sm">
            <CheckCircle size={16} className="shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Generated successfully!</p>
              <p className="mt-0.5">Concept level #{result.conceptLevelId} created with MCQs.</p>
              <button onClick={() => navigate("/")} className="mt-2 underline text-green-700 hover:text-green-900">View in Review Queue →</button>
            </div>
          </div>
        )}

        <button
          onClick={() => generateMutation.mutate()}
          disabled={!conceptId || !levelNumber || generateMutation.isPending}
          className="w-full flex items-center justify-center gap-2 py-2.5 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 disabled:opacity-50 transition-colors"
        >
          <Sparkles size={16} />
          {generateMutation.isPending ? "Generating…" : "Generate Content"}
        </button>
        <p className="text-xs text-gray-400 text-center">Uses OpenAI via Replit AI Integrations. Costs ~$0.002 per generation.</p>
      </div>
    </div>
  );
}
