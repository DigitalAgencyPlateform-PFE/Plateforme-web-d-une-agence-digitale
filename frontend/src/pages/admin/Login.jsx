import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../../utils/api.js";

export default function Login() {
  const nav = useNavigate();
  const [email, setEmail] = useState("admin@novadigital.tn");
  const [password, setPassword] = useState("Admin@123");

  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/auth/login", { email, password });
      localStorage.setItem("nova_token", data.token);
      localStorage.setItem("nova_user", JSON.stringify(data.user));
      nav("/admin");
    } catch { toast.error("Identifiants invalides"); }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center p-6">
      <form onSubmit={submit} className="bg-peach rounded-3xl p-10 w-full max-w-md">
        <h1 className="display-xxl text-4xl mb-2">Nova<span className="text-accent">.</span>Admin</h1>
        <p className="text-ink/60 mb-8">Connexion à l'espace admin</p>
        <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="w-full px-5 py-3 rounded-full bg-cream mb-3" />
        <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Mot de passe" className="w-full px-5 py-3 rounded-full bg-cream mb-6" />
        <button className="btn-primary w-full justify-center">Se connecter</button>
      </form>
    </div>
  );
}
