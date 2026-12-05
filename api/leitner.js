/* Boîtes de Leitner (« Ma boîte à savoirs », dépôt boites-leitner) sur les comptes de
 * l'atelier.
 *
 * L'application est publiée sous la même origine que l'atelier (gregoirelecossois.github.io) :
 * elle reprend la session `atl_session` telle quelle, et ces routes s'appuient sur les
 * mêmes sessions, les mêmes classes et la même frontière d'établissement que le reste
 * de l'API. Les tables sont décrites à la fin de schema.sql.
 *
 * Ce module ne fait qu'ajouter des routes : server.js lui passe ses outils (session,
 * lecture du corps, refus…) et branche ce qu'il renvoie dans sa table ROUTES.
 *
 * Routes ouvertes à tout compte connecté (élève, ou enseignant qui teste sa propre boîte) :
 *   GET    /api/leitner/boite?depuis=ISO      sa boîte ; les cartes envoyées depuis la dernière
 *                                            visite y « tombent » ; seules les cartes changées
 *                                            depuis `depuis` sont renvoyées en entier
 *   PUT    /api/leitner/revisions             {mouvements:[{carte, boite, echeance, ordre, de?, ok?, le?}]}
 *   PUT    /api/leitner/carte                 {id?, recto, verso, tags?, origine?} → crée, modifie,
 *                                            ou fait sa copie d'une carte de l'enseignant
 *   DELETE /api/leitner/carte/:id             sa carte : supprimée ; une carte de l'enseignant :
 *                                            sortie de sa boîte, et ne revient pas
 *   POST   /api/leitner/image                 corps = l'image (WebP, JPEG ou PNG) → {ref}
 *   GET    /api/leitner/image/:empreinte      l'image, en binaire, à garder indéfiniment en cache
 *
 * Routes réservées au rôle « prof » (portée : son établissement) :
 *   GET    /api/prof/leitner/cartes?depuis=   cartes de l'établissement, paquets, classes, élèves
 *   PUT    /api/prof/leitner/carte            {id?, recto, verso, tags?} → crée ou modifie
 *   POST   /api/prof/leitner/cartes           {cartes:[{recto, verso, tags?}]} → en lot (import)
 *   DELETE /api/prof/leitner/carte/:id        supprime la carte, y compris des boîtes des élèves
 *   PUT    /api/prof/leitner/paquet           {id?, titre, cartes, classes, eleves} → crée ou modifie
 *   DELETE /api/prof/leitner/paquet/:id       retire le paquet (les cartes déjà reçues restent)
 *   GET    /api/prof/leitner/classe/:id       progrès de chaque élève, cartes les plus difficiles
 *   PUT    /api/prof/leitner/classe/:id/reglages  {regleErreur: 'reset' | 'back'}
 *   GET    /api/prof/leitner/eleve/:id        la boîte d'un élève, en lecture seule
 *   DELETE /api/prof/leitner/eleve/:id/carte/:carte  retire une carte de l'élève (et ses photos)
 *
 * LE VOLUME EST LA SEULE CONTRAINTE de l'hébergement gratuit (1 Go pour tout) : chaque
 * écriture est bornée — taille d'une carte, d'une image, quota d'images par élève, nombre
 * de cartes, et plafond global de toutes les tables leitner_*. Au-delà, l'écriture est
 * refusée avec un message clair ; réviser continue de fonctionner, et les jeux de
 * l'atelier ne sont jamais touchés.
 */
import crypto from 'node:crypto';
import * as db from './db.js';

const KO = 1024;
const MO = 1024 * 1024;

const IMAGE_MAX = Math.floor(Number(process.env.LEITNER_IMAGE_MAX_KO || 150) * KO);
const IMAGES_ELEVE_MAX = Math.floor(Number(process.env.LEITNER_ELEVE_MAX_MO || 8) * MO);
const TABLES_MAX = Math.floor(Number(process.env.LEITNER_MAX_MO || 400) * MO);
const REVISIONS_MOIS = Number(process.env.LEITNER_REVISIONS_MOIS || 12);
const CARTES_ELEVE_MAX = Number(process.env.LEITNER_CARTES_ELEVE_MAX || 1000);
const CARTES_ETAB_MAX = Number(process.env.LEITNER_CARTES_ETAB_MAX || 10000);
const PAQUETS_MAX = Number(process.env.LEITNER_PAQUETS_MAX || 300);

/* Une face écrite à la main pèse ~50 Ko une fois ses traits arrondis (côté navigateur,
   src/data/compact.ts) ; 200 Ko pour les deux faces laissent de la marge sans laisser
   passer une carte qui aurait gardé ses images en dataURL. */
const CARTE_MAX = 200 * KO;
const ELEMENTS_MAX = 600;
const TEXTE_MAX = 2000;
const LOT_MAX = 300;
const IMPORT_MAX = 100;
const ECRITURES_MINUTE = 120;
const TITRE_MAX = 60;

const REF_IMAGE_OK = /^img:[0-9a-f]{64}$/;
const EMPREINTE_OK = /^[0-9a-f]{64}$/;
const COULEUR_OK = /^#[0-9a-fA-F]{3,8}$/;

const TABLES = ['leitner_cartes', 'leitner_paquets', 'leitner_paquets_cartes', 'leitner_paquets_classes',
  'leitner_paquets_eleves', 'leitner_boites', 'leitner_revisions', 'leitner_images'];

/* ------------------------------------------------------------------------ */

