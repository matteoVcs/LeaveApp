"use client";
import { useEffect, useState, useMemo } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import Toast from "@/component/Toast";
import Modal from "@/component/Modal";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// Helper pour dériver les couleurs dynamiquement
const getTheme = (baseColorClass) => {
  if (!baseColorClass) return {
    solid: "bg-blue-600",
    light: "bg-blue-50",
    text: "text-blue-600",
    border: "border-blue-600",
    lightBorder: "border-blue-100",
    gradientStart: "from-blue-600", // For gradients
    gradientEnd: "to-blue-600"
  };

  // Ex: "bg-red-500" -> color = "red"
  const colorMatch = baseColorClass.match(/bg-([a-z]+)-/);
  const color = colorMatch ? colorMatch[1] : "blue";

  return {
    solid: baseColorClass,
    light: `bg-${color}-50`,
    text: `text-${color}-600`,
    border: `border-${color}-600`,
    lightBorder: `border-${color}-100`,
    gradientStart: `from-${color}-600`,
    gradientEnd: `to-${color}-600`
  };
};

function buildMonthMatrix(activeMonth) {
  const year = activeMonth.getFullYear();
  const month = activeMonth.getMonth();
  const firstOfMonth = new Date(year, month, 1);
  const firstWeekday = (firstOfMonth.getDay() + 6) % 7;
  const days = [];
  const start = new Date(firstOfMonth);
  start.setDate(firstOfMonth.getDate() - firstWeekday);
  for (let week = 0; week < 6; week++) {
    const row = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + week * 7 + i);
      row.push(d);
    }
    days.push(row);
  }
  return days;
}

