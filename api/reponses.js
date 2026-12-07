// Saves one answer per first name in Vercel Blob, and lists them for the #reponses view.
import { put, list } from "@vercel/blob";

const NAMES = ["Alexandra","Ana","Beata","Carlos","Elio","Jasmina","Jennifer","Julien","Kelian","Magali","Paulo","Raphaël","Sarah","Sébastien","Tânia","Verena","William","Zaida"];
const SIZES = ["XXS","XS","S","M","L","XL","XXL","3XL","4XL","5XL"];
const clean = v => String(v ?? "").slice(0, 60);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "POST") {
      const b = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
      if (!NAMES.includes(b.nom) || ![b.taille1, b.taille2, b.taille3].every(s => SIZES.includes(s))) {
        return res.status(400).json({ ok: false });
      }
      const rec = {
        nom: b.nom, taille1: b.taille1, taille2: b.taille2, taille3: b.taille3,
        couleur3: clean(b.couleur3), couleur3_code: clean(b.couleur3_code),
        couleur3_hex: /^#[0-9a-f]{6}$/i.test(b.couleur3_hex) ? b.couleur3_hex : "",
        date: new Date().toISOString()
      };
      const key = "reponses/" + encodeURIComponent(b.nom) + ".json";
      await put(key, JSON.stringify(rec), {
        access: "public", contentType: "application/json",
        addRandomSuffix: false, allowOverwrite: true, cacheControlMaxAge: 0
      });
      return res.status(200).json({ ok: true });
    }
    if (req.method === "GET") {
      const { blobs } = await list({ prefix: "reponses/" });
      const rows = await Promise.all(blobs.map(async b => {
        try { const r = await fetch(b.url + "?t=" + Date.now(), { cache: "no-store" }); return await r.json(); }
        catch (e) { return null; }
      }));
      return res.status(200).json(rows.filter(Boolean));
    }
    return res.status(405).end();
  } catch (e) {
    return res.status(500).json({ ok: false, error: String(e && e.message || e) });
  }
}
