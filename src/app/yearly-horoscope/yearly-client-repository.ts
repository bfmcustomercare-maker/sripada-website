"use client";

import { doc, getDoc, setDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { defaultYearlyData, isEditableYearlyData, type EditableYearlyData } from "./yearly-repository";

const yearlyDoc = doc(db, "yearlyHoroscope", "current");

export const yearlyClientRepository = {
  async read(): Promise<EditableYearlyData> {
    const snapshot = await getDoc(yearlyDoc);
    const data = snapshot.exists() ? snapshot.data() : null;
    return isEditableYearlyData(data) ? data : defaultYearlyData();
  },
  async save(data: EditableYearlyData): Promise<void> {
    await setDoc(yearlyDoc, data);
  },
};
