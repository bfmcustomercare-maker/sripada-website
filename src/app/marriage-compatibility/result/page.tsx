"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SiteHeader from "../../site-header";
import { MatchResults } from "../match-results";
import type { MatchResult } from "../matching";
import { readBrowserStorage } from "../../../lib/browser-storage";
import "../marriage-compatibility.css";

export default function MarriageCompatibilityResultPage() {
  const router = useRouter();
  const [result, setResult] = useState<MatchResult | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const saved = readBrowserStorage("session", "marriage-compatibility-result");
      if (saved) setResult(JSON.parse(saved) as MatchResult);
    } catch { /* Show the empty state when stored data is malformed or unavailable. */ }
    setLoaded(true);
  }, []);

  return <main className="marriage-page"><SiteHeader /><div className="marriage-shell">
    {result ? <MatchResults result={result} onEdit={() => router.push("/marriage-compatibility")} /> : loaded ? <section className="marriage-result-missing"><h1>Marriage Compatibility</h1><p>Enter birth details to view a compatibility result.</p><button type="button" onClick={() => router.push("/marriage-compatibility")}>Enter birth details <span>→</span></button></section> : <p className="marriage-result-loading">Loading compatibility result…</p>}
  </div></main>;
}
