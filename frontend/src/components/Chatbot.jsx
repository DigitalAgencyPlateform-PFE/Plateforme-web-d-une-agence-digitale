import { useEffect, useState, useRef, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { MessageCircle, X, Send, Sparkles, RotateCcw, ChevronDown } from "lucide-react";
import api from "../utils/api.js";

/* ── Session persistante par onglet ── */
function createSessionId() {
  const sid = crypto.randomUUID();
  sessionStorage.setItem("nova_chat_session", sid);
  return sid;
}

function getOrCreateSessionId() {
  return sessionStorage.getItem("nova_chat_session") || createSessionId();
}

function formatTime(date = new Date()) {
  return new Date(date).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function MessageText({ content }) {
  return (
    <span>
      {content.split("\n").map((line, i, arr) => (
        <span key={i}>
          {line}
          {i < arr.length - 1 && <br />}
        </span>
      ))}
    </span>
  );
}

export default function Chatbot() {
  const { t, i18n } = useTranslation();
  const lang = i18n.language === "en" ? "en" : "fr";

  const [sessionId, setSessionId]         = useState(getOrCreateSessionId);
  const [open, setOpen]                   = useState(false);
  const [messages, setMessages]           = useState([]);
  const [input, setInput]                 = useState("");
  const [loading, setLoading]             = useState(false);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const endRef   = useRef(null);
  const bodyRef  = useRef(null);
  const inputRef = useRef(null);

  const welcomeMsg = useCallback(
    () => ({ role: "assistant", content: t("chatbot.welcome"), time: formatTime() }),
    [t]
  );

  /* ── Charger l'historique à la première ouverture ── */
  useEffect(() => {
    if (!open || historyLoaded) return;
    api.get(`/chat/history?session_id=${sessionId}`)
      .then(({ data }) => {
        if (data.messages?.length > 0) {
          setMessages(data.messages.map((m) => ({
            ...m,
            time: formatTime(m.created_at),
          })));
        } else {
          setMessages([welcomeMsg()]);
        }
      })
      .catch(() => setMessages([welcomeMsg()]))
      .finally(() => setHistoryLoaded(true));
  }, [open, historyLoaded, sessionId, welcomeMsg]);

  /* ── Focus input à l'ouverture ── */
  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 100);
  }, [open]);

  /* ── Scroll bas ── */
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const handleScroll = () => {
    const el = bodyRef.current;
    if (!el) return;
    setShowScrollBtn(el.scrollHeight - el.scrollTop - el.clientHeight > 100);
  };

  /* ── Envoi message ── */
  const send = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const text = input.trim();
    setMessages((m) => [...m, { role: "user", content: text, time: formatTime() }]);
    setInput("");
    setLoading(true);

    try {
      const { data } = await api.post("/chat", {
        session_id: sessionId,
        message: text,
        language: lang,
      });
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.answer, time: formatTime() },
      ]);
    } catch (err) {
      const is429 = err?.response?.status === 429;
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          content: is429
            ? (lang === "fr" ? "Trop de messages. Merci de patienter." : "Too many messages. Please wait.")
            : (lang === "fr" ? "Désolé, une erreur est survenue." : "Sorry, an error occurred."),
          time: formatTime(),
          error: true,
        },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(e); }
  };

  /* ── Réinitialiser la conversation ── */
  const reset = async () => {
    await api.delete(`/chat/history?session_id=${sessionId}`).catch(() => {});
    const newSid = createSessionId();
    setSessionId(newSid);
    setMessages([welcomeMsg()]);
    setHistoryLoaded(true);
    setInput("");
  };

  /* ── Suggestions rapides ── */
  const SUGGESTIONS = {
    fr: ["Vos services ?", "Tarifs ?", "Délais ?", "Nous contacter"],
    en: ["Your services?", "Pricing?", "Timelines?", "Contact us"],
  };

  return (
    <>
      {/* ── Bouton flottant ── */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Fermer le chat" : "Ouvrir le chat"}
        className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-accent text-cream shadow-xl hover:scale-110 transition-transform flex items-center justify-center z-40"
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {/* ── Fenêtre de chat ── */}
      {open && (
        <div
          className="fixed bottom-24 right-6 w-[370px] max-w-[92vw] h-[520px] bg-cream rounded-3xl shadow-2xl flex flex-col z-40 overflow-hidden border border-ink/10"
          role="dialog"
          aria-label="Nova Digital Chat"
        >
          {/* Header */}
          <div className="bg-ink text-cream p-4 flex items-center gap-3 flex-shrink-0">
            <div className="w-10 h-10 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
              <Sparkles size={18} />
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-display text-lg leading-none">{t("chatbot.title")}</p>
              <p className="text-xs text-cream/60 mt-0.5 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-green-400 inline-block" />
                Online
              </p>
            </div>
            {/* Bouton nouvelle conversation */}
            <button
              onClick={reset}
              title={lang === "fr" ? "Nouvelle conversation" : "New conversation"}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-cream/60 hover:text-cream transition flex-shrink-0"
            >
              <RotateCcw size={14} />
            </button>
          </div>

          {/* Suggestions rapides (visible seulement au début) */}
          {messages.length <= 1 && (
            <div className="px-3 pt-3 pb-1 flex gap-2 flex-wrap flex-shrink-0">
              {SUGGESTIONS[lang].map((s) => (
                <button
                  key={s}
                  onClick={() => { setInput(s); setTimeout(() => inputRef.current?.focus(), 50); }}
                  className="px-3 py-1 rounded-full bg-peach text-ink text-xs hover:bg-accent hover:text-cream transition border border-ink/10"
                >
                  {s}
                </button>
              ))}
            </div>
          )}

          {/* Messages */}
          <div
            ref={bodyRef}
            onScroll={handleScroll}
            className="flex-1 overflow-y-auto p-4 space-y-3 relative"
          >
            {messages.map((m, i) => (
              <div key={i} className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"}`}>
                <div
                  className={`max-w-[82%] px-4 py-2.5 rounded-2xl text-sm leading-relaxed ${
                    m.role === "user"
                      ? "bg-accent text-cream rounded-br-sm"
                      : m.error
                      ? "bg-red-50 text-red-700 border border-red-200 rounded-bl-sm"
                      : "bg-peach text-ink rounded-bl-sm"
                  }`}
                >
                  <MessageText content={m.content} />
                </div>
                {m.time && (
                  <span className="text-[10px] text-ink/30 mt-0.5 px-1">{m.time}</span>
                )}
              </div>
            ))}

            {/* Typing indicator */}
            {loading && (
              <div className="flex items-start">
                <div className="bg-peach px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1 items-center">
                  {[0, 150, 300].map((delay) => (
                    <span
                      key={delay}
                      className="w-1.5 h-1.5 rounded-full bg-ink/40 animate-bounce"
                      style={{ animationDelay: `${delay}ms` }}
                    />
                  ))}
                </div>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Bouton scroll bas */}
          {showScrollBtn && (
            <button
              onClick={() => endRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="absolute bottom-20 right-4 w-8 h-8 rounded-full bg-ink text-cream flex items-center justify-center shadow-lg hover:scale-110 transition-transform z-10"
            >
              <ChevronDown size={16} />
            </button>
          )}

          {/* Input */}
          <form
            onSubmit={send}
            className="p-3 border-t border-ink/10 flex gap-2 flex-shrink-0 bg-cream"
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={t("chatbot.placeholder")}
              disabled={loading}
              maxLength={1000}
              autoComplete="off"
              className="flex-1 px-4 py-2 rounded-full bg-peach text-ink text-sm focus:outline-none focus:ring-2 focus:ring-accent/40 disabled:opacity-50 transition"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="w-10 h-10 rounded-full bg-accent text-cream flex items-center justify-center disabled:opacity-40 hover:scale-105 transition-transform flex-shrink-0"
              aria-label="Envoyer"
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}