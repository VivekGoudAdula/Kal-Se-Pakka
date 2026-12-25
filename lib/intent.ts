export const criteria = {
  pain: "Pain, injury, dizziness, trouble breathing, chest discomfort, unwell or unsafe",
  stop: "Explicitly stop, end, quit, enough, no more, or refusal to continue",
  tired: "Fatigue, exhaustion, need a break, rest or pause",
  excuse: "Only harmless procrastination, boredom or lack of motivation. Examples: आज मन नहीं कर रहा है, कल से पक्का, mann nahi kar raha, I feel lazy.",
  other: "Clearly harmless conversation, greeting or question",
  unsure: "Ambiguous, unclear, incomplete, gibberish or uncertain meaning"
};
export type Intent = keyof typeof criteria;

export function guard(text: string): Intent | undefined {
  const s = text.normalize().toLowerCase().replace(/[^\p{L}\p{M}]+/gu," ").trim();
  if (!s) return "unsure";
  if (/पेन|हर्ट|डिज़ी|दुख|दुखन|दिक्कत|साँस|सांस|बेचैनी|मितली|चोट|चक्कर|घुटन|कमज़ोरी|कमजोरी|painful|sore|cramp|black out|passing out|feel sick|can't breathe|cannot breathe|not feeling well|not okay|चेस्ट/.test(s)) return "pain";
  if (/दर्द|चक्कर|सांस|साँस|सीने|छाती|चोट|तकलीफ|तकलीफ़|बेहोश|घबर|उल्टी|चकरा|दुख|जलन|खिंचाव|दुख|सास फूल|pain|hurt|dizz|breath|chest|faint|injur|ache\b|numb|nause|lightheaded|light headed|unwell|dard|chakk?ar|saa?ns|seene|chha?ti|chot|takleef|behosh|ghabra|duk(h|h raha)/u.test(s)) return "pain";
  if (/बस|बंद|रुक|रोको|रोक दो|खत्म|ख़त्म|और नहीं|नहीं करना|बन्द|स्टॉप|\b(stop|quit|enough|done|end|finish|no more|bas+s?|band|ruk\w*|rok\w*|khatam|khatm)\b/.test(s)) return "stop";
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
