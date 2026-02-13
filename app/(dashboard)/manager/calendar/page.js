"use client";

import { useEffect, useState } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";

export default function TeamCalendar() {
  const supabase = createClientComponentClient();
  const [teamLeaves, setTeamLeaves] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());

  useEffect(() => {
    async function fetchTeamData() {
      // 1. Récupérer les membres de l'équipe
      const { data: members } = await supabase
        .from('profiles')
        .select('id, first_name, last_name');
      
      // 2. Récupérer toutes les demandes approuvées du mois
      const { data: leaves } = await supabase
        .from('leave_requests')
        .select('*, leave_types(color)')
        .eq('status', 'approved');

      setTeamMembers(members || []);
      setTeamLeaves(leaves || []);
    }
    fetchTeamData();
  }, [currentMonth]);

  // Générer les jours du mois actuel
  const daysInMonth = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate();
  const daysArray = Array.from({ length: daysInMonth }, (_, i) => i + 1);

  return (
    <div className="p-8 h-full bg-white rounded-3xl shadow-sm border border-zinc-200">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-bold">Team Attendance</h1>
        <div className="flex gap-2">
           <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() - 1)))} className="p-2 border rounded-lg">←</button>
           <span className="font-medium px-4 py-2 bg-zinc-100 rounded-lg">
             {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
           </span>
           <button onClick={() => setCurrentMonth(new Date(currentMonth.setMonth(currentMonth.getMonth() + 1)))} className="p-2 border rounded-lg">→</button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className="text-left p-4 border-b border-zinc-100 sticky left-0 bg-white z-10 w-48">Employee</th>
              {daysArray.map(day => (
                <th key={day} className="p-2 border-b border-zinc-100 text-xs text-zinc-400 font-normal">
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {teamMembers.map(member => (
              <tr key={member.id} className="hover:bg-zinc-50/50 transition">
                <td className="p-4 border-b border-zinc-100 font-medium text-sm sticky left-0 bg-white z-10">
                  {member.first_name} {member.last_name}
                </td>
                {daysArray.map(day => {
                  // Vérifier si l'employé est en congé ce jour-là
                  const isOnLeave = teamLeaves.find(l => {
                    const d = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
                    return l.profile_id === member.id && d >= new Date(l.start_date) && d <= new Date(l.end_date);
                  });

                  return (
                    <td key={day} className="p-1 border-b border-zinc-50 h-10">
                      {isOnLeave && (
                        <div className={`h-full w-full rounded-md ${isOnLeave.leave_types.color} opacity-80`} title={isOnLeave.subject} />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}