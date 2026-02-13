"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/utils/supabase/client";
import ExportButton from "@/component/ExportButton";
import Modal from "@/component/Modal";
import Toast from "@/component/Toast";


export default function HRAdminConsole() {
  const supabase = createClient();
  const [contracts, setContracts] = useState([]);
  const [leaveTypes, setLeaveTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newContractName, setNewContractName] = useState("");
  const [orgId, setOrgId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    async function loadAdminData() {
      // 1. Charger les types de contrats
      const { data: cData } = await supabase.from('contract_types').select('*');
      // 2. Charger les types de congés
      const { data: lData } = await supabase.from('leave_types').select('*');

      setContracts(cData || []);
      setLeaveTypes(lData || []);
      setLoading(false);
    }
    loadAdminData();
  }, []);

  const handleAddContract = async () => {
    if (!newContractName.trim()) return;
    if (!orgId) {
      setToast({ message: "Organization ID missing.", type: "error" });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('contract_types')
        .insert([{ name: newContractName, org_id: orgId }])
        .select()
        .single();

      if (error) throw error;

      setContracts([...contracts, data]);
      setNewContractName("");
      setIsModalOpen(false);
      setToast({ message: "Contract Type added successfully!", type: "success" });
    } catch (err) {
      console.error(err);
      setToast({ message: "Failed to add contract type.", type: "error" });
    }
  };

  const updateIncrement = async (id, newIncrement) => {
    // TODO: Implement update via leave_accrual_rules table
    alert("Update mechanism needs to be refactored to use leave_accrual_rules table.");
  };

  if (loading) return <div className="p-10">Accessing HR Records...</div>;

  return (
    <div className="max-w-6xl mx-auto p-8 space-y-10">
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">HR Console</h1>
          <p className="text-zinc-500">Manage contracts, leave types and monthly increments.</p>
        </div>
        {/* Ajout du bouton d'export ici */}
        <ExportButton />
      </header>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Section Types de Contrat */}
        <section className="bg-white rounded-3xl border border-zinc-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Contract Types</h2>
          <div className="space-y-3">
            {contracts.map(c => (
              <div key={c.id} className="p-4 bg-zinc-50 rounded-2xl flex justify-between items-center">
                <span className="font-medium text-zinc-700">{c.name}</span>
                <button className="text-xs text-blue-600 font-semibold hover:underline">Edit Users</button>
              </div>
            ))}
            <button
              onClick={() => setIsModalOpen(true)}
              className="w-full py-3 border-2 border-dashed border-zinc-200 rounded-2xl text-zinc-400 text-sm hover:bg-zinc-50 transition"
            >
              + Add Contract Type
            </button>
          </div>
        </section>

        {/* Section Configuration des Congés */}
        <section className="bg-white rounded-3xl border border-zinc-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold mb-4">Leave Types</h2>
          <div className="space-y-4">
            {leaveTypes.map(lt => (
              <div key={lt.id} className="flex items-center justify-between p-4 border border-zinc-100 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${lt.color}`} />
                  <span className="text-sm font-medium">{lt.code}</span>
                </div>
                <div className="flex items-center gap-2">
                  {/* Placeholder for increment */}
                  <span className="text-xs text-zinc-400">Configure in Rules</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Add Contract Type"
        footer={
          <button
            onClick={handleAddContract}
            className="px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition font-medium"
          >
            Save Contract Type
          </button>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Contract Name</label>
            <input
              type="text"
              value={newContractName}
              onChange={(e) => setNewContractName(e.target.value)}
              className="w-full p-2 border border-zinc-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Freelance, Part Time..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-700 mb-1">Organization ID (Auto-detected)</label>
            <input
              type="text"
              value={orgId || "Loading..."}
              disabled
              className="w-full p-2 border border-zinc-200 bg-zinc-50 text-zinc-500 rounded-xl"
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}