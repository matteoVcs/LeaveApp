"use client";

import { useMemo, useState, useEffect } from "react";

const LEAVE_TYPES = [
  { id: 1, code: "PAID", label: "Paid Leave", color: "bg-blue-600", increment: 25, attachment: false },
  { id: 2, code: "SICK", label: "Sick Leave", color: "bg-red-500", increment: 0, attachment: true },
  { id: 3, code: "RTT", label: "RTT", color: "bg-purple-500", increment: 10, attachment: false },
  { id: 4, code: "REMOTE", label: "Remote", color: "bg-emerald-500", increment: 0, attachment: false },
];

// --- HELPERS (Dates) ---
const startOfDay = (d) => { if (!d) return null; const copy = new Date(d); copy.setHours(0,0,0,0); return copy; };
const isWeekend = (date) => { const day = date.getDay(); return day === 0 || day === 6; };

export default function LeaveRequestDashboard() {
  // Navigation & UI
  const [currentViewDate, setCurrentViewDate] = useState(new Date());
  const [selectedType, setSelectedType] = useState(LEAVE_TYPES[0]);
  
  // Formulaire (Conforme aux tables Supabase)
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [startHalf, setStartHalf] = useState("am"); // "am" ou "pm"
  const [endHalf, setEndHalf] = useState("pm");
  const [subject, setSubject] = useState("");
  const [file, setFile] = useState(null);

  // Simulation de balance (sera fetché de leave_balances)
  const [balance, setBalance] = useState(12.5);

  // --- LOGIQUE MÉTIER ---
  const calculateWorkingDays = useMemo(() => {
    if (!startDate || !endDate) return 0;
    let count = 0;
    let cur = new Date(startDate);
    while (cur <= endDate) {
      if (!isWeekend(cur)) {
        if (cur.getTime() === startDate.getTime() && startHalf === "pm") count += 0.5;
        else if (cur.getTime() === endDate.getTime() && endHalf === "am") count += 0.5;
        else count += 1;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return count;
  }, [startDate, endDate, startHalf, endHalf]);

  const canSubmit = useMemo(() => {
    const basicInfo = startDate && endDate && calculateWorkingDays > 0;
    const attachmentOk = selectedType.attachment ? !!file : true;
    const balanceOk = selectedType.increment > 0 ? balance >= calculateWorkingDays : true;
    return basicInfo && attachmentOk && balanceOk;
  }, [startDate, endDate, calculateWorkingDays, file, selectedType, balance]);

  // --- ACTIONS ---
  const handleRequestSubmit = async () => {
    // Ici l'appel Supabase : 
    // const { data, error } = await supabase.from('leave_requests').insert([...])
    console.log("Submitting to Supabase...", {
      type: selectedType.code,
      range: [startDate, endDate],
      days: calculateWorkingDays,
      attachment: file?.name
    });
    alert("Request sent for approval!");
  };

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-8">
      
      {/* COLONNE GAUCHE : Formulaire & Types */}
      <div className="lg:col-span-2 space-y-6">
        <header className="flex justify-between items-end">
          <div>
            <h1 className="text-2xl font-bold text-zinc-900">New Leave Request</h1>
            <p className="text-zinc-500">Select your dates and leave type.</p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-zinc-400 uppercase">Current Balance</span>
            <p className="text-2xl font-mono font-semibold">{balance} days</p>
          </div>
        </header>

        {/* Sélection du Type */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {LEAVE_TYPES.map((t) => (
            <button
              key={t.id}
              onClick={() => setSelectedType(t)}
              className={`p-4 rounded-2xl border-2 transition-all text-left ${
                selectedType.id === t.id 
                ? `${t.color.replace('bg-', 'border-')} bg-zinc-50 shadow-sm` 
                : "border-zinc-100 hover:border-zinc-300"
              }`}
            >
              <div className={`w-3 h-3 rounded-full ${t.color} mb-2`} />
              <span className="font-semibold text-sm">{t.label}</span>
            </button>
          ))}
        </div>

        {/* Calendrier de sélection (Simplifié pour l'exemple) */}
        <div className="bg-white border border-zinc-200 rounded-3xl p-6 shadow-sm">
           {/* ... Ici on réintègre la logique de matrice de mois précédente ... */}
           <p className="text-center text-zinc-400 italic">Calendar Interaction Logic (click to set range)</p>
           <div className="flex gap-4 mt-4">
              <input type="date" onChange={(e) => setStartDate(new Date(e.target.value))} className="border p-2 rounded" />
              <input type="date" onChange={(e) => setEndDate(new Date(e.target.value))} className="border p-2 rounded" />
           </div>
        </div>
      </div>

      {/* COLONNE DROITE : Résumé & Validation */}
      <div className="space-y-6">
        <div className="bg-zinc-900 text-white rounded-3xl p-8 sticky top-6">
          <h2 className="text-lg font-semibold mb-6">Request Summary</h2>
          
          <div className="space-y-4 mb-8">
            <div className="flex justify-between border-b border-zinc-700 pb-2">
              <span className="text-zinc-400">Type</span>
              <span className="font-medium">{selectedType.label}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-700 pb-2">
              <span className="text-zinc-400">Total Duration</span>
              <span className="font-bold text-xl">{calculateWorkingDays} days</span>
            </div>
          </div>

          {/* Justificatif Obligatoire */}
          {selectedType.attachment && (
            <div className="mb-6 p-4 bg-zinc-800 rounded-xl border border-dashed border-zinc-600">
              <p className="text-xs mb-2 text-red-400 font-medium italic">Medical certificate required *</p>
              <input 
                type="file" 
                onChange={(e) => setFile(e.target.files[0])}
                className="text-xs text-zinc-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-zinc-700 file:text-zinc-200"
              />
            </div>
          )}

          <div className="space-y-3">
            <textarea 
              placeholder="Object/Reason (Optional)..."
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full bg-zinc-800 rounded-xl p-3 text-sm border-0 focus:ring-2 focus:ring-blue-500"
              rows={3}
            />
            
            <button
              disabled={!canSubmit}
              onClick={handleRequestSubmit}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-700 disabled:text-zinc-500 rounded-2xl font-bold transition-all shadow-lg"
            >
              Submit Request
            </button>
            <p className="text-[10px] text-center text-zinc-500">
              This request will be sent to your manager for approval.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}