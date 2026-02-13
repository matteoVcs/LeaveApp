"use client";

import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { Parser } from "json2csv";

export default function ExportButton() {
  const [exporting, setExporting] = useState(false);
  const supabase = createClient();

  const downloadCSV = async () => {
    setExporting(true);
    try {
      // 1. Récupérer les demandes approuvées avec les détails du profil et du type
      const { data, error } = await supabase
        .from("leave_requests")
        .select(`
          start_date,
          end_date,
          status,
          profiles (first_name, last_name, email),
          leave_types (code)
        `)
        .eq("status", "approved");

      if (error) throw error;

      // 2. Formater les données pour le CSV
      const flattenedData = data.map((row) => ({
        Employee: `${row.profiles.first_name} ${row.profiles.last_name}`,
        Email: row.profiles.email,
        Type: row.leave_types.code,
        Start: row.start_date,
        End: row.end_date,
        Status: row.status,
      }));

      // 3. Convertir en CSV
      const parser = new Parser();
      const csv = parser.parse(flattenedData);

      // 4. Créer le lien de téléchargement
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `leave_report_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

    } catch (err) {
      console.error("Export error:", err);
      alert("Failed to export data");
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      onClick={downloadCSV}
      disabled={exporting}
      className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl text-sm font-semibold hover:bg-emerald-700 disabled:opacity-50 transition"
    >
      {exporting ? "Generating..." : "Export to CSV"}
    </button>
  );
}