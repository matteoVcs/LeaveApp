"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";

import Toast from "@/component/Toast";

export default function ManagerInbox() {
  const supabase = createClient();
  const router = useRouter();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Charger les demandes des subordonnés
  useEffect(() => {
    async function fetchTeamRequests() {
      const { data: { user } } = await supabase.auth.getUser();

      // On récupère les demandes où le manager_id du profil correspond à l'ID du manager actuel
      // FILTER: Status in pending, approved
      const { data, error } = await supabase
        .from("leave_requests")
        .select(`
          *,
          profiles:profile_id (first_name, last_name, email),
          leave_types:leave_type_id (code, color)
        `)
        .in("status", ["pending", "approved"])
        .order("created_at", { ascending: false });

      if (!error) setRequests(data);
      setLoading(false);
    }
    fetchTeamRequests();
  }, []);

  const handleAction = async (requestId, newStatus) => {
    const { error } = await supabase
      .from("leave_requests")
      .update({ status: newStatus })
      .eq("id", requestId);

    if (!error) {
      // Mise à jour locale de l'UI
      setRequests(requests.map(r => r.id === requestId ? { ...r, status: newStatus } : r));
      setToast({ message: `Request ${newStatus} successfully!`, type: "success" });
    } else {
      setToast({ message: "Failed to update request.", type: "error" });
    }
  };

  const pendingRequests = requests.filter(r => r.status === 'pending');
  const approvedRequests = requests.filter(r => r.status === 'approved');

  if (loading) return <div className="p-8">Loading team requests...</div>;

  return (
    <div className="max-w-5xl mx-auto p-8 space-y-12">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* SECTION 1: PENDING REQUESTS */}
      <section>
        <h1 className="text-3xl font-bold mb-6 flex items-center gap-3">
          ⏳ Pending Requests
          <span className="bg-blue-100 text-blue-700 text-sm px-3 py-1 rounded-full">{pendingRequests.length}</span>
        </h1>

        {pendingRequests.length === 0 ? (
          <div className="bg-zinc-50 border border-dashed border-zinc-200 rounded-3xl p-8 text-center text-zinc-500">
            No pending requests. Good job!
          </div>
        ) : (
          <div className="grid gap-4">
            {pendingRequests.map((req) => (
              <div key={req.id} className="bg-white border border-zinc-200 p-6 rounded-3xl shadow-sm flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-12 rounded-full ${req.leave_types.color}`} />
                  <div>
                    <h3 className="font-bold text-zinc-900">
                      {req.profiles.first_name} {req.profiles.last_name}
                    </h3>
                    <p className="text-sm text-zinc-500">
                      {new Date(req.start_date).toLocaleDateString()} → {new Date(req.end_date).toLocaleDateString()}
                    </p>
                    <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {req.leave_types.code}
                    </span>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => handleAction(req.id, 'denied')}
                    className="px-5 py-2 rounded-xl text-sm font-semibold text-zinc-600 hover:bg-zinc-100 transition"
                  >
                    Deny
                  </button>
                  <button
                    onClick={() => handleAction(req.id, 'approved')}
                    className="px-5 py-2 rounded-xl text-sm font-semibold bg-zinc-900 text-white hover:bg-zinc-800 transition"
                  >
                    Approve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION 2: APPROVED REQUESTS */}
      <section className="opacity-75">
        <h2 className="text-2xl font-bold mb-6 flex items-center gap-3 text-zinc-700">
          ✅ Approved Requests
          <span className="bg-zinc-100 text-zinc-600 text-sm px-3 py-1 rounded-full">{approvedRequests.length}</span>
        </h2>

        {approvedRequests.length === 0 ? (
          <div className="text-zinc-400 italic">No approved requests yet.</div>
        ) : (
          <div className="grid gap-4">
            {approvedRequests.map((req) => (
              <div key={req.id} className="bg-zinc-50 border border-zinc-100 p-6 rounded-3xl flex items-center justify-between grayscale-[50%]">
                <div className="flex items-center gap-4">
                  <div className={`w-2 h-12 rounded-full ${req.leave_types.color}`} />
                  <div>
                    <h3 className="font-semibold text-zinc-700">
                      {req.profiles.first_name} {req.profiles.last_name}
                    </h3>
                    <p className="text-sm text-zinc-500">
                      {new Date(req.start_date).toLocaleDateString()} → {new Date(req.end_date).toLocaleDateString()}
                    </p>
                    <span className="text-xs font-medium text-zinc-400 uppercase tracking-wider">
                      {req.leave_types.code}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-green-600 font-medium text-sm bg-green-50 px-3 py-1 rounded-lg">
                  <span>✓ Approved</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

    </div>
  );
}