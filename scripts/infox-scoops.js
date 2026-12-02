/* =====================================================================
   Boss INFOX (naviguer-internet.html) — banque de scoops des modes
   Normal (2 sites) et Héroïque (3 sites). Le mode Tranquille garde les
   scoops « preuve » d'origine (CLAIMS / IXPROOF dans la page).

   Chaque scoop :
     id  identifiant (unique dans son mode)
     t   le scoop d'INFOX
     r   bonne réponse : "vrai" | "faux" | "inconnu" (on ne peut pas savoir)
     m   (facultatif) ligne sous le scoop ; sinon « Scoopz · auteur : anonyme · N partages »
     s   les sites trouvés en cherchant : ce sont des RÉSULTATS DE RECHERCHE,
         des pages sur le sujet écrites pour elles-mêmes. Elles ne répondent
         jamais au scoop (« Non, c'est faux… ») : c'est à l'élève de faire le lien.
         [[ … ]] dans le texte = la phrase-indice, entourée pendant le tuto.
     tu  le tuto montré après une erreur : [site, élément, phrase courte].
         élément : url | name | title | by | q | key (la phrase [[ ]]) | ad
         Dernière étape : [null, null, conclusion].
   Tous les sites, noms et personnes sont inventés (univers du jeu).
   ===================================================================== */
