"use client";

import { useEffect, useState } from "react";
import { learnDescriptionRepository } from "./learn-description-repository";

export function LearnDescription({ descriptionKey, fallback }: { descriptionKey: string; fallback: string }) {
  const [description, setDescription] = useState(fallback);

  useEffect(() => {
    let active = true;
    learnDescriptionRepository.readAll().then((saved) => {
      if (!active) return;
      if (typeof saved[descriptionKey] === "string" && saved[descriptionKey].trim()) {
        setDescription(saved[descriptionKey]);
      }
    }).catch(() => {
      // Keep the page's fallback description if stored data is unavailable.
    });
    return () => { active = false; };
  }, [descriptionKey, fallback]);

  return <p>{description}</p>;
}
