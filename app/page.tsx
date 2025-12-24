"use client";

import { useEffect, useState } from "react";

type Product = {
  id: number;
  name: string;
  views: number;
};

type ScoredProduct = Product & {
  viralityScore: number;
  difficulty: number;
  predictedLifetime: string;
  recommendedHook: string;
};

export default function Home() {
  const [rawProducts, setRawProducts] = useState<Product[]>([]);
  const [scoredProducts, setScoredProducts] = useState<ScoredProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        setLoading(true);
        setError(null);

        // 1) Get fake TikTok data
        const res = await fetch("/api/sources/tiktok");
        if (!res.ok) {
          throw new Error("Failed to load TikTok data");
        }
        const data = await res.json();

        const products: Product[] =
          data.sampleData?.map((item: any, index: number) => ({
            id: index,
            name: item.name,
            views: item.views,
          })) ?? [];

        setRawProducts(products);

        // 2) Send to AI scoring route
        const aiRes = await fetch("/api/ai/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ products }),
        });

        if (!aiRes.ok) {
          const text = await aiRes.text();
          console.error("AI route error:", text);
          setError("AI scoring error (check console).");
          setScoredProducts([]);
          return;
        }

        const aiData = await aiRes.json();
        const items = aiData.items ?? [];

        const merged: ScoredProduct[] = products.map((p, idx) => {
          const ai = items[idx] || {};
          return {
            ...p,
            viralityScore: ai.viralityScore ?? 75,
            difficulty: ai.difficulty ?? 2,
            predictedLifetime: ai.predictedLifetime ?? "Medium",
            recommendedHook:
              ai.recommendedHook ??
              `Why ${p.name} is blowing up right now...`,
          };
        });

        setScoredProducts(merged);
      } catch (err: any) {
        console.error("Frontend error:", err);
        setError(err.message || "Unknown error");
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  return (
    <main className="min-h-screen bg-black text-white flex justify-center items-start pt-16">
      <div className="w-full max-w-lg px-4 space-y-6">
        <h1 className="text-3xl sm:text-4xl font-bold text-center">
          VIRAL.INTEL.AI — TikTok Trends{" "}
          <span className="text-sm block text-zinc-400">
            (AI Enhanced)
          </span>
        </h1>

        {loading && (
          <p className="text-center text-zinc-400">
            Analyzing with AI…
          </p>
        )}

        {error && !loading && (
          <p className="text-center text-red-400 text-sm">
            {error}
          </p>
        )}

        {!loading && !error && scoredProducts.length === 0 && (
          <p className="text-center text-zinc-400 text-sm">
            No products scored yet.
          </p>
        )}

        {!loading && scoredProducts.length > 0 && (
          <div className="space-y-4">
            {scoredProducts.map((p) => (
              <div
                key={p.id}
                className="bg-zinc-900 rounded-2xl p-5 border border-zinc-700 space-y-2"
              >
                <h2 className="text-xl font-semibold">{p.name}</h2>
                <p className="text-zinc-400 text-sm">
                  Views: {p.views.toLocaleString()}
                </p>
                <p className="text-green-400 text-sm">
                  Virality Score: {p.viralityScore}/100
                </p>
                <p className="text-yellow-400 text-sm">
                  Difficulty: {p.difficulty}/3
                </p>
                <p className="text-blue-400 text-sm">
                  Lifetime: {p.predictedLifetime}
                </p>
                <p className="text-purple-300 text-sm mt-1">
                  Hook: {p.recommendedHook}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
