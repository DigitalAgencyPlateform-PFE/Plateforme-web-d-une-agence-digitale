import { Router, Request, Response } from "express";
import { prisma } from "../utils/prisma";
import OpenAI from "openai";

const router = Router();

type Lang = "fr" | "en";

interface ChatBody {
  session_id: string;
  message: string;
  language?: string;
}

/* ══════════════════════════════════════════════════════════════════
   CLIENT GROQ (compatible OpenAI SDK)
══════════════════════════════════════════════════════════════════ */

const groq = process.env.GROQ_API_KEY
  ? new OpenAI({
      apiKey: process.env.GROQ_API_KEY,
      baseURL: "https://api.groq.com/openai/v1",
    })
  : null;

/* ══════════════════════════════════════════════════════════════════
   RATE LIMIT (20 msg / minute par session)
══════════════════════════════════════════════════════════════════ */

const rateLimitMap = new Map<string, { count: number; reset: number }>();

function isRateLimited(session_id: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(session_id);
  if (!entry || now > entry.reset) {
    rateLimitMap.set(session_id, { count: 1, reset: now + 60_000 });
    return false;
  }
  if (entry.count >= 20) return true;
  entry.count++;
  return false;
}

setInterval(() => {
  const now = Date.now();
  for (const [key, val] of rateLimitMap.entries()) {
    if (now > val.reset) rateLimitMap.delete(key);
  }
}, 5 * 60_000);

/* ══════════════════════════════════════════════════════════════════
   FALLBACK FAQ (utilisé uniquement si Groq est indisponible)
══════════════════════════════════════════════════════════════════ */

const FALLBACKS: Array<{ pattern: RegExp; fr: string; en: string }> = [
  {
    pattern: /prix|tarif|co[uû]t|budget|combien|price|cost|how much/i,
    fr: "Pour connaître nos tarifs, veuillez demander un devis gratuit via notre page Devis ou contacter notre équipe à contact@novadigital.tn.",
    en: "To get our pricing, please request a free quote via our Quote page or contact our team at contact@novadigital.tn.",
  },
  {
    pattern: /devis|quote|estimation|offre/i,
    fr: "Vous pouvez demander un devis gratuit et sans engagement via la page Devis. Notre équipe vous répond sous 24 à 48h.",
    en: "You can request a free, no-obligation quote via the Quote page. Our team will get back to you within 24 to 48 hours.",
  },
  {
    pattern: /d[eé]lai|dur[eé]e|temps|semaine|mois|how long|timeline|deadline/i,
    fr: "Les délais varient selon la complexité du projet. En général : 2 à 4 semaines pour un site vitrine, 4 à 8 semaines pour un projet complexe.",
    en: "Timelines vary depending on project complexity. Generally: 2 to 4 weeks for a showcase site, 4 to 8 weeks for complex projects.",
  },
  {
    pattern: /contact|joindre|reach|appel|call|email|t[eé]l[eé]phone/i,
    fr: "Vous pouvez nous joindre via la page Contact, par email à contact@novadigital.tn, ou prendre rendez-vous en ligne.",
    en: "You can reach us via the Contact page, by email at contact@novadigital.tn, or book an online appointment.",
  },
  {
    pattern: /rdv|rendez.?vous|appointment|r[eé]server|book/i,
    fr: "Vous pouvez prendre rendez-vous en ligne via notre page dédiée. Nous confirmons sous 24h.",
    en: "You can book an appointment online via our dedicated page. We confirm within 24 hours.",
  },
  {
    pattern: /recrutement|emploi|job|carri[eè]re|poste|offre.*emploi|hiring|career|position/i,
    fr: "Consultez nos offres d'emploi disponibles sur la page Recrutement de notre site.",
    en: "Check our available job openings on the Recruitment page of our website.",
  },
  {
    pattern: /service|prestation|offr|propos|offer|what do you/i,
    fr: "Pour découvrir nos services disponibles, consultez notre page Services ou posez-moi une question précise.",
    en: "To discover our available services, check our Services page or ask me a specific question.",
  },
  {
    pattern: /portfolio|r[eé]alisation|projet|work|project|example/i,
    fr: "Découvrez nos réalisations sur la page Portfolio.",
    en: "Explore our work on the Portfolio page.",
  },
  {
    pattern: /blog|article|actualit[eé]|news/i,
    fr: "Consultez notre section Blog pour nos derniers articles.",
    en: "Check out our Blog section for our latest articles.",
  },
  {
    pattern: /processus|[eé]tape|comment.*(fonctionn|march|travaill)|process|how.*work/i,
    fr: "Notre processus : 1) Devis gratuit, 2) Analyse des besoins, 3) Démarrage du projet, 4) Livraison et tests, 5) Suivi après livraison.",
    en: "Our process: 1) Free quote, 2) Needs analysis, 3) Project kickoff, 4) Delivery and testing, 5) Post-delivery support.",
  },
];

