// Google Apps Script: emails each new website request to the account that deploys it.
const FIELDS = ["type", "ticket", "name", "phone", "email", "company", "product", "model", "subject", "message"];

const SITE = "https://hxrshittt.github.io/aura-website/";
// shortcut: card details are fixed here; edit and redeploy if the website's contact details change.
const CARD = {name: "Aura Analytical Instrument Pvt. Ltd.", phone: "+91 75674 40049", email: "harshitprabtani007@gmail.com", address: "Vadodara, Gujarat"};
const SEND_CUSTOMER_COPY = false;
const esc = s => String(s).replace(/[&<>"]/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]));

function page(title, inner) {
  return '<div style="font-family:Arial,sans-serif;color:#1b2430;max-width:560px">' +
    '<img src="' + SITE + 'logo-mark.png" alt="Aura" height="56">' +
    '<h2 style="margin:14px 0">' + esc(title) + '</h2>' + inner +
    '<table style="margin-top:24px;border:1px solid #d5dbe3;border-radius:8px;padding:14px;width:100%"><tr><td>' +
    '<b>' + CARD.name + '</b><br>' + CARD.phone + '<br>' + CARD.email + '<br>' + CARD.address + '<br>' +
    '<a href="' + SITE + '">Visit our website</a></td></tr></table></div>';
}

// Fixed wording only: nothing a visitor typed is echoed, so this cannot carry someone else's spam.
function thank(to, ticket) {
  const cache = CacheService.getScriptCache();
  if (cache.get(to)) return;
  cache.put(to, "1", 3600);
  const ref = /^AUR-[A-Z0-9]{8}$/.test(ticket) ? "Your ticket number is " + ticket + ". Use it on our website to check progress." : "";
  const text = "Thank you for contacting us. We have received your request and will get back to you. " + ref;
  MailApp.sendEmail({to: to, name: CARD.name, replyTo: CARD.email, subject: "We received your request",
    body: text + "\n\n" + [CARD.name, CARD.phone, CARD.email, CARD.address, SITE].join("\n"),
    htmlBody: page("We received your request", "<p>" + text + "</p>")});
}

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const v = k => String(d[k] || "").slice(0, k === "message" ? 3000 : 200);
  // Anyone can POST here, so the recipient is fixed and never comes from the request.
  const keys = FIELDS.concat(Object.keys(d).filter(k => !FIELDS.includes(k)).slice(0, 10));
  const mail = {
    to: Session.getEffectiveUser().getEmail(),
    name: "Aura website",
    subject: ("New " + (v("type").replace(/ request$/i, "") || "website") + " request from " + (v("name") || "a visitor")).replace(/\s+/g, " "),
    body: keys.filter(v).map(k => k + ": " + v(k)).join("\n") + "\n\nAlso saved in the admin panel."
  };
  mail.htmlBody = page(mail.subject, '<table cellpadding="6">' + keys.filter(v).map(k =>
    '<tr><td valign="top"><b>' + esc(k) + '</b></td><td style="white-space:pre-wrap">' + esc(v(k)) + '</td></tr>').join("") +
    "</table><p>Also saved in the admin panel.</p>");
  const ok = /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(v("email"));
  if (ok) mail.replyTo = v("email");
  MailApp.sendEmail(mail);
  if (ok && SEND_CUSTOMER_COPY) thank(v("email"), v("ticket"));
  return ContentService.createTextOutput("ok");
}
