"use client";
import { useState, useEffect } from "react";
export default function AdminLoginPage() {

const [darkMode, setDarkMode] = useState(false);
const [email, setEmail] = useState("admin@hinthar.edu.mm");
const [password, setPassword] = useState("");
const [error, setError] = useState("");
const [loading, setLoading] = useState(false);
async function handleSubmit(e: React.FormEvent) { e.preventDefault();
  setError("");
setLoading(true);
try {

const res = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }), });
const data = await res.json().catch(() => ({}));
if (!res.ok) { setError(Array.isArray(data.error) ? data.error.join(", ") : data.error || "Login failed");
setLoading(false);
return } window.location.href = "/" }
catch (err) { setError(err instanceof Error ? err.message : "Network error signing in");
setLoading(false) } }
return ( <div className="min-h-screen bg-zinc-50 flex items-center justify-center p-4"> <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white border border-zinc-200 rounded-xl p-6 space-y-4 shadow-sm" > <div> <p className={`text-xs font-mono uppercase tracking-wider text-zinc-500 ${darkMode ? "text-white" : ""}`}>Hinthar System</p> <h1 className={`text-xl font-bold mt-1 ${darkMode ? "text-white" : ""}`}>Student Service Admin</h1> <p className={`text-xs text-zinc-500 mt-1 ${darkMode ? "text-white" : ""}`}> Sign in once to access both Admin Dashboard and Gate Check-In. </p> </div> {error && ( <div className="p-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm"> {error} </div> )} <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Email</label> <input type="email" required placeholder="admin@hinthar.edu.mm" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <div> <label className="block text-xs font-mono uppercase text-zinc-500 mb-1">Password</label> <input type="password" required placeholder="********" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full border border-zinc-300 rounded-md px-3 py-2 text-sm" /> </div> <button type="submit" disabled={loading} className="w-full py-2.5 rounded-md bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50" > {loading ? "Signing in..." : "Sign In"} </button> </form> </div> )
} 