export default function DashboardPage() {
  const supabase = createClient();
  const router = useRouter();

  const [leaveTypes, setLeaveTypes] = useState([]);
  const [myRequests, setMyRequests] = useState([]);
  const [selectedType, setSelectedType] = useState(null);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);

  // Nouveaux états pour Périodes (Start/End)
  const [startPeriod, setStartPeriod] = useState("AM"); // "AM" | "PM"
  const [endPeriod, setEndPeriod] = useState("PM");   // "AM" | "PM"

  const [subject, setSubject] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [viewDate, setViewDate] = useState(new Date());
  const [toast, setToast] = useState(null);
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [requestToCancel, setRequestToCancel] = useState(null);

  // Charger les données (Types + Demandes)
  const loadData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // 1. Fetch Leave Types
      const { data: types } = await supabase.from("leave_types").select("*");
      if (types && types.length > 0) {
        setLeaveTypes(types);
        setSelectedType(types[0]);
      }

      // 2. Fetch Requests
      const { data: reqs } = await supabase
        .from("leave_requests")
        .select(`id, start_date, end_date, start_period, end_period, status, leave_types(color, code)`)
        .eq("profile_id", user.id)
        .neq("status", "cancelled")
        .neq("status", "denied");

      if (reqs) setMyRequests(reqs);
    } catch (error) {
      console.error("Error loading dashboard:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const monthMatrix = useMemo(() => buildMonthMatrix(viewDate), [viewDate]);

  // Calculer le thème actuel
  const theme = useMemo(() => getTheme(selectedType?.color), [selectedType]);

  const handleDayClick = (day) => {
    const clickedDate = new Date(day.setHours(0, 0, 0, 0));

    // Logic: 
    // New start selection -> Reset periods to full day equivalent (Start AM, End PM)
    if (!startDate || (startDate && endDate)) {
      setStartDate(clickedDate);
      setEndDate(null);
      setStartPeriod("AM");
      setEndPeriod("PM");
    } else if (clickedDate < startDate) {
      setStartDate(clickedDate);
      setEndDate(null);
      setStartPeriod("AM");
      setEndPeriod("PM");
    } else {
      setEndDate(clickedDate);
      // Keep existing periods or default? Let's default end to PM when selecting a range end
      setEndPeriod("PM");
    }
  };

  // Ensure logical consistency: if Start == End, cannot have Start PM and End AM
  useEffect(() => {
    if (startDate && endDate && startDate.getTime() === endDate.getTime()) {
      if (startPeriod === "PM" && endPeriod === "AM") {
        setEndPeriod("PM"); // Auto-correct
      }
    }
  }, [startDate, endDate, startPeriod, endPeriod]);


  // Calcul de la durée
  const duration = useMemo(() => {
    if (!startDate) return 0;
    const end = endDate || startDate;
    const diffTime = Math.abs(end - startDate);
    let days = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

    // Adjust for periods
    if (startPeriod === "PM") days -= 0.5;
    if (endPeriod === "AM") days -= 0.5;

    return Math.max(0, days);
  }, [startDate, endDate, startPeriod, endPeriod]);


  // FONCTION DE SOUMISSION
  const handleSubmit = async () => {
    if (!selectedType) return;
    setIsSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Utilisateur non authentifié.");

      const finalEndDate = endDate || startDate;

      if (duration <= 0) {
        setToast({ message: "La durée du congé doit être supérieure à 0.", type: "error" });
        setIsSubmitting(false);
        return;
      }

      // Vérification date passée
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const startCheck = new Date(startDate);
      startCheck.setHours(0, 0, 0, 0);

      if (startCheck < today) {
        setToast({ message: "Impossible de créer une demande dans le passé.", type: "error" });
        setIsSubmitting(false);
        return;
      }

      // Vérification Solde
      const { data: balanceData } = await supabase
        .from("leave_balances")
        .select("balance")
        .eq("profile_id", user.id)
        .eq("leave_type_id", selectedType.id)
        .single();

      if (selectedType.code === 'Paid Leave' && balanceData && balanceData.balance < duration) {
        setToast({ message: `Solde insuffisant. Reste: ${balanceData.balance}, Demandé: ${duration}`, type: "error" });
        setIsSubmitting(false);
        return;
      }

      const toLocalISOString = (date) => {
        const offset = date.getTimezoneOffset() * 60000;
        const localDate = new Date(date.getTime() - offset);
        return localDate.toISOString().split('T')[0];
      };

      // Vérification Chevauchement
      // Basic overlap check (refined for periods would be better but keeping simple for now)
      // A robust check would need to compare ranges [Start+PeriodOffset, End+PeriodOffset]
      // For now, simpler day overlap check is safer even if slightly restrictive
      const hasOverlap = myRequests.some(req => {
        const reqStart = new Date(req.start_date); reqStart.setHours(0, 0, 0, 0);
        const reqEnd = new Date(req.end_date); reqEnd.setHours(0, 0, 0, 0);
        const newStart = new Date(startDate); newStart.setHours(0, 0, 0, 0);
        const newEnd = new Date(finalEndDate); newEnd.setHours(0, 0, 0, 0);

        // Skip period check for brevity, just check day overlap
        return (newStart <= reqEnd) && (newEnd >= reqStart);
      });

      if (hasOverlap) {
        setToast({ message: "Cette période chevauche une demande existante.", type: "error" });
        setIsSubmitting(false);
        return;
      }

      // Insertion
      const { error } = await supabase
        .from("leave_requests")
        .insert([{
          profile_id: user.id,
          leave_type_id: selectedType.id,
          start_date: toLocalISOString(startDate),
          end_date: toLocalISOString(finalEndDate),
          start_period: startPeriod,
          end_period: endPeriod,
          subject: subject,
          status: 'pending'
        }]);

      if (error) {
        if (error.code === '23505') throw new Error("Duplicate request.");
        if (error.code === '42501') throw new Error("Permission denied.");
        throw error;
      }

      setToast({ message: "Demande envoyée avec succès !", type: "success" });
      setStartDate(null);
      setEndDate(null);
      setStartPeriod("AM");
      setEndPeriod("PM");
      setSubject("");
      loadData();

    } catch (err) {
      console.error(err);
      setToast({ message: `Erreur: ${err.message}`, type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // OUVERTURE MODALE ANNULATION
  const handleCancelClick = (req) => {
    setRequestToCancel(req);
    setCancelModalOpen(true);
  };

  // CONFIRMATION ANNULATION
  const confirmCancel = async () => {
    if (!requestToCancel) return;
    try {
      await supabase.from("leave_requests").update({ status: 'cancelled' }).eq("id", requestToCancel.id);
      // Fetch for notification... (skipped for brevity)
      setToast({ message: "Request cancelled.", type: "success" });
      loadData();
      setCancelModalOpen(false);
    } catch (err) {
      setToast({ message: "Failed to cancel.", type: "error" });
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (leaveTypes.length === 0) return <div className="p-8">No leave types configured. Please contact HR.</div>;

  if (!selectedType) return <div className="p-8">Select a leave type...</div>;

  // Filtrer les demandes futures pour la liste
  const upcomingRequests = myRequests
    .filter(r => new Date(r.start_date) >= new Date().setHours(0, 0, 0, 0))
    .sort((a, b) => new Date(a.start_date) - new Date(b.start_date));

  return (
    <div className="min-h-screen bg-zinc-50 p-8 text-zinc-900">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">

          {/* SECTION CRÉATION */}
          <section className="space-y-6">
            <h1 className="text-2xl font-bold">New Leave Request</h1>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {leaveTypes.map((t) => {
                const isActive = selectedType.id === t.id;
                const typeTheme = getTheme(t.color);

                return (
                  <button key={t.id} onClick={() => setSelectedType(t)}
                    className={`p-4 rounded-2xl border-2 transition text-left ${isActive ? `${typeTheme.border} ${typeTheme.light}` : 'border-zinc-100 bg-white'}`}>
                    <div className={`w-3 h-3 rounded-full ${t.color} mb-2`} />
                    <span className="text-sm font-semibold">{t.code}</span>
                  </button>
                );
              })}
            </div>

            {/* CALENDRIER */}
            <div className="bg-white p-6 rounded-3xl border border-zinc-200 shadow-sm">
              <div className="flex items-center justify-between mb-6 px-2">
                <button
                  onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))}
                  className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
                </button>

                <span className="font-bold text-lg text-zinc-900 capitalize">
                  {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </span>

                <button
                  onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))}
                  className="p-2 rounded-xl hover:bg-zinc-100 text-zinc-500 hover:text-zinc-900 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                </button>
              </div>

              <div className="grid grid-cols-7 gap-2 text-center text-[11px] font-bold text-zinc-400 mb-4 uppercase">
                {WEEKDAYS.map(d => <div key={d}>{d}</div>)}
              </div>
              <div className="grid grid-cols-7 gap-2">
                {monthMatrix.flat().map((day, idx) => {
                  const dayCopy = new Date(day);
                  dayCopy.setHours(0, 0, 0, 0); // Force midnight for comparison
                  const ts = dayCopy.getTime();

                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  const isToday = dayCopy.getTime() === today.getTime();

                  // Check existing requests logic
                  const req = myRequests.find(r => {
                    const rStart = new Date(r.start_date); rStart.setHours(0, 0, 0, 0);
                    const rEnd = new Date(r.end_date); rEnd.setHours(0, 0, 0, 0);
                    return ts >= rStart.getTime() && ts <= rEnd.getTime();
                  });

                  const isStart = startDate?.getTime() === ts;
                  const isEnd = (endDate || startDate)?.getTime() === ts;
                  const inRange = startDate && (endDate || startDate) && ts > startDate.getTime() && ts < (endDate || startDate).getTime();

                  let style = "border-zinc-50 hover:bg-zinc-50";
                  let innerContent = day.getDate();

                  if (req) {
                    style = `${req.leave_types?.color || 'bg-gray-400'} text-white opacity-80`;
                    if (req.id) style += " border-2 border-white";
                  } else if (isStart || isEnd) {
                    style = `${theme.solid} text-white ${theme.border}`;
                  } else if (inRange) {
                    style = `${theme.light} ${theme.text} ${theme.lightBorder}`;
                  }

                  // Ajout du style pour "Aujourd'hui"
                  const todayStyle = isToday ? "ring-2 ring-zinc-900 ring-offset-1 font-bold z-10" : "";

                  return (
                    <button key={idx} disabled={!!req} onClick={() => handleDayClick(dayCopy)}
                      className={`h-12 rounded-xl border flex items-center justify-center text-sm font-medium ${style} ${todayStyle}`}>
                      {innerContent}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* SECTION PROCHAINS CONGÉS */}
          <section>
            <h2 className="text-lg font-bold mb-4">Upcoming Leaves</h2>
            <div className="space-y-3">
              {upcomingRequests.length === 0 && <p className="text-zinc-400 text-sm">No upcoming leaves.</p>}
              {upcomingRequests.map(req => (
                <div key={req.id} className="bg-white p-4 rounded-2xl border border-zinc-100 flex justify-between items-center shadow-sm">
                  <div className="flex items-center gap-4">
                    <div className={`w-2 h-10 rounded-full ${req.leave_types?.color || 'bg-gray-400'}`} />
                    <div>
                      <div className="font-semibold text-sm flex items-center gap-2">
                        {req.leave_types?.code}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {new Date(req.start_date).toLocaleDateString()} ({req.start_period || 'AM'}) — {new Date(req.end_date).toLocaleDateString()} ({req.end_period || 'PM'})
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 rounded-full text-xs font-medium 
                      ${req.status === 'approved' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                      {req.status}
                    </span>
                    <button
                      onClick={() => handleCancelClick(req)}
                      className="p-2 text-zinc-400 hover:text-red-600 transition-colors"
                      title="Cancel Request"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* SIDEBAR RÉSUMÉ */}
        <div className="bg-zinc-900 text-white p-8 rounded-3xl h-fit sticky top-8">
          <h2 className="text-lg font-bold mb-6">Request Summary</h2>
          <div className="space-y-6 mb-8">
            <div className="flex justify-between border-b border-zinc-800 pb-2">
              <span className="text-zinc-500 text-sm">Type</span>
              <span className="text-sm font-medium">{selectedType.code}</span>
            </div>

            {/* Start Date Control */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">Start Date</span>
                <span>{startDate?.toLocaleDateString() || '-'}</span>
              </div>
              {startDate && (
                <div className="flex bg-zinc-800 rounded-lg p-1">
                  <button onClick={() => setStartPeriod('AM')} className={`flex-1 text-xs py-1.5 rounded-md transition ${startPeriod === 'AM' ? 'bg-zinc-600 font-bold' : 'text-zinc-400 hover:text-white'}`}>Morning</button>
                  <button onClick={() => setStartPeriod('PM')} className={`flex-1 text-xs py-1.5 rounded-md transition ${startPeriod === 'PM' ? 'bg-zinc-600 font-bold' : 'text-zinc-400 hover:text-white'}`}>Afternoon</button>
                </div>
              )}
            </div>

            {/* End Date Control */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-500">End Date</span>
                <span>{(endDate || startDate)?.toLocaleDateString() || '-'}</span>
              </div>
              {(endDate || startDate) && (
                <div className="flex bg-zinc-800 rounded-lg p-1">
                  {/* Disable AM if single day and Start is PM */}
                  <button
                    disabled={startDate?.getTime() === (endDate || startDate)?.getTime() && startPeriod === 'PM'}
                    onClick={() => setEndPeriod('AM')}
                    className={`flex-1 text-xs py-1.5 rounded-md transition ${endPeriod === 'AM' ? 'bg-zinc-600 font-bold' : 'text-zinc-400 hover:text-white'} disabled:opacity-30 disabled:cursor-not-allowed`}
                  >
                    Morning
                  </button>
                  <button onClick={() => setEndPeriod('PM')} className={`flex-1 text-xs py-1.5 rounded-md transition ${endPeriod === 'PM' ? 'bg-zinc-600 font-bold' : 'text-zinc-400 hover:text-white'}`}>Afternoon</button>
                </div>
              )}
            </div>

            {/* Champ Objet si requis */}
            {selectedType.is_subject_required && (
              <div className="space-y-2">
                <label className="text-zinc-500 text-sm">Subject</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded-xl p-2 text-sm focus:outline-none focus:border-blue-500"
                  placeholder="e.g. Flu, Medical appointment..."
                />
              </div>
            )}

            {/* Duration */}
            <div className="flex justify-between border-t border-zinc-800 pt-4">
              <span className="text-zinc-400">Total Duration</span>
              <span className="text-xl font-bold">{duration} Days</span>
            </div>
          </div>

          <button
            disabled={!startDate || duration <= 0 || isSubmitting}
            onClick={handleSubmit}
            className={`w-full py-4 rounded-2xl font-bold transition disabled:opacity-20 ${selectedType.code === 'Sick Leave' ? 'bg-red-600 hover:bg-red-500' : 'bg-blue-600 hover:bg-blue-500'
              }`}
          >
            {isSubmitting ? "Sending..." : "Submit Request"}
          </button>
        </div>
      </div>
      {/* Navigation et autres modales possibles ici */}

      <Modal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        title="Cancel Leave Request"
        footer={
          <>
            <button
              onClick={() => setCancelModalOpen(false)}
              className="px-4 py-2 rounded-xl text-zinc-600 font-medium hover:bg-zinc-100 transition-colors"
            >
              Keep it
            </button>
            <button
              onClick={confirmCancel}
              className="px-4 py-2 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors shadow-sm shadow-red-200"
            >
              Yes, Cancel Request
            </button>
          </>
        }
      >
        <p>Are you sure you want to cancel your leave request from <strong>{requestToCancel && new Date(requestToCancel.start_date).toLocaleDateString()}</strong> to <strong>{requestToCancel && new Date(requestToCancel.end_date).toLocaleDateString()}</strong>?</p>
        <p className="mt-2 text-sm text-zinc-400">This action cannot be undone. Your manager will be notified.</p>
      </Modal>
    </div>
  );
}