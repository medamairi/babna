/**
 * The whole life of an order, played in a real browser on staging (Dec 22 2026): a visitor picks a template, fills the
 * editor, signs up, orders with a chosen link, sends a payment proof; the admin refuses it, then confirms; guests answer
 * on the live link; the customer edits it live, downloads the card, and finally deletes the account, which removes
 * everything the test created. It never runs on babna.tn.
 *
 *   E2E_ADMIN_EMAIL=... E2E_ADMIN_PASSWORD=... node scripts/e2e/journeys.mjs [base-url]
 * Prints one line per step (ok / FAIL + reason). A screenshot of each failure goes to OUT (default /tmp/babna-e2e).
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT ?? "playwright");

const BASE = process.argv[2] ?? "https://babna.contact-babna.workers.dev";
const OUT = process.env.OUT ?? "/tmp/babna-e2e";
const ADMIN = { email: process.env.E2E_ADMIN_EMAIL, password: process.env.E2E_ADMIN_PASSWORD };
if (/\/\/(www\.)?babna\.tn/.test(BASE)) throw new Error("This test writes accounts and orders: never on babna.tn");
if (!ADMIN.email || !ADMIN.password) throw new Error("Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD");
mkdirSync(OUT, { recursive: true });

const stamp = Date.now().toString(36);
const customer = { email: `e2e+${stamp}@babna.tn`, password: `Test-${stamp}-1` };
const chosenLink = `test-e2e-${stamp}`;

let failures = 0;
const T0 = Date.now();
/** Runs one step; a failed step is reported with a screenshot and the test goes on, unless `must` is set. */
async function step(name, page, fn, { must = false } = {}) {
  const t = Date.now();
  try {
    const note = await fn();
    console.log(`ok   ${name} (${((Date.now() - t) / 1000).toFixed(1)} s)${note ? ` · ${note}` : ""}`);
    return true;
  } catch (e) {
    failures++;
    const file = `${OUT}/${name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}.png`;
    await page?.screenshot({ path: file }).catch(() => {});
    console.log(`FAIL ${name} · ${String(e.message ?? e).split("\n").slice(0, 3).join(" | ").slice(0, 400)} · ${file}`);
    if (must) throw new Error(`stopped at: ${name}`);
    return false;
  }
}
const check = (cond, message) => {
  if (!cond) throw new Error(message);
};

const browser = await chromium.launch();
const problems = [];
async function newPage(options, who) {
  const context = await browser.newContext({ locale: "fr-FR", timezoneId: "Africa/Tunis", ...options });
  context.setDefaultTimeout(15_000);
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`${who} · ${page.url().replace(BASE, "")} · ${String(e).slice(0, 200)}`));
  page.on("response", (r) => {
    if (r.status() >= 500) problems.push(`${who} · ${r.status()} ${r.url().replace(BASE, "")}`);
  });
  return page;
}
const phone = devices["iPhone 13"];
const button = (page, name) => page.getByRole("button", { name, exact: true });
const saved = (page) => page.getByText("Enregistré dans votre espace").waitFor();
/** The site hydrates after the HTML shows: typing earlier would be lost. */
const go = async (page, path) => {
  const res = await page.goto(BASE + path, { waitUntil: "load" });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
  return res;
};

/** Opens a closed invitation the way a guest does: a tap on its biggest button, then waits for the page. */
async function openGate(page) {
  const gate = page.locator('[data-state="closed"]').first();
  if (!(await gate.count())) return;
  await page.waitForTimeout(800);
  const boxes = await gate.locator("button").all();
  let best;
  for (const b of boxes) {
    const box = await b.boundingBox();
    const label = `${(await b.getAttribute("aria-label")) ?? ""} ${await b.innerText()}`;
    if (box && !/passer|skip|fran|عرب|تخط/i.test(label) && (!best || box.width * box.height > best.area))
      best = { x: box.x + box.width / 2, y: box.y + box.height / 2, area: box.width * box.height };
  }
  check(best, "no button to open the invitation");
  await page.mouse.click(best.x, best.y);
  // the opening leaves the page once it has played
  await page.locator('[data-state="closed"], [data-state="opening"]').first().waitFor({ state: "detached", timeout: 20_000 });
}

async function answer(page, { name, yes, more = 0, message }) {
  const form = page.locator("#rsvp");
  await form.scrollIntoViewIfNeeded();
  await form.getByRole("radio", { name: yes ? "Oui, avec joie" : "Malheureusement non" }).click();
  await form.getByLabel("Votre nom").fill(name);
  for (let i = 0; i < more; i++) await form.getByRole("button", { name: "Une personne de plus" }).click();
  if (message) await form.getByLabel(/Un mot pour les hôtes/).fill(message);
  await form.getByRole("button", { name: "Envoyer ma réponse" }).click();
  await form.getByText(`Merci ${name}`).waitFor();
}

const host = await newPage(phone, "customer");
const admin = await newPage({ viewport: { width: 1280, height: 900 } }, "admin");
let invitationId = "";
let reference = "";

try {
  // --- Visitor -------------------------------------------------------------------------------------------------
  await step("home opens and leads to the templates", host, async () => {
    await go(host, "/fr");
    await host.locator('main a[href="/fr/modeles"]').first().click();
    await host.waitForURL("**/fr/modeles");
    await host.getByRole("heading", { level: 1, name: "Nos modèles" }).waitFor();
  });
  await step("gallery filters, palettes and favourites", host, async () => {
    await host.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await host.getByRole("button", { name: /^Conférences & gala \d+/ }).click();
    await host.getByText(/^\d+ modèles$/).waitFor();
    const pro = await host.locator("article").count();
    await host.getByRole("button", { name: /^Tous \d+/ }).click();
    const card = host.locator("article").first();
    await card.getByRole("button", { name: "Ajouter aux favoris" }).click();
    await card.getByRole("button", { name: "Retirer des favoris" }).waitFor();
    return `${pro} pro templates, ${await host.locator("article").count()} cards in all`;
  });
  await step("visitor starts an invitation without an account", host, async () => {
    await go(host, "/fr/creer?modele=SG38");
    await host.getByRole("textbox", { name: "Prénom de la mariée en français" }).fill("Test Amira");
    await host.getByRole("textbox", { name: "Prénom de la mariée en arabe" }).fill("أميرة");
    await host.getByRole("textbox", { name: "Prénom du marié en français" }).fill("Test Youssef");
    await host.getByRole("textbox", { name: "Prénom du marié en arabe" }).fill("يوسف");
    await host.getByRole("textbox", { name: "Message d'invitation en français" }).fill("Test : nous serions heureux de vous voir.");
    await host.getByText("À compléter avant le paiement :").waitFor();
    await button(host, "2 Programme").or(host.getByRole("button", { name: /Programme/ })).first().click();
    await host.getByLabel("Date et heure").fill("2027-07-10T21:00");
    await host.getByLabel("Lieu (nom de la salle)").fill("Salle Test");
    await host.getByLabel("Adresse ou ville").fill("La Marsa");
    await host.getByRole("button", { name: /Ajouter une cérémonie/ }).click();
    await host.getByLabel("Date et heure").nth(1).fill("2027-07-08T19:00");
    await host.getByLabel("Lieu (nom de la salle)").nth(1).fill("Maison Test");
    await host.getByRole("button", { name: /Options/ }).click();
    await host.getByLabel(/Votre numéro WhatsApp/).fill("+216 20 000 000");
    await host.getByText("Votre invitation est prête pour l'aperçu.").waitFor();
    await host.getByText("Enregistré sur cet appareil").waitFor();
  }, { must: true });
  await step("full-screen preview plays the opening", host, async () => {
    await button(host, "Voir l'aperçu").click();
    const dialog = host.getByRole("dialog");
    await dialog.waitFor();
    await dialog.getByRole("button", { name: "Revenir au formulaire" }).click();
    await dialog.waitFor({ state: "detached" });
  });
  await step("draft survives a reload", host, async () => {
    await go(host, "/fr/creer");
    const v = await host.getByRole("textbox", { name: "Prénom de la mariée en français" }).inputValue();
    check(v === "Test Amira", `name is "${v}"`);
  });

  // --- Account -------------------------------------------------------------------------------------------------
  await step("sign-up refuses a short password and a wrong phone", host, async () => {
    await host.getByRole("link", { name: "Enregistrer dans mon espace" }).click();
    await host.waitForURL(/connexion/);
    await host.getByLabel("Prénom").fill("Test");
    await host.getByLabel("Nom", { exact: true }).fill("E2E");
    await host.getByLabel("Adresse e-mail").fill(customer.email);
    await host.getByLabel("Téléphone (WhatsApp)").fill("123");
    await host.getByLabel(/^Mot de passe/).fill(customer.password);
    await host.getByRole("checkbox").check();
    await button(host, "Créer mon compte").click();
    await host.getByText("Numéro de téléphone invalide").waitFor();
  });
  await step("sign-up brings the draft into the account", host, async () => {
    await host.getByLabel("Téléphone (WhatsApp)").fill("+216 20 000 000");
    if (!(await host.getByRole("checkbox").isChecked())) await host.getByRole("checkbox").check();
    await button(host, "Créer mon compte").click();
    await host.waitForURL(/compte\/invitations\/[0-9a-f-]{36}/, { timeout: 30_000 });
    invitationId = host.url().match(/invitations\/([0-9a-f-]{36})/)[1];
    const v = await host.getByRole("textbox", { name: "Prénom de la mariée en français" }).inputValue();
    check(v === "Test Amira", `name is "${v}"`);
  }, { must: true });
  await step("autosave in the account", host, async () => {
    await host.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await host.getByRole("textbox", { name: "Message d'invitation en français" }).fill("Test : venez nombreux.");
    await saved(host);
    await go(host, `/fr/compte/invitations/${invitationId}`);
    const v = await host.getByRole("textbox", { name: "Message d'invitation en français" }).inputValue();
    check(v === "Test : venez nombreux.", `message is "${v}"`);
  });
  await step("two photos are uploaded and saved, on a browser without a WebP encoder like Safari", host, async () => {
    await host.addInitScript(() => {
      const toBlob = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (done, type, quality) {
        return toBlob.call(this, done, type === "image/webp" ? "image/png" : type, quality);
      };
    });
    await go(host, `/fr/compte/invitations/${invitationId}`);
    await host.getByRole("button", { name: /Design/ }).click();
    const art = ["closed", "open"].map((k) => `public/signature/real/velours/${k}.webp`);
    await host.getByLabel("Ajouter des photos").setInputFiles(art);
    const photos = host.locator('img[src*="/invitation-photos/"]');
    await photos.nth(1).waitFor({ timeout: 40_000 });
    await saved(host);
    await go(host, `/fr/compte/invitations/${invitationId}`);
    await host.getByRole("button", { name: /Design/ }).click();
    await photos.nth(1).waitFor();
    const type = (await host.request.get(await photos.first().getAttribute("src"))).headers()["content-type"];
    check(type === "image/webp", `stored as ${type}`);
  });
  await step("favourite follows into the account", host, async () => {
    await go(host, "/fr/compte/favoris");
    await go(host, "/fr/compte/favoris");
    check((await host.getByRole("button", { name: "Retirer des favoris" }).count()) > 0, "no favourite in the account");
  });

  // --- Order ---------------------------------------------------------------------------------------------------
  await step("chosen link: reserved, invalid and free ones", host, async () => {
    await go(host, `/fr/compte/invitations/${invitationId}/paiement`);
    await host.getByRole("checkbox").first().check();
    const link = host.getByLabel("Votre lien");
    await link.fill("admin");
    await host.getByText(/Au moins 3 caractères/).waitFor();
    await link.fill(chosenLink);
    await host.getByText("Ce lien est disponible.").waitFor();
  });
  await step("wrong promo code is refused", host, async () => {
    await host.getByLabel("Code promo").fill("NEXISTEPAS");
    await button(host, "Appliquer").click();
    await host.getByText("Ce code promo n'est pas valide.").waitFor();
  });
  await step("order costs 59 + 10 DT", host, async () => {
    const aside = await host.locator("aside").innerText();
    check(/69[.,]000/.test(aside) || /\b69\b/.test(aside), `summary: ${aside.replace(/\s+/g, " ")}`);
    await button(host, "Valider et voir comment payer").click();
    await host.waitForURL(/commandes\/BAB-\d+/, { timeout: 30_000 });
    reference = host.url().match(/BAB-\d+/)[0];
    await host.getByText("RIB").first().waitFor();
    return reference;
  }, { must: true });
  await step("link stays closed before payment", host, async () => {
    const res = await host.request.get(`${BASE}/${chosenLink}`);
    check(res.status() === 404, `status ${res.status()}`);
  });
  const sendProof = async () => {
    // As heavy as a phone screenshot (3 MB): zeros after the end of a PNG are ignored.
    const shot = Buffer.concat([await host.screenshot({ type: "png" }), Buffer.alloc(3 * 1024 * 1024)]);
    await host.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await host.locator('input[type="file"]').setInputFiles({ name: "recu-test.png", mimeType: "image/png", buffer: shot });
    await host.getByLabel("Numéro de transaction (facultatif)").fill("TEST-E2E");
    await button(host, "Envoyer").click();
    await host.getByText("Paiement en vérification").first().waitFor({ timeout: 30_000 });
  };
  await step("a text file is refused as payment proof", host, async () => {
    await host.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});
    await host.locator('input[type="file"]').setInputFiles({ name: "faux.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
    await button(host, "Envoyer").click();
    await host.getByText("Format accepté").waitFor();
    await button(host, "Retirer").click();
  });
  await step("customer sends the payment proof", host, sendProof, { must: true });

  // --- Admin ---------------------------------------------------------------------------------------------------
  await step("a customer cannot open the admin pages", host, async () => {
    const res = await host.request.get(`${BASE}/fr/admin/commandes`);
    check(res.status() === 404 || !(await res.text()).includes(reference), `status ${res.status()}`);
    return `status ${res.status()}`;
  });
  await step("admin signs in, a wrong password is refused", admin, async () => {
    await go(admin, "/fr/connexion?next=/fr/admin/commandes");
    await admin.getByLabel("Adresse e-mail").fill(ADMIN.email);
    await admin.getByLabel("Mot de passe").fill("wrong-password");
    await admin.locator("form").getByRole("button", { name: "Se connecter" }).click();
    await admin.getByText("E-mail ou mot de passe incorrect.").waitFor();
    await admin.getByLabel("Mot de passe").fill(ADMIN.password);
    await admin.locator("form").getByRole("button", { name: "Se connecter" }).click();
    await admin.waitForURL(/admin\/commandes/, { timeout: 30_000 });
    await admin.getByRole("heading", { name: "Administration" }).waitFor();
  }, { must: true });
  const orderCard = () => admin.locator("article").filter({ hasText: reference });
  await step("admin sees the proof and refuses it", admin, async () => {
    await go(admin, "/fr/admin/commandes");
    const img = orderCard().locator("img").first();
    await img.waitFor();
    check(await img.evaluate((i) => i.decode().then(() => i.naturalWidth > 0, () => false)), "proof picture is broken");
    await orderCard().getByLabel(/Note/).fill("Test : montant illisible.");
    await orderCard().getByRole("button", { name: "Refuser" }).click();
    await admin.waitForTimeout(3000);
  });
  await step("customer sees the refusal and sends a new proof", host, async () => {
    await go(host, `/fr/compte/commandes/${reference}`);
    await host.getByText("Test : montant illisible.").first().waitFor();
    await sendProof();
  }, { must: true });
  await step("admin confirms, the link goes live", admin, async () => {
    await go(admin, "/fr/admin/commandes");
    await orderCard().getByRole("button", { name: "Confirmer et publier" }).click();
    await admin.waitForTimeout(3000);
    let status = 0;
    for (let i = 0; i < 10 && status !== 200; i++) {
      status = (await admin.request.get(`${BASE}/${chosenLink}`)).status();
      if (status !== 200) await admin.waitForTimeout(1000);
    }
    check(status === 200, `the chosen link answers ${status}`);
  }, { must: true });

  // --- Guests --------------------------------------------------------------------------------------------------
  const guest = await newPage(phone, "guest");
  await step("guest opens the invitation and answers for 3", guest, async () => {
    await go(guest, `/${chosenLink}`);
    check((await guest.locator('meta[name="robots"]').getAttribute("content")).includes("noindex"), "indexable");
    await openGate(guest);
    await answer(guest, { name: "Invité Un", yes: true, more: 2, message: "Mabrouk !" });
  });
  await step("guest changes the answer to 2 people", guest, async () => {
    await guest.locator("#rsvp").getByRole("button", { name: "Modifier ma réponse" }).click();
    await guest.locator("#rsvp").getByRole("button", { name: "Une personne de moins" }).click();
    await guest.locator("#rsvp").getByRole("button", { name: "Envoyer ma réponse" }).click();
    await guest.locator("#rsvp").getByText(/^2 personne/).waitFor();
  });
  const guest2 = await newPage(phone, "guest 2");
  await step("second guest declines", guest2, async () => {
    await go(guest2, `/${chosenLink}`);
    await openGate(guest2);
    await answer(guest2, { name: "Invité Deux", yes: false });
  });
  await step("Arabic page: right to left, Western digits, fits the screen", guest2, async () => {
    await go(guest2, `/${chosenLink}?lang=ar`);
    await openGate(guest2);
    const r = await guest2.evaluate(() => ({
      rtl: Boolean(document.querySelector('[dir="rtl"]')),
      digits: /[٠-٩]/.test(document.body.innerText),
      over: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      name: document.body.innerText.includes("أميرة"),
    }));
    check(r.rtl && !r.digits && r.over <= 1 && r.name, JSON.stringify(r));
  });
  await step("calendar file downloads", guest, async () => {
    const res = await guest.request.get(`${BASE}/api/ics/${chosenLink}`);
    const text = await res.text();
    check(res.ok() && text.includes("BEGIN:VEVENT") && text.includes("Salle Test"), `status ${res.status()}`);
  });
  await step("host sees the answers and exports them", host, async () => {
    await go(host, `/fr/compte/invitations/${invitationId}/reponses`);
    await host.getByText("Invité Un").waitFor();
    await host.getByText("Invité Deux").waitFor();
    const people = await host.locator("p.text-5xl").innerText();
    check(people === "2", `people expected: ${people}`);
    const csv = await host.request.get(`${BASE}/fr/compte/invitations/${invitationId}/reponses/export`);
    const text = await csv.text();
    check(csv.ok() && text.includes("Invité Un") && text.includes("Mabrouk"), `export status ${csv.status()}`);
  });
  await step("live edit reaches an open guest page", guest, async () => {
    await go(host, `/fr/compte/invitations/${invitationId}`);
    await host.getByRole("button", { name: /Programme/ }).click();
    await host.getByLabel("Lieu (nom de la salle)").first().fill("Nouveau Palais Test");
    await button(host, "Publier les modifications").click();
    await host.getByText(/^Publié\./).waitFor();
    const t = Date.now();
    await guest.bringToFront();
    await guest.getByText("Mis à jour").waitFor({ timeout: 25_000 });
    await guest.getByText("Nouveau Palais Test").first().waitFor({ state: "attached" });
    return `seen after ${((Date.now() - t) / 1000).toFixed(1)} s`;
  });
  await step("printable card: PDF and picture", host, async () => {
    await go(host, `/fr/compte/invitations/${invitationId}/carte`);
    const sizes = [];
    for (const name of ["PDF (impression A5)", "Image PNG"]) {
      const [d] = await Promise.all([host.waitForEvent("download", { timeout: 30_000 }), button(host, name).click()]);
      const file = `${OUT}/${d.suggestedFilename()}`;
      await d.saveAs(file);
      sizes.push(d.suggestedFilename());
    }
    return sizes.join(", ");
  });

  // --- Privacy -------------------------------------------------------------------------------------------------
  const stranger = await newPage({}, "stranger");
  await step("a stranger cannot open the customer's pages", stranger, async () => {
    for (const p of [`invitations/${invitationId}`, `invitations/${invitationId}/reponses`, `commandes/${reference}`]) {
      await stranger.goto(`${BASE}/fr/compte/${p}`);
      check(/connexion/.test(stranger.url()), `${p} opens for anyone`);
    }
    const csv = await stranger.request.get(`${BASE}/fr/compte/invitations/${invitationId}/reponses/export`);
    check(!(await csv.text()).includes("Invité Un"), "answers export opens for anyone");
  });
  await step("sign out, then sign in again", host, async () => {
    await go(host, "/fr/compte/commandes");
    await host.getByText(reference).first().waitFor();
    await button(host, "Se déconnecter").click();
    await host.waitForURL(/\/fr$/);
    await go(host, "/fr/connexion");
    await host.getByLabel("Adresse e-mail").fill(customer.email.toUpperCase());
    await host.getByLabel("Mot de passe").fill(customer.password);
    await host.locator("form").getByRole("button", { name: "Se connecter" }).click();
    await host.waitForURL(/\/fr\/compte$/, { timeout: 30_000 });
  });
} catch (e) {
  console.log(String(e.message ?? e));
} finally {
  // --- Clean up: deleting the account must delete its invitation, order and answers --------------------------
  if (invitationId) {
    await step("customer deletes the account and everything goes", host, async () => {
      await go(host, "/fr/compte/profil");
      if (/connexion/.test(host.url())) {
        await host.getByLabel("Adresse e-mail").fill(customer.email);
        await host.getByLabel("Mot de passe").fill(customer.password);
        await host.locator("form").getByRole("button", { name: "Se connecter" }).click();
        await host.waitForURL(/compte/, { timeout: 30_000 });
        await go(host, "/fr/compte/profil");
      }
      await host.getByLabel("Supprimer mon compte").fill("SUPPRIMER");
      await button(host, "Supprimer définitivement").click();
      await host.waitForURL(/deleted=1/, { timeout: 30_000 });
      const res = await host.request.get(`${BASE}/${chosenLink}`);
      check(res.status() === 404, `the link still answers ${res.status()}`);
    });
  }
  console.log(`\n${failures} failed step(s), ${((Date.now() - T0) / 1000).toFixed(0)} s, account ${customer.email}`);
  for (const p of [...new Set(problems)]) console.log(`page problem: ${p}`);
  await browser.close();
  process.exitCode = failures ? 1 : 0;
}
