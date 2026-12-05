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