function getFallback(message: string, lang: Lang): string {
  for (const f of FALLBACKS) {
    if (f.pattern.test(message)) return f[lang];
  }
  return lang === "fr"
    ? "Je n'ai pas cette information. Contactez notre équipe via la page Contact ou par email à contact@novadigital.tn."
    : "I don't have that information. Contact our team via the Contact page or by email at contact@novadigital.tn.";
}

/* ══════════════════════════════════════════════════════════════════
   CONTEXTE DYNAMIQUE (données depuis la base de données)
══════════════════════════════════════════════════════════════════ */

async function buildContext(lang: Lang): Promise<string> {
  try {
    const [
      services,
      portfolio,
      faqs,
      blogPosts,
      teamMembers,
      testimonials,
      jobOffers,
    ] = await Promise.all([
      prisma.service.findMany({
        where: { active: true },
        select: {
          title_fr: true,
          title_en: true,
          excerpt_fr: true,
          excerpt_en: true,
          base_price: true,
        },
        orderBy: { id: "asc" },
      }),
      prisma.portfolio.findMany({
        select: { title: true, category: true, year: true },
        orderBy: { created_at: "desc" },
        take: 8,
      }),
      prisma.faq.findMany({
        where: { active: true },
        select: {
          question_fr: true,
          question_en: true,
          answer_fr: true,
          answer_en: true,
        },
        orderBy: { position: "asc" },
        take: 15,
      }),
      prisma.blogPost.findMany({
        where: { published: true },
        select: {
          title_fr: true,
          title_en: true,
          excerpt_fr: true,
          excerpt_en: true,
        },
        orderBy: { published_at: "desc" },
        take: 5,
      }),
      prisma.teamMember.findMany({
        select: { name: true, role_fr: true, role_en: true },
      }),
      prisma.testimonial.findMany({
        select: {
          client_name: true,
          company: true,
          message_fr: true,
          message_en: true,
          rating: true,
        },
        orderBy: { created_at: "desc" },
        take: 5,
      }),
      // ← NOUVEAU : offres d'emploi actives
      prisma.jobOffer.findMany({
        where: { active: true },
        select: {
          title: true,
          department: true,
          location: true,
          type: true,
          requirements: true,
        },
        orderBy: { created_at: "desc" },
      }),
    ]);

    const isFr = lang === "fr";

    return `
=== SERVICES DISPONIBLES ===
${
  services.length > 0
    ? services
        .map((s) => {
          const title = isFr ? s.title_fr : s.title_en;
          const excerpt = isFr ? s.excerpt_fr : s.excerpt_en;
          const price =
            Number(s.base_price) > 0
              ? ` (à partir de ${Number(s.base_price).toFixed(0)} DT)`
              : "";
          return `- ${title}${price}${excerpt ? `: ${excerpt}` : ""}`;
        })
        .join("\n")
    : "Aucun service enregistré."
}

=== RÉALISATIONS RÉCENTES ===
${
  portfolio.length > 0
    ? portfolio
        .map(
          (p) =>
            `- ${p.title} (${p.category || "—"}${p.year ? `, ${p.year}` : ""})`
        )
        .join("\n")
    : "Aucune réalisation enregistrée."
}

=== FAQ ===
${
  faqs.length > 0
    ? faqs
        .map((f) => {
          const q = isFr ? f.question_fr : (f.question_en ?? f.question_fr);
          const a = isFr ? f.answer_fr : (f.answer_en ?? f.answer_fr);
          return `Q: ${q}\nR: ${a}`;
        })
        .join("\n\n")
    : "Aucune FAQ enregistrée."
}

=== ARTICLES DE BLOG RÉCENTS ===
${
  blogPosts.length > 0
    ? blogPosts
        .map((b) => {
          const title = isFr ? b.title_fr : b.title_en;
          const excerpt = isFr ? b.excerpt_fr : b.excerpt_en;
          return `- ${title}${excerpt ? `: ${excerpt}` : ""}`;
        })
        .join("\n")
    : "Aucun article enregistré."
}

=== ÉQUIPE ===
${
  teamMembers.length > 0
    ? teamMembers
        .map(
          (m) =>
            `- ${m.name} (${isFr ? m.role_fr : (m.role_en ?? m.role_fr)})`
        )
        .join("\n")
    : "Aucun membre enregistré."
}

=== TÉMOIGNAGES ===
${
  testimonials.length > 0
    ? testimonials
        .map((t) => {
          const msg = isFr ? t.message_fr : (t.message_en ?? t.message_fr);
          return `- ${t.client_name}${t.company ? ` (${t.company})` : ""} — ★${t.rating}/5${msg ? `: "${msg}"` : ""}`;
        })
        .join("\n")
    : "Aucun témoignage enregistré."
}

=== OFFRES D'EMPLOI ACTUELLES ===
${
  jobOffers.length > 0
    ? jobOffers
        .map((j) => {
          const details = [
            j.department ? `Département : ${j.department}` : null,
            j.location ? `Lieu : ${j.location}` : null,
            j.type ? `Contrat : ${j.type}` : null,
            j.requirements ? `Profil : ${j.requirements}` : null,
          ]
            .filter(Boolean)
            .join(" | ");
          return `- ${j.title}${details ? ` (${details})` : ""}`;
        })
        .join("\n")
    : "Aucune offre d'emploi disponible actuellement."
}
`.trim();
  } catch (err) {
    console.error("[chat] buildContext error:", err);
    return "";
  }
}

