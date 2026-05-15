// ============================================================
//  Nova Digital — hooks/useSearch.js
//  Hook custom : debounce + appel API + cache mémoire léger
// ============================================================

import { useState, useEffect, useRef, useCallback } from "react";
import api from "../utils/api";

/** Durée du debounce en ms */
const DEBOUNCE_MS = 350;

/** Cache mémoire : évite de re-fetcher la même requête */
const cache = new Map();

/**
 * @param {object} opts
 * @param {string}  opts.lang        "fr" | "en"
 * @param {string}  opts.type        "all" | "services" | "portfolio" | "blog"
 * @param {number}  [opts.debounce]  Override debounce delay
 */
export function useSearch({ lang = "fr", type = "all", debounce = DEBOUNCE_MS } = {}) {
  const [query, setQuery]     = useState("");
  const [results, setResults] = useState([]);
  const [total, setTotal]     = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState(null);

  const timerRef    = useRef(null);
  const controllerRef = useRef(null);

  const search = useCallback(
    (q) => {
      setQuery(q);

      // Effacer le timer précédent
      clearTimeout(timerRef.current);

      // Réinitialiser si requête trop courte
      if (q.trim().length < 2) {
        setResults([]);
        setTotal(0);
        setLoading(false);
        return;
      }

      setLoading(true);

      timerRef.current = setTimeout(async () => {
        const cacheKey = `${q}|${lang}|${type}`;
        if (cache.has(cacheKey)) {
          const cached = cache.get(cacheKey);
          setResults(cached.results);
          setTotal(cached.total);
          setLoading(false);
          return;
        }

        // Annuler la requête précédente en cours
        controllerRef.current?.abort();
        controllerRef.current = new AbortController();

        try {
          const { data } = await api.get("/search", {
            params: { q: q.trim(), lang, type },
            signal: controllerRef.current.signal,
          });

          cache.set(cacheKey, data);
          setResults(data.results ?? []);
          setTotal(data.total ?? 0);
          setError(null);
        } catch (err) {
          if (err.name !== "CanceledError" && err.name !== "AbortError") {
            setError("Erreur lors de la recherche");
            setResults([]);
          }
        } finally {
          setLoading(false);
        }
      }, debounce);
    },
    [lang, type, debounce]
  );

  // Nettoyage au démontage
  useEffect(() => {
    return () => {
      clearTimeout(timerRef.current);
      controllerRef.current?.abort();
    };
  }, []);

  const reset = useCallback(() => {
    setQuery("");
    setResults([]);
    setTotal(0);
    setLoading(false);
    setError(null);
    clearTimeout(timerRef.current);
    controllerRef.current?.abort();
  }, []);

  return { query, results, total, loading, error, search, reset };
}