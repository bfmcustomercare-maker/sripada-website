"use client";

import { useEffect, useState } from "react";
import { learnDescriptionRepository } from "./learn-description-repository";

export function LearnDescription({ descriptionKey, fallback }: { descriptionKey: string; fallback: string }) {
  const [paragraphs, setParagraphs] = useState([fallback]);

  useEffect(() => {
    let active = true;
    learnDescriptionRepository.readAll().then((saved) => {
      if (!active) return;
      if (Array.isArray(saved[descriptionKey]) && saved[descriptionKey].length) {
        setParagraphs(saved[descriptionKey]);
      }
    }).catch(() => {
      // Keep the page's fallback description if stored data is unavailable.
    });
    return () => { active = false; };
  }, [descriptionKey, fallback]);

  return <>{paragraphs.map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 24)}`}>{paragraph}</p>)}</>;
}