/* ══════════════════════════════════════════════════════════════════
   HISTORIQUE DE SESSION (depuis ChatMessage en BDD)
══════════════════════════════════════════════════════════════════ */

const MAX_HISTORY = 10;

async function getSessionHistory(
  session_id: string
): Promise<Array<{ role: "user" | "assistant"; content: string }>> {
  try {
    const rows = await prisma.chatMessage.findMany({
      where: { session_id },
      orderBy: { created_at: "asc" },
      take: MAX_HISTORY,
      select: { role: true, content: true },
    });
    return rows
      .filter((r) => r.role === "user" || r.role === "assistant")
      .map((r) => ({
        role: r.role as "user" | "assistant",
        content: r.content,
      }));
  } catch {
    return [];
  }
}

/* ══════════════════════════════════════════════════════════════════
   PROMPT SYSTÈME — STRICT + INFOS STATIQUES
══════════════════════════════════════════════════════════════════ */

function buildSystemPrompt(lang: Lang, context: string): string {
  const staticInfo =
    lang === "fr"
      ? `
=== INFORMATIONS GÉNÉRALES NOVA DIGITAL ===
- Site web : novadigital.tn
- Email : contact@novadigital.tn
- Localisation : Tunisie

=== DEVIS ===
- Les clients peuvent demander un devis gratuit et personnalisé via la page "Devis" du site.
- Le devis est gratuit, sans engagement.
- Après soumission du formulaire de devis, l'équipe répond sous 24 à 48h.
- Le devis précise les services choisis, le budget estimé et le délai de livraison.

=== RENDEZ-VOUS ===
- Les clients peuvent prendre rendez-vous en ligne via la page "Rendez-vous" du site.
- Les rendez-vous sont disponibles en présentiel ou en visioconférence.
- L'équipe confirme le rendez-vous sous 24h.

=== CONTACT ===
- Page Contact disponible sur le site novadigital.tn.
- Email : contact@novadigital.tn
- L'équipe répond dans un délai de 24h ouvrables.

=== DÉLAIS GÉNÉRAUX ===
- Les délais varient selon la complexité du projet et sont précisés dans le devis.
- En général : 2 à 4 semaines pour un site vitrine, 4 à 8 semaines pour un projet complexe.

=== PROCESSUS DE TRAVAIL ===
1. Demande de devis gratuit ou prise de rendez-vous.
2. Analyse des besoins et proposition commerciale.
3. Validation et démarrage du projet.
4. Livraison, tests et mise en ligne.
5. Suivi et support après livraison.`
      : `
=== NOVA DIGITAL GENERAL INFORMATION ===
- Website: novadigital.tn
- Email: contact@novadigital.tn
- Location: Tunisia

=== QUOTES ===
- Clients can request a free personalized quote via the "Quote" page on the website.
- The quote is free and non-binding.
- After submitting the quote form, the team responds within 24 to 48 hours.
- The quote specifies chosen services, estimated budget and delivery timeline.

=== APPOINTMENTS ===
- Clients can book an appointment online via the "Appointment" page on the website.
- Appointments are available in person or via video call.
- The team confirms the appointment within 24 hours.

=== CONTACT ===
- Contact page available on novadigital.tn.
- Email: contact@novadigital.tn
- The team responds within 24 business hours.

=== GENERAL TIMELINES ===
- Timelines vary depending on project complexity and are specified in the quote.
- Generally: 2 to 4 weeks for a showcase website, 4 to 8 weeks for a complex project.

=== WORK PROCESS ===
1. Free quote request or appointment booking.
2. Needs analysis and commercial proposal.
3. Validation and project kickoff.
4. Delivery, testing and go-live.
5. Post-delivery follow-up and support.`;

  const rules =
    lang === "fr"
      ? `Tu es l'assistant commercial de Nova Digital, une agence digitale tunisienne.

RÈGLES ABSOLUES :
1. Pour les questions sur les devis, rendez-vous, contact, délais et processus : utilise les INFORMATIONS GÉNÉRALES.
2. Pour les questions sur les services, portfolio, FAQ, blog, équipe, témoignages et offres d'emploi : utilise uniquement les DONNÉES DYNAMIQUES.
3. INTERDIT d'inventer des services, prix, projets, membres d'équipe ou offres d'emploi absents des données.
4. Si les données indiquent "Aucune offre d'emploi disponible actuellement", dis-le clairement.
5. Sois chaleureux, professionnel et concis (3 à 5 phrases maximum).
6. Réponds exclusivement en français.`
      : `You are the sales assistant of Nova Digital, a Tunisian digital agency.

ABSOLUTE RULES:
1. For questions about quotes, appointments, contact, timelines and process: use the GENERAL INFORMATION.
2. For questions about services, portfolio, FAQ, blog, team, testimonials and job offers: use only the DYNAMIC DATA.
3. FORBIDDEN to invent services, prices, projects, team members or job offers not present in the data.
4. If data says "Aucune offre d'emploi disponible actuellement", say so clearly.
5. Be warm, professional and concise (3 to 5 sentences maximum).
6. Reply exclusively in English.`;

  return context
    ? `${rules}\n${staticInfo}\n\n=== DONNÉES DYNAMIQUES NOVA DIGITAL ===\n${context}`
    : `${rules}\n${staticInfo}`;
}