(function(){
  /* --- les sites récurrents --- */
  var P={
    /* fiables */
    sj:{u:"www.sciences-juniors.fr", n:"🔬 Sciences Juniors, le magazine", ok:1},
    za:{u:"www.zanimo.fr", n:"🐾 Zanimo, l'encyclopédie", ok:1},
    ho:{u:"www.hopital-trouville.fr", n:"🏥 Hôpital de Trouville", ok:1},
    ob:{u:"www.observatoire-pixels.fr", n:"🔭 Observatoire des Pixels", ok:1},
    pj:{u:"www.presse-jeunes.fr", n:"📰 Presse Jeunes", ok:1},
    mm:{u:"www.meteo-mini.fr", n:"⛅ Météo-Mini", ok:1},
    mu:{u:"www.museum-pixels.fr", n:"🦕 Muséum des Pixels", ok:1},
    eg:{u:"www.musee-egypte.fr", n:"🏺 Musée de l'Égypte ancienne", ok:1},
    me:{u:"www.musee-espace.fr", n:"🚀 Musée de l'Espace", ok:1},
    mh:{u:"www.musee-histoire-trouville.fr", n:"🏰 Musée d'histoire de Trouville", ok:1},
    jb:{u:"www.jardin-botanique-pixels.fr", n:"🌿 Jardin botanique des Pixels", ok:1},
    np:{u:"www.net-prudence.fr", n:"🛡️ Net Prudence, l'aide contre les arnaques", ok:1},
    as:{u:"www.agence-sante-pixels.fr", n:"🏛️ Agence nationale de santé", ok:1},
    rc:{u:"www.recherche-climat-pixels.fr", n:"🌍 Centre de recherche sur le climat", ok:1},
    vt:{u:"www.clinique-veto-trouville.fr", n:"🐶 Clinique vétérinaire de Trouville", ok:1},
    ma:{u:"www.mairie-trouville.fr", n:"🏛️ Mairie de Trouville", ok:1},
    pc:{u:"www.expeditions-polaires.fr", n:"🧊 Expéditions polaires", ok:1},
    rf:{u:"www.refuge-du-pic-blanc.fr", n:"🏔️ Refuge du Pic Blanc", ok:1},
    /* pas fiables */
    bz:{u:"buzz-incroyable.com", nl:1, n:"💥 BUZZ INCROYABLE", ok:0, sh:1},
    md:{u:"www.le-vrai-du-faux-mdr.fr", n:"🤣 Le Vrai du Faux MDR", ok:0, sh:1},
    po:{u:"www.trouville-potins.blog", n:"🗯️ Les potins de Trouville", ok:0, sh:1},
    wo:{u:"www.wow-le-saviez-vous.fr", n:"🤯 WOW ! Le saviez-vous ?", ok:0, sh:1},
    ic:{u:"info-choc-direct.com", nl:1, n:"⚡ INFO CHOC DIRECT", ok:0, sh:1},
    mj:{u:"www.astuces-de-mamie-jo.blog", n:"👵 Les astuces de Mamie Jo", ok:0},
    fa:{u:"www.forum-ados.fr", n:"💬 Forum Ados", ok:0},
    fp:{u:"www.forum-parents-malins.fr", n:"💬 Forum Parents Malins", ok:0},
    ff:{u:"www.forum-foot-passion.fr", n:"💬 Forum Foot Passion", ok:0},
    vc:{u:"www.verite-cachee.net", n:"👁️ Vérité Cachée", ok:0},
    ol:{u:"www.institut-ondes-libres.org", n:"🧪 Institut Ondes Libres", ok:0},
    ad:{u:"www.actu-direct-24h.info", n:"📺 Actu Direct 24h", ok:0},
    av:{u:"www.anciens-visiteurs.net", n:"👽 Anciens Visiteurs", ok:0},
    fm:{u:"www.fin-des-temps-revelee.com", n:"🌑 Fin des Temps Révélée", ok:0},
    cm:{u:"www.climat-le-grand-mensonge.org", n:"❄️ Climat : le Grand Mensonge", ok:0},
    nd:{u:"www.nutri-detox-naturel.shop", n:"🌿 Nutri Détox Naturel", ok:0}
  };
  /* un site récurrent : S(clé, chemin, titre de la page, auteur, extrait, pub) */
  function S(k, path, ti, by, q, ad){
    var p=P[k];
    return {u:p.u+(path?"/"+path:""), nl:!!p.nl, n:p.n, ti:ti, by:by, q:q, ad:ad||"", ok:!!p.ok, sh:!!p.sh};
  }
  /* un site isolé (boutique, site de marque…) */
  function X(u, n, ok, ti, by, q, ad, o){
    o=o||{};
    return {u:u, nl:!!o.nl, n:n, ti:ti, by:by, q:q, ad:ad||"", ok:!!ok, sh:!!o.sh};
  }
  /* une vidéo TikTak / un groupe Snapgram : jamais des sources */
  function TK(who, ti, vues, q){ return {u:"www.tiktak.com/@"+who, nl:false, n:"🎵 Vidéo de @"+who, ti:ti, by:vues+" de vues", q:q, ad:"", ok:false, sh:true}; }
  function SG(groupe, ti, by, q){ return {u:"www.snapgram.com/groupe", nl:false, n:"💬 Groupe « "+groupe+" »", ti:ti, by:by, q:q, ad:"", ok:false, sh:true}; }

  var NORMAL=[
  {id:"jeux-aveugle", t:"Jouer 3 heures aux jeux vidéo rend AVEUGLE !", r:"faux", s:[
    S("ho","conseils/ecrans","Les écrans et nos yeux","Dr Amina Benali, ophtalmologiste · 3 mars","Rester longtemps devant un écran peut donner les yeux secs ou mal à la tête. Ces gênes passent après une pause. [[Les écrans ne font pas perdre la vue.]]"),
    S("sj","jeux-video-et-sante","Jeux vidéo : ce que disent les études","Article de Léo Martin · 5 mars","Des chercheurs ont suivi des milliers de joueurs pendant 10 ans. Ils conseillent des pauses régulières. [[Aucun joueur n'a perdu la vue à cause des jeux.]]")],
   tu:[[0,"url","Une adresse d'hôpital : c'est sérieux."],[0,"by","Une médecin, avec son nom."],[0,"key","Elle dit : les écrans ne font pas perdre la vue."],[1,"by","Un journaliste, une date."],[1,"key","Personne n'est devenu aveugle."],[null,null,"2 sites fiables disent la même chose. C'est FAUX."]]},
  {id:"lune-eloigne", t:"La Lune s'éloigne de la Terre un peu plus chaque année.", r:"vrai", s:[
    S("ob","la-lune","La Lune, notre voisine","Équipe des astronomes · 12 janvier","La Lune tourne autour de la Terre à 384 000 km. Chaque année, [[elle s'éloigne d'environ 4 cm]]. C'est très lent : cela ne change rien pour nous."),
    S("bz","lune-secrets","10 SECRETS DE LA LUNE QU'ON VOUS CACHE 😱","par « Le Boss du Buzz » 😎","La Lune est TOUJOURS à la même place depuis des milliards d'années, c'est PROUVÉ !!! Partagez avant que ce soit supprimé !!! 😡","🎁 GAGNE UN TÉLÉPHONE ! CLIQUE ICI 🎁")],
   tu:[[0,"name","Un observatoire : des scientifiques."],[0,"key","4 cm par an : la Lune s'éloigne."],[1,"url","Pas de cadenas : site non sécurisé."],[1,"q","Des MAJUSCULES, « partagez » : il crie."],[1,"ad","Des pubs partout."],[null,null,"On croit seulement l'observatoire. C'est VRAI."]]},
  {id:"neige-college", t:"Le collège sera FERMÉ lundi à cause de la neige !", r:"inconnu", s:[
    S("po","neige","Neige : la ville paralysée ?? 😱","posté par Kev_du_93","[[Il paraît]] que tout va fermer lundi : les écoles, la piscine, tout ! Mon cousin l'a entendu à la boulangerie."),
    SG("4eB on est les best","Discussion du dimanche soir","messages de @tom.dd et @ines_44","— trop bien si y a pas cours lundi 😂 qqn sait ?<br>— [[ma sœur a dit que oui je crois]]")],
   tu:[[0,"name","Un blog de potins."],[0,"key","« Il paraît » : ce n'est pas sûr."],[1,"name","Un groupe d'élèves."],[1,"key","« Je crois » : personne ne sait."],[null,null,"Aucun site fiable : on ne peut pas savoir. Va voir l'ENT du collège !"]]},
  {id:"pieuvre-coeurs", t:"La pieuvre a TROIS cœurs !", r:"vrai", s:[
    S("md","animaux-bizarres","Top 5 des animaux les plus BIZARRES 🤡","par Toto","N°3 la pieuvre : [[son cœur est dans sa tête]] lol !!! Un seul cœur comme nous, mais dans la tête 🤡🤡","🔥 TEST : QUEL ANIMAL ES-TU ? 🔥"),
    S("za","pieuvre","Fiche : la pieuvre","Fiche relue par une biologiste","Corps mou, 8 bras couverts de ventouses. [[Elle a 3 cœurs]] : un pour le corps, deux pour les branchies. Son sang est bleu.")],
   tu:[[0,"name","Un site de blagues."],[0,"ad","Des pubs, des tests : pas sérieux."],[1,"name","Une encyclopédie."],[1,"by","Relue par une biologiste."],[1,"key","Elle a bien 3 cœurs."],[null,null,"L'encyclopédie le dit. C'est VRAI."]]},
  {id:"carottes-noir", t:"Manger beaucoup de carottes permet de voir dans le NOIR !", r:"faux", s:[
    S("sj","histoire-carottes","D'où vient l'histoire des carottes ?","Article de Nora Petit · 8 avril","En 1940, l'armée anglaise a raconté que ses pilotes voyaient la nuit grâce aux carottes. [[En vrai, ils avaient un radar secret.]]"),
    S("ho","conseils/vitamines","Bien manger pour ses yeux","Dr Amina Benali, ophtalmologiste · 2 février","La vitamine A aide les yeux à rester en bonne santé. On la trouve dans les carottes, les épinards, les œufs. [[Elle ne donne pas une vision de nuit.]]")],
   tu:[[0,"by","Une journaliste, une date."],[0,"key","L'histoire cachait un radar secret."],[1,"by","Une médecin des yeux."],[1,"key","La carotte ne fait pas voir la nuit."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"muraille-lune", t:"La Grande Muraille de Chine se voit depuis la Lune !", r:"faux", s:[
    S("ob","vue-depuis-la-lune","Que voit-on depuis la Lune ?","Équipe des astronomes · 30 mai","Depuis la Lune, la Terre ressemble à une bille bleue et blanche. [[On voit les océans et les nuages, mais aucune construction humaine.]]"),
    S("wo","50-faits","50 FAITS INCROYABLES 🤯🤯","par MaxWow","N°12 : [[la Grande Muraille est le SEUL monument visible depuis la Lune]] !!! Incroyable non ?? 😱","📱 TÉLÉCHARGE NOTRE APPLI WOW 📱")],
   tu:[[0,"name","Un observatoire : des scientifiques."],[0,"key","Depuis la Lune : aucune construction visible."],[1,"title","Un titre qui crie, avec des émojis."],[1,"ad","Il veut surtout des clics."],[null,null,"On croit l'observatoire. C'est FAUX."]]},
  {id:"coeur-battements", t:"Ton cœur bat environ 100 000 fois par jour !", r:"vrai", s:[
    S("ho","conseils/coeur","Le cœur, un muscle infatigable","Dr Paul Nguyen, cardiologue · 14 mars","Au repos, le cœur bat environ 70 fois par minute. [[Cela fait environ 100 000 battements par jour.]]"),
    S("sj","corps-en-chiffres","Ton corps en chiffres","Article de Léo Martin · 1er octobre","Le cœur d'un enfant bat un peu plus vite que celui d'un adulte. [[En une journée, il bat plus de 100 000 fois.]]")],
   tu:[[0,"by","Un médecin du cœur."],[0,"key","100 000 battements par jour."],[1,"name","Un magazine de sciences."],[1,"key","Même chiffre ici."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"pieces-motdepasse", t:"Pixel Royale offre 5 000 pièces si tu donnes ton mot de passe !", r:"faux", s:[
    X("www.pixel-royale.com/aide/securite","🎮 Pixel Royale — aide officielle",1,"Sécurité de ton compte","Équipe Pixel Royale · mis à jour le 3 mai","L'équipe Pixel Royale [[ne demande jamais ton mot de passe]]. Les pièces s'achètent seulement dans la boutique du jeu."),
    S("pj","arnaques-jeux","Arnaques dans les jeux vidéo : comment les repérer","Enquête de Sarah Diallo · 11 mai","De faux sites promettent des pièces gratuites. [[Ils volent ton mot de passe, puis ton compte.]]")],
   tu:[[0,"name","Le site officiel du jeu."],[0,"key","Le jeu ne demande jamais ton mot de passe."],[1,"by","Une journaliste a enquêté."],[1,"key","Ces offres volent les comptes."],[null,null,"C'est une arnaque. C'est FAUX."]]},
  {id:"piscine-ete", t:"La piscine de Trouville ferme TOUT l'été !", r:"inconnu", s:[
    S("po","piscine","Piscine : c'est la fin ?? 😭","posté par Lulu_plage","[[Quelqu'un m'a dit]] que la piscine fermait tout l'été pour travaux, c'est trop nul !!"),
    TK("trouville_vibes","Vidéo devant la piscine 🏊","12 k","Bon bah [[apparemment]] c'est fermé tout l'été les gars 😩 abonnez-vous")],
   tu:[[0,"name","Un blog de potins."],[0,"key","« Quelqu'un m'a dit » : pas de preuve."],[1,"name","Une vidéo, pas une source."],[1,"key","« Apparemment » : il ne sait pas."],[null,null,"Aucun site fiable : on ne peut pas savoir. Regarde le site de la mairie."]]},
  {id:"chat-dort", t:"Un chat dort plus de 12 heures par jour.", r:"vrai", s:[
    S("za","chat","Fiche : le chat","Fiche relue par une vétérinaire","Le chat est un chasseur de nuit. [[Il dort entre 12 et 16 heures par jour]], souvent en plusieurs siestes."),
    S("md","chats-faineants","Les chats sont-ils FAINÉANTS ?? 😹","par Toto","Mon chat Moustache dort genre 2 heures par jour, donc [[les chats dorment pas beaucoup]] en fait mdr","🐱 CROQUETTES -70 % !!! 🐱")],
   tu:[[0,"name","Une encyclopédie."],[0,"by","Relue par une vétérinaire."],[0,"key","12 à 16 heures de sommeil."],[1,"key","Un seul chat : ce n'est pas une preuve."],[null,null,"On croit l'encyclopédie. C'est VRAI."]]},
  {id:"chewing-gum", t:"Un chewing-gum avalé reste 7 ANS dans le ventre !", r:"faux", s:[
    S("ho","conseils/digestion","Le voyage des aliments dans le corps","Dr Karim Saïd, pédiatre · 9 janvier","Ce qu'on avale traverse l'estomac, puis l'intestin. [[Ce que le corps ne digère pas, comme le chewing-gum, sort en quelques jours.]]"),
    S("sj","digestion","La digestion expliquée","Article de Nora Petit · 20 février","Un repas met entre 1 et 3 jours pour traverser tout le tube digestif. [[Rien ne reste coincé des années.]]")],
   tu:[[0,"by","Un médecin pour enfants."],[0,"key","Le chewing-gum sort en quelques jours."],[1,"name","Un magazine de sciences."],[1,"key","Rien ne reste des années."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"lou-nova", t:"La chanteuse Lou Nova arrête la musique !", r:"inconnu", s:[
    TK("lounova_fan_4ever","💔 C'EST FINI ??","85 k","Lou n'a rien posté depuis 3 jours… [[je pense qu'elle arrête]] 😭😭"),
    S("ic","lou-nova","LOU NOVA : LA FIN ?!","par « Rédaction Choc »","[[D'après une source secrète]], la star arrêterait. Cliquez pour en savoir plus !!!","🎤 PLACES DE CONCERT GRATUITES 🎤")],
   tu:[[0,"name","Une vidéo de fan."],[0,"key","« Je pense » : ce n'est pas une info."],[1,"url","Pas de cadenas."],[1,"key","Une source « secrète » : invérifiable."],[null,null,"Aucun site fiable : on ne peut pas savoir. Il faudrait un vrai journal."]]},
  {id:"foudre", t:"La foudre ne tombe JAMAIS deux fois au même endroit.", r:"faux", s:[
    S("mm","orages","Les orages expliqués","Équipe des météorologues · 6 juin","La foudre frappe souvent les endroits les plus hauts. [[Une grande tour peut être touchée plusieurs fois par an.]]"),
    S("mj","orage","Mes conseils en cas d'orage ⛈️","par Mamie Jo","Comme disait mon grand-père, [[la foudre ne tombe jamais deux fois au même endroit]] : cachez-vous là où elle est déjà tombée !")],
   tu:[[0,"name","Un site de météo."],[0,"key","Une tour peut être touchée plusieurs fois."],[1,"name","Un blog de conseils perso."],[1,"key","« Comme disait mon grand-père » : pas une preuve."],[null,null,"On croit la météo. C'est FAUX."]]},
  {id:"charge-nuit", t:"Charger son téléphone toute la nuit le fait EXPLOSER !", r:"faux", s:[
    S("sj","batterie","Comment marche une batterie ?","Article de Léo Martin · 15 novembre","Une puce dans le téléphone surveille la batterie. [[Quand elle est pleine, la puce coupe la charge.]]"),
    S("pj","batterie-bons-gestes","Batterie : les bons gestes","Article de Sarah Diallo · 2 décembre","Selon les réparateurs de téléphones, [[le danger vient surtout des faux chargeurs pas chers]].")],
   tu:[[0,"name","Un magazine de sciences."],[0,"key","Batterie pleine = la charge s'arrête."],[1,"by","Une journaliste, une date."],[1,"key","Le vrai danger : les faux chargeurs."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"eau-montagne", t:"En haute montagne, l'eau bout à moins de 100 °C.", r:"vrai", s:[
    S("sj","eau-qui-bout","L'eau qui bout","Article de Nora Petit · 4 mars","Au bord de la mer, l'eau bout à 100 °C. [[Plus on monte, plus elle bout à une température basse]] : environ 90 °C à 3 000 m."),
    S("rf","infos-pratiques","Infos pratiques","Le gardien du refuge, à 2 800 m","Ici, les pâtes cuisent plus lentement : [[l'eau bout vers 91 °C]]. Prévoyez du temps pour le repas !")],
   tu:[[0,"name","Un magazine de sciences."],[0,"key","Plus on monte, moins l'eau est chaude."],[1,"by","Le gardien vit à 2 800 m."],[1,"key","Il le voit chaque jour : 91 °C."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"autruche", t:"L'autruche cache sa tête dans le sable quand elle a peur.", r:"faux", s:[
    S("za","autruche","Fiche : l'autruche","Fiche relue par un biologiste","Le plus grand oiseau du monde. Elle court à 70 km/h. [[Quand elle a peur, elle s'enfuit ou se couche au sol.]]"),
    S("md","animaux-peureux","Les animaux les plus PEUREUX 🙈","par Toto","L'autruche est trop peureuse : [[elle met sa tête dans le sable]] pour se cacher lol 🤣","🙈 QUIZ : ES-TU PEUREUX ? 🙈")],
   tu:[[0,"name","Une encyclopédie."],[0,"key","Elle s'enfuit ou se couche."],[1,"name","Un site de blagues."],[1,"ad","Des quiz et des pubs."],[null,null,"On croit l'encyclopédie. C'est FAUX."]]},
  {id:"fc-milliard", t:"Le FC Trouville achète un joueur 1 MILLIARD d'euros !", r:"inconnu", s:[
    S("ff","transfert","Transfert de malade ???","message de ZizouDu62","[[Mon pote qui connaît le cousin du coach]] dit qu'on signe un joueur à 1 milliard !!!"),
    SG("Supporters FCT 🔥","Le transfert du siècle ?","messages de @fct_ultra et @nono59","— 1 milliard ??? source ??<br>— [[tkt c'est sûr]] 😎")],
   tu:[[0,"name","Un forum : n'importe qui écrit."],[0,"key","Le pote du cousin… : une rumeur."],[1,"name","Un groupe de supporters."],[1,"key","« Tkt » : aucune preuve."],[null,null,"Aucun site fiable : on ne peut pas savoir. Regarde le site du club."]]},
  {id:"dauphin-oeil", t:"Le dauphin dort avec un œil ouvert.", r:"vrai", s:[
    S("wo","dauphins","LES DAUPHINS NE DORMENT JAMAIS 🤯","par MaxWow","[[Les dauphins ne dorment JAMAIS de leur vie]], c'est prouvé !!! Partage si tu savais pas !","🐬 NAGE AVEC LES DAUPHINS : 1 € 🐬"),
    S("za","dauphin","Fiche : le dauphin","Fiche relue par une biologiste marine","Le dauphin doit remonter pour respirer. [[Pour dormir, il repose une moitié de son cerveau à la fois et garde un œil ouvert.]]")],
   tu:[[0,"title","Un titre qui crie."],[0,"key","« C'est prouvé » … sans preuve."],[1,"name","Une encyclopédie."],[1,"key","Un œil ouvert pendant le sommeil."],[null,null,"On croit l'encyclopédie. C'est VRAI."]]},
  {id:"chaleur-45", t:"Il fera 45 °C à Trouville samedi !", r:"inconnu", s:[
    S("ic","canicule","CANICULE DE L'ENFER 🔥🔥","par « Rédaction Choc »","[[Selon certains]], il pourrait faire 45 °C samedi !!! Préparez-vous au PIRE !!!","❄️ CLIMATISEUR -80 % ❄️"),
    TK("meteo_du_kevin","Ma météo à moi ☀️","3 k","Moi je sens qu'il va faire [[genre 45 degrés]] samedi, faites-moi confiance 😎")],
   tu:[[0,"url","Pas de cadenas."],[0,"key","« Selon certains » : qui ?"],[1,"name","Une vidéo perso."],[1,"key","« Je sens » : ce n'est pas une prévision."],[null,null,"Aucun site fiable : on ne peut pas savoir. Regarde un vrai site de météo."]]},
  {id:"soda-dent", t:"Un soda fait DISPARAÎTRE une dent en une nuit !", r:"faux", s:[
    S("ho","conseils/dents","Les dents et le sucre","Dr Léa Roux, dentiste · 7 septembre","Les boissons sucrées et acides abîment l'émail des dents [[petit à petit, au fil des années]]. Brosse-toi les dents 2 fois par jour."),
    S("bz","experience-dent","EXPÉRIENCE CHOC 😱🦷","par « Le Boss du Buzz » 😎","J'ai mis une dent dans du soda : [[le lendemain, elle avait DISPARU]] !!! Partagez !!!","🎁 GAGNE UN TÉLÉPHONE ! CLIQUE ICI 🎁")],
   tu:[[0,"by","Une dentiste."],[0,"key","Les dents s'abîment en plusieurs années."],[1,"url","Pas de cadenas."],[1,"q","« Partagez !!! » : il veut des clics."],[null,null,"On croit la dentiste. C'est FAUX."]]},
  {id:"girafe-cou", t:"La girafe a autant d'os dans le cou que l'humain : 7 !", r:"vrai", s:[
    S("za","girafe","Fiche : la girafe","Fiche relue par un biologiste","Son cou mesure jusqu'à 2 mètres. [[Il a seulement 7 vertèbres, comme le nôtre]] : elles sont juste très longues."),
    S("mu","galerie-mammiferes","La galerie des squelettes","Texte de la paléontologue du muséum","Presque tous les mammifères ont [[7 vertèbres dans le cou]] : la souris, l'humain… et la girafe !")],
   tu:[[0,"name","Une encyclopédie."],[0,"key","7 vertèbres, très longues."],[1,"name","Un muséum : des spécialistes."],[1,"key","7 vertèbres pour presque tous."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"poisson-memoire", t:"Le poisson rouge a une mémoire de 3 secondes.", r:"faux", s:[
    S("sj","poissons-intelligents","Les poissons sont-ils malins ?","Article de Nora Petit · 22 mars","Des chercheurs ont appris à des poissons rouges à pousser un levier pour avoir à manger. [[Ils s'en souvenaient encore des mois plus tard.]]"),
    S("md","animaux-betes","Les animaux les plus BÊTES 🐟","par Toto","Le poisson rouge [[oublie tout en 3 secondes]], c'est pour ça qu'il tourne en rond lol","🐠 AQUARIUM GÉANT À GAGNER 🐠")],
   tu:[[0,"name","Un magazine de sciences."],[0,"key","Il se souvient pendant des mois."],[1,"name","Un site de blagues."],[1,"key","Aucune expérience, juste une blague."],[null,null,"On croit le magazine. C'est FAUX."]]},
  {id:"chocolat-chien", t:"Le chocolat est dangereux pour les chiens.", r:"vrai", s:[
    S("vt","aliments-interdits","Les aliments interdits pour les chiens","Dr Hugo Lambert, vétérinaire · 18 avril","Raisin, oignon, chocolat… [[Le chocolat contient une substance toxique pour le chien.]] Même un petit morceau peut le rendre malade."),
    S("za","chien","Fiche : le chien","Fiche relue par une vétérinaire","Le chien a un odorat 10 000 fois plus fin que le nôtre. Attention : [[le chocolat est un poison pour lui]].")],
   tu:[[0,"by","Un vétérinaire."],[0,"key","Le chocolat est toxique pour le chien."],[1,"name","Une encyclopédie."],[1,"key","Même info ici."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"cactus-eau", t:"Le cactus garde de l'eau dans sa tige.", r:"vrai", s:[
    S("jb","plantes-du-desert","Les plantes du désert","Texte des jardiniers du jardin botanique","Dans le désert, il pleut très peu. [[Le cactus garde l'eau dans sa tige épaisse]] et ses épines limitent les pertes."),
    S("mj","plantes","Mes plantes chéries 🌵","par Mamie Jo","Le cactus, [[il faut l'arroser tous les jours]], sinon il meurt de soif, croyez-moi !")],
   tu:[[0,"name","Un jardin botanique : des spécialistes."],[0,"key","L'eau est gardée dans la tige."],[1,"name","Un blog perso."],[1,"key","« Croyez-moi » : pas une preuve."],[null,null,"On croit le jardin botanique. C'est VRAI."]]},
  {id:"musique-forte", t:"La musique trop forte peut abîmer les oreilles pour toujours.", r:"vrai", s:[
    S("ho","conseils/oreilles","Protéger ses oreilles","Dr Sophie Martin, ORL · 21 juin","Le bruit très fort abîme de petites cellules dans l'oreille. [[Ces cellules ne repoussent pas]] : la perte d'audition peut être définitive."),
    S("pj","casque-volume","Casque et écouteurs : attention au volume","Article de Sarah Diallo · 25 juin","Les médecins conseillent de ne pas dépasser la moitié du volume. [[Écouter trop fort, trop longtemps, peut rendre sourd.]]")],
   tu:[[0,"by","Une médecin des oreilles."],[0,"key","Les cellules ne repoussent pas."],[1,"name","Un journal pour les jeunes."],[1,"key","Trop fort peut rendre sourd."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"tele-pres", t:"Regarder la télé de trop près abîme les yeux pour TOUJOURS.", r:"faux", s:[
    S("ho","conseils/tele","Télé, tablette : à quelle distance ?","Dr Amina Benali, ophtalmologiste · 10 octobre","S'asseoir près de la télé peut fatiguer les yeux. [[Cela ne les abîme pas pour toujours]] : une pause suffit."),
    S("ic","tele-danger","TÉLÉ : LE DANGER CACHÉ ☠️","par « Rédaction Choc »","Les écrans envoient des rayons qui [[brûlent les yeux pour toujours]] !!! Reculez !!!","👓 LUNETTES ANTI-RAYONS : 99 € 👓")],
   tu:[[0,"by","Une médecin des yeux."],[0,"key","La fatigue passe avec une pause."],[1,"url","Pas de cadenas."],[1,"ad","Il vend des lunettes : il veut te faire peur."],[null,null,"On croit la médecin. C'est FAUX."]]},
  {id:"chauve-souris", t:"Les chauves-souris sont aveugles.", r:"faux", s:[
    S("za","chauve-souris","Fiche : la chauve-souris","Fiche relue par une biologiste","Elle chasse la nuit. Elle se repère avec l'écho de ses cris. [[Elle voit aussi avec ses yeux.]]"),
    S("wo","animaux-aveugles","Les animaux AVEUGLES 🦇","par MaxWow","[[Aveugle comme une chauve-souris]] : elles ne voient RIEN du tout !! 🤯","📱 TÉLÉCHARGE NOTRE APPLI WOW 📱")],
   tu:[[0,"name","Une encyclopédie."],[0,"key","Elle voit avec ses yeux."],[1,"key","Une expression, pas une preuve."],[1,"ad","Il veut surtout des clics."],[null,null,"On croit l'encyclopédie. C'est FAUX."]]},
  {id:"manchots-nord", t:"Les manchots vivent au pôle Nord.", r:"faux", s:[
    S("za","manchot-empereur","Fiche : le manchot empereur","Fiche relue par un biologiste","[[Il vit en Antarctique, près du pôle Sud.]] Il ne vole pas mais nage très bien."),
    S("pc","nord-et-sud","Pôle Nord, pôle Sud : les différences","Équipe des scientifiques polaires","Au pôle Nord vivent l'ours blanc et le phoque. [[Il n'y a aucun manchot au pôle Nord.]]")],
   tu:[[0,"name","Une encyclopédie."],[0,"key","Il vit près du pôle Sud."],[1,"by","Des scientifiques des pôles."],[1,"key","Aucun manchot au pôle Nord."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"soleil-etoile", t:"Le Soleil est une étoile.", r:"vrai", s:[
    S("ob","le-soleil","Le Soleil","Équipe des astronomes · 21 mars","[[Le Soleil est une étoile]], comme celles qu'on voit la nuit. Il nous paraît plus gros car il est beaucoup plus près."),
    S("sj","etoiles","Les étoiles, des boules de feu ?","Article de Léo Martin · 3 août","Une étoile est une énorme boule de gaz très chaude. [[L'étoile la plus proche de nous, c'est le Soleil.]]")],
   tu:[[0,"name","Un observatoire."],[0,"key","Le Soleil est une étoile."],[1,"name","Un magazine de sciences."],[1,"key","L'étoile la plus proche : le Soleil."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"aimant-photos", t:"Un aimant posé sur ton téléphone EFFACE tes photos !", r:"faux", s:[
    S("sj","memoire-telephone","Où sont rangées tes photos ?","Article de Nora Petit · 9 septembre","Dans un téléphone, les photos sont gardées sur une puce de mémoire. [[Un aimant de frigo ne peut pas les effacer.]]"),
    S("pj","coques-aimant","Les coques à aimant : bonne idée ?","Article de Sarah Diallo · 12 septembre","Ces coques tiennent bien sur le tableau de bord. [[Les photos sont rangées dans une mémoire que les aimants n'effacent pas.]]")],
   tu:[[0,"name","Un magazine de sciences."],[0,"key","L'aimant n'efface pas la puce."],[1,"by","Une journaliste, une date."],[1,"key","Même info ici."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"cantine-frites", t:"La cantine servira des frites TOUS les jours le mois prochain !", r:"inconnu", s:[
    SG("5eA","Le menu du mois prochain","messages de @sam.5a et @jade_59","— frites tous les jours le mois pro 🍟🍟<br>— t'as vu ça où ?<br>— [[je sais plus]] 😅"),
    S("po","cantine","Cantine : le menu de rêve ?","posté par Gourmand_59","[[On raconte]] que la cantine va servir des frites tous les jours !!")],
   tu:[[0,"name","Un groupe d'élèves."],[0,"key","« Je sais plus » : aucune source."],[1,"name","Un blog de potins."],[1,"key","« On raconte » : une rumeur."],[null,null,"Aucun site fiable : on ne peut pas savoir. Les menus sont sur l'ENT."]]},
  {id:"bus-mercredi", t:"Le bus scolaire ne passera plus le mercredi !", r:"inconnu", s:[
    S("po","bus","Bus scolaire : la galère ?","posté par Kev_du_93","[[Il paraît]] que le bus ne passera plus le mercredi, faudra venir à pied 😤"),
    S("fa","bus-mercredi","Bus du mercredi supprimé ?","message de Nina_2011","Quelqu'un est au courant ? [[Je trouve rien nulle part]]…")],
   tu:[[0,"name","Un blog de potins."],[0,"key","« Il paraît » : pas sûr."],[1,"name","Un forum : une question."],[1,"key","Elle ne trouve aucune source."],[null,null,"Aucun site fiable : on ne peut pas savoir. Regarde le site des transports."]]},
  {id:"film-goupil", t:"Un film « Agent Goupil » sort au cinéma à Noël !", r:"inconnu", s:[
    TK("cine_rumeurs","🎬 FILM AGENT GOUPIL ?!","40 k","[[Je suis presque sûr]] que le film sort à Noël, j'ai vu une affiche !! 🎬🦊"),
    S("bz","fuite-film","FUITE !!! LE FILM DE L'ANNÉE 🔥","par « Le Boss du Buzz » 😎","[[Une affiche aurait fuité]]… Vraie ou fausse ? Cliquez !!!","🍿 POP-CORN GRATUIT À VIE 🍿")],
   tu:[[0,"name","Une vidéo de rumeurs."],[0,"key","« Presque sûr » : pas sûr du tout."],[1,"url","Pas de cadenas."],[1,"key","« Aurait fuité » : rien de vérifié."],[null,null,"Aucun site fiable : on ne peut pas savoir. Il faudrait le site du film."]]},
  {id:"pixelkart-gratuit", t:"Le jeu Pixel Kart 9 sera GRATUIT pour tous demain !", r:"inconnu", s:[
    SG("Gamers 4eB 🎮","Pixel Kart gratuit ???","messages de @lucas_kart et @mia.gg","— Pixel Kart 9 gratuit demain !!!<br>— source ?<br>— [[mon frère l'a dit]]"),
    X("code-gratuit-jeux.net/pixel-kart","🎁 CODES GRATUITS 100 % 🎁",0,"PIXEL KART 9 OFFERT ?!","par « GameMaster »","[[Rumeur]] : Pixel Kart 9 offert ! Entre ton pseudo et ton mot de passe pour être prévenu !!","🎮 GÉNÉRATEUR DE CODES 🎮",{nl:1,sh:1})],
   tu:[[0,"key","« Mon frère l'a dit » : pas une source."],[1,"url","Pas de cadenas."],[1,"key","Une rumeur… et il veut ton mot de passe !"],[null,null,"Aucune source fiable : on ne peut pas savoir. Et ne donne jamais ton mot de passe !"]]},
  {id:"escargot-dents", t:"L'escargot a des milliers de dents !", r:"vrai", s:[
    S("md","animaux-sans-dents","Les animaux sans dents 🦷❌","par Toto","Les oiseaux, les tortues… et les escargots bien sûr : [[ils ont 0 dent]] mdr","🔥 TEST : QUEL ANIMAL ES-TU ? 🔥"),
    S("za","escargot","Fiche : l'escargot","Fiche relue par une biologiste","L'escargot mange des feuilles avec sa langue râpeuse. [[Elle est couverte de milliers de minuscules dents.]]")],
   tu:[[0,"name","Un site de blagues."],[0,"key","« Bien sûr » … sans rien vérifier."],[1,"name","Une encyclopédie."],[1,"key","Des milliers de minuscules dents."],[null,null,"On croit l'encyclopédie. C'est VRAI."]]},
  {id:"fourmi-force", t:"Une fourmi peut porter plusieurs fois son poids.", r:"vrai", s:[
    S("za","fourmi","Fiche : la fourmi","Fiche relue par un biologiste","La fourmi est minuscule mais très forte : [[elle peut porter 10 à 50 fois son poids]]."),
    S("wo","fourmis-voitures","Les fourmis soulèvent des VOITURES 🤯🐜","par MaxWow","[[Une fourmi géante pourrait soulever une voiture]] !!! Incroyable !! Partage !!","📱 TÉLÉCHARGE NOTRE APPLI WOW 📱")],
   tu:[[0,"name","Une encyclopédie."],[0,"key","10 à 50 fois son poids."],[1,"title","Un titre qui exagère."],[1,"ad","Il veut surtout des clics."],[null,null,"On croit l'encyclopédie. C'est VRAI."]]},
  {id:"bebe-os", t:"Un bébé a plus d'os qu'un adulte !", r:"vrai", s:[
    S("ho","conseils/squelette","Le squelette de bébé","Dr Karim Saïd, pédiatre · 5 mai","À la naissance, un bébé a environ 300 os. [[Certains se soudent en grandissant]] : un adulte n'en a plus que 206."),
    S("sj","squelette","Ton squelette grandit avec toi","Article de Léo Martin · 11 mai","[[Un adulte a 206 os, un bébé en a presque 300.]] Les os du crâne, par exemple, se collent ensemble.")],
   tu:[[0,"by","Un médecin pour enfants."],[0,"key","Les os se soudent en grandissant."],[1,"name","Un magazine de sciences."],[1,"key","300 os chez le bébé, 206 chez l'adulte."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"tortue-carapace", t:"La tortue peut sortir de sa carapace.", r:"faux", s:[
    S("za","tortue","Fiche : la tortue","Fiche relue par une vétérinaire","[[Sa carapace est soudée à son squelette]] : elle fait partie de son corps. Elle grandit avec elle."),
    S("md","dessins-animes","Mes dessins animés préférés 🐢","par Toto","Dans mon dessin animé, [[la tortue sort de sa carapace]] pour aller à la plage 🐢🏖️ trop mignon !")],
   tu:[[0,"name","Une encyclopédie."],[0,"key","La carapace fait partie du squelette."],[1,"key","Un dessin animé, ce n'est pas la réalité."],[null,null,"On croit l'encyclopédie. C'est FAUX."]]},
  {id:"sms-gagnant", t:"Ce SMS t'offre VRAIMENT un téléphone : clique vite !", r:"faux", s:[
    S("np","faux-sms","Les faux SMS « Vous avez gagné »","Fiche conseil · mise à jour le 2 mai","Ces SMS donnent un lien vers un faux site. [[Il demande de payer « les frais d'envoi » avec une carte bancaire.]]"),
    S("pj","faux-concours","Faux concours : 3 signes qui ne trompent pas","Article de Sarah Diallo · 6 mai","1. Tu n'as joué à aucun concours. 2. On te presse. 3. On demande de l'argent. [[Si tu vois ces signes, c'est une arnaque.]]")],
   tu:[[0,"name","Un site d'aide contre les arnaques."],[0,"key","Le faux site demande de l'argent."],[1,"by","Une journaliste, une date."],[1,"key","Ces signes = arnaque."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"sortie-parc", t:"Le collège offre une sortie GRATUITE au parc d'attractions !", r:"inconnu", s:[
    SG("6eC","Sortie de fin d'année","messages de @zoe.6c et @adam_59","— sortie au parc gratuite pour tout le monde !!!<br>— [[qui a dit ça ?]]<br>— jsp 🤷"),
    S("po","sortie","Une sortie de rêve ?","posté par Zoé_sun","[[J'ai entendu dans le couloir]] qu'il y aurait une sortie gratuite au parc d'attractions !!")],
   tu:[[0,"name","Un groupe d'élèves."],[0,"key","Personne ne sait d'où ça vient."],[1,"name","Un blog de potins."],[1,"key","« Entendu dans le couloir » : une rumeur."],[null,null,"Aucun site fiable : on ne peut pas savoir. Demande au collège ou regarde l'ENT."]]}
  ];

  var HEROIQUE=[
  {id:"wifi-tete", t:"Une étude prouve que le Wi-Fi du collège donne mal à la tête aux élèves.", r:"faux", m:"Scoopz · partagé par « Institut Ondes Libres » · 📢 41 006 partages", s:[
    S("ol","danger","Les ondes, ce danger silencieux","Rédaction · « ce que les médias ne vous disent pas »","Notre étude, [[menée auprès de 12 élèves]], montre plus de maux de tête. Les autorités préfèrent se taire… Protégez vos enfants.","🛡️ Patch anti-ondes : 29,90 €"),
    S("as","ondes","Ondes et santé : notre rapport","Rapport public · 14 janvier","Nous avons relu 230 études. Aux niveaux mesurés dans les écoles, [[aucun effet des ondes sur la santé n'a été prouvé]]."),
    S("pj","enquete/patchs","Les patchs « anti-ondes », un business qui marche","Enquête de Sarah Diallo · 8 février","Des sites vendent des patchs anti-ondes à 30 €. [[Les scientifiques interrogés expliquent qu'ils ne servent à rien.]]")],
   tu:[[0,"by","« Ce que les médias ne disent pas » : méfiance !"],[0,"key","12 élèves seulement : c'est trop peu."],[0,"ad","Il vend un patch : il veut ton argent."],[1,"name","Un organisme public."],[1,"key","230 études : aucun effet prouvé."],[2,"by","Une journaliste, une date."],[null,null,"Les sites fiables : pas de danger prouvé. C'est FAUX."]]},
  {id:"lune-studio", t:"Les premiers pas sur la Lune (1969) ont été filmés dans un studio.", r:"faux", m:"Scoopz · vidéo « LA PREUVE » · 📢 87 540 partages", s:[
    S("me","apollo-11","Apollo 11, juillet 1969","Texte du conservateur du musée","Neil Armstrong et Buzz Aldrin marchent sur la Lune. [[Ils rapportent 22 kg de roches]], étudiées depuis par des laboratoires du monde entier."),
    S("vc","questions","Les questions qu'on n'a pas le droit de poser","auteur : « Le Réveillé »","Pourquoi le drapeau semble-t-il flotter sans vent ? Pourquoi aucune étoile dans le ciel ? Réfléchissez par vous-même…"),
    S("sj","photo-espace","Photographier dans l'espace","Article de Léo Martin · 20 juillet","Sur la Lune, le Soleil éclaire très fort le sol. L'appareil photo règle sa lumière sur ce sol clair : [[les étoiles, trop faibles, n'apparaissent pas]].")],
   tu:[[0,"name","Un musée : des spécialistes."],[0,"key","Ils ont rapporté de vraies roches."],[1,"by","Un pseudo : on ne sait pas qui écrit."],[1,"q","Des questions… mais aucune preuve."],[2,"key","Voilà pourquoi : pas d'étoiles sur les photos."],[null,null,"Les sites fiables expliquent tout. C'est FAUX."]]},
  {id:"miel-eternel", t:"Le miel peut se garder des centaines d'années sans pourrir.", r:"vrai", s:[
    S("nd","miel","Notre miel bio d'exception","Conseils de « Coach Mélo »","Les miels du supermarché sont pleins de sucre ajouté et s'abîment vite. [[Seul notre miel garde tous ses bienfaits.]]","🍯 Miel magique : -50 % aujourd'hui"),
    S("sj","le-miel","Le miel, un aliment à part","Article de Nora Petit · 2 avril","Le miel contient très peu d'eau et beaucoup de sucre : [[les microbes ne peuvent pas y vivre]]. Bien fermé, il se garde très longtemps."),
    S("eg","vie-quotidienne","La vie quotidienne en Égypte ancienne","Fiche du musée","Dans les tombes, on a retrouvé du pain, des fruits secs et [[des pots de miel vieux de plus de 3 000 ans, encore en bon état]].")],
   tu:[[0,"url","« .shop » : c'est une boutique."],[0,"key","Elle veut vendre SON miel."],[1,"key","Les microbes ne peuvent pas vivre dans le miel."],[2,"key","Du miel de 3 000 ans, encore bon !"],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"cereales-interdites", t:"Les céréales Croc-Crousti seront interdites en France le mois prochain.", r:"inconnu", s:[
    S("ad","exclusif","EXCLUSIF : un produit bientôt retiré des rayons ?","Rédaction · pas de date","[[Selon nos informations]], une célèbre marque de céréales pourrait avoir des ennuis. Plus de détails bientôt."),
    TK("foodmaster","Mes réserves de céréales 🥣🔥 #interdit","1,2 M","Je fais des réserves de Croc-Crousti avant qu'il soit trop tard !!! 🥣🔥"),
    S("fp","sujet/8812","Croc-Crousti interdit ??","message de MamanDe3","Quelqu'un a une source ? [[Je ne trouve rien sur les sites officiels.]]")],
   tu:[[0,"by","Pas d'auteur, pas de date."],[0,"key","« Selon nos informations » : aucune preuve."],[1,"by","Beaucoup de vues, ça ne veut pas dire vrai."],[2,"key","Même ce parent ne trouve rien d'officiel."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]},
  {id:"trainees-avions", t:"Les traînées blanches des avions sont des produits chimiques pour contrôler la météo.", r:"faux", m:"Scoopz · partagé par « Ciel Sous Surveillance » · 📢 63 210 partages", s:[
    X("www.ciel-sous-surveillance.org/traces","🛩️ Ciel Sous Surveillance",0,"Ce qu'on vaporise au-dessus de nos têtes","Collectif anonyme · « ouvrez les yeux »","[[Pourquoi certaines traînées restent-elles des heures ?]] Les autorités refusent de répondre. Faites vos propres recherches.","📘 Notre livre-enquête : 19 €"),
    S("mm","traces-avions","Pourquoi les avions laissent des traces blanches","Équipe des météorologues · 2 mars","Les moteurs rejettent de la vapeur d'eau très chaude. [[Dans l'air glacé, elle se change en minuscules cristaux de glace]] : comme ta buée en hiver."),
    S("sj","air-en-altitude","Là-haut, l'air change chaque jour","Article de Léo Martin · 9 mars","[[Quand l'air est humide, les traînées restent longtemps. Quand il est sec, elles disparaissent vite.]]")],
   tu:[[0,"by","Anonyme, « ouvrez les yeux » : méfiance."],[0,"key","Une question… sans réponse ni preuve."],[0,"ad","Il vend un livre."],[1,"key","Les traînées : de la glace."],[2,"key","Elles restent quand l'air est humide."],[null,null,"Les sites fiables expliquent tout. C'est FAUX."]]},
  {id:"cerveau-10", t:"Nous n'utilisons que 10 % de notre cerveau.", r:"faux", s:[
    X("www.boost-cerveau-academy.com/methode","🧠 Boost Cerveau Academy",0,"Réveillez les 90 % qui dorment !","Méthode du coach Alex","[[Vous n'utilisez que 10 % de votre cerveau.]] Avec notre méthode, débloquez le reste !","🎧 Méthode complète : 49 €"),
    TK("mindset_hacker","3 secrets du cerveau 🤯","2 M","Les savants l'ont dit : [[on utilise que 10 %]] ! Imagine si on utilisait 100 %…"),
    S("ho","conseils/cerveau","Comment fonctionne le cerveau ?","Dr Clara Petit, neurologue · 17 octobre","Les images du cerveau montrent que [[toutes ses parties travaillent]], à des moments différents. Même quand on dort, il reste actif.")],
   tu:[[0,"ad","Il vend une méthode : il a intérêt à te convaincre."],[1,"key","« Les savants l'ont dit » : lesquels ?"],[2,"by","Une médecin du cerveau."],[2,"key","Toutes les parties travaillent."],[null,null,"On croit la médecin. C'est FAUX."]]},
  {id:"terre-plate", t:"La Terre est plate : la preuve, l'horizon est tout droit.", r:"faux", m:"Scoopz · vidéo « OUVREZ LES YEUX » · 📢 52 900 partages", s:[
    S("vc","horizon","L'horizon est plat : regardez !","auteur : « Le Réveillé »","Regardez la mer : l'horizon est tout droit. [[Pourquoi ne voit-on pas la courbe ?]] Réfléchissez…"),
    S("ob","eclipses-de-lune","Les éclipses de Lune","Équipe des astronomes · 28 septembre","Pendant une éclipse de Lune, l'ombre de la Terre passe sur la Lune. [[Cette ombre est toujours ronde.]]"),
    S("sj","horizon","Pourquoi l'horizon paraît plat","Article de Nora Petit · 4 octobre","La Terre est très grande : [[sa courbe ne se voit pas à hauteur d'homme]]. En avion, très haut, on commence à la voir.")],
   tu:[[0,"by","Un pseudo."],[0,"key","Une question n'est pas une preuve."],[1,"key","L'ombre de la Terre est ronde."],[2,"key","La Terre est trop grande pour voir sa courbe."],[null,null,"Les sites fiables expliquent tout. C'est FAUX."]]},
  {id:"turbo-notes", t:"Une étude montre que la boisson Turbo+ fait gagner 3 points de moyenne.", r:"faux", m:"Scoopz · partagé par « Turbo+ » · 📢 23 400 partages", s:[
    X("www.turboplus-officiel.com","⚡ Turbo+ (site de la marque)",0,"Turbo+, la boisson des champions de l'école","Service communication Turbo+","[[Notre étude]] sur 20 élèves : +3 points de moyenne ! Turbo+, le carburant de ta réussite.","🛒 Pack de 12 canettes : 15 €"),
    TK("studygirl_lea","Ma routine révisions ⚡","800 k","Depuis que je bois Turbo+, j'ai de meilleures notes je vous jure 💯 [[#partenariat]]"),
    S("ho","conseils/boissons-energisantes","Les boissons énergisantes et les jeunes","Dr Karim Saïd, pédiatre · 13 novembre","Elles contiennent beaucoup de sucre et de caféine : on dort mal. [[Le manque de sommeil fait baisser l'attention en classe.]]")],
   tu:[[0,"name","Le site de la marque : elle veut vendre."],[0,"key","L'étude vient de la marque elle-même."],[1,"key","#partenariat : elle est payée pour en parler."],[2,"by","Un médecin pour enfants."],[2,"key","Moins de sommeil, moins d'attention."],[null,null,"Seul le médecin est fiable. C'est FAUX."]]},
  {id:"sucre-excite", t:"Le sucre rend les enfants surexcités.", r:"faux", s:[
    X("www.mamans-zen.blog/anniversaire","🌸 Mamans Zen",0,"Anniversaire : le sucre, cet ennemi !","Sophie, maman de 3 enfants","[[Chaque fois que mes enfants mangent des bonbons, ils deviennent intenables !]] Le sucre, c'est de la dynamite."),
    S("sj","experience-sucre","Une expérience étonnante sur le sucre","Article de Léo Martin · 6 juin","Des chercheurs ont donné à des enfants soit du sucre, soit une boisson sans sucre, sans leur dire laquelle. [[Leur comportement était le même.]]"),
    S("ho","conseils/sucre","Le sucre et la santé","Dr Karim Saïd, pédiatre · 15 juin","Trop de sucre abîme les dents et fait prendre du poids. [[Les études n'ont pas montré qu'il rend les enfants plus agités.]]")],
   tu:[[0,"by","Une maman : son avis, pas une étude."],[0,"key","Ses enfants, à une fête : ça ne prouve rien."],[1,"key","Avec ou sans sucre : même comportement."],[2,"key","Le médecin le confirme."],[null,null,"C'est l'ambiance de la fête, pas le sucre. C'est FAUX."]]},
  {id:"banane-radio", t:"La banane est un tout petit peu radioactive.", r:"vrai", s:[
    S("sj","radioactivite","La radioactivité, c'est partout","Article de Nora Petit · 19 janvier","Il y a un peu de radioactivité naturelle partout : dans l'air, les roches… [[La banane en contient un tout petit peu, à cause de son potassium.]]"),
    X("www.radioprotection-pixels.fr/chiffres","☢️ Institut de radioprotection",1,"Radioactivité naturelle : les chiffres","Fiche publique · 1er février","Une banane apporte une dose très faible. [[Il faudrait en manger des millions d'un coup pour être en danger.]]"),
    X("www.bio-pur-et-sain.shop","🍃 Bio Pur et Sain",0,"Nos fruits 100 % purs","Équipe Bio Pur","Nos fruits sont cultivés sans aucun produit : [[zéro radioactivité garantie]] !","🧺 Panier découverte : 35 €")],
   tu:[[0,"key","La banane contient un peu de radioactivité."],[1,"name","Un institut public."],[1,"key","Une dose très faible, sans danger."],[2,"url","« .shop » : une boutique."],[2,"key","« Zéro garanti » : impossible, elle est partout."],[null,null,"2 sites fiables. C'est VRAI (et sans danger)."]]},
  {id:"asteroide", t:"Un astéroïde va frapper la Terre l'an prochain : c'est la fin du monde !", r:"faux", s:[
    S("fm","asteroide-x24","L'astéroïde X-24 : ce qu'on ne vous dit pas","par « Prophète Max »","[[Les signes sont clairs]] : l'an prochain sera la dernière année. Préparez votre kit de survie.","🎒 Kit de survie : 89 €"),
    S("ob","asteroides","Surveiller le ciel : les astéroïdes","Équipe des astronomes · 10 avril","Des télescopes suivent des milliers d'astéroïdes. [[Aucun ne menace la Terre dans les 100 prochaines années.]]"),
    S("sj","asteroide","Qu'est-ce qu'un astéroïde ?","Article de Léo Martin · 15 avril","Ce sont des rochers qui tournent autour du Soleil. [[L'astéroïde X-24 passera à 5 millions de km de la Terre]], 13 fois plus loin que la Lune.")],
   tu:[[0,"by","Un « prophète », pas un savant."],[0,"ad","Il vend des kits : la peur lui rapporte."],[1,"key","Aucun danger pendant 100 ans."],[2,"key","X-24 passera très loin."],[null,null,"Les sites fiables rassurent. C'est FAUX."]]},
  {id:"tresor-champ", t:"Un collégien a trouvé un trésor de pièces anciennes dans un champ.", r:"vrai", s:[
    S("mh","expo-tresor","Nouvelle exposition : le trésor du champ des Saules","Le directeur du musée · 3 juin","[[Trouvé par Léo, 13 ans, avec un détecteur de métaux]], ce trésor compte 600 pièces d'argent du Moyen Âge."),
    S("pj","ado-archeologue","Un ado archéologue malgré lui","Article de Sarah Diallo · 5 juin","[[Léo a tout de suite prévenu la mairie]], comme le veut la loi. Des archéologues ont ensuite fouillé le champ."),
    X("www.chasseurs-de-tresors-secrets.com","💰 Chasseurs de Trésors Secrets",0,"Les trésors cachés près de chez vous !","par « Indy_du_29 »","Des milliers de trésors attendent dans nos champs ! [[Achetez notre carte secrète]] et devenez riche !","🗺️ Carte secrète : 25 €")],
   tu:[[0,"by","Le directeur du musée."],[0,"key","Le musée expose le trésor de Léo."],[1,"key","Un journal raconte la même histoire."],[2,"key","Ce site veut surtout vendre une carte."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"pyramides-aliens", t:"Les pyramides d'Égypte ont été construites par des extraterrestres.", r:"faux", s:[
    S("av","pyramides","Les pyramides : impossibles pour des humains ?","par « Zeta »","Des blocs de 2 tonnes, sans machines ? [[Impossible sans une aide venue d'ailleurs…]]"),
    S("eg","construction","La construction des pyramides","Fiche du musée","On a retrouvé [[le village des ouvriers]] près des pyramides : leurs maisons, leurs outils, leurs tombes."),
    S("sj","blocs","Comment déplacer un bloc de 2 tonnes ?","Article de Nora Petit · 12 janvier","Des dessins égyptiens montrent des ouvriers qui tirent des blocs sur des traîneaux. [[Ils mouillaient le sable pour que ça glisse mieux.]]")],
   tu:[[0,"by","Un pseudo."],[0,"key","« Impossible » … sans aucune preuve."],[1,"key","On a trouvé le village des ouvriers."],[2,"key","On sait comment ils tiraient les blocs."],[null,null,"Les sites fiables montrent les ouvriers. C'est FAUX."]]},
  {id:"vacances-ete", t:"Les vacances d'été seront supprimées l'an prochain.", r:"inconnu", s:[
    S("ad","vacances","Les vacances d'été bientôt raccourcies ?","Rédaction · pas de date","[[Selon une source anonyme]], le gouvernement réfléchirait à changer les vacances."),
    TK("prof_rigolo","😱 PLUS DE VACANCES ?!","3 M","Les gars c'est pas une blague… [[enfin je crois]] 😂 #vacances"),
    S("fp","sujet/9120","Vacances supprimées ??","message de MamanDe3","[[Quelqu'un a un lien officiel ?]] Je ne trouve rien sur le site du ministère.")],
   tu:[[0,"by","Pas d'auteur, pas de date."],[0,"key","Une source anonyme : invérifiable."],[1,"key","« Enfin je crois » : il n'en sait rien."],[2,"key","Aucun lien officiel trouvé."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]},
  {id:"vaccins-puce", t:"Les vaccins contiennent une puce pour nous suivre.", r:"faux", s:[
    X("www.liberte-sante-verite.org/injections","🕊️ Liberté Santé Vérité",0,"Ce qu'ils injectent vraiment","Collectif « Citoyens éveillés »","[[Pourquoi les labos refusent-ils de tout montrer ?]] Une puce minuscule pourrait nous suivre partout…"),
    S("as","vaccins","Vaccins : ce qu'ils contiennent","Rapport public · 20 mars","La liste complète des ingrédients de chaque vaccin est publique. [[On y trouve de l'eau, du sel, des protéines… aucune puce.]]"),
    S("sj","puce-gps","Une puce GPS, c'est quoi ?","Article de Léo Martin · 2 avril","Une puce GPS a besoin d'une batterie et d'une antenne. [[Elle est bien trop grosse pour passer dans une aiguille.]]")],
   tu:[[0,"by","Un collectif sans nom."],[0,"key","« Pourrait » : aucune preuve."],[1,"key","La liste des ingrédients est publique."],[2,"key","Une puce GPS ne passe pas dans une aiguille."],[null,null,"Les sites fiables démontent tout. C'est FAUX."]]},
  {id:"abeilles-fruits", t:"Sans les abeilles, beaucoup de fruits disparaîtraient.", r:"vrai", s:[
    S("jb","fleurs","Les fleurs et leurs visiteurs","Texte des jardiniers du jardin botanique","En allant de fleur en fleur, l'abeille transporte du pollen. [[Sans ce transport, beaucoup de fleurs ne donnent pas de fruits.]]"),
    S("sj","pollinisation","Pommes, fraises, cerises : merci les insectes !","Article de Nora Petit · 18 mai","[[Les trois quarts des cultures de fruits et légumes]] profitent de l'aide des insectes pollinisateurs."),
    X("www.miel-super-promo.shop","🍯 Miel Super Promo",0,"Pourquoi acheter notre miel ?","Équipe Miel Super Promo","[[Les abeilles ne servent qu'à faire du miel]], alors autant prendre le meilleur : le nôtre !","🍯 2 pots achetés = 1 offert")],
   tu:[[0,"key","Sans abeilles, pas de fruits pour beaucoup de fleurs."],[1,"key","3 cultures sur 4 ont besoin des insectes."],[2,"url","« .shop » : une boutique."],[2,"key","Elle veut vendre, pas expliquer."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"appli-profil", t:"Une appli secrète montre qui regarde ton profil.", r:"faux", s:[
    X("www.profil-spy-pro.com","🕵️ Profil Spy Pro",0,"Découvre qui t'espionne !","Avis : ★★★★★ (5 000 avis)","[[Connecte-toi avec ton mot de passe]] et vois enfin qui visite ton profil ! 100 % garanti.","📲 Télécharger maintenant"),
    TK("astuces_insta_tips","L'appli que tout le monde cache 🤫","1,5 M","Ça marche trop bien, [[lien dans ma bio]] 🔗"),
    S("np","fausses-applis","Les fausses applis « Qui a vu mon profil »","Fiche conseil · mise à jour le 9 avril","Les réseaux sociaux [[ne partagent pas la liste des visiteurs]]. Ces applis volent surtout ton mot de passe.")],
   tu:[[0,"key","Elle demande ton mot de passe : danger !"],[0,"by","Des avis 5 étoiles, faciles à inventer."],[1,"key","Un lien dans la bio : peut-être payé."],[2,"key","Les réseaux ne donnent pas cette liste."],[null,null,"On croit le site d'aide. C'est FAUX."]]},
  {id:"stade-mer", t:"Une ville va construire un stade de foot SOUS la mer.", r:"inconnu", s:[
    X("www.futur-incroyable.net/stade","🚀 Futur Incroyable",0,"Un stade sous l'océan pour 2030 ?","Rédaction","[[Des rumeurs parlent]] d'un projet géant. Aucun détail pour l'instant."),
    TK("archi_reve","Le stade du futur 🌊⚽","900 k","Image faite avec une IA… [[mais ce serait trop bien si c'était vrai]] !"),
    S("ff","stade-mer","Stade sous la mer ??","message de Goal_Max","[[Quelqu'un a une vraie source ?]] Je vois ça partout.")],
   tu:[[0,"key","« Des rumeurs » : rien de vérifié."],[1,"key","Une image d'IA, pas une preuve."],[2,"key","Personne n'a de vraie source."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]},
  {id:"dinosaures-faux", t:"Les dinosaures n'ont jamais existé : les os des musées sont faux.", r:"faux", s:[
    S("vc","dinosaures","Les os de dinosaures : un business ?","auteur : « Le Réveillé »","[[Qui a vraiment vu un dinosaure vivant ?]] Les musées gagnent beaucoup d'argent avec ces squelettes…"),
    S("mu","galerie-dinosaures","La galerie des dinosaures","Texte de la paléontologue du muséum","[[Les os fossiles sont devenus de la pierre]] au fil de millions d'années. Les chercheurs les datent grâce aux roches."),
    S("sj","fossiles","Comment devient-on un fossile ?","Article de Léo Martin · 7 février","[[On a trouvé des os, des œufs et même des traces de pas de dinosaures]] partout sur la planète.")],
   tu:[[0,"by","Un pseudo."],[0,"key","Une question piège : personne n'a vu un Romain non plus !"],[1,"name","Un muséum : des spécialistes."],[1,"key","Les os sont devenus de la pierre."],[2,"key","Os, œufs, traces : partout sur Terre."],[null,null,"Les sites fiables ont des preuves. C'est FAUX."]]},
  {id:"climat-invente", t:"Le réchauffement climatique est inventé pour faire peur.", r:"faux", s:[
    S("cm","neige","Il a neigé hier : alors, ce réchauffement ?","Collectif anonyme","Il a fait froid cet hiver. [[La preuve que le réchauffement est une invention]] pour faire peur !","📘 Le livre interdit : 22 €"),
    S("mm","meteo-ou-climat","Météo ou climat ?","Équipe des météorologues · 12 janvier","La météo, c'est le temps d'un jour. Le climat, c'est la moyenne sur 30 ans. [[Un jour froid ne dit rien sur le climat.]]"),
    S("rc","releves","Les relevés depuis 150 ans","Rapport des scientifiques","[[Les thermomètres du monde entier montrent que la Terre s'est réchauffée d'environ 1,2 °C]] en 150 ans.")],
   tu:[[0,"by","Collectif anonyme."],[0,"key","Un hiver froid ne prouve rien."],[1,"key","Météo d'un jour ≠ climat."],[2,"key","Les mesures du monde entier."],[null,null,"Les sites fiables ont les mesures. C'est FAUX."]]},
  {id:"mains-savon", t:"Se laver les mains au savon enlève la plupart des microbes.", r:"vrai", s:[
    S("ho","conseils/mains","Se laver les mains, le bon geste","Dr Sophie Martin, médecin · 4 novembre","Le savon décolle les microbes de la peau, l'eau les emporte. [[30 secondes suffisent à enlever la plupart des microbes.]]"),
    S("sj","savon","Comment le savon attrape les microbes","Article de Nora Petit · 8 novembre","Une molécule de savon a deux bouts : [[l'un s'accroche à la graisse et aux microbes, l'autre à l'eau]]."),
    S("nd","spray","Notre spray magique aux plantes","Conseils de « Coach Mélo »","[[Le savon ne sert à rien]] : seul notre spray aux huiles essentielles protège vraiment !","🌿 Spray magique : 24,90 €")],
   tu:[[0,"by","Une médecin."],[0,"key","30 secondes de savon suffisent."],[1,"key","Le savon attrape les microbes."],[2,"ad","Il vend un spray : il dénigre le savon."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"frites-plastique", t:"Un fast-food met du plastique dans ses frites.", r:"inconnu", s:[
    S("ic","frites","SCANDALE DANS VOS FRITES ?!","par « Rédaction Choc »","[[Un employé anonyme]] dit avoir vu du plastique… Vrai ou faux ? Partagez !!!","🍔 MENU GÉANT À 1 € 🍔"),
    TK("food_exposer","Je teste les frites 🍟🔥","4 M","Elles brûlent bizarrement… [[c'est sûrement du plastique]] non ? 🤔"),
    S("fp","sujet/7731","Frites au plastique ??","message de PapaPoule","J'ai cherché : [[aucun article de journal]] ni d'enquête officielle…")],
   tu:[[0,"url","Pas de cadenas."],[0,"key","Un témoin anonyme : invérifiable."],[1,"key","« Sûrement » : il devine."],[2,"key","Aucun journal n'en parle."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]},
  {id:"5g-oiseaux", t:"Les antennes 5G font mourir les oiseaux.", r:"faux", s:[
    S("ol","oiseaux","Oiseaux morts : la piste des antennes","Rédaction · « ce que les médias ne vous disent pas »","[[Des oiseaux morts ont été retrouvés près d'une antenne.]] Coïncidence ?","🛡️ Patch anti-ondes : 29,90 €"),
    S("pj","oiseaux-parc","Les oiseaux morts du parc : l'enquête","Enquête de Sarah Diallo · 22 novembre","[[Les vétérinaires ont trouvé la cause : un virus de la grippe des oiseaux.]] L'antenne n'était même pas encore allumée."),
    S("as","ondes-animaux","Ondes et animaux : notre bilan","Rapport public · 3 décembre","Nous avons étudié les oiseaux et les insectes près des antennes. [[Aucun effet mortel n'a été trouvé.]]")],
   tu:[[0,"key","Près d'une antenne ≠ à cause de l'antenne."],[0,"ad","Il vend des patchs."],[1,"key","La vraie cause : un virus."],[2,"key","Aucun effet mortel trouvé."],[null,null,"Les sites fiables ont enquêté. C'est FAUX."]]},
  {id:"mer-monte", t:"Le niveau de la mer monte.", r:"vrai", s:[
    S("rc","mer","La mer monte : les mesures","Rapport des scientifiques","Satellites et règles de mesure le montrent : [[la mer est montée d'environ 20 cm depuis 1900]]."),
    S("ma","plage","Protéger la plage","Service environnement · 10 mars","[[Avec la montée de la mer]], la dune recule. La ville plante des herbes pour la protéger."),
    S("cm","photo-plage","La mer monte ? Ma photo prouve le contraire !","Collectif anonyme","Sur ma photo de 2015, [[la mer est au même endroit]]. Alors ?","📘 Le livre interdit : 22 €")],
   tu:[[0,"key","20 cm depuis 1900 : des mesures."],[1,"name","La mairie le constate sur sa plage."],[2,"key","Une seule photo : à quelle heure ? quelle marée ?"],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"pyramide-blanche", t:"La Grande Pyramide était couverte de pierres blanches qui brillaient.", r:"vrai", s:[
    S("eg","grande-pyramide","La Grande Pyramide, hier et aujourd'hui","Fiche du musée","[[À l'origine, elle était couverte de pierres blanches et polies]], qui brillaient au soleil."),
    S("sj","pierres-blanches","Où sont passées les pierres blanches ?","Article de Léo Martin · 28 février","Après un tremblement de terre, au Moyen Âge, [[les pierres blanches ont été récupérées]] pour construire la ville du Caire."),
    S("av","pyramide-signal","La pyramide-signal","par « Zeta »","[[Elle servait de phare pour les vaisseaux extraterrestres]], évidemment !")],
   tu:[[0,"name","Un musée."],[0,"key","Des pierres blanches et polies."],[1,"key","On sait où elles sont parties."],[2,"key","« Évidemment » … sans preuve."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"mozart", t:"Écouter Mozart rend plus intelligent.", r:"faux", s:[
    X("www.bebe-genie-musique.shop","🎼 Bébé Génie",0,"Rendez votre enfant plus intelligent !","Équipe Bébé Génie","[[Écoutez Mozart 20 minutes par jour]] : votre enfant deviendra un petit génie !","💿 Coffret 5 CD : 39 €"),
    TK("etudes_hacks","Mon secret pour les contrôles 🎻","600 k","Je mets du Mozart et [[boom, je deviens un génie]] 🧠✨"),
    S("sj","musique-cerveau","Musique et cerveau : ce que disent les chercheurs","Article de Nora Petit · 14 septembre","La musique peut donner de l'énergie quelques minutes. [[Aucun effet durable sur l'intelligence n'a été trouvé.]]")],
   tu:[[0,"ad","Une boutique de CD : elle veut vendre."],[1,"key","Son avis, pas une étude."],[2,"key","Aucun effet durable trouvé."],[null,null,"On croit le magazine. C'est FAUX."]]},
  {id:"eclipse-yeux", t:"Regarder une éclipse sans lunettes spéciales peut abîmer les yeux.", r:"vrai", s:[
    S("ho","conseils/eclipse","Éclipse : protégez vos yeux","Dr Amina Benali, ophtalmologiste · 1er août","[[Regarder le Soleil, même en partie caché, peut brûler l'œil pour toujours.]] Utilisez des lunettes spéciales."),
    S("ob","eclipse","Observer une éclipse en sécurité","Équipe des astronomes · 5 août","Lunettes de soleil = pas assez ! [[Il faut des lunettes d'éclipse spéciales]] ou une boîte à trou."),
    S("mj","eclipse","Mon truc pour l'éclipse 🌞","par Mamie Jo","Pas besoin de lunettes spéciales : [[un vieux CD ou des lunettes de soleil suffisent]] !")],
   tu:[[0,"by","Une médecin des yeux."],[0,"key","Le Soleil peut brûler l'œil."],[1,"key","Il faut des lunettes spéciales."],[2,"key","Un conseil perso… et dangereux."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"face-cachee", t:"La face cachée de la Lune est toujours dans le noir.", r:"faux", s:[
    S("ob","face-cachee","La face cachée de la Lune","Équipe des astronomes · 14 mars","La Lune nous montre toujours la même face. [[L'autre face reçoit autant de soleil]] : on dit « cachée », pas « sombre »."),
    S("sj","phases-lune","Les phases de la Lune","Article de Léo Martin · 20 mars","À la nouvelle lune, la face tournée vers nous est dans le noir… [[et la face cachée est en plein soleil !]]"),
    X("www.mysteres-de-l-univers.net/lune","🌌 Mystères de l'Univers",0,"La face noire de la Lune : que cache-t-elle ?","par « Astro_Mystic »","[[Plongée dans une nuit éternelle]], la face cachée abriterait des bases secrètes…")],
   tu:[[0,"key","Elle reçoit autant de soleil."],[1,"key","Nouvelle lune : la face cachée est éclairée."],[2,"by","Un pseudo."],[2,"key","« Abriterait » : aucune preuve."],[null,null,"Les sites fiables expliquent tout. C'est FAUX."]]},
  {id:"moyen-age-plate", t:"Au Moyen Âge, tout le monde croyait que la Terre était plate.", r:"faux", s:[
    S("mh","savoir-moyen-age","Le savoir au Moyen Âge","Texte de l'historienne du musée","Les savants du Moyen Âge lisaient les livres grecs. [[Ils savaient que la Terre est ronde.]]"),
    S("sj","globe-du-roi","Un symbole de pouvoir : le globe","Article de Nora Petit · 3 décembre","[[Les rois du Moyen Âge tenaient une boule dans la main]] : elle représentait la Terre, ronde."),
    S("wo","avant","AVANT, TOUT LE MONDE ÉTAIT BÊTE 🤪","par MaxWow","[[Au Moyen Âge, tout le monde pensait que la Terre était une crêpe]] lol !!","📱 TÉLÉCHARGE NOTRE APPLI WOW 📱")],
   tu:[[0,"by","Une historienne."],[0,"key","Les savants savaient qu'elle est ronde."],[1,"key","Le roi tenait une Terre ronde."],[2,"title","Un titre qui se moque, sans preuve."],[null,null,"2 sites fiables. C'est FAUX."]]},
  {id:"jus-gratuit", t:"Partage ce message et la marque Fruity t'offre un an de jus !", r:"faux", m:"Scoopz · reçu de « Tata Sylvie » · 📢 98 000 partages", s:[
    X("www.fruity-cadeau-officiel.win","🧃 Fruity Cadeau Officiel",0,"Félicitations, tu es sélectionné !","Offre limitée · 2 h restantes","[[Partage à 20 amis et donne ton adresse]] pour recevoir ton année de jus !","⏳ Plus que 3 cadeaux !"),
    SG("Famille Martin","Message transféré","message de Tata Sylvie","Partagez, ça marche, [[ma voisine l'a fait]] ! 🧃🧃"),
    X("www.fruity.fr/actualites","🧃 Fruity (site officiel de la marque)",1,"Actualités","Service clients Fruity · 4 juin","[[Attention : de faux concours circulent à notre nom.]] Nous ne demandons jamais de partager un message.")],
   tu:[[0,"url","« .win » : ce n'est pas le site de la marque."],[0,"key","Il veut ton adresse."],[1,"key","« Ma voisine l'a fait » : pas une preuve."],[2,"name","Le vrai site de la marque."],[2,"key","La marque prévient : faux concours."],[null,null,"On croit la vraie marque. C'est FAUX."]]},
  {id:"ia-maire", t:"Une intelligence artificielle a été élue maire d'une ville.", r:"inconnu", s:[
    S("ic","robot-maire","UN ROBOT MAIRE ?!","par « Rédaction Choc »","[[On raconte]] qu'une ville a élu une IA ! Laquelle ? Mystère !!","🤖 TON ROBOT PERSO : 9 € 🤖"),
    TK("tech_insolite","Le maire est une IA 🤖","700 k","Regardez cette vidéo… [[peut-être truquée, je sais pas]] 🤷"),
    S("fa","ia-maire","IA élue maire ?","message de Lina_robot","[[Aucun journal n'en parle]], c'est bizarre non ?")],
   tu:[[0,"key","« On raconte » : une rumeur."],[1,"key","Même lui ne sait pas si c'est truqué."],[2,"key","Aucun journal n'en parle."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]},
  {id:"baleine-bleue", t:"La baleine bleue est le plus gros animal de tous les temps.", r:"vrai", s:[
    S("za","baleine-bleue","Fiche : la baleine bleue","Fiche relue par une biologiste marine","Elle mesure jusqu'à 30 m et pèse jusqu'à 150 tonnes. [[C'est le plus gros animal connu ayant jamais vécu]], dinosaures compris."),
    S("mu","geants","Géants d'hier et d'aujourd'hui","Texte de la paléontologue du muséum","Les plus grands dinosaures pesaient environ 70 tonnes. [[La baleine bleue peut peser deux fois plus.]]"),
    S("wo","monstres-mers","LES MONSTRES DES MERS 🌊","par MaxWow","[[Le mégalodon vit encore et il est 10 fois plus gros]] que la baleine bleue !!! 😱","📱 TÉLÉCHARGE NOTRE APPLI WOW 📱")],
   tu:[[0,"key","Le plus gros animal connu."],[1,"key","Deux fois plus lourde que les dinosaures."],[2,"key","« Vit encore » : aucune preuve."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"huit-verres", t:"Si tu bois moins de 8 verres d'eau par jour, tu tombes malade.", r:"faux", s:[
    X("www.hydra-pure.shop/gourde","💧 Hydra Pure",0,"Notre gourde intelligente","Équipe Hydra Pure","[[8 verres minimum, sinon danger !]] Notre gourde connectée te le rappelle.","🛒 Gourde connectée : 59 €"),
    TK("wellness_jade","Ma routine santé 💧","950 k","[[Moins de 8 verres = maladie]], c'est scientifique ✨"),
    S("ho","conseils/hydratation","Bien s'hydrater","Dr Karim Saïd, pédiatre · 28 juin","Il faut boire chaque jour, surtout quand il fait chaud. [[Les fruits, les légumes et la soupe apportent aussi de l'eau.]] Pas de chiffre magique : écoute ta soif.")],
   tu:[[0,"ad","Il vend une gourde : il te fait peur."],[1,"key","« C'est scientifique » … sans source."],[2,"by","Un médecin pour enfants."],[2,"key","L'eau vient aussi des aliments."],[null,null,"On croit le médecin. C'est FAUX."]]},
  {id:"satellites", t:"Des milliers de satellites tournent autour de la Terre.", r:"vrai", s:[
    S("ob","satellites","Les satellites autour de nous","Équipe des astronomes · 4 octobre","[[Plus de 10 000 satellites tournent autour de la Terre.]] Certains servent au GPS, d'autres à la météo ou à Internet."),
    S("mm","prevision","Comment on prévoit la météo","Équipe des météorologues · 10 octobre","[[Des satellites météo photographient les nuages]] toutes les 15 minutes."),
    S("vc","satellites","Les satellites n'existent pas !","auteur : « Le Réveillé »","[[Les satellites seraient des ballons déguisés]]… Personne n'en a jamais vu, si ?")],
   tu:[[0,"key","Plus de 10 000 satellites."],[1,"key","La météo en utilise chaque jour."],[2,"key","« Seraient » : aucune preuve."],[null,null,"2 sites fiables. C'est VRAI."]]},
  {id:"sosie-max-volt", t:"Le chanteur Max Volt a été remplacé par un sosie !", r:"inconnu", s:[
    S("vc","max-volt","Max Volt a-t-il été remplacé ?","auteur : « Le Réveillé »","Regardez ses oreilles sur cette photo… [[Ce n'est plus le même !]]"),
    TK("maxvolt_fanzone","La preuve en 3 photos 👀","2,4 M","[[Zoomez bien]], vous allez voir 😳"),
    S("fa","max-volt","Max Volt = sosie ???","message de Jules_music","[[Des photos floues, ça ne prouve rien]]… quelqu'un a une vraie source ?")],
   tu:[[0,"key","Une photo d'oreilles : pas une preuve."],[1,"key","« Zoomez » : il veut te faire douter."],[2,"key","Il le dit lui-même : rien de prouvé."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]},
  {id:"volcan-auvergne", t:"Un vieux volcan d'Auvergne va se réveiller la semaine prochaine.", r:"inconnu", s:[
    S("fm","volcans","Le réveil des volcans","par « Prophète Max »","[[J'ai fait un rêve]] : le vieux volcan va se réveiller la semaine prochaine.","🎒 Kit de survie : 89 €"),
    TK("rando_auvergne","Fumée sur le volcan ?? 🌋","300 k","C'est de la fumée ou [[juste du brouillard]] ? 😅"),
    S("ic","alerte-volcan","ALERTE VOLCAN ?!","par « Rédaction Choc »","[[Selon des rumeurs]], ça pourrait exploser !!! Partagez vite !!!","🌋 ASSURANCE VOLCAN : 1 € 🌋")],
   tu:[[0,"key","Un rêve n'est pas une preuve."],[1,"key","Elle ne sait même pas ce qu'elle voit."],[2,"key","« Selon des rumeurs » : rien de sûr."],[null,null,"Aucune source fiable : on ne peut pas savoir."]]}
  ];

  window.IX_BANK={normal:NORMAL, heroique:HEROIQUE};
})();
