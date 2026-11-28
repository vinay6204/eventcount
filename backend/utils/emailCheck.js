const dns = require("dns").promises;

// Email ka format: kuch@domain.tld (tld kam se kam 2 letter)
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

// Temporary / ek baar wale email services
const DISPOSABLE = new Set([
  "mailinator.com",
  "yopmail.com",
  "10minutemail.com",
  "guerrillamail.com",
  "sharklasers.com",
  "tempmail.com",
  "temp-mail.org",
  "tempmail.net",
  "trashmail.com",
  "getnada.com",
  "dispostable.com",
  "throwawaymail.com",
  "maildrop.cc",
  "fakeinbox.com",
  "mintemail.com",
  "emailondeck.com",
  "mohmal.com",
]);

// Ek domain baar-baar check na karna pade (server chalne tak yaad rakho)
const domainCache = new Map();

// DNS lookup max 3 second, warna aage badh jao
const withTimeout = (promise, ms) =>
  Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), ms)
    ),
  ]);

// Domain email le sakta hai? (MX record ho, ya kam se kam A record)
const domainAcceptsEmail = async (domain) => {
  if (domainCache.has(domain)) return domainCache.get(domain);

  let ok;
  try {
    const mx = await withTimeout(dns.resolveMx(domain), 3000);
    ok = mx.length > 0;
  } catch (error) {
    if (["ENOTFOUND", "ENODATA", "ESERVFAIL", "EBADNAME"].includes(error.code)) {
      // MX nahi mila -> A record check (kuch purane domain aise hi email lete hain)
      try {
        const a = await withTimeout(dns.resolve4(domain), 3000);
        ok = a.length > 0;
      } catch {
        ok = false;
      }
    } else {
      // DNS hi slow/band hai -> asli user ko mat roko
      console.error("Email DNS check skip:", domain, error.code);
      return true;
    }
  }

  domainCache.set(domain, ok);
  return ok;
};

// Email check karo. Galti ho to message return, sahi ho to null
const checkEmail = async (rawEmail) => {
  if (typeof rawEmail !== "string") return "Sahi email daalein";
  const email = rawEmail.trim().toLowerCase();

  if (email.length > 120 || !EMAIL_REGEX.test(email) || email.includes("..")) {
    return "Email ka format sahi nahi hai (jaise: naam@gmail.com)";
  }

  const [user, domain] = email.split("@");

  if (TYPOS[domain]) {
    return `Email mein galti lag rahi hai. Kya aapka matlab ${user}@${TYPOS[domain]} hai?`;
  }

  if (DISPOSABLE.has(domain)) {
    return "Temporary email allowed nahi hai, apna asli email daalein";
  }

  if (!(await domainAcceptsEmail(domain))) {
    return `"${domain}" naam ka email domain exist nahi karta. Email check karein.`;
  }

  return null;
};

module.exports = { checkEmail, EMAIL_REGEX };