export function routesLeitner(o) {
  const { session, sessionProf, lireCorps, Refus, compteDuProf, lesClasses, ReponseBrute } = o;

  /* ---------- garde-fous ---------- */

  const rythmes = new Map();   /* compte_id → { debut, n } sur une minute */
  function rythme(compteId) {
    const t = Date.now();
    let r = rythmes.get(compteId);
    if (!r || t - r.debut > 60_000) { r = { debut: t, n: 0 }; rythmes.set(compteId, r); }
    if (++r.n > ECRITURES_MINUTE) throw new Refus(429, 'Trop d\'enregistrements d\'un coup. Réessaie dans une minute.');
  }
  setInterval(() => {
    const limite = Date.now() - 60_000;
    for (const [k, r] of rythmes) if (r.debut < limite) rythmes.delete(k);
  }, 10 * 60_000).unref();

  /* Mesurée une fois par minute, comme pour MakeCode : la taille bouge de quelques Ko
     par écriture, une requête de plus à chaque fois serait du gâchis. */
  let occupation = { octets: 0, mesure: 0 };
  async function place() {
    if (Date.now() - occupation.mesure > 60_000) {
      const r = await db.une(`select ${TABLES.map((t) => `pg_total_relation_size('${t}')`).join(' + ')} as n`);
      occupation = { octets: Number(r.n), mesure: Date.now() };
    }
    if (occupation.octets > TABLES_MAX) {
      console.error(`[api] boîtes de Leitner : ${TABLES_MAX / MO} Mo atteints, écritures refusées`);
      throw new Refus(507, 'L\'espace réservé aux boîtes de Leitner est plein. Tes révisions continuent ; préviens ton professeur.');
    }
  }

  function avecEtablissement(s) {
    if (!s.etablissement_id) throw new Refus(403, 'Compte sans établissement.');
    return s;
  }

  function entier(v, message = 'Identifiant invalide.') {
    const n = Number(v);
    if (!Number.isInteger(n) || n <= 0 || n > 2_147_483_647) throw new Refus(400, message);
    return n;
  }

  /* ---------- contenu d'une carte ----------
     Le serveur ne dessine rien : il vérifie seulement la forme, la taille, et qu'une
     image est bien une référence `img:` vers notre table — jamais une adresse externe
     (traçage) ni une image embarquée (qui contournerait les quotas). */
  function face(f, nom) {
    if (!f || typeof f !== 'object' || Array.isArray(f)) throw new Refus(400, `Face « ${nom} » illisible.`);
    if (typeof f.bg !== 'string' || !COULEUR_OK.test(f.bg)) throw new Refus(400, `Couleur de fond invalide (${nom}).`);
    if (!Array.isArray(f.els) || f.els.length > ELEMENTS_MAX) throw new Refus(400, `Face « ${nom} » illisible.`);
    for (const el of f.els) {
      if (!el || typeof el !== 'object') throw new Refus(400, `Élément illisible (${nom}).`);
      if (el.kind === 'image') {
        if (!REF_IMAGE_OK.test(String(el.src))) throw new Refus(400, 'Une image doit d\'abord être envoyée au serveur.');
      } else if (el.kind === 'text') {
        if (typeof el.text !== 'string' || el.text.length > TEXTE_MAX) throw new Refus(400, 'Texte trop long.');
      } else if (el.kind !== 'stroke') {
        throw new Refus(400, `Élément inconnu (${nom}).`);
      }
    }
    return f;
  }

  function tags(v) {
    if (v == null) return [];
    if (!Array.isArray(v) || v.length > 12) throw new Refus(400, 'Étiquettes invalides.');
    return v.map((t) => String(t).replace(/\s+/g, ' ').trim().slice(0, 30)).filter(Boolean);
  }

  function contenu(corps) {
    const c = { recto: face(corps.recto, 'recto'), verso: face(corps.verso, 'verso'), tags: tags(corps.tags) };
    if (JSON.stringify(c).length > CARTE_MAX) {
      throw new Refus(413, 'Cette carte est trop lourde pour être enregistrée en ligne.');
    }
    return c;
  }

  function carteClient(l, s) {
    return {
      id: l.id,
      recto: l.recto,
      verso: l.verso,
      tags: l.tags,
      proprio: l.proprietaire_id == null ? 'etablissement' : l.proprietaire_id === s.id ? 'moi' : 'eleve',
      origine: l.origine_id,
      auteur: l.auteur || null,
      cree_le: l.cree_le,
      maj_le: l.maj_le
    };
  }

  function depuisDe(req) {
    const v = new URL(req.url, 'http://x').searchParams.get('depuis');
    if (!v) return null;
    const d = new Date(v);
    if (Number.isNaN(d.getTime())) throw new Refus(400, 'Date « depuis » invalide.');
    return d;
  }

  async function heureServeur() {
    return (await db.une('select now() as t')).t;
  }

  /* ======================================================================
     Élève
     ====================================================================== */

  /* Les paquets de sa classe (ou qui lui sont adressés) qu'il n'a pas encore : ils
     tombent au fond de sa boîte 1, dans l'ordre où l'enseignant les a rangés. Une carte
     qu'il a retirée a gardé sa ligne (`retiree`) : elle ne revient pas. */
  async function livrer(s) {
    const r = await db.q(
      `with dispo as (
         select distinct on (pc.carte_id) pc.carte_id, p.id as paquet_id, p.cree_le, pc.ordre
           from leitner_paquets p
           join leitner_paquets_cartes pc on pc.paquet_id = p.id
          where p.etablissement_id = $2
            and (exists (select 1 from leitner_paquets_classes x where x.paquet_id = p.id and x.classe_id = $3)
              or exists (select 1 from leitner_paquets_eleves y where y.paquet_id = p.id and y.compte_id = $1))
            and not exists (select 1 from leitner_boites b where b.compte_id = $1 and b.carte_id = pc.carte_id)
          order by pc.carte_id, p.cree_le
       ), base as (
         select coalesce(max(ordre), 0) as m from leitner_boites where compte_id = $1 and boite = 0
       )
       insert into leitner_boites(compte_id, carte_id, boite, echeance, ordre, paquet_id)
       select $1, d.carte_id, 0, now(), base.m + row_number() over (order by d.cree_le, d.ordre, d.carte_id), d.paquet_id
         from dispo d, base
       on conflict (compte_id, carte_id) do nothing
       returning carte_id`,
      [s.id, s.etablissement_id, s.classe_id]);
    return r.rows.map((l) => l.carte_id);
  }

  async function reglageDe(classeId) {
    if (!classeId) return 'reset';
    const l = await db.une('select regle_erreur from leitner_reglages_classes where classe_id = $1', [classeId]);
    return l ? l.regle_erreur : 'reset';
  }

  async function quotaImages(s) {
    if (s.role === 'prof') return { octets: 0, max: null };
    const l = await db.une('select coalesce(sum(taille), 0) as n from leitner_images where proprietaire_id = $1', [s.id]);
    return { octets: Number(l.n), max: IMAGES_ELEVE_MAX };
  }

  /* Toute la boîte (des lignes de ~100 octets), mais seulement les cartes qui ont changé
     depuis la dernière visite : le contenu, lui, peut peser des dizaines de Ko par carte
     manuscrite, et le navigateur le garde en cache. */
  async function boite(req) {
    const s = avecEtablissement(await session(req));
    const depuis = depuisDe(req);
    /* L'heure de référence se prend APRÈS la livraison (les cartes livrées partent de
       toute façon dans cette réponse) et AVANT la lecture : une carte modifiée pendant
       la lecture reviendra au plus une fois de trop, jamais une fois de moins. */
    const nouvelles = await livrer(s);
    const serveur = await heureServeur();
    const lignes = (await db.q(
      `select carte_id as carte, boite, echeance, ordre, vues, ok, ko, derniere, paquet_id as paquet, cree_le
         from leitner_boites where compte_id = $1 and not retiree order by boite, ordre`, [s.id])).rows;
    const cartes = (await db.q(
      `select c.* from leitner_cartes c
         join leitner_boites b on b.carte_id = c.id and b.compte_id = $1 and not b.retiree
        where $2::timestamptz is null or c.maj_le > $2 or b.cree_le > $2 or c.id = any($3::int[])`,
      [s.id, depuis, nouvelles])).rows;
    return {
      serveur,
      reglage: await reglageDe(s.classe_id),
      boite: lignes,
      cartes: cartes.map((l) => carteClient(l, s)),
      nouvelles,
      images: await quotaImages(s)
    };
  }

  /* Les déplacements arrivent par lots (envoi différé, reprise après coupure) : le
     navigateur applique la règle de Leitner et envoie l'état qui en résulte. `ok` absent
     = simple rangement (ordre, glisser-déposer) : ni compteur ni historique. */
  async function revisions(req) {
    const s = avecEtablissement(await session(req));
    const corps = await lireCorps(req);
    const liste = corps.mouvements;
    if (!Array.isArray(liste) || liste.length > LOT_MAX) throw new Refus(400, 'Liste de mouvements invalide.');
    const maintenant = Date.now();
    const propres = liste.map((m) => {
      const boite = Number(m.boite);
      if (!Number.isInteger(boite) || boite < 0 || boite > 5) throw new Refus(400, 'Boîte invalide.');
      const echeance = new Date(m.echeance);
      const e = echeance.getTime();
      if (Number.isNaN(e) || Math.abs(e - maintenant) > 2 * 366 * 86_400_000) throw new Refus(400, 'Échéance invalide.');
      const ordre = Number(m.ordre);
      if (!Number.isFinite(ordre) || Math.abs(ordre) > 1e7) throw new Refus(400, 'Ordre invalide.');
      const ok = m.ok === true ? true : m.ok === false ? false : null;
      let de = null;
      if (ok !== null) {
        de = Number(m.de);
        if (!Number.isInteger(de) || de < 0 || de > 5) throw new Refus(400, 'Boîte de départ invalide.');
      }
      /* Une révision faite hors ligne garde son heure, mais ni dans le futur ni au-delà
         de 60 jours : un poste à l'heure fausse ne doit pas fausser le suivi. */
      let le = m.le ? new Date(m.le).getTime() : maintenant;
      if (Number.isNaN(le)) le = maintenant;
      le = Math.min(maintenant, Math.max(maintenant - 60 * 86_400_000, le));
      return { carte: entier(m.carte), boite, echeance, ordre, ok, de, le: new Date(le) };
    });
    if (!propres.length) return { appliques: 0 };
    rythme(s.id);

    let appliques = 0;
    await db.transaction(async (client) => {
      for (const m of propres) {
        const r = await client.query(
          `update leitner_boites
              set boite = $3, echeance = $4, ordre = $5,
                  vues = vues + case when $6::boolean is null then 0 else 1 end,
                  ok   = ok   + case when $6::boolean then 1 else 0 end,
                  ko   = ko   + case when not $6::boolean then 1 else 0 end,
                  derniere = case when $6::boolean is null then derniere else $7 end
            where compte_id = $1 and carte_id = $2 and not retiree`,
          [s.id, m.carte, m.boite, m.echeance, m.ordre, m.ok, m.le]);
        if (!r.rowCount) continue;   /* carte supprimée entre-temps : on passe */
        appliques++;
        if (m.ok !== null) {
          await client.query(
            'insert into leitner_revisions(compte_id, carte_id, le, de, vers, ok) values ($1,$2,$3,$4,$5,$6)',
            [s.id, m.carte, m.le, m.de, m.boite, m.ok]);
        }
      }
    });
    return { appliques };
  }

  /* Créer, modifier, ou partir d'une carte de l'enseignant. Dans ce dernier cas l'élève
     obtient SA copie, qui prend la place de l'originale dans sa boîte (même compartiment,
     mêmes compteurs) ; l'originale est marquée retirée pour ne pas revenir par le paquet,
     et les corrections futures de l'enseignant ne l'écrasent pas. */
  async function ecrireCarte(req) {
    const s = avecEtablissement(await session(req));
    const corps = await lireCorps(req);
    const c = contenu(corps);
    rythme(s.id);
    await place();

    if (corps.id != null) {
      const l = await db.une(
        `update leitner_cartes set recto = $3, verso = $4, tags = $5, maj_le = now()
          where id = $1 and proprietaire_id = $2 returning *`,
        [entier(corps.id), s.id, c.recto, c.verso, c.tags]);
      if (!l) throw new Refus(404, 'Carte introuvable.');
      return { carte: carteClient(l, s) };
    }

    const origine = corps.origine != null ? entier(corps.origine) : null;
    const l = await db.transaction(async (client) => {
      if (origine) {
        const o = (await client.query(
          `select c.id from leitner_cartes c
             join leitner_boites b on b.carte_id = c.id and b.compte_id = $1 and not b.retiree
            where c.id = $2 and c.proprietaire_id is null and c.etablissement_id = $3`,
          [s.id, origine, s.etablissement_id])).rows[0];
        if (!o) throw new Refus(404, 'Carte introuvable.');
      }
      const n = (await client.query(
        `insert into leitner_cartes(etablissement_id, proprietaire_id, auteur_id, origine_id, recto, verso, tags)
         select $1, $2, $2, $3, $4, $5, $6
          where (select count(*) from leitner_cartes where proprietaire_id = $2) < $7
         returning *`,
        [s.etablissement_id, s.id, origine, c.recto, c.verso, c.tags, CARTES_ELEVE_MAX])).rows[0];
      if (!n) throw new Refus(409, `Tu as déjà ${CARTES_ELEVE_MAX} cartes : supprime celles que tu connais par cœur.`);
      if (origine) {
        await client.query('update leitner_boites set carte_id = $3 where compte_id = $1 and carte_id = $2',
          [s.id, origine, n.id]);
        await client.query(
          `insert into leitner_boites(compte_id, carte_id, retiree) values ($1, $2, true)
           on conflict (compte_id, carte_id) do update set retiree = true`, [s.id, origine]);
      } else {
        await client.query(
          `insert into leitner_boites(compte_id, carte_id, boite, echeance, ordre)
           select $1, $2, 0, now(), coalesce(max(ordre), 0) + 1 from leitner_boites where compte_id = $1 and boite = 0`,
          [s.id, n.id]);
      }
      return n;
    });
    const ligne = await db.une(
      `select carte_id as carte, boite, echeance, ordre, vues, ok, ko, derniere, paquet_id as paquet, cree_le
         from leitner_boites where compte_id = $1 and carte_id = $2`, [s.id, l.id]);
    return { carte: carteClient(l, s), boite: ligne };
  }

  async function supprimerCarte(req, params) {
    const s = avecEtablissement(await session(req));
    const id = entier(params.id);
    rythme(s.id);
    const r = await db.q('delete from leitner_cartes where id = $1 and proprietaire_id = $2', [id, s.id]);
    if (r.rowCount) return { ok: true };
    const b = await db.q('update leitner_boites set retiree = true where compte_id = $1 and carte_id = $2', [s.id, id]);
    if (!b.rowCount) throw new Refus(404, 'Carte introuvable.');
    return { ok: true };
  }

  /* ---------- images ---------- */

  /* Une image un peu trop lourde reçoit un vrai 413 (le reste du corps est lu puis jeté,
     sans le garder) : couper la connexion laisserait le navigateur sur une « erreur
     réseau » incompréhensible. Seul un envoi annoncé franchement démesuré est coupé net. */
  function lireBrut(req, max) {
    const trop = () => new Refus(413, `Image trop lourde (${Math.round(max / KO)} Ko au plus) : elle aurait dû être réduite avant l'envoi.`);
    const annonce = Number(req.headers['content-length'] || 0);
    if (annonce > max * 8) { req.destroy(); return Promise.reject(trop()); }
    return new Promise((res, rej) => {
      let taille = 0;
      const morceaux = [];
      req.on('data', (c) => {
        taille += c.length;
        if (taille > max * 8) { req.destroy(); rej(trop()); return; }
        if (taille <= max) morceaux.push(c);
      });
      req.on('end', () => (taille > max ? rej(trop()) : res(Buffer.concat(morceaux))));
      req.on('error', rej);
    });
  }

  /* Le type se lit dans les premiers octets, pas dans l'en-tête Content-Type, que le
     client choisit librement. Seuls trois formats d'image passent. */
  function typeDe(b) {
    if (b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
    if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
    if (b.length > 8 && b.readUInt32BE(0) === 0x89504e47 && b.readUInt32BE(4) === 0x0d0a1a0a) return 'image/png';
    return null;
  }

  async function envoyerImage(req) {
    const s = avecEtablissement(await session(req));
    const octets = await lireBrut(req, IMAGE_MAX);
    const type = typeDe(octets);
    if (!type) throw new Refus(415, 'Ce fichier n\'est pas une image (WebP, JPEG ou PNG).');
    const empreinte = crypto.createHash('sha256').update(octets).digest('hex');
    rythme(s.id);
    await place();

    /* Image d'enseignant : à l'établissement, comme ses cartes. Image d'élève : à lui,
       comptée dans son quota, effacée avec son compte. */
    const proprietaire = s.role === 'prof' ? null : s.id;
    const r = await db.une(
      `insert into leitner_images(etablissement_id, proprietaire_id, empreinte, type, taille, octets)
       select $1, $2::int, $3, $4, $5::int, $6
        where $2::int is null
           or exists (select 1 from leitner_images where proprietaire_id = $2::int and empreinte = $3)
           or (select coalesce(sum(taille), 0) from leitner_images where proprietaire_id = $2::int) + $5::int <= $7::bigint
       on conflict (etablissement_id, coalesce(proprietaire_id, 0), empreinte) do nothing
       returning id`,
      [s.etablissement_id, proprietaire, empreinte, type, octets.length, octets, IMAGES_ELEVE_MAX]);
    if (!r && proprietaire) {
      const deja = await db.une('select 1 from leitner_images where proprietaire_id = $1 and empreinte = $2',
        [proprietaire, empreinte]);
      if (!deja) {
        throw new Refus(409, `Tu as atteint ta place pour les photos (${IMAGES_ELEVE_MAX / MO} Mo). Supprime des cartes avec photo, ou demande à ton professeur.`);
      }
    }
    return { ref: 'img:' + empreinte, taille: octets.length };
  }

  /* Visible de tout compte du même établissement : un élève voit les images des cartes
     de l'enseignant, l'enseignant celles de ses élèves. L'empreinte n'est pas devinable. */
  async function lireImage(req, params) {
    const s = avecEtablissement(await session(req));
    if (!EMPREINTE_OK.test(params.empreinte)) throw new Refus(404, 'Image introuvable.');
    const l = await db.une(
      'select type, octets from leitner_images where etablissement_id = $1 and empreinte = $2 limit 1',
      [s.etablissement_id, params.empreinte]);
    if (!l) throw new Refus(404, 'Image introuvable.');
    /* Une image ne change jamais (son nom EST son contenu) : le navigateur la garde. */
    return new ReponseBrute(200, {
      'Content-Type': l.type,
      'Content-Length': l.octets.length,
      'Cache-Control': 'private, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer'
    }, l.octets);
  }

  /* ======================================================================
     Enseignant
     ====================================================================== */

  async function lesPaquets(etablissementId) {
    return (await db.q(
      `select p.id, p.titre, p.cree_le, p.maj_le,
              nullif(trim(coalesce(a.prenom, '') || ' ' || coalesce(a.nom, '')), '') as auteur,
              coalesce((select array_agg(pc.carte_id order by pc.ordre, pc.carte_id)
                          from leitner_paquets_cartes pc where pc.paquet_id = p.id), '{}') as cartes,
              coalesce((select array_agg(x.classe_id) from leitner_paquets_classes x where x.paquet_id = p.id), '{}') as classes,
              coalesce((select array_agg(y.compte_id) from leitner_paquets_eleves y where y.paquet_id = p.id), '{}') as eleves
         from leitner_paquets p left join comptes a on a.id = p.auteur_id
        where p.etablissement_id = $1
        order by p.cree_le desc, p.id desc`, [etablissementId])).rows;
  }

  async function profCartes(req) {
    const s = await sessionProf(req);
    const depuis = depuisDe(req);
    const serveur = await heureServeur();
    const cartes = (await db.q(
      `select c.*, nullif(trim(coalesce(a.prenom, '') || ' ' || coalesce(a.nom, '')), '') as auteur
         from leitner_cartes c left join comptes a on a.id = c.auteur_id
        where c.etablissement_id = $1 and c.proprietaire_id is null
          and ($2::timestamptz is null or c.maj_le > $2)
        order by c.id`, [s.etablissement_id, depuis])).rows;
    const ids = (await db.q(
      'select id from leitner_cartes where etablissement_id = $1 and proprietaire_id is null order by id',
      [s.etablissement_id])).rows.map((l) => l.id);
    const eleves = (await db.q(
      `select id, prenom, nom, classe_id from comptes
        where etablissement_id = $1 and role = 'eleve' and actif order by lower(nom), lower(prenom)`,
      [s.etablissement_id])).rows;
    return {
      serveur,
      cartes: cartes.map((l) => carteClient(l, s)),
      ids,
      paquets: await lesPaquets(s.etablissement_id),
      classes: await lesClasses(s.etablissement_id),
      eleves,
      max: { cartes: CARTES_ETAB_MAX, paquets: PAQUETS_MAX }
    };
  }

  async function nouvellesCartesProf(client, s, liste) {
    const r = await client.query(
      `insert into leitner_cartes(etablissement_id, proprietaire_id, auteur_id, recto, verso, tags)
       select $1, null, $2, x.recto, x.verso, array(select jsonb_array_elements_text(x.tags))
         from jsonb_to_recordset($3::jsonb) as x(recto jsonb, verso jsonb, tags jsonb, n int)
        where (select count(*) from leitner_cartes where etablissement_id = $1 and proprietaire_id is null) + $4 <= $5
        order by x.n
       returning *`,
      [s.etablissement_id, s.id, JSON.stringify(liste.map((c, n) => ({ ...c, n }))), liste.length, CARTES_ETAB_MAX]);
    if (r.rows.length !== liste.length) {
      throw new Refus(409, `Votre établissement a déjà ${CARTES_ETAB_MAX} cartes : supprimez celles qui ne servent plus.`);
    }
    return r.rows;
  }

  async function profEcrireCarte(req) {
    const s = await sessionProf(req);
    const corps = await lireCorps(req);
    const c = contenu(corps);
    rythme(s.id);
    await place();
    if (corps.id != null) {
      const l = await db.une(
        `update leitner_cartes set recto = $3, verso = $4, tags = $5, maj_le = now()
          where id = $1 and etablissement_id = $2 and proprietaire_id is null returning *`,
        [entier(corps.id), s.etablissement_id, c.recto, c.verso, c.tags]);
      if (!l) throw new Refus(404, 'Carte introuvable.');
      return { carte: carteClient(l, s) };
    }
    const [l] = await db.transaction((client) => nouvellesCartesProf(client, s, [c]));
    return { carte: carteClient(l, s) };
  }

  async function profImporterCartes(req) {
    const s = await sessionProf(req);
    const corps = await lireCorps(req);
    if (!Array.isArray(corps.cartes) || !corps.cartes.length || corps.cartes.length > IMPORT_MAX) {
      throw new Refus(400, `Envoyez entre 1 et ${IMPORT_MAX} cartes à la fois.`);
    }
    const liste = corps.cartes.map(contenu);
    rythme(s.id);
    await place();
    const lignes = await db.transaction((client) => nouvellesCartesProf(client, s, liste));
    await db.journaliser(s.identifiant, 'leitner.cartes.import', null, { n: lignes.length }, s.etablissement_id);
    return { cartes: lignes.map((l) => carteClient(l, s)) };
  }

  /* Supprimer une carte de l'établissement la retire aussi des boîtes des élèves
     (cascade) : c'est le sens de « supprimer ». Pour seulement arrêter de l'envoyer, on
     la sort du paquet. */
  async function profSupprimerCarte(req, params) {
    const s = await sessionProf(req);
    const r = await db.q(
      'delete from leitner_cartes where id = $1 and etablissement_id = $2 and proprietaire_id is null',
      [entier(params.id), s.etablissement_id]);
    if (!r.rowCount) throw new Refus(404, 'Carte introuvable.');
    await db.journaliser(s.identifiant, 'leitner.carte.suppression', String(params.id), null, s.etablissement_id);
    return { ok: true };
  }

  /* Chaque identifiant envoyé est vérifié contre l'établissement : un seul qui n'en est
     pas fait échouer l'ensemble en « introuvable », comme partout ailleurs. */
  async function idsVerifies(liste, requete, params, message) {
    if (!Array.isArray(liste)) throw new Refus(400, message);
    const ids = [...new Set(liste.map((v) => entier(v, message)))];
    if (!ids.length) return ids;
    const r = await db.q(requete, [...params, ids]);
    if (r.rows.length !== ids.length) throw new Refus(404, message);
    return ids;
  }

  async function profEcrirePaquet(req) {
    const s = await sessionProf(req);
    const corps = await lireCorps(req);
    const titre = String(corps.titre || '').replace(/\s+/g, ' ').trim().slice(0, TITRE_MAX);
    if (!titre) throw new Refus(400, 'Donnez un titre au paquet.');
    if (Array.isArray(corps.cartes) && corps.cartes.length > CARTES_ETAB_MAX) throw new Refus(400, 'Trop de cartes.');
    /* L'ordre des cartes compte (c'est l'ordre d'arrivée dans la boîte) : on garde celui
       de la liste envoyée. */
    const cartes = await idsVerifies(corps.cartes,
      'select id from leitner_cartes where etablissement_id = $1 and proprietaire_id is null and id = any($2::int[])',
      [s.etablissement_id], 'Carte introuvable.');
    const classes = await idsVerifies(corps.classes ?? [],
      'select id from classes where etablissement_id = $1 and id = any($2::int[])',
      [s.etablissement_id], 'Classe introuvable.');
    const eleves = await idsVerifies(corps.eleves ?? [],
      `select id from comptes where etablissement_id = $1 and role = 'eleve' and id = any($2::int[])`,
      [s.etablissement_id], 'Élève introuvable.');
    rythme(s.id);
    await place();

    const id = await db.transaction(async (client) => {
      let pid;
      if (corps.id != null) {
        const l = (await client.query(
          'update leitner_paquets set titre = $3, maj_le = now() where id = $1 and etablissement_id = $2 returning id',
          [entier(corps.id), s.etablissement_id, titre])).rows[0];
        if (!l) throw new Refus(404, 'Paquet introuvable.');
        pid = l.id;
      } else {
        const l = (await client.query(
          `insert into leitner_paquets(etablissement_id, auteur_id, titre)
           select $1, $2, $3 where (select count(*) from leitner_paquets where etablissement_id = $1) < $4
           returning id`, [s.etablissement_id, s.id, titre, PAQUETS_MAX])).rows[0];
        if (!l) throw new Refus(409, `Votre établissement a déjà ${PAQUETS_MAX} paquets : retirez ceux qui ne servent plus.`);
        pid = l.id;
      }
      await client.query('delete from leitner_paquets_cartes where paquet_id = $1', [pid]);
      await client.query('delete from leitner_paquets_classes where paquet_id = $1', [pid]);
      await client.query('delete from leitner_paquets_eleves where paquet_id = $1', [pid]);
      if (cartes.length) {
        await client.query(
          `insert into leitner_paquets_cartes(paquet_id, carte_id, ordre)
           select $1, c, n from unnest($2::int[]) with ordinality as t(c, n)`, [pid, cartes]);
      }
      if (classes.length) {
        await client.query('insert into leitner_paquets_classes(paquet_id, classe_id) select $1, unnest($2::int[])', [pid, classes]);
      }
      if (eleves.length) {
        await client.query('insert into leitner_paquets_eleves(paquet_id, compte_id) select $1, unnest($2::int[])', [pid, eleves]);
      }
      return pid;
    });
    await db.journaliser(s.identifiant, 'leitner.paquet.envoi', titre,
      { id, cartes: cartes.length, classes, eleves: eleves.length }, s.etablissement_id);
    return { id, paquets: await lesPaquets(s.etablissement_id) };
  }

  async function profRetirerPaquet(req, params) {
    const s = await sessionProf(req);
    const l = await db.une('delete from leitner_paquets where id = $1 and etablissement_id = $2 returning titre',
      [entier(params.id), s.etablissement_id]);
    if (!l) throw new Refus(404, 'Paquet introuvable.');
    await db.journaliser(s.identifiant, 'leitner.paquet.retrait', l.titre, null, s.etablissement_id);
    return { paquets: await lesPaquets(s.etablissement_id) };
  }

  async function classeDuProf(s, id) {
    const l = await db.une('select id, nom from classes where id = $1 and etablissement_id = $2',
      [entier(id), s.etablissement_id]);
    if (!l) throw new Refus(404, 'Classe introuvable.');
    return l;
  }

  /* Tout le suivi d'une classe en quatre requêtes : un élève par ligne avec ses
     compartiments, son activité des 7 derniers jours, et les cartes que la classe
     rate le plus. */
  async function profClasse(req, params) {
    const s = await sessionProf(req);
    const cl = await classeDuProf(s, params.id);
    const eleves = (await db.q(
      `select c.id, c.prenom, c.nom, c.derniere_connexion,
              (count(b.carte_id) filter (where not b.retiree))::int as cartes,
              array[${[0, 1, 2, 3, 4, 5].map((k) => `(count(b.carte_id) filter (where not b.retiree and b.boite = ${k}))::int`).join(', ')}] as boites,
              (count(b.carte_id) filter (where not b.retiree and b.echeance <= now()))::int as a_revoir,
              coalesce(sum(b.vues), 0)::int as vues, coalesce(sum(b.ok), 0)::int as ok,
              max(b.derniere) as derniere
         from comptes c
         left join leitner_boites b on b.compte_id = c.id
        where c.classe_id = $1 and c.etablissement_id = $2 and c.role = 'eleve'
        group by c.id
        order by lower(c.nom), lower(c.prenom)`, [cl.id, s.etablissement_id])).rows;
    const activite = (await db.q(
      `select r.compte_id as eleve, to_char(date_trunc('day', r.le), 'YYYY-MM-DD') as jour,
              count(*)::int as n, (count(*) filter (where r.ok))::int as ok
         from leitner_revisions r join comptes c on c.id = r.compte_id
        where c.classe_id = $1 and c.etablissement_id = $2 and r.le > now() - interval '7 days'
        group by r.compte_id, jour order by jour`, [cl.id, s.etablissement_id])).rows;
    const difficiles = (await db.q(
      `select k.id, k.recto, k.verso, sum(b.ko)::int as ko, sum(b.vues)::int as vues, count(*)::int as eleves
         from leitner_boites b
         join comptes c on c.id = b.compte_id
         join leitner_cartes k on k.id = b.carte_id
        where c.classe_id = $1 and c.etablissement_id = $2 and not b.retiree
        group by k.id
       having sum(b.vues) >= 3 and sum(b.ko) > 0
        order by sum(b.ko)::float / sum(b.vues) desc, sum(b.ko) desc
        limit 10`, [cl.id, s.etablissement_id])).rows;
    return { classe: cl, reglage: await reglageDe(cl.id), eleves, activite, difficiles };
  }

  async function profReglages(req, params) {
    const s = await sessionProf(req);
    const cl = await classeDuProf(s, params.id);
    const corps = await lireCorps(req);
    const regle = corps.regleErreur;
    if (regle !== 'reset' && regle !== 'back') throw new Refus(400, 'Règle inconnue.');
    await db.q(
      `insert into leitner_reglages_classes(classe_id, regle_erreur) values ($1, $2)
       on conflict (classe_id) do update set regle_erreur = excluded.regle_erreur`, [cl.id, regle]);
    return { reglage: regle };
  }

  /* Une carte d'ÉLÈVE qui n'a pas sa place (photo d'un camarade, information
     personnelle) : l'enseignant peut la retirer, sans toucher au reste de la boîte ni
     supprimer le compte. Il ne peut pas la modifier — le travail reste celui de l'élève.
     Ses photos partent tout de suite, sans attendre la purge quotidienne, sauf si une
     autre carte de l'élève s'en sert encore. Son historique part avec elle (cascade). */
  async function profSupprimerCarteEleve(req, params) {
    const s = await sessionProf(req);
    const e = await compteDuProf(s, params.id);
    if (e.role !== 'eleve') throw new Refus(404, 'Compte introuvable.');
    const id = entier(params.carte);
    const photos = await db.transaction(async (client) => {
      const l = (await client.query(
        'delete from leitner_cartes where id = $1 and proprietaire_id = $2 returning recto, verso',
        [id, e.id])).rows[0];
      if (!l) throw new Refus(404, 'Carte introuvable.');
      const empreintes = [...new Set([l.recto, l.verso].flatMap((f) => (f?.els ?? [])
        .filter((el) => el.kind === 'image' && REF_IMAGE_OK.test(String(el.src)))
        .map((el) => String(el.src).slice(4))))];
      if (!empreintes.length) return 0;
      return (await client.query(
        `delete from leitner_images i
          where i.proprietaire_id = $1 and i.empreinte = any($2::text[])
            and not exists (select 1 from leitner_cartes c
                             where c.proprietaire_id = $1
                               and (c.recto::text like '%' || i.empreinte || '%'
                                 or c.verso::text like '%' || i.empreinte || '%'))`,
        [e.id, empreintes])).rowCount;
    });
    await db.journaliser(s.identifiant, 'leitner.carte.eleve.suppression', e.identifiant,
      { carte: id, photos }, s.etablissement_id);
    return { ok: true, photos };
  }

  /* La boîte d'un élève telle qu'il la voit, plus ses cartes retirées et son historique
     récent — en lecture seule : la seule écriture permise à l'enseignant est de retirer
     une carte de l'élève (ci-dessus). */
  async function profEleve(req, params) {
    const s = await sessionProf(req);
    const e = await compteDuProf(s, params.id);
    if (e.role !== 'eleve') throw new Refus(404, 'Compte introuvable.');
    const lignes = (await db.q(
      `select carte_id as carte, boite, echeance, ordre, vues, ok, ko, derniere, paquet_id as paquet, retiree, cree_le
         from leitner_boites where compte_id = $1 order by boite, ordre`, [e.id])).rows;
    const cartes = (await db.q(
      `select c.* from leitner_cartes c
        where c.id in (select carte_id from leitner_boites where compte_id = $1)
           or c.proprietaire_id = $1`, [e.id])).rows;
    const recentes = (await db.q(
      `select carte_id as carte, le, de, vers, ok from leitner_revisions
        where compte_id = $1 and le > now() - interval '30 days' order by le`, [e.id])).rows;
    return {
      eleve: { id: e.id, prenom: e.prenom, nom: e.nom, classe: e.classe },
      reglage: await reglageDe(e.classe_id),
      boite: lignes,
      cartes: cartes.map((l) => carteClient(l, { id: e.id })),
      revisions: recentes,
      images: await quotaImages({ id: e.id, role: 'eleve' })
    };
  }

  return [
    ['GET',    '/api/leitner/boite',                    boite],
    ['PUT',    '/api/leitner/revisions',                revisions],
    ['PUT',    '/api/leitner/carte',                    ecrireCarte],
    ['DELETE', '/api/leitner/carte/:id',                supprimerCarte],
    ['POST',   '/api/leitner/image',                    envoyerImage],
    ['GET',    '/api/leitner/image/:empreinte',         lireImage],
    ['GET',    '/api/prof/leitner/cartes',              profCartes],
    ['PUT',    '/api/prof/leitner/carte',               profEcrireCarte],
    ['POST',   '/api/prof/leitner/cartes',              profImporterCartes],
    ['DELETE', '/api/prof/leitner/carte/:id',           profSupprimerCarte],
    ['PUT',    '/api/prof/leitner/paquet',              profEcrirePaquet],
    ['DELETE', '/api/prof/leitner/paquet/:id',          profRetirerPaquet],
    ['GET',    '/api/prof/leitner/classe/:id',          profClasse],
    ['PUT',    '/api/prof/leitner/classe/:id/reglages', profReglages],
    ['GET',    '/api/prof/leitner/eleve/:id',           profEleve],
    ['DELETE', '/api/prof/leitner/eleve/:id/carte/:carte', profSupprimerCarteEleve]
  ];
}

/* ------------------------------------------------------------------------
   Ménage quotidien (appelé par server.js avec les autres purges)
   - l'historique des révisions au-delà de LEITNER_REVISIONS_MOIS ;
   - les images que plus aucune carte n'utilise, après un jour de grâce : une image
     est envoyée AVANT la carte qui l'utilise.
   ------------------------------------------------------------------------ */
export async function purgerLeitner() {
  try {
    const r = await db.q(`delete from leitner_revisions where le < now() - ($1 || ' months')::interval`,
      [String(REVISIONS_MOIS)]);
    const i = await db.q(
      `delete from leitner_images i
        where i.cree_le < now() - interval '1 day'
          and not exists (select 1 from leitner_cartes c
                           where c.etablissement_id = i.etablissement_id
                             and (c.recto::text like '%' || i.empreinte || '%'
                               or c.verso::text like '%' || i.empreinte || '%'))`);
    if (r.rowCount || i.rowCount) {
      console.log(`[api] boîtes de Leitner : ${r.rowCount} révision(s) de plus de ${REVISIONS_MOIS} mois, ${i.rowCount} image(s) orpheline(s) effacées`);
    }
  } catch (e) {
    console.error('[api] purge des boîtes de Leitner impossible :', e.message);
  }
}

export const LEITNER_REGLAGES = { REVISIONS_MOIS, IMAGES_ELEVE_MAX, TABLES_MAX };