/* ══════════════════════════════════════════════════════════════════
   ROUTE POST /api/chat
══════════════════════════════════════════════════════════════════ */

router.post("/", async (req: Request<{}, {}, ChatBody>, res: Response) => {
  const { session_id, message, language } = req.body;

  if (!session_id || !message?.trim()) {
    return res
      .status(400)
      .json({ error: "session_id and message are required." });
  }
  if (message.trim().length > 1000) {
    return res.status(400).json({ error: "Message too long." });
  }

  const lang: Lang = language === "en" ? "en" : "fr";

  if (isRateLimited(session_id)) {
    return res.status(429).json({
      answer:
        lang === "fr"
          ? "Trop de messages. Merci de patienter une minute."
          : "Too many messages. Please wait a moment.",
    });
  }

  /* 1. Sauvegarder le message utilisateur dans ChatMessage */
  await prisma.chatMessage
    .create({
      data: {
        session_id,
        role: "user",
        content: message.trim(),
        language: lang,
      },
    })
    .catch(() => {});

  let answer = "";

  if (groq) {
    try {
      const [context, history] = await Promise.all([
        buildContext(lang),
        getSessionHistory(session_id),
      ]);

      const completion = await groq.chat.completions.create({
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: buildSystemPrompt(lang, context) },
          ...history.slice(-MAX_HISTORY),
          { role: "user", content: message.trim() },
        ],
        max_tokens: 400,
        temperature: 0.2,
      });

      answer =
        completion.choices[0]?.message?.content?.trim() ||
        getFallback(message, lang);
    } catch (err) {
      console.error("[chat] Groq error:", err);
      answer = getFallback(message, lang);
    }
  } else {
    console.warn("[chat] GROQ_API_KEY manquant — utilisation des fallbacks.");
    answer = getFallback(message, lang);
  }

  /* 2. Sauvegarder la réponse dans ChatMessage */
  await prisma.chatMessage
    .create({
      data: {
        session_id,
        role: "assistant",
        content: answer,
        language: lang,
      },
    })
    .catch(() => {});

  return res.json({ answer });
});

export default router;