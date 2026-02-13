"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/utils/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();
  const supabase = createClient();

  const handleLogin = async (e) => {
    e.preventDefault();
    
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
      return;
    }

    // Récupérer le rôle du profil
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    // Redirection intelligente selon les specs
    if (profile?.role === "hr" || profile?.role === "admin") {
      router.push("/admin");
    } else if (profile?.role === "manager") {
      router.push("/manager");
    } else {
      router.push("/dashboard");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-4">
      <div className="w-full max-w-sm space-y-8 rounded-3xl bg-white p-8 shadow-xl">
        <div>
          <h2 className="text-center text-3xl font-extrabold text-zinc-900">Sign In</h2>
          <p className="mt-2 text-center text-sm text-zinc-500">Welcome back to HR Portal</p>
        </div>
        <form className="mt-8 space-y-6" onSubmit={handleLogin}>
          <div className="space-y-4">
            <input
              type="email"
              placeholder="Email address"
              className="w-full rounded-xl border border-zinc-200 p-3 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <input
              type="password"
              placeholder="Password"
              className="w-full rounded-xl border border-zinc-200 p-3 text-sm text-black focus:ring-2 focus:ring-blue-500 outline-none"
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition"
          >
            Connect
          </button>
        </form>
      </div>
    </div>
  );
}