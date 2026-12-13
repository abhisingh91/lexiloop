"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supports } from "../lib/vocabulary.js";
import { buildDeck } from "../lib/deck.js";

const MAX_ENTRIES = 100;
const IDLE_REVIEW = { status: "idle", results: [], error: "", aiAvailable: true };

/** Owns the full lifecycle of one practice session: deck → timed play → server review. */
export function useMission({ onReviewed } = {}) {
  const [phase, setPhase] = useState("idle"); // idle | playing | done
  const [config, setConfig] = useState(null);
  const [deck, setDeck] = useState([]);
  const [index, setIndex] = useState(0);
  const [entries, setEntries] = useState([]);
  const [remaining, setRemaining] = useState(0);
  const [reason, setReason] = useState("time");
  const [review, setReview] = useState(IDLE_REVIEW);

  const endsAt = useRef(0);
  const entriesRef = useRef([]);
  const configRef = useRef(null);
  const finishing = useRef(false);
  const abortRef = useRef(null);
  const reviewedRef = useRef(onReviewed);
  useEffect(() => { reviewedRef.current = onReviewed; }, [onReviewed]);

  const runReview = useCallback(async (list) => {
    const answered = list.filter((e) => !e.skipped);
    if (!answered.length) { setReview({ ...IDLE_REVIEW, status: "done" }); return; }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setReview({ ...IDLE_REVIEW, status: "loading" });
    try {
      const res = await fetch("/api/evaluate", {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, cache: "no-store",
        body: JSON.stringify({
          entries: answered.map(({ mode, word, meaning, scene, response, synonyms, antonyms }) =>
            ({ mode, word, meaning, scene, response, synonyms, antonyms })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(res.status === 429 ? "You're moving fast — wait a few seconds, then retry." : data.error || "The review service is unavailable.");
      if (!Array.isArray(data.results) || data.results.length !== answered.length) throw new Error("The review came back incomplete.");
      setReview({ status: "done", results: data.results, error: "", aiAvailable: data.aiAvailable !== false });
      reviewedRef.current?.({ ...configRef.current, entries: list, results: data.results });
    } catch (err) {
      if (err?.name === "AbortError") return;
      setReview({ ...IDLE_REVIEW, status: "error", error: err?.message || "The review could not be completed." });
    }
  }, []);

  const finish = useCallback((why = "time") => {
    if (finishing.current) return;
    finishing.current = true;
    setReason(why);
    setPhase("done");
    runReview(entriesRef.current);
  }, [runReview]);

  useEffect(() => {
    if (phase !== "playing") return undefined;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setRemaining(left);
      if (left === 0) finish("time");
    }, 250);
    return () => clearInterval(timer);
  }, [phase, finish]);

  /** cfg: { mode, level, duration }. Returns the number of available words (0 = cannot start). */
  const start = useCallback((cfg, bank, modeHistory) => {
    const pool = bank.filter((w) => supports(w, cfg.mode) && (cfg.level === "Mixed" || w.level === cfg.level));
    if (!pool.length) return 0;
    abortRef.current?.abort();
    finishing.current = false;
    entriesRef.current = [];
    configRef.current = cfg;
    endsAt.current = Date.now() + cfg.duration * 1000;
    setConfig(cfg); setDeck(buildDeck(pool, modeHistory)); setIndex(0); setEntries([]);
    setRemaining(cfg.duration); setReview(IDLE_REVIEW); setReason("time"); setPhase("playing");
    return pool.length;
  }, []);

  const submit = useCallback((response, skipped = false) => {
    const word = deck[index];
    if (!word || phase !== "playing" || entriesRef.current.length >= MAX_ENTRIES) return false;
    if (!skipped && !response.trim()) return false;
    const entry = {
      mode: configRef.current.mode, word: word.word, meaning: word.meaning, scene: word.scene || "",
      synonyms: word.synonyms || [], antonyms: word.antonyms || [], origin: word.origin,
      response: skipped ? "" : response.trim(), skipped,
    };
    entriesRef.current = [...entriesRef.current, entry];
    setEntries(entriesRef.current);
    setIndex(index + 1);
    if (index + 1 >= deck.length || entriesRef.current.length >= MAX_ENTRIES) finish("deck");
    return true;
  }, [deck, index, phase, finish]);

  const reset = useCallback(() => {
    abortRef.current?.abort(); finishing.current = true; setPhase("idle"); setReview(IDLE_REVIEW);
  }, []);
  const retryReview = useCallback(() => runReview(entriesRef.current), [runReview]);

  return {
    phase, config, current: deck[index] || null, index, deckSize: deck.length, entries, remaining,
    reason, review, start, submit, finish, reset, retryReview,
  };
}
