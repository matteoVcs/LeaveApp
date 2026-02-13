"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getProfile() {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const { data } = await supabase
          .from("profiles")
          .select("first_name, last_name, role")
          .eq("id", user.id)
          .single();
        setProfile(data);
      }
      setLoading(false);
    }
    getProfile();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // Définition des accès selon tes specs
  const menuItems = [
    { name: "My Calendar", path: "/dashboard", roles: ["employee", "manager", "hr", "admin"] },
    { name: "Team Requests", path: "/manager", roles: ["manager", "hr", "admin"] },
    { name: "HR Console", path: "/admin", roles: ["hr", "admin"] },
  ];

  if (loading) return <div className="w-64 border-r border-zinc-200 bg-white h-screen" />;

  return (
    <div className="flex h-screen w-64 flex-col border-r border-zinc-200 bg-white p-4">
      {/* Affichage Nom/Prénom en haut */}
      <div className="mb-8 px-4 py-4 border-b border-zinc-50">
        <h1 className="text-xl font-bold text-blue-600 mb-1">HR Portal</h1>
        {profile && (profile.first_name || profile.last_name) && (
          <p className="text-sm font-medium text-zinc-600 truncate">
            {profile.first_name} {profile.last_name}
          </p>
        )}
      </div>

      <nav className="flex-1 space-y-1">
        {menuItems.map((item) => {
          // On n'affiche le lien que si le rôle de l'utilisateur est dans la liste autorisée
          if (!item.roles.includes(profile?.role)) return null;

          const isActive = pathname === item.path;
          return (
            <Link
              key={item.path}
              href={item.path}
              className={`block rounded-xl px-4 py-3 text-sm font-medium transition ${
                isActive ? "bg-blue-50 text-blue-600" : "text-zinc-500 hover:bg-zinc-50"
              }`}
            >
              {item.name}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-zinc-100 pt-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50 transition"
        >
          Sign Out
        </button>
      </div>
    </div>
  );
}