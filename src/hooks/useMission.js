"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { supports } from "../lib/vocabulary.js";
import { buildDeck, deckWordAt } from "../lib/deck.js";
import { gradeLocal } from "../lib/grading.js";

const REVIEW_BATCH_SIZE = 100;
const IDLE_REVIEW = { status: "idle", results: [], error: "", aiAvailable: true, fallback: false };

export function useMission({ onReviewed } = {}) {
  const [phase, setPhase] = useState("idle");
  const [config, setConfig] = useState(null);
  const [deck, setDeck] = useState([]);
  const [index, setIndex] = useState(0);
  const [deckPosition, setDeckPosition] = useState(0);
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
    if (!answered.length) {
      setReview({ ...IDLE_REVIEW, status: "done" });
      reviewedRef.current?.({ ...configRef.current, entries: list, results: [] });
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setReview({ ...IDLE_REVIEW, status: "loading" });
    try {
      const results = [];
      let aiAvailable = true;
      for (let i = 0; i < answered.length; i += REVIEW_BATCH_SIZE) {
        const batch = answered.slice(i, i + REVIEW_BATCH_SIZE);
        const res = await fetch("/api/evaluate", {
          method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal, cache: "no-store",
          body: JSON.stringify({ entries: batch.map(({ mode, word, meaning, scene, response, synonyms, antonyms }) =>
            ({ mode, word, meaning, scene, response, synonyms, antonyms })) }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(res.status === 429 ? "You're moving fast — wait a few seconds, then retry." : data.error || "The review service is unavailable.");
        if (!Array.isArray(data.results) || data.results.length !== batch.length) throw new Error("The review came back incomplete.");
        results.push(...data.results);
        aiAvailable = aiAvailable && data.aiAvailable !== false;
      }
      setReview({ status: "done", results, error: "", aiAvailable });
      reviewedRef.current?.({ ...configRef.current, entries: list, results });
    } catch (err) {
      if (err?.name === "AbortError") return;

      // Preserve the session if the review endpoint is temporarily unreachable.
      // Deterministic checks remain useful; uncertain answers are never guessed.
      const fallbackResults = answered.map((entry) => {
        const local = gradeLocal(entry);
        const unverified = local.verdict === "needs-review";
        return {
          verdict: unverified ? "unverified" : local.verdict,
          feedback: local.feedback || (unverified ? "The AI tutor could not check this one just now." : ""),
          suggestion: "",
          source: unverified ? "none" : "local",
        };
      });
      setReview({ status: "done", results: fallbackResults, error: "", aiAvailable: false, fallback: true });
      reviewedRef.current?.({ ...configRef.current, entries: list, results: fallbackResults });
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

  const start = useCallback((cfg, bank, modeHistory) => {
    const pool = bank.filter((w) => supports(w, cfg.mode) && (cfg.level === "Mixed" || w.level === cfg.level));
    if (!pool.length) return 0;
    abortRef.current?.abort();
    finishing.current = false;
    entriesRef.current = [];
    configRef.current = cfg;
    endsAt.current = Date.now() + cfg.duration * 1000;
    setConfig(cfg); setDeck(buildDeck(pool, modeHistory)); setIndex(0); setDeckPosition(0); setEntries([]);
    setRemaining(cfg.duration); setReview(IDLE_REVIEW); setReason("time"); setPhase("playing");
    return pool.length;
  }, []);

  const submit = useCallback((response, skipped = false) => {
    const word = deckWordAt(deck, deckPosition);
    if (!word || phase !== "playing") return false;
    if (!skipped && !response.trim()) return false;
    const entry = {
      mode: configRef.current.mode, word: word.word, meaning: word.meaning, scene: word.scene || "",
      synonyms: word.synonyms || [], antonyms: word.antonyms || [], origin: word.origin,
      response: skipped ? "" : response.trim(), skipped,
    };
    entriesRef.current = [...entriesRef.current, entry];
    setEntries(entriesRef.current);
    setIndex((current) => current + 1);
    if (deckPosition + 1 >= deck.length) {
      setDeck(buildDeck(deck, {}, Math.random));
      setDeckPosition(0);
    } else {
      setDeckPosition((current) => current + 1);
    }
    return true;
  }, [deck, deckPosition, phase]);

  const reset = useCallback(() => {
    abortRef.current?.abort(); finishing.current = true; setPhase("idle"); setReview(IDLE_REVIEW);
  }, []);
  const retryReview = useCallback(() => runReview(entriesRef.current), [runReview]);

  return {
    phase, config, current: deckWordAt(deck, deckPosition), index, deckSize: deck.length, entries, remaining,
    reason, review, start, submit, finish, reset, retryReview,
  };
}
