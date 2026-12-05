const WORDS: Record<string, string> = {
  کتنی: "kitni",
  کتنا: "kitna",
  کتنے: "kitne",
  بچی: "bachi",
  بچے: "bache",
  بچا: "bacha",
  ہیں: "hain",
  ہے: "hai",
  ہوں: "hoon",
  ہو: "ho",
  کی: "ki",
  کے: "ke",
  کا: "ka",
  کو: "ko",
  میں: "mein",
  سے: "se",
  نے: "ne",
  پیپسی: "pepsi",
  بوتل: "bottle",
  بوتلیں: "bottles",
  ایک: "ek",
  دو: "do",
  تین: "teen",
  چار: "char",
  پانچ: "paanch",
  چھ: "chhe",
  سات: "saat",
  آٹھ: "aath",
  نو: "nau",
  دس: "das",
  ہیلو: "hello",
  ہيلو: "hello",
  ہاؤ: "how",
  ہاو: "how",
  یو: "you",
  ار: "are",
  ایکوفینہ: "aquafina",
  ایکوافینا: "aquafina",
  ایکوافینہ: "aquafina",
};

const LETTERS: Record<string, string> = {
  آ: "aa",
  أ: "a",
  إ: "i",
  ا: "a",
  ب: "b",
  پ: "p",
  ت: "t",
  ٹ: "t",
  ث: "s",
  ج: "j",
  چ: "ch",
  ح: "h",
  خ: "kh",
  د: "d",
  ڈ: "d",
  ذ: "z",
  ر: "r",
  ڑ: "r",
  ز: "z",
  ژ: "zh",
  س: "s",
  ش: "sh",
  ص: "s",
  ض: "z",
  ط: "t",
  ظ: "z",
  ع: "a",
  غ: "gh",
  ف: "f",
  ق: "q",
  ک: "k",
  گ: "g",
  ل: "l",
  م: "m",
  ن: "n",
  ں: "n",
  و: "w",
  ہ: "h",
  ھ: "h",
  ء: "",
  ی: "i",
  ي: "i",
  ے: "e",
  ئ: "i",
  ؤ: "o",
  ة: "a",
  "َ": "a",
  "ِ": "i",
  "ُ": "u",
  "ً": "n",
  "ٌ": "n",
  "ٍ": "n",
  "ْ": "",
  "ٰ": "a",
  "ٓ": "",
};

const URDU = /[\u0600-\u06FF]/;

function romanWord(word: string) {
  if (WORDS[word]) return WORDS[word];
  let out = "";
  const chars = Array.from(word);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (ch === "\u0651") {
      out += out.slice(-1);
      continue;
    }
    if (ch === "و" || ch === "ؤ") {
      out += i === 0 ? "w" : "o";
      continue;
    }
    if (ch === "ہ" && i === chars.length - 1 && out.length > 0) {
      out += "a";
      continue;
    }
    if (ch === "ی" || ch === "ي") {
      const next = chars[i + 1];
      out += next && LETTERS[next] ? "e" : "i";
      continue;
    }
    if (ch === "ا" && i > 0 && /[aeiou]$/.test(out)) continue;
    out += LETTERS[ch] ?? ch;
  }
  return out;
}

export function toRomanUrdu(input: string) {
  if (!URDU.test(input)) return input;
  return input
    .split(/(\s+)/)
    .map((part) => (URDU.test(part) ? romanWord(part) : part))
    .join("")
    .replace(/[ ]{2,}/g, " ");
}

const DEVANAGARI = /[\u0900-\u097F]/;

const HINDI_VOWEL: Record<string, string> = {
  अ: "a",
  आ: "aa",
  इ: "i",
  ई: "ee",
  उ: "u",
  ऊ: "oo",
  ए: "e",
  ऐ: "ai",
  ओ: "o",
  औ: "au",
  ऑ: "o",
  ऋ: "ri",
};

const HINDI_MATRA: Record<string, string> = {
  "ा": "aa",
  "ि": "i",
  "ी": "ee",
  "ु": "u",
  "ू": "oo",
  "े": "e",
  "ै": "ai",
  "ो": "o",
  "ौ": "au",
  "ॉ": "o",
  "ृ": "ri",
  "ं": "n",
  "ँ": "n",
  "ः": "h",
  "्": "",
};

const HINDI_CONS: Record<string, string> = {
  क: "k",
  ख: "kh",
  ग: "g",
  घ: "gh",
  ङ: "n",
  च: "ch",
  छ: "chh",
  ज: "j",
  झ: "jh",
  ञ: "n",
  ट: "t",
  ठ: "th",
  ड: "d",
  ढ: "dh",
  ण: "n",
  त: "t",
  थ: "th",
  द: "d",
  ध: "dh",
  न: "n",
  प: "p",
  फ: "f",
  ब: "b",
  भ: "bh",
  म: "m",
  य: "y",
  र: "r",
  ल: "l",
  व: "w",
  श: "sh",
  ष: "sh",
  स: "s",
  ह: "h",
  क़: "q",
  ख़: "kh",
  ग़: "gh",
  ज़: "z",
  ड़: "r",
  ढ़: "rh",
  फ़: "f",
};

function romanHindiWord(word: string) {
  let out = "";
  const chars = Array.from(word);
  for (let i = 0; i < chars.length; i += 1) {
    const ch = chars[i];
    if (HINDI_VOWEL[ch]) {
      out += HINDI_VOWEL[ch];
      continue;
    }
    if (!HINDI_CONS[ch]) {
      out += ch;
      continue;
    }
    out += HINDI_CONS[ch];
    const next = chars[i + 1];
    if (!next) {
      out += "a";
      continue;
    }
    if (next === "्") {
      i += 1;
      continue;
    }
    if (HINDI_MATRA[next]) {
      out += HINDI_MATRA[next];
      i += 1;
      continue;
    }
    if (HINDI_CONS[next] || HINDI_VOWEL[next]) out += "a";
  }
  return out;
}

function toRomanHindi(input: string) {
  return input
    .split(/(\s+)/)
    .map((part) => (DEVANAGARI.test(part) ? romanHindiWord(part) : part))
    .join("")
    .replace(/[ ]{2,}/g, " ")
    .trim();
}

/** Keep English as spoken. Turn Urdu or Hindi script into Roman. */
export function normalizeSpeech(input: string) {
  const text = input.replace(/\s+/g, " ").trim();
  if (!text) return "";
  if (URDU.test(text)) return toRomanUrdu(text);
  if (DEVANAGARI.test(text)) return toRomanHindi(text);
  return text;
}
