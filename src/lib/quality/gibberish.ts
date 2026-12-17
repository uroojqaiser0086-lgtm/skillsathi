// Tells real writing (English, Roman Urdu, names, brand words) from random letters.
// Three signals, all free and instant, the same in the browser and on the server:
//  1. the share of words we know (common English, Roman Urdu, SkillSathi's own vocabulary)
//  2. words no one would type on purpose: no vowels, long consonant runs, keyboard rows
//  3. letter patterns: how usual each letter pair is, learned from the vocabulary itself
import { VOCAB } from "./vocab";

let KNOWN: Set<string> | null = null;
let PAIRS: Float64Array | null = null;
const ix = (c: number) => (c >= 97 && c <= 122 ? c - 96 : 0);

function load() {
  if (KNOWN && PAIRS) return;
  KNOWN = new Set(VOCAB.split(" "));
  const n = new Float64Array(27 * 27).fill(0.5);
  const row = new Float64Array(27).fill(13.5);
  for (const w of KNOWN) {
    const s = ` ${w} `;
    for (let i = 0; i + 1 < s.length; i++) {
      const a = ix(s.charCodeAt(i)), b = ix(s.charCodeAt(i + 1));
      n[a * 27 + b]++;
      row[a]++;
    }
  }
  PAIRS = n.map((v, i) => Math.log2(v / row[Math.floor(i / 27)]));
}

const SUFFIX = [["ies", "y"], ["es", ""], ["s", ""], ["ed", ""], ["ed", "e"], ["ing", ""], ["ing", "e"], ["er", ""], ["er", "e"], ["ly", ""], ["est", ""], ["on", ""], ["en", ""]] as const;

export function isKnownWord(word: string): boolean {
  load();
  const w = word.toLowerCase();
  if (KNOWN!.has(w)) return true;
  for (const [end, add] of SUFFIX) {
    if (w.length - end.length < 3 || !w.endsWith(end)) continue;
    const stem = w.slice(0, -end.length) + add;
    if (KNOWN!.has(stem)) return true;
    if (stem.length > 4 && stem.at(-1) === stem.at(-2) && KNOWN!.has(stem.slice(0, -1))) return true; // planned, running
  }
  return false;
}

const KEYBOARD = /asdf|sdfg|dfgh|fghj|ghjk|hjkl|lkjh|kjhg|qwer|wert(?!h)|rtyu|tyui|uiop|poiu|zxcv|xcvb|cvbn|vbnm|mnbv|^qaz|^wsx|^abcd/;

/** A word that looks like random typing. Names and unknown but normal-looking words are not odd. */
export function isOddWord(word: string): boolean {
  const w = word.toLowerCase();
  if (w.length < 3 || isKnownWord(w)) return false;
  if (/^[A-Z]{2,5}$/.test(word)) return false; // an abbreviation such as ABC or BTS
  if (/(.)\1\1/.test(w) && !isKnownWord(w.replace(/(.)\1+/g, "$1")) && !isKnownWord(w.replace(/(.)\1+/g, "$1$1"))) return true;
  if (KEYBOARD.test(w)) return true;
  if (!/[aeiouy]/.test(w)) return true;
  if (/[bcdfghjklmnpqrstvwxz]{5,}/.test(w)) return true;
  load();
  const s = ` ${w} `;
  let sum = 0;
  let rare = 0;
  for (let i = 0; i + 1 < s.length; i++) {
    const v = PAIRS![ix(s.charCodeAt(i)) * 27 + ix(s.charCodeAt(i + 1))];
    sum += v;
    if (v < -8.2) rare++;
  }
  const avg = sum / (s.length - 1);
  return avg < -5.6 || rare >= 2 || (rare === 1 && avg < -4.9);
}

/** Letter words of a text, without links, hashtags, handles and numbers. */
export function letterWords(text: string): string[] {
  return (text.replace(/https?:\/\/\S+|www\.\S+/g, " ").replace(/[#@][\p{L}\p{N}_.]+/gu, " ").replace(/['’]s?\b/g, "").match(/[A-Za-z]+/g) ?? []).filter((w) => w.length > 1 || /^[aIiku]$/.test(w));
}

/** True when a written answer is mostly random letters or the same words over and over. */
export function isGibberish(text: string): boolean {
  if (/[؀-ۿ]{3,}/.test(text)) return false; // Urdu script is judged elsewhere
  const ws = letterWords(text);
  if (!ws.length) return !/\d/.test(text) && text.trim().length > 0 && !/[#@]/.test(text) && !/\p{Extended_Pictographic}/u.test(text);
  const odd = ws.filter(isOddWord).length;
  const known = ws.filter(isKnownWord).length;
  if (ws.length <= 2) return odd > 0 && known === 0;
  if (odd / ws.length >= 0.3) return true;
  if (known / ws.length < 0.25) return true;
  return ws.length >= 10 && new Set(ws.map((w) => w.toLowerCase())).size / ws.length < 0.3;
}

/** A short answer (a post idea, a reason, a deliverable) that means something: real words, enough of them. */
export function isMeaningful(text: string, minWords = 2): boolean {
  const ws = letterWords(text);
  if (ws.length < minWords || isGibberish(text)) return false;
  const known = ws.filter((w) => w.length > 1 && isKnownWord(w));
  if (ws.filter(isOddWord).length / ws.length > 0.2) return false;
  return known.length >= Math.max(1, Math.ceil(ws.length * 0.4)) && new Set(ws.map((w) => w.toLowerCase())).size >= Math.min(minWords, 2);
}

/** One short label (a content pillar, a call to action): at least one real word and nothing random. */
export const isRealLabel = (text: string): boolean => {
  const ws = letterWords(text);
  return ws.length > 0 && !ws.some(isOddWord) && ws.some((w) => w.length > 1 && isKnownWord(w));
};
