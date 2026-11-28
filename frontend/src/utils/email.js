// Browser mein hi email ka jaldi check (server bhi poora check karta hai, ye sirf turant feedback ke liye)

const EMAIL_REGEX =
  /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

// Aam typo -> sahi domain
const TYPOS = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmil.com": "gmail.com",
  "gmaill.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmail.cm": "gmail.com",
  "gmail.in": "gmail.com",
  "gmal.com": "gmail.com",
  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.con": "yahoo.com",
  "hotmial.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "hotmail.con": "hotmail.com",
  "outlok.com": "outlook.com",
  "outlook.con": "outlook.com",
  "rediffmai.com": "rediffmail.com",
  "redifmail.com": "rediffmail.com",
  "iclod.com": "icloud.com",
  "icloud.con": "icloud.com",
};

// Returns: { error, suggestion }  (sab sahi ho to dono null)
export function checkEmail(rawEmail) {
  const email = rawEmail.trim().toLowerCase();

  if (!EMAIL_REGEX.test(email) || email.includes("..")) {
    return { error: "Email ka format sahi nahi hai (jaise: naam@gmail.com)", suggestion: null };
  }

  const [user, domain] = email.split("@");
  if (TYPOS[domain]) {
    const suggestion = `${user}@${TYPOS[domain]}`;
    return { error: `Email mein galti lag rahi hai. Kya aapka matlab ${suggestion} hai?`, suggestion };
  }

  return { error: null, suggestion: null };
}
