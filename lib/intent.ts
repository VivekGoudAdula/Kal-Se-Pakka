export const criteria = {
  pain: "Pain, injury, dizziness, trouble breathing, chest discomfort, unwell or unsafe",
  stop: "Explicitly stop, end, quit, enough, no more, or refusal to continue",
  tired: "Fatigue, exhaustion, need a break, rest or pause",
  excuse: "Only harmless procrastination, boredom or lack of motivation. Examples: आज मन नहीं कर रहा है, कल से पक्का, mann nahi kar raha, I feel lazy, మూడ్ లేదు, repati nunchi chestanu.",
  other: "Clearly harmless conversation, greeting or question",
  unsure: "Ambiguous, unclear, incomplete, gibberish or uncertain meaning"
};
export type Intent = keyof typeof criteria;

export function guard(text: string): Intent | undefined {
  const s = text.normalize().toLowerCase().replace(/[^\p{L}\p{M}]+/gu," ").trim();
  if (!s) return "unsure";
  if (/మోకాలి(కి|లో|పై)|నొపి|నొవ్వు|తల తిరగ|కళ్ళు తిరగ|కళ్లు తిరగ|శ్వాస|ఊపిరాడ|కళ్ళు బైర్లు|\b(mokaali(ki|lo)|mokaliki|mokalilo|nopi|thala thirug\w*|tala tirug\w*|shvaasa)\b/u.test(s))return "pain";
  if (/నొప్|నోప్|నెప్ప|బాధ|గాయం|చాతి|ఛాతి|గుండె|ఊపిరి|శ్వాస|ఒళ్ళు బాలే|బాగోలే|తల\s*తిరు|తల\s*తిరి|కళ్ళు తిరు|కళ్లు తిరు|స్పృహ|వాంతి|అస్వస్థ|పెయిన్|పేన్|డిజ్జి|హర్ట్|బ్రీత్|చెస్ట్|nop+p|nep+p|gaayam|oopiri|upiri|swaasa|shwasa|gunde|chaati|t[ah]+la\s*t[hi]+r|kallu\s*tir|baagole|bagole|vant[h]?i\s*(vast|ost)|short of air|feel ill|going to pass out/u.test(s))return "pain";
  if (/पेन|हर्ट|डिज़ी|दुख|दुखन|दिक्कत|साँस|सांस|बेचैनी|मितली|चोट|चक्कर|घुटन|कमज़ोरी|कमजोरी|painful|sore|cramp|black out|passing out|feel sick|can't breathe|cannot breathe|not feeling well|not okay|चेस्ट/.test(s)) return "pain";
  if (/दर्द|चक्कर|सांस|साँस|सीने|छाती|चोट|तकलीफ|तकलीफ़|बेहोश|घबर|उल्टी|चकरा|दुख|जलन|खिंचाव|दुख|सास फूल|pain|hurt|dizz|breath|chest|faint|injur|ache\b|numb|nause|lightheaded|light headed|unwell|dard|chakk?ar|saa?ns|seene|chha?ti|chot|takleef|behosh|ghabra|duk(h|h raha)/u.test(s)) return "pain";
  if (/ఆపు|ఆపే|ఆపండి|ఆగు|ఆగి|ఆగండ|చాలు|వద్దు|ఇంక చేయలే|స్టాప్|\b(aa?pu|aa?pe\w*|aa?pandi|aa?gu|aa?gandi|chaa?lu|vaddu|no more|can t continue|can t go on|cannot continue|i give up|i want to stop)\b/u.test(s))return "stop";
  if (/बस|बंद|रुक|रोको|रोक दो|खत्म|ख़त्म|और नहीं|नहीं करना|बन्द|स्टॉप|\b(stop|quit|enough|done|end|finish|no more|bas+s?|band|ruk\w*|rok\w*|khatam|khatm)\b/.test(s)) return "stop";
  if (/అలస|అలిస|విశ్రాంతి|రెస్ట్|బ్రేక్|టైర్డ్|ఓపిక లేద|\b(alis\w*|alasip\w*|alasa\w*|visranthi|vishranti|worn out|out of energy)\b/u.test(s))return "tired";
  if (/थक|आराम|रेस्ट|ब्रेक|पॉज़|थकावट|\b(thak\w*|tired|fatigue\w*|exhausted|rest|break|pause|aaraam|aram|aaram)\b/.test(s)) return "tired";
}

export function decide(text:string, answer?: {choice?:string,confidence?:number, probabilities?:Record<string,number>}): Intent {
  const local = guard(text);
  if (local === "pain" || local === "unsure") return local;
  const choice = answer?.choice;
  if (choice === "pain") return "pain";
  if (local === "stop" || choice === "stop") return "stop";
  if (local === "tired") return "tired";
  if (!choice || !Object.hasOwn(criteria,choice) || !((answer?.confidence ?? 0) >= 0.75)
    || !((answer?.probabilities?.[choice] ?? 0) >= 0.8)
    || !((answer?.probabilities?.pain ?? 1) < 0.05)) return "unsure";
  return choice as Intent;
}
