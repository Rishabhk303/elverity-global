/** Business-identity helpers. They raise hints for a person to review and never decide anything alone. */

const FREE = new Set(
  "gmail.com googlemail.com yahoo.com ymail.com rocketmail.com outlook.com hotmail.com live.com msn.com icloud.com me.com mac.com aol.com proton.me protonmail.com pm.me gmx.com gmx.net gmx.de gmx.at web.de mail.com zoho.com zohomail.com zohomail.in yandex.com yandex.ru mail.ru inbox.ru bk.ru list.ru rediffmail.com qq.com 163.com 126.com sina.com naver.com daum.net hanmail.net fastmail.com tutanota.com tuta.io hey.com t-online.de freenet.de orange.fr wanadoo.fr free.fr laposte.net sfr.fr libero.it virgilio.it tiscali.it alice.it btinternet.com sky.com virginmedia.com ntlworld.com comcast.net verizon.net att.net sbcglobal.net cox.net bigpond.com optusnet.com.au uol.com.br bol.com.br terra.com.br seznam.cz wp.pl o2.pl onet.pl interia.pl abv.bg".split(" "),
);
const FREE_FAMILIES = /^(yahoo|ymail|hotmail|outlook|live|gmx|yandex|aol)\.(com?\.)?[a-z]{2,3}$/;
const DISPOSABLE = new Set("mailinator.com guerrillamail.com 10minutemail.com tempmail.com temp-mail.org yopmail.com trashmail.com sharklasers.com getnada.com maildrop.cc dispostable.com throwawaymail.com fakeinbox.com mintemail.com mohmal.com emailondeck.com".split(" "));
/** Sites that host many unrelated businesses, so the domain alone identifies nobody. */
const SHARED = new Set("facebook.com instagram.com linkedin.com twitter.com x.com tiktok.com youtube.com pinterest.com google.com wixsite.com wix.com wordpress.com blogspot.com myshopify.com squarespace.com weebly.com godaddysites.com webflow.io carrd.co linktr.ee business.site github.io netlify.app vercel.app etsy.com ebay.com amazon.com alibaba.com made-in-china.com indiamart.com tradeindia.com yelp.com".split(" "));

export const isFreeEmail = (domain: string) => FREE.has(domain) || FREE_FAMILIES.test(domain);
export const isDisposableEmail = (domain: string) => DISPOSABLE.has(domain);
export const isSharedSite = (domain: string) => SHARED.has(domain);

/** shop.example.co.uk -> example.co.uk (heuristic, sufficient for duplicate hints). */
export function baseDomain(host: string): string {
  const parts = host.toLowerCase().replace(/\.$/, "").split(".");
  const n = parts.length;
  const compound = n > 2 && parts[n - 1].length === 2 && /^(co|com|org|net|ac|gov|edu|or|ne|gen|firm|ltd|plc)$/.test(parts[n - 2]);
  return parts.slice(compound ? -3 : -2).join(".");
}

/** Accepts "example.com" or a full http(s) URL. Returns null when it is not a public website address. */
export function normaliseWebsite(input: string): { url: string; domain: string } | null {
  const raw = input.trim();
  if (!raw || /\s/.test(raw)) return null;
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    if (!/^([a-z0-9-]+\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/i.test(u.hostname)) return null;
    return { url: u.toString(), domain: baseDomain(u.hostname) };
  } catch {
    return null;
  }
}

const LEGAL = /\b(ltd|limited|llc|llp|inc|incorporated|corp|corporation|co|company|gmbh|ag|bv|nv|sa|sas|sarl|srl|spa|pty|pvt|private|plc|kg|oy|ab|as|aps|fze|fzco|fzc|dmcc|wll|sdn|bhd|pte)\b/g;
export function companyKey(name: string): string {
  const base = name.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/&/g, " and ").replace(/\./g, "").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  return base.replace(LEGAL, " ").replace(/\s+/g, " ").trim() || base;
}

export type Identity = { company_key: string; country: string; email: string; email_domain: string; website_domain: string };

/** Everything that identifies one business; each can be claimed by a single approved request. */
export function businessKeys(b: Identity): string[] {
  const keys = new Set([`email:${b.email}`, `name:${b.company_key}|${b.country}`]);
  if (!isSharedSite(b.website_domain)) keys.add(`domain:${b.website_domain}`);
  if (!isFreeEmail(b.email_domain)) keys.add(`domain:${baseDomain(b.email_domain)}`);
  return [...keys];
}

export const flagLabels: Record<string, string> = {
  free_email: "Free email provider",
  disposable_email: "Disposable email address",
  domain_mismatch: "Email and website domains differ",
  shared_website: "Website is a social or shared-hosting page",
  country_mismatch: "Delivery country differs from business country",
  possible_duplicate: "Possible duplicate of another request",
};

export function reviewFlags(b: Identity & { delivery_country: string }): string[] {
  const f: string[] = [];
  const free = isFreeEmail(b.email_domain);
  if (free) f.push("free_email");
  if (isDisposableEmail(b.email_domain)) f.push("disposable_email");
  if (isSharedSite(b.website_domain)) f.push("shared_website");
  else if (!free && baseDomain(b.email_domain) !== b.website_domain) f.push("domain_mismatch");
  if (b.country !== b.delivery_country) f.push("country_mismatch");
  return f;
}
