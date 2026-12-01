/* Suivi des compétences — référentiel et calcul, partagés par la page élève
 * (competences.html) et le tableau de bord enseignant (competences-prof.html).
 *
 * TROIS étages, du plus fin au plus large :
 *   1. les « Je sais… » de l'élève (JE_SAIS) : une phrase par niveau d'atelier, ou par
 *      petit groupe de niveaux, en mots d'élève ;
 *   2. les items Pronote qu'ils nourrissent, dans trois référentiels : compétences
 *      numériques (items CRCN par niveau), socle commun (« l'élève parvient notamment
 *      à… »), matières (EMI, EMC, technologie 2024 et 2020) ;
 *   3. la couleur de chaque item pour chaque élève, déduite des traces que les ateliers
 *      enregistrent déjà — aucun jeu n'écrit rien de plus pour ce suivi.
 *
 * Les libellés des référentiels sont RECOPIÉS PAR SCRIPT depuis le classeur
 * « Competences_cycle4_domaines_matieres_numeriques.xlsx » (textes officiels), jamais
 * retapés : ce sont eux que le professeur retrouve dans Pronote. Les codes CRCN suivent
 * « compétence·Nniveau » + une lettre quand un même niveau a plusieurs items, dans
 * l'ordre du document Éduscol (1.1·N2b = 2e item du niveau 2 de la compétence 1.1).
 *
 * Couleurs (validées le 1er déc. 2026), alignées sur les quatre positionnements Pronote :
 *   tbm  vert foncé  Très bonne maîtrise   niveau fini sans aide ni erreur, 3 étoiles
 *                                          partout, boss gagné en Difficile ou plus
 *   ms   vert        Maîtrise satisfaisante 2 étoiles, boss en Moyen
 *   mf   jaune       Maîtrise fragile       fini avec « Plus facile », une erreur, une
 *                                          mission à 1 étoile, boss en Facile — ou une
 *                                          partie seulement des niveaux sources finie
 *   mi   rouge       Maîtrise insuffisante  niveau commencé, pas fini, ET déjà une aide
 *                                          ou une erreur dessus
 *   enc  gris        en cours, sans difficulté visible : rien à évaluer encore
 *   nt   gris        pas commencé
 * Un item Pronote prend la MOYENNE de ses « Je sais » évalués (tbm 4, ms 3, mf 2, mi 1).
 *
 * Fichier sans dépendance, chargé après scripts/ateliers.js.
 */
window.COMPETENCES = (function(){
'use strict';

/* Textes officiels, générés depuis le classeur — ne pas retoucher à la main. */
var CRCN = {
 domaines: {"1": "Information et données", "2": "Communication et collaboration", "3": "Création de contenus", "4": "Protection et sécurité", "5": "Environnement numérique"},
 comp: {
 "1.1": "Mener une recherche et une veille d'information",
 "1.2": "Gérer des données",
 "1.3": "Traiter des données",
 "2.1": "Interagir",
 "2.2": "Partager et publier",
 "2.3": "Collaborer",
 "2.4": "S'insérer dans le monde numérique",
 "3.1": "Développer des documents textuels",
 "3.2": "Développer des documents multimédia",
 "3.3": "Adapter les documents à leur finalité",
 "3.4": "Programmer",
 "4.1": "Sécuriser l'environnement numérique",
 "4.2": "Protéger les données personnelles et la vie privée",
 "4.3": "Protéger la santé, le bien-être et l'environnement",
 "5.1": "Résoudre des problèmes techniques",
 "5.2": "Évoluer dans un environnement numérique"
},
 items: [
  ["1.1·N1a", 1, "Lire et repérer des informations sur un support numérique"],
  ["1.1·N1b", 1, "Effectuer une recherche simple en ligne en utilisant un moteur de recherche"],
  ["1.1·N2a", 2, "Reformuler sa requête en modifiant les mots-clés pour obtenir de meilleurs résultats"],
  ["1.1·N2b", 2, "Questionner la fiabilité et la pertinence des sources"],
  ["1.1·N3a", 3, "Effectuer une recherche dans des environnements numériques divers"],
  ["1.1·N3b", 3, "Expliquer sa stratégie de recherche"],
  ["1.1·N3c", 3, "Connaître les principaux critères permettant d'évaluer la fiabilité et la pertinence de diverses sources"],
  ["1.1·N4a", 4, "Construire une stratégie de recherche en fonction de ses besoins et de ses centres d'intérêt"],
  ["1.1·N4b", 4, "Utiliser des options de recherche avancées pour obtenir les meilleurs résultats"],
  ["1.1·N4c", 4, "Évaluer la fiabilité et la pertinence de diverses sources"],
  ["1.1·N5a", 5, "Constituer une documentation sur un sujet : sélectionner des sources, citer les sources, élaborer une sitographie"],
  ["1.1·N5b", 5, "Utiliser un ou plusieurs logiciels spécialisés pour mettre en place une veille"],
  ["1.2·N1", 1, "Sauvegarder des fichiers dans l'ordinateur utilisé et les retrouver"],
  ["1.2·N2", 2, "Sauvegarder des fichiers dans l'ordinateur utilisé, et dans un espace de stockage partagé et sécurisé, afin de pouvoir les réutiliser"],
  ["1.2·N3a", 3, "Savoir distinguer les différents types d'espaces de stockage"],
  ["1.2·N3b", 3, "Stocker et organiser les données dans des environnements numériques sécurisés de sorte qu'elles soient facilement accessibles"],
  ["1.2·N4a", 4, "Stocker et organiser les données pour qu'elles soient accessibles dans des environnements numériques locaux et distants"],
  ["1.2·N4b", 4, "Partager des données en ligne et attribuer les droits d'accès"],
  ["1.2·N4c", 4, "Concevoir une organisation efficace de rangement de dossiers en tenant compte des formats de fichiers"],
  ["1.2·N5a", 5, "Sauvegarder un fichier sous différents formats"],
  ["1.2·N5b", 5, "Comprendre les métadonnées et leur fonctionnement"],
  ["1.2·N5c", 5, "Synchroniser des données locales avec un espace de stockage en ligne"],
  ["1.3·N1", 1, "Sélectionner et mettre en relation des informations issues de ressources numériques"],
  ["1.3·N2", 2, "Insérer, saisir et trier des données dans un tableur pour les exploiter"],
  ["1.3·N3a", 3, "Saisir, organiser, trier et filtrer des données dans une application"],
  ["1.3·N3b", 3, "Appliquer une formule simple pour résoudre un problème"],
  ["1.3·N4a", 4, "Traiter des données pour analyser une problématique"],
  ["1.3·N4b", 4, "Appliquer une fonction statistique simple"],
  ["1.3·N5a", 5, "Automatiser un traitement de données"],
  ["1.3·N5b", 5, "Adapter le format d'une donnée (texte/nombre)"],
  ["1.3·N5c", 5, "Concevoir une formule conditionnelle"],
  ["2.1·N1", 1, "Comprendre que des contenus sur Internet peuvent être inappropriés et savoir réagir"],
  ["2.1·N2a", 2, "Utiliser un outil ou un service numérique pour communiquer"],
  ["2.1·N2b", 2, "Connaître et utiliser les règles de civilité lors des interactions en ligne"],
  ["2.1·N3a", 3, "Utiliser différents outils ou services de communication numérique"],
  ["2.1·N3b", 3, "Adapter ses pratiques de communication en tenant compte de l'espace de publication considéré"],
  ["2.1·N3c", 3, "Respecter les principales règles de civilité et le droit des personnes lors des interactions en ligne"],
  ["2.1·N4a", 4, "Sélectionner les outils ou services de communication numérique adaptés au contexte et à la situation de communication"],
  ["2.1·N4b", 4, "Adapter son expression publique en ligne en fonction de ses interlocuteurs"],
  ["2.1·N4c", 4, "Filtrer et éviter les contenus inappropriés"],
  ["2.1·N5a", 5, "Mettre en œuvre différentes stratégies et attitudes en fonction du contexte d'usage et des interlocuteurs"],
  ["2.1·N5b", 5, "Modérer les interactions en ligne pour garantir le respect des règles de civilité et le droit des personnes."],
  ["2.2·N1", 1, "Publier des contenus en ligne"],
  ["2.2·N2a", 2, "Partager des contenus numériques en ligne en diffusion publique ou privée"],
  ["2.2·N2b", 2, "Modifier les informations attachées à son profil dans un environnement numérique en fonction du contexte d'usage"],
  ["2.2·N2c", 2, "Savoir que certains contenus sont protégés par un droit d'auteur"],
  ["2.2·N2d", 2, "Identifier l'origine des informations et des contenus partagés"],
  ["2.2·N3a", 3, "Utiliser un outil approprié pour partager des contenus avec un public large ou restreint"],
  ["2.2·N3b", 3, "Citer les sources d'information dans un document partagé"],
  ["2.2·N3c", 3, "Connaître et appliquer quelques éléments du droit de la propriété intellectuelle ainsi que les licences associées au partage de contenus"],
  ["2.2·N3d", 3, "Utiliser des identités numériques multiples, adaptées aux différents contextes et usages"],
  ["2.2·N4a", 4, "Choisir un outil approprié pour partager des contenus et réagir sur des contenus publiés"],
  ["2.2·N4b", 4, "Paramétrer la visibilité d'un contenu partagé"],
  ["2.2·N4c", 4, "Savoir créer des identités numériques multiples, adaptées aux différents contextes et usages"],
  ["2.2·N5a", 5, "Maîtriser son expression publique en ligne en fonction du média"],
  ["2.2·N5b", 5, "Connaître et appliquer les bases du droit de la propriété intellectuelle ainsi que les licences associées au partage de contenus"],
  ["2.3·N1", 1, "Utiliser un dispositif d'écriture collaborative"],
  ["2.3·N2", 2, "Utiliser un dispositif d'écriture collaborative adapté à un projet afin de partager des idées et de coproduire des contenus"],
  ["2.3·N3", 3, "Utiliser un service numérique adapté pour partager des idées et coproduire des contenus dans le cadre d'un projet"],
  ["2.3·N4", 4, "Animer ou participer activement à un travail collaboratif avec divers outils numériques"],
  ["2.3·N5", 5, "Organiser et encourager des pratiques de travail collaboratif adaptées aux besoins d'un projet"],
  ["2.4·N1", 1, "Comprendre la nécessité de protéger la vie privée de chacun"],
  ["2.4·N2", 2, "Utiliser des moyens simples pour protéger les données personnelles"],
  ["2.4·N3a", 3, "Comprendre le concept d'identité numérique et comment les traces numériques dessinent une réputation en ligne"],
  ["2.4·N3b", 3, "Créer et paramétrer un profil au sein d'un environnement numérique"],
  ["2.4·N3c", 3, "Surveiller son identité numérique et sa réputation en ligne"],
  ["2.4·N4a", 4, "Respecter les règles de civilité et le droit des personnes lors des interactions en ligne"],
  ["2.4·N4b", 4, "Protéger sa e-réputation dans des environnements numériques divers"],
  ["2.4·N4c", 4, "Gérer, actualiser et améliorer son identité numérique publique"],
  ["2.4·N5a", 5, "Définir des stratégies de protection de la e-réputation dans des environnements numériques divers"],
  ["2.4·N5b", 5, "Choisir le niveau de confidentialité d'une publication en ligne"],
  ["2.4·N5c", 5, "Connaître ses droits d'information, d'accès, de rectification, d'opposition, de suppression et de déréférencement"],
  ["2.4·N5d", 5, "Prendre conscience des enjeux économiques, sociaux, juridiques et politiques du numérique"],
  ["3.1·N1", 1, "Utiliser les fonctions simples d'un traitement de texte"],
  ["3.1·N2", 2, "Utiliser les fonctions simples d'une application pour produire des contenus majoritairement textuels associés à une image, un son ou une vidéo"],
  ["3.1·N3a", 3, "Créer des contenus majoritairement textuels à l'aide de différentes applications"],
  ["3.1·N3b", 3, "Enrichir un document en y intégrant des objets numériques variés"],
  ["3.1·N4a", 4, "Concevoir, organiser et éditorialiser des contenus majoritairement textuels sur différents supports et dans différents formats"],
  ["3.1·N4b", 4, "Importer, éditer et modifier des contenus existants en y intégrant de nouveaux objets numériques"],
  ["3.1·N5a", 5, "Choisir le format de diffusion d'une publication en ligne"],
  ["3.1·N5b", 5, "Systématiser la mise en forme"],
  ["3.2·N1", 1, "Produire ou numériser une image ou un son"],
  ["3.2·N2", 2, "Produire et enregistrer un document multimédia"],
  ["3.2·N3a", 3, "Produire une image, un son ou une vidéo avec différents outils numériques"],
  ["3.2·N3b", 3, "Utiliser des procédures simples pour modifier un document multimédia"],
  ["3.2·N4a", 4, "Acquérir, produire et modifier des objets multimédia"],
  ["3.2·N4b", 4, "Traiter des images et des sons"],
  ["3.2·N4c", 4, "Réaliser des créations multimédia comportant des programmes de génération automatique (de texte, image, son...)"],
  ["3.2·N5", 5, "Créer un objet multimédia"],
  ["3.3·N1", 1, "Utiliser des fonctions simples de mise en page d'un document pour répondre à un objectif de diffusion"],
  ["3.3·N2", 2, "Connaître et respecter les règles élémentaires du droit d'auteur, du droit à l'image et du droit à la protection des données personnelles"],
  ["3.3·N3a", 3, "Organiser et optimiser des contenus numériques pour les publier en ligne"],
  ["3.3·N3b", 3, "Convertir un document numérique en différents formats"],
  ["3.3·N3c", 3, "Utiliser des fonctionnalités simples pour permettre l'accessibilité d'un document"],
  ["3.3·N3d", 3, "Appliquer les règles du droit d'auteur, du droit à l'image et du droit à la protection des données personnelles"],
  ["3.3·N4a", 4, "Organiser des contenus numériques en vue de leur consultation et/ou de leur réutilisation par autrui"],
  ["3.3·N4b", 4, "Adapter les formats des contenus numériques pour les diffuser selon des modalités variées"],
  ["3.3·N5a", 5, "Adapter les caractéristiques d'une image (définition, format compression) à une intégration dans une page Internet"],
  ["3.3·N5b", 5, "Favoriser l'accessibilité des documents numériques"],
  ["3.4·N1", 1, "Lire et construire un algorithme qui comprend des instructions simples"],
  ["3.4·N2", 2, "Réaliser un programme simple"],
  ["3.4·N3a", 3, "Développer un programme pour répondre à un problème à partir d'instructions simples d'un langage de programmation"],
  ["3.4·N3b", 3, "Modifier un algorithme simple en faisant évoluer ses éléments de programmation"],
  ["3.4·N3c", 3, "Mettre au point et exécuter un programme simple commandant un système réel ou un système numérique"],
  ["3.4·N4a", 4, "Inscrire l'écriture et le développement des programmes dans un travail collaboratif et constructif"],
  ["3.4·N4b", 4, "Modifier le comportement d'un objet régi par un programme simple"],
  ["3.4·N5a", 5, "Créer un programme animant un objet graphique ou réel"],
  ["3.4·N5b", 5, "Écrire et développer des programmes pour répondre à des problèmes et modéliser des phénomènes physiques, économiques et sociaux"],
  ["4.1·N2", 2, "Identifier les risques principaux qui menacent son environnement informatique"],
  ["4.1·N3", 3, "Choisir et appliquer des mesures simples de protection de son environnement informatique"],
  ["4.1·N4a", 4, "Identifier différents risques numériques et mettre en œuvre des stratégies de protection des ressources matérielles et logicielles"],
  ["4.1·N4b", 4, "Vérifier l'absence de menace dans un contenu avant action (ouverture, activation, installation)"],
  ["4.1·N4c", 4, "Sécuriser ses accès aux environnements numériques"],
  ["4.1·N5a", 5, "Vérifier l'identité certifiée associée à un site Internet sécurisé"],
  ["4.1·N5b", 5, "Connaître les risques liés à un réseau wifi ouvert"],
  ["4.2·N1", 1, "Identifier les données à caractère personnel et celles à ne pas partager"],
  ["4.2·N2a", 2, "Connaître les règles attachées à la protection des données personnelles"],
  ["4.2·N2b", 2, "Connaître le concept de \"traces\" de navigation"],
  ["4.2·N2c", 2, "Savoir que les traces peuvent être vues, collectées ou analysées par d'autres personnes"],
  ["4.2·N3a", 3, "Appliquer des procédures pour protéger les données personnelles"],
  ["4.2·N3b", 3, "Sécuriser et paramétrer la confidentialité d'un profil numérique"],
  ["4.2·N3c", 3, "Être attentif aux traces personnelles laissées lors de l'utilisation de services en ligne"],
  ["4.2·N3d", 3, "Comprendre les grandes lignes des conditions générales d'utilisation d'un service en ligne"],
  ["4.2·N4a", 4, "Mettre en œuvre des stratégies de protection de sa vie privée et de ses données personnelles et respecter celles des autres"],
  ["4.2·N4b", 4, "Repérer les traces personnelles laissées lors des utilisations de services en ligne"],
  ["4.2·N4c", 4, "Sécuriser sa navigation en ligne et analyser les pages et fichiers consultés et utilisés"],
  ["4.2·N4d", 4, "Trouver et interpréter les conditions générales d'utilisation d'un service en ligne"],
  ["4.2·N5a", 5, "Prendre conscience des enjeux économiques, sociaux, politiques et juridiques de la traçabilité"],
  ["4.2·N5b", 5, "Comprendre les incidences concrètes des conditions générales d'utilisation d'un service"],
  ["4.2·N5c", 5, "Évaluer la pertinence d'une collecte de données par un service en ligne et en comprendre les finalités"],
  ["4.3·N1", 1, "Comprendre que l'utilisation non réfléchie des technologies numériques peut avoir des impacts négatifs sur sa santé et son équilibre social et psychologique"],
  ["4.3·N2a", 2, "Utiliser des moyens simples pour préserver sa santé en adaptant son espace de travail et en régulant ses pratiques"],
  ["4.3·N2b", 2, "Reconnaître les comportements et contenus qui relèvent du cyber-harcèlement"],
  ["4.3·N2c", 2, "Être conscient que l'utilisation des technologies numériques peut avoir un impact sur l'environnement pour adopter des comportements simples pour économiser de l'énergie et des ressources"],
  ["4.3·N3a", 3, "Connaître les conséquences principales de l'utilisation des technologies numériques sur la santé et l'équilibre social et psychologique"],
  ["4.3·N3b", 3, "Adapter son utilisation des technologies numériques pour protéger sa santé et son équilibre social et psychologique"],
  ["4.3·N3c", 3, "Réagir pour soi ou pour autrui à des situations de cyber-harcèlement"],
  ["4.3·N3d", 3, "Identifier des aspects positifs et négatifs de ses usages numériques sur l'environnement"],
  ["4.3·N3e", 3, "Adopter des comportements simples pour économiser de l'énergie et des ressources"],
  ["4.3·N4a", 4, "Mettre en œuvre des stratégies de protection de sa santé et de celle des autres dans un environnement numérique"],
  ["4.3·N4b", 4, "Prendre des mesures pour protéger l'environnement des impacts négatifs de l'utilisation d'appareils numériques"],
  ["4.3·N4c", 4, "Prendre des mesures pour économiser de l'énergie et des ressources à travers l'utilisation de moyens technologiques"],
  ["4.3·N5a", 5, "Choisir et promouvoir des stratégies de protection de sa santé et de celle des autres dans un environnement numérique"],
  ["4.3·N5b", 5, "Limiter pour soi le stress associé à la connexion permanente"],
  ["5.1·N1", 1, "Savoir décrire l'architecture simple d'un ordinateur et de ses périphériques"],
  ["5.1·N2", 2, "Résoudre des problèmes simples empêchant l'accès à un service numérique usuel"],
  ["5.1·N3a", 3, "Identifier des problèmes techniques liés à un environnement informatique"],
  ["5.1·N3b", 3, "Résoudre des problèmes simples liés au stockage ou au partage de données"],
  ["5.1·N4a", 4, "Différencier et interpréter les problèmes liés à l'utilisation des technologies (erreur humaine, défaillance technique...)"],
  ["5.1·N4b", 4, "Choisir et mettre en œuvre des stratégies pour résoudre des problèmes techniques en utilisant des outils et réseaux numériques"],
  ["5.1·N5a", 5, "Entretenir le système d'exploitation, les données, les connexions, les équipements"],
  ["5.1·N5b", 5, "Partager des solutions à des problèmes techniques"],
  ["5.2·N1a", 1, "Se connecter à un environnement numérique"],
  ["5.2·N1b", 1, "Utiliser les fonctionnalités élémentaires d'un environnement numérique"],
  ["5.2·N2", 2, "Retrouver des ressources et des contenus dans un environnement numérique"],
  ["5.2·N3a", 3, "Personnaliser un environnement numérique"],
  ["5.2·N3b", 3, "Organiser ses contenus et ses ressources dans son environnement numérique"],
  ["5.2·N4a", 4, "Prendre conscience de l'évolution des matériels et des logiciels pour développer sa culture numérique"],
  ["5.2·N4b", 4, "Sélectionner des technologies et outils numériques afin de concevoir et produire de nouveaux savoirs et objets"],
  ["5.2·N5a", 5, "Soutenir ses pairs dans le développement de leurs compétences numériques"],
  ["5.2·N5b", 5, "Utiliser des ressources pour mettre à jour et améliorer ses compétences numériques, notamment pour de nouveaux outils et de nouvelles aptitudes"],
  ["5.2·N5c", 5, "Connaître les grandes lignes des modèles économiques du numérique"]
]
};
/* [code, composante, intitulé de la composante, élément signifiant, « l'élève parvient notamment à »] */
var SOCLE = [
  ["D1.3-1", "D1.3", "Comprendre, s'exprimer en utilisant les langages mathématiques, scientifiques et informatiques", "Utiliser l'algorithmique et la programmation pour créer des applications simples", "Expliquer le déroulement et le résultat produit par un algorithme simple."],
  ["D1.3-2", "D1.3", "Comprendre, s'exprimer en utilisant les langages mathématiques, scientifiques et informatiques", "Utiliser l'algorithmique et la programmation pour créer des applications simples", "Écrire un algorithme ou un programme qui permet une interaction avec l'utilisateur ou entre les objets qu'il utilise, en réponse à un problème donné."],
  ["D1.3-3", "D1.3", "Comprendre, s'exprimer en utilisant les langages mathématiques, scientifiques et informatiques", "Utiliser l'algorithmique et la programmation pour créer des applications simples", "Mettre au point un programme pour corriger une erreur ou apporter une amélioration."],
  ["D1.3-4", "D1.3", "Comprendre, s'exprimer en utilisant les langages mathématiques, scientifiques et informatiques", "Utiliser l'algorithmique et la programmation pour créer des applications simples", "Implanter et tester un programme dans un système réel pour imposer un comportement."],
  ["D2-1", "D2", "Les méthodes et outils pour apprendre", "Organiser son travail personnel", "Choisir et utiliser différents outils et techniques pour garder la trace de ses activités et/ou recherches et permettre un entraînement au travers d'un travail personnel."],
  ["D2-2", "D2", "Les méthodes et outils pour apprendre", "Organiser son travail personnel", "Planifier les étapes et les tâches pour la réalisation d'une production."],
  ["D2-3", "D2", "Les méthodes et outils pour apprendre", "Coopérer et réaliser des projets", "Définir et respecter une organisation et un partage des tâches dans le cadre d'un travail de groupe."],
  ["D2-4", "D2", "Les méthodes et outils pour apprendre", "Rechercher et traiter l'information et s'initier aux langages des médias", "Rechercher des informations dans différents médias (presse écrite, audiovisuelle, web) et ressources documentaires."],
  ["D2-5", "D2", "Les méthodes et outils pour apprendre", "Rechercher et traiter l'information et s'initier aux langages des médias", "Apprécier la fiabilité des informations recueillies en croisant différentes sources."],
  ["D2-6", "D2", "Les méthodes et outils pour apprendre", "Mobiliser des outils numériques pour apprendre, échanger, communiquer", "Utiliser des outils numériques pour réaliser une production (scientifique, artistique, motrice, expérimentale, document multimédia…)."],
  ["D2-7", "D2", "Les méthodes et outils pour apprendre", "Mobiliser des outils numériques pour apprendre, échanger, communiquer", "Utiliser des outils numériques pour analyser des données ou une production (orale, artistique, motrice, technologique, etc.)."],
  ["D2-8", "D2", "Les méthodes et outils pour apprendre", "Mobiliser des outils numériques pour apprendre, échanger, communiquer", "Utiliser des outils et espaces numériques pour échanger, stocker, mutualiser des informations."],
  ["D3-1", "D3", "La formation de la personne et du citoyen", "Maîtriser l'expression de sa sensibilité et de ses opinions, respecter celles des autres", "Expliciter les émotions ressenties."],
  ["D3-2", "D3", "La formation de la personne et du citoyen", "Maîtriser l'expression de sa sensibilité et de ses opinions, respecter celles des autres", "Formuler une opinion, prendre de la distance avec celle-ci, la confronter à celle d'autrui et en discuter."],
  ["D3-3", "D3", "La formation de la personne et du citoyen", "Connaître et comprendre la règle et le droit", "S'approprier et respecter les règles de fonctionnement de son établissement et de collectifs plus restreints, et participer à leur élaboration."],
  ["D3-4", "D3", "La formation de la personne et du citoyen", "Connaître et comprendre la règle et le droit", "Connaître, comprendre et analyser les principes, les valeurs et les symboles de la République française et des sociétés démocratiques."],
  ["D3-5", "D3", "La formation de la personne et du citoyen", "Exercer son esprit critique, faire preuve de réflexion et de discernement", "Rendre compte des argumentaires développés par différents protagonistes relativement à une thématique."],
  ["D3-6", "D3", "La formation de la personne et du citoyen", "Exercer son esprit critique, faire preuve de réflexion et de discernement", "Utiliser les médias et l'information de manière responsable et raisonnée."],
  ["D3-7", "D3", "La formation de la personne et du citoyen", "Exercer son esprit critique, faire preuve de réflexion et de discernement", "Distinguer ce qui relève d'une croyance ou d'une opinion et ce qui constitue un savoir (ou un fait) scientifique."],
  ["D3-8", "D3", "La formation de la personne et du citoyen", "Exercer son esprit critique, faire preuve de réflexion et de discernement", "Distinguer la perception subjective de l'analyse objective."],
  ["D3-9", "D3", "La formation de la personne et du citoyen", "Faire preuve de responsabilité, respecter les règles de la vie collective, s'engager et prendre des initiatives", "Assumer des responsabilités et prendre des initiatives dans l'établissement et/ou dans la classe."],
  ["D3-10", "D3", "La formation de la personne et du citoyen", "Faire preuve de responsabilité, respecter les règles de la vie collective, s'engager et prendre des initiatives", "S'impliquer dans la mise en place d'un événement dans l'établissement."],
  ["D4-1", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Extraire, organiser les informations utiles et les transcrire dans un langage adapté."],
  ["D4-2", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Mettre en œuvre un raisonnement logique simple."],
  ["D4-3", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Modéliser et représenter des phénomènes et des objets."],
  ["D4-4", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Mettre en œuvre un protocole expérimental, réaliser le prototype d'un objet."],
  ["D4-5", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Pratiquer le calcul numérique (exact et approché) et le calcul littéral."],
  ["D4-6", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Contrôler la vraisemblance d'un résultat."],
  ["D4-7", "D4", "Les systèmes naturels et les systèmes techniques", "Mener une démarche scientifique, résoudre un problème", "Communiquer sur ses démarches, ses résultats et ses choix, en argumentant."],
  ["D4-8", "D4", "Les systèmes naturels et les systèmes techniques", "Concevoir des objets et systèmes techniques", "Concevoir des objets simples, des éléments de programme informatique, des protocoles biotechnologiques en réponse à un besoin."],
  ["D4-9", "D4", "Les systèmes naturels et les systèmes techniques", "Identifier des règles et des principes de responsabilité individuelle et collective dans les domaines de la santé, de la sécurité, de l'environnement", "Appliquer systématiquement et de manière autonome les règles de sécurité et de respect de l'environnement."],
  ["D4-10", "D4", "Les systèmes naturels et les systèmes techniques", "Identifier des règles et des principes de responsabilité individuelle et collective dans les domaines de la santé, de la sécurité, de l'environnement", "Expliquer une règle de sécurité ou de respect de l'environnement."],
  ["D4-11", "D4", "Les systèmes naturels et les systèmes techniques", "Identifier des règles et des principes de responsabilité individuelle et collective dans les domaines de la santé, de la sécurité, de l'environnement", "Expliquer l'impact de différentes activités humaines sur l'environnement."],
  ["D4-12", "D4", "Les systèmes naturels et les systèmes techniques", "Identifier des règles et des principes de responsabilité individuelle et collective dans les domaines de la santé, de la sécurité, de l'environnement", "Expliquer un comportement responsable dans le domaine de la santé, de la sécurité et de l'environnement."]
];
/* [code, matière, compétence travaillée, item] */
var MATIERES = [
  ["EMC-1", "EMC", "Culture de la sensibilité", "Identifier et exprimer en les régulant ses émotions et ses sentiments."],
  ["EMC-2", "EMC", "Culture de la sensibilité", "S’estimer et être capable d’écoute et d’empathie."],
  ["EMC-3", "EMC", "Culture de la sensibilité", "Exprimer son opinion et respecter l’opinion des autres."],
  ["EMC-4", "EMC", "Culture de la sensibilité", "Accepter les différences."],
  ["EMC-5", "EMC", "Culture de la sensibilité", "Être capable de coopérer."],
  ["EMC-6", "EMC", "Culture de la sensibilité", "Se sentir membre d’une collectivité."],
  ["EMC-7", "EMC", "Culture de la règle et du droit", "Respecter les règles communes."],
  ["EMC-8", "EMC", "Culture de la règle et du droit", "Comprendre les raisons de l’obéissance aux règles et à la loi dans une société démocratique."],
  ["EMC-9", "EMC", "Culture de la règle et du droit", "Comprendre les principes et les valeurs de la République française et des sociétés démocratiques."],
  ["EMC-10", "EMC", "Culture de la règle et du droit", "Comprendre le rapport entre les règles et les valeurs."],
  ["EMC-11", "EMC", "Culture du jugement", "Développer les aptitudes au discernement et à la réflexion critique."],
  ["EMC-12", "EMC", "Culture du jugement", "Confronter ses jugements à ceux d’autrui dans une discussion ou un débat argumenté et réglé."],
  ["EMC-13", "EMC", "Culture du jugement", "S’informer de manière rigoureuse."],
  ["EMC-14", "EMC", "Culture du jugement", "Différencier son intérêt particulier de l’intérêt général."],
  ["EMC-15", "EMC", "Culture du jugement", "Avoir le sens de l’intérêt général."],
  ["EMC-16", "EMC", "Culture de l’engagement", "Être responsable de ses propres engagements."],
  ["EMC-17", "EMC", "Culture de l’engagement", "Être responsable envers autrui."],
  ["EMC-18", "EMC", "Culture de l’engagement", "S’engager et assumer des responsabilités dans l’école et dans l’établissement."],
  ["EMC-19", "EMC", "Culture de l’engagement", "Prendre en charge des aspects de la vie collective et de l’environnement et développer une conscience civique."],
  ["EMC-20", "EMC", "Culture de l’engagement", "Savoir s’intégrer dans une démarche collaborative et enrichir son travail ou sa réflexion grâce à cette démarche."],
  ["T24-1", "T24", "Thème 1 – Les objets et les systèmes techniques : leurs usages et leurs interactions à découvrir et à analyser", "Décrire les liens entre usages et évolutions technologiques des objets et des systèmes techniques"],
  ["T24-2", "T24", "Thème 1 – Les objets et les systèmes techniques : leurs usages et leurs interactions à découvrir et à analyser", "Décrire les interactions entre un objet ou un système technique, son environnement et les utilisateurs"],
  ["T24-3", "T24", "Thème 1 – Les objets et les systèmes techniques : leurs usages et leurs interactions à découvrir et à analyser", "Caractériser et choisir un objet ou un système technique selon différents critères"],
  ["T24-4", "T24", "Thème 2 – Structure, fonctionnement, comportement : des objets et des systèmes techniques à comprendre", "Décrire et caractériser l’organisation interne d’un objet ou d’un système technique et ses échanges avec son environnement (énergies, données)"],
  ["T24-5", "T24", "Thème 2 – Structure, fonctionnement, comportement : des objets et des systèmes techniques à comprendre", "Identifier un dysfonctionnement d’un objet technique et y remédier"],
  ["T24-6", "T24", "Thème 2 – Structure, fonctionnement, comportement : des objets et des systèmes techniques à comprendre", "Comprendre et modifier un programme associé à une fonctionnalité d’un objet ou d’un système technique"],
  ["T24-7", "T24", "Thème 3 – Création, conception, réalisation, innovations : des objets à concevoir et à réaliser", "Imaginer, concevoir et réaliser une ou des solutions en réponse à un besoin, à des exigences (de développement durable, par exemple) ou à la nécessité d’améliorations dans une démarche de créativité"],
  ["T24-8", "T24", "Thème 3 – Création, conception, réalisation, innovations : des objets à concevoir et à réaliser", "Valider les solutions techniques par des simulations ou par des protocoles de tests"],
  ["T24-9", "T24", "Thème 3 – Création, conception, réalisation, innovations : des objets à concevoir et à réaliser", "Concevoir, écrire, tester et mettre au point un programme"],
  ["T20-1", "T20", "Pratiquer des démarches scientifiques et technologiques", "Imaginer, synthétiser, formaliser et respecter une procédure, un protocole."],
  ["T20-2", "T20", "Pratiquer des démarches scientifiques et technologiques", "Mesurer des grandeurs de manière directe ou indirecte."],
  ["T20-3", "T20", "Pratiquer des démarches scientifiques et technologiques", "Rechercher des solutions techniques à un problème posé, expliciter ses choix et les communiquer en argumentant."],
  ["T20-4", "T20", "Pratiquer des démarches scientifiques et technologiques", "Participer à l’organisation et au déroulement de projets."],
  ["T20-5", "T20", "Concevoir, créer, réaliser", "Identifier un besoin et énoncer un problème technique, identifier les conditions, contraintes et ressources correspondantes, dans une logique de développement durable et d’atténuation du réchauffement climatique."],
  ["T20-6", "T20", "Concevoir, créer, réaliser", "Identifier le(s) matériau(x), les flux d’énergie et d’information dans le cadre d’une production technique sur un objet et décrire les transformations qui s’opèrent."],
  ["T20-7", "T20", "Concevoir, créer, réaliser", "S’approprier un cahier des charges."],
  ["T20-8", "T20", "Concevoir, créer, réaliser", "Associer des solutions techniques à des fonctions."],
  ["T20-9", "T20", "Concevoir, créer, réaliser", "Imaginer des solutions en réponse au besoin."],
  ["T20-10", "T20", "Concevoir, créer, réaliser", "Réaliser, de manière collaborative, le prototype de tout ou partie d’un objet pour valider une solution."],
  ["T20-11", "T20", "Concevoir, créer, réaliser", "Imaginer, concevoir et programmer des applications informatiques nomades."],
  ["T20-12", "T20", "S’approprier des outils et des méthodes", "Exprimer sa pensée à l’aide d’outils de description adaptés : croquis, schémas, graphes, diagrammes, tableaux (représentations non normées)."],
  ["T20-13", "T20", "S’approprier des outils et des méthodes", "Traduire, à l’aide d’outils de représentation numérique, des choix de solutions sous forme de croquis, de dessins ou de schémas."],
  ["T20-14", "T20", "S’approprier des outils et des méthodes", "Présenter à l’oral et à l’aide de supports numériques multimédia des solutions techniques au moment des revues de projet."],
  ["T20-15", "T20", "Pratiquer des langages", "Décrire, en utilisant les outils et langages de descriptions adaptés, la structure et le comportement des objets."],
  ["T20-16", "T20", "Pratiquer des langages", "Appliquer les principes élémentaires de l’algorithmique et du codage à la résolution d’un problème simple."],
  ["T20-17", "T20", "Mobiliser des outils numériques", "Simuler numériquement la structure et/ou le comportement d’un objet."],
  ["T20-18", "T20", "Mobiliser des outils numériques", "Organiser, structurer et stocker des ressources numériques."],
  ["T20-19", "T20", "Mobiliser des outils numériques", "Lire, utiliser et produire des représentations numériques d’objets."],
  ["T20-20", "T20", "Mobiliser des outils numériques", "Piloter un système connecté localement ou à distance."],
  ["T20-21", "T20", "Mobiliser des outils numériques", "Modifier ou paramétrer le fonctionnement d’un objet communicant."],
  ["T20-22", "T20", "Adopter un comportement éthique et responsable", "Développer les bonnes pratiques de l’usage des objets communicants."],
  ["T20-23", "T20", "Adopter un comportement éthique et responsable", "Analyser l’impact environnemental d’un objet et de ses constituants."],
  ["T20-24", "T20", "Adopter un comportement éthique et responsable", "Analyser le cycle de vie d’un objet."],
  ["T20-25", "T20", "Se situer dans l’espace et dans le temps", "Regrouper des objets en familles et lignées."],
  ["T20-26", "T20", "Se situer dans l’espace et dans le temps", "Relier les évolutions technologiques aux inventions et innovations qui marquent des ruptures dans les solutions techniques."],
  ["EMI-1", "EMI", "Utiliser les médias et les informations de manière autonome", "Utiliser des dictionnaires et encyclopédies sur tous supports."],
  ["EMI-2", "EMI", "Utiliser les médias et les informations de manière autonome", "Utiliser des documents de vulgarisation scientifique."],
  ["EMI-3", "EMI", "Utiliser les médias et les informations de manière autonome", "Exploiter le centre de ressources comme outil de recherche de l'information."],
  ["EMI-4", "EMI", "Utiliser les médias et les informations de manière autonome", "Avoir connaissance du fonds d’ouvrages en langue étrangère ou régionale disponible au CDI et les utiliser régulièrement."],
  ["EMI-5", "EMI", "Utiliser les médias et les informations de manière autonome", "Se familiariser avec les différents modes d’expression des médias en utilisant leurs canaux de diffusion."],
  ["EMI-6", "EMI", "Utiliser les médias et les informations de manière autonome", "Utiliser les genres et les outils d'information à disposition adaptés à ses recherches."],
  ["EMI-7", "EMI", "Utiliser les médias et les informations de manière autonome", "Découvrir comment l’information est indexée et hiérarchisée, comprendre les principaux termes techniques associés."],
  ["EMI-8", "EMI", "Utiliser les médias et les informations de manière autonome", "Exploiter les modes d’organisation de l’information dans un corpus documentaire (clés du livre documentaire, rubriquage d'un périodique, arborescence d’un site)."],
  ["EMI-9", "EMI", "Utiliser les médias et les informations de manière autonome", "Classer ses propres documents sur sa tablette, son espace personnel, au collège ou chez soi sur des applications mobiles ou dans le « nuage ». Organiser des portefeuilles thématiques."],
  ["EMI-10", "EMI", "Utiliser les médias et les informations de manière autonome", "Acquérir une méthode de recherche exploratoire d’informations et de leur exploitation par l’utilisation avancée des moteurs de recherche."],
  ["EMI-11", "EMI", "Utiliser les médias et les informations de manière autonome", "Adopter progressivement une démarche raisonnée dans la recherche d’informations."],
  ["EMI-12", "EMI", "Exploiter l’information de manière raisonnée", "Distinguer les sources d’information, s’interroger sur la validité et sur la fiabilité d’une information, son degré de pertinence."],
  ["EMI-13", "EMI", "Exploiter l’information de manière raisonnée", "S’entraîner à distinguer une information scientifique vulgarisée d’une information pseudo-scientifique grâce à des indices textuels ou paratextuels et à la validation de la source."],
  ["EMI-14", "EMI", "Exploiter l’information de manière raisonnée", "Apprendre à distinguer subjectivité et objectivité dans l’étude d’un objet médiatique."],
  ["EMI-15", "EMI", "Exploiter l’information de manière raisonnée", "Découvrir des représentations du monde véhiculées par les médias."],
  ["EMI-16", "EMI", "Exploiter l’information de manière raisonnée", "S’interroger sur l’influence des médias sur la consommation et la vie démocratique."],
  ["EMI-17", "EMI", "Utiliser les médias de manière responsable", "Comprendre ce que sont l’identité et la trace numériques."],
  ["EMI-18", "EMI", "Utiliser les médias de manière responsable", "Se familiariser avec les notions d’espace privé et d’espace public."],
  ["EMI-19", "EMI", "Utiliser les médias de manière responsable", "Pouvoir se référer aux règles de base du droit d'expression et de publication en particulier sur les réseaux."],
  ["EMI-20", "EMI", "Utiliser les médias de manière responsable", "Se questionner sur les enjeux démocratiques liés à la production participative d’informations et à l’information journalistique."],
  ["EMI-21", "EMI", "Utiliser les médias de manière responsable", "S’initier à la déontologie des journalistes."],
  ["EMI-22", "EMI", "Produire, communiquer, partager des informations", "Utiliser les plates-formes collaboratives numériques pour coopérer avec les autres."],
  ["EMI-23", "EMI", "Produire, communiquer, partager des informations", "Participer à une production coopérative multimédia en prenant en compte les destinataires."],
  ["EMI-24", "EMI", "Produire, communiquer, partager des informations", "S'engager dans un projet de création et publication sur papier ou en ligne utile à une communauté d’utilisateurs dans ou hors de l’établissement qui respecte droit et éthique de l’information."],
  ["EMI-25", "EMI", "Produire, communiquer, partager des informations", "Développer des pratiques culturelles à partir d'outils de production numérique."],
  ["EMI-26", "EMI", "Produire, communiquer, partager des informations", "Distinguer la citation du plagiat."],
  ["EMI-27", "EMI", "Produire, communiquer, partager des informations", "Distinguer la simple collecte d’informations de la structuration des connaissances."]
];

var MATIERES_NOMS = {
  EMI: "Éducation aux médias et à l'information",
  EMC: "Enseignement moral et civique (repères 2020)",
  T24: "Technologie (programme 2024)",
  T20: "Technologie (programme 2020, s'il figure encore dans Pronote)"
};

/* ---------------------------------------------------------------------------
   1. Les « Je sais… »
   src   niveaux de l'atelier qui le valident
   mode  'meilleur' : la meilleure couleur obtenue sur les niveaux sources (le
         rangement du devoir se refait à la fin de CHAQUE niveau de traitement de texte)
   type  'connexion' | 'manuel' | 'lepc' : calculés autrement qu'avec un atelier
   c / s / m  items CRCN / socle / matières
   --------------------------------------------------------------------------- */
var JE_SAIS = [
  {id:'ms1', at:'ms', src:[1], t:"viser et cliquer au bon endroit", c:['5.2·N1b']},
  {id:'ms2', at:'ms', src:[2], t:"glisser-déposer un objet", c:['5.2·N1b']},
  {id:'ms3', at:'ms', src:[3], t:"faire un double-clic", c:['5.2·N1b']},
  {id:'ms4', at:'ms', src:[4], t:"faire un clic droit et choisir dans le menu", c:['5.2·N1b']},
  {id:'ms5', at:'ms', src:[5], t:"sélectionner plusieurs éléments", c:['5.2·N1b']},
  {id:'ms6', at:'ms', src:[6], t:"faire défiler une page avec la molette", c:['5.2·N1b']},
  {id:'ms7', at:'ms', src:[7], t:"battre Gruk : la souris sous pression", c:['5.2·N1b']},

  {id:'kb1', at:'kb', src:[1,2,4], t:"taper les lettres, les majuscules et les chiffres", c:['5.2·N1b']},
  {id:'kb2', at:'kb', src:[3,5], t:"taper les accents et les symboles", c:['5.2·N1b','3.1·N1']},
  {id:'kb3', at:'kb', src:[6], t:"taper un texte entier", c:['3.1·N1']},
  {id:'kb4', at:'kb', src:[7], t:"battre K0RT3X au clavier", c:['5.2·N1b']},

  {id:'tt1', at:'tt', src:[1], t:"mettre un texte en forme : gras, taille, couleur, police", c:['3.1·N1'], s:['D2-6']},
  {id:'tt2', at:'tt', src:[2], t:"faire des paragraphes et aligner mon texte", c:['3.1·N1','3.3·N1'], s:['D2-6']},
  {id:'tt3', at:'tt', src:[3], t:"faire des listes et organiser un texte", c:['3.3·N1','3.1·N1'], s:['D2-6']},
  {id:'tt4', at:'tt', src:[4], t:"utiliser les raccourcis Ctrl (gras, copier, coller…)", c:['3.1·N1','5.2·N1b'], s:['D2-6']},
  {id:'tt5', at:'tt', src:[5], t:"couper, copier et déplacer du texte", c:['3.1·N1'], s:['D2-6']},
  {id:'tt6', at:'tt', src:[6], t:"créer et mettre en forme un tableau", c:['3.1·N3b'], s:['D2-6']},
  {id:'tt7', at:'tt', src:[7], t:"insérer une image, la redimensionner et la rogner", c:['3.1·N2','3.1·N3b','3.2·N3b'], s:['D2-6']},
  {id:'ttS', at:'tt', src:[1,2,3,4,5,6,7], mode:'meilleur', t:"enregistrer mon devoir au bon endroit",
     c:['1.2·N1','1.2·N2','5.2·N3b'], s:['D2-8'], m:['EMI-9','T20-18']},

  {id:'df1', at:'df', src:[1], t:"ouvrir, agrandir, réduire et fermer des fenêtres", c:['5.2·N1b']},
  {id:'df2', at:'df', src:[2], t:"me déplacer dans les dossiers", c:['5.2·N2','1.2·N1'], m:['T20-18']},
  {id:'df3', at:'df', src:[3], t:"créer et renommer des dossiers", c:['1.2·N3b','5.2·N3b'], s:['D2-8'], m:['EMI-9','T20-18']},
  {id:'df4', at:'df', src:[4], t:"déplacer et copier des fichiers", c:['1.2·N3b','5.2·N3b'], s:['D2-8'], m:['EMI-9','T20-18']},
  {id:'df5', at:'df', src:[5], t:"supprimer et récupérer dans la corbeille", c:['5.2·N3b','5.1·N3b'], m:['T20-18']},
  {id:'df6', at:'df', src:[6], t:"retrouver un fichier et trier une liste", c:['5.2·N2','1.2·N1','1.3·N3a'], s:['D2-1'], m:['T20-18']},
  {id:'df7', at:'df', src:[7], t:"reconnaître le type d'un fichier à son extension", c:['1.2·N4c','5.1·N3b','4.1·N4b'], m:['T20-18']},
  {id:'df8', at:'df', src:[8], t:"lire les propriétés d'un fichier (date, taille)", c:['1.2·N5b'], m:['T20-18']},
  {id:'df9', at:'df', src:[9], t:"repérer et éliminer un virus (CORRUPTUS)", c:['4.1·N2','5.1·N3a'], m:['T20-22']},

  {id:'nv1', at:'nv', src:[1], t:"utiliser un navigateur : adresse, onglets, retour", c:['5.2·N1b']},
  {id:'nv2', at:'nv', src:[2], t:"reconnaître un lien et une vraie adresse", c:['1.1·N2b','4.1·N2'], s:['D3-6'], m:['EMI-8']},
  {id:'nv3', at:'nv', src:[3], t:"chercher avec de bons mots-clés et choisir les bons résultats",
     c:['1.1·N1b','1.1·N2a','1.1·N2b'], s:['D2-4','D2-5'], m:['EMI-10','EMI-7','EMI-12']},
  {id:'nv4', at:'nv', src:[4], t:"utiliser les favoris et l'historique", c:['5.2·N2','4.2·N2b','4.2·N2c'], s:['D2-1'], m:['EMI-17']},
  {id:'nv5', at:'nv', src:[5], t:"repérer une publicité et fermer une pop-up", c:['2.1·N1','4.1·N2','1.1·N2b'], s:['D3-6'], m:['EMI-7','EMI-16']},
  {id:'nv6', at:'nv', src:[6], t:"dire si une adresse ou un mail est fiable", c:['1.1·N3c','4.1·N4b','4.2·N4c'], s:['D3-6'], m:['EMI-12']},
  {id:'nv7', at:'nv', src:[7], t:"télécharger sans danger", c:['4.1·N3','4.1·N4b'], m:['T20-22']},
  {id:'nv8', at:'nv', src:[8], t:"créer un mot de passe solide et le récupérer", c:['4.1·N4c','4.2·N1','2.4·N2','5.1·N2'], m:['T20-22']},
  {id:'nv9', at:'nv', src:[9], t:"démasquer une fausse information (INFOX)", c:['2.2·N2d','1.1·N3c'], s:['D2-5','D3-7'], m:['EMI-12','EMC-11','EMC-13']},

  {id:'ml1', at:'ml', src:[1], t:"lire, écrire et répondre à un mail", c:['2.1·N2a'], s:['D2-8']},
  {id:'ml2', at:'ml', src:[2], t:"choisir entre À, Cc et Cci", c:['2.2·N3a','2.4·N1','4.2·N3a'], s:['D2-8'], m:['EMI-18']},
  {id:'ml3', at:'ml', src:[3], t:"gérer mes contacts et une liste de diffusion", c:['2.1·N3a','2.2·N3a'], s:['D2-8']},
  {id:'ml4', at:'ml', src:[4], t:"envoyer et enregistrer une pièce jointe", c:['2.2·N2a','3.1·N2','1.2·N1'], s:['D2-8'], m:['EMI-9']},
  {id:'ml5', at:'ml', src:[5], t:"écrire un mail soigné avec une signature", c:['3.1·N2','2.1·N2b']},
  {id:'ml6', at:'ml', src:[6], t:"ranger ma boîte mail", c:['5.2·N3b','2.1·N1'], s:['D2-1']},
  {id:'ml7', at:'ml', src:[7], t:"rechercher, trier et filtrer mes mails", c:['1.3·N3a','5.2·N2'], s:['D2-1']},
  {id:'ml8', at:'ml', src:[8], t:"noter mes rendez-vous et mes devoirs dans un agenda", c:['2.1·N3a'], s:['D2-2','D2-1']},
  {id:'ml9', at:'ml', src:[9], t:"démasquer un mail piège (LE PHISHER)", c:['4.1·N4b','4.2·N1','4.2·N3a'], s:['D3-6'], m:['EMC-11','T20-22']},

  {id:'cnx', at:'autre', type:'connexion', t:"me connecter avec mon propre mot de passe", c:['5.2·N1a','4.1·N4c']},
  {id:'mc',  at:'autre', type:'manuel', t:"écrire, tester et corriger un programme (MakeCode)",
     c:['3.4·N1','3.4·N2','3.4·N3c','3.4·N4b'], s:['D1.3-2','D1.3-3','D1.3-4','D4-8'], m:['T24-6','T24-9','T20-16','T20-20']},
  {id:'pc',  at:'autre', type:'lepc', t:"nommer les pièces d'un ordinateur, le monter et le réparer (Le PC)",
     c:['5.1·N1'], m:['T24-4','T24-5']}
];

var AUTRE = { id:'autre', nom:'Hors des ateliers', ic:'🧩', hue:'#64748b' };

/* ---------------------------------------------------------------------------
   2. Statuts
   --------------------------------------------------------------------------- */
var STATUTS = {
  tbm:{rang:4, court:'TBM', prof:'Très bonne maîtrise',   eleve:'Expert',            coul:'#15803d', fond:'#dcfce7'},
  ms: {rang:3, court:'MS',  prof:'Maîtrise satisfaisante', eleve:'Acquis',            coul:'#4ade80', fond:'#effdf3'},
  mf: {rang:2, court:'MF',  prof:'Maîtrise fragile',       eleve:'Fragile',           coul:'#facc15', fond:'#fefce8'},
  mi: {rang:1, court:'MI',  prof:'Maîtrise insuffisante',  eleve:'À retravailler',    coul:'#ef4444', fond:'#fef2f2'},
  enc:{rang:0, court:'…',   prof:'En cours',               eleve:'En cours',          coul:'#cbd5e1', fond:'#f8fafc'},
  nt: {rang:0, court:'—',   prof:'Non travaillée',         eleve:'Pas encore fait',   coul:'#e2e8f0', fond:'#f8fafc'}
};
var ORDRE = ['tbm','ms','mf','mi','enc','nt'];
var SCORE = {tbm:4, ms:3, mf:2, mi:1};

/* Boss : niveau, trophée qui le prouve. La difficulté de la victoire est rangée dans
   le trophée (cf. SCALES de scripts/badges.js). LE PHISHER n'a pas de modes : ses
   étoiles décident, comme pour les autres niveaux de la messagerie. */
var BOSS = { ms:{n:7, b:'boss.gruk'}, kb:{n:7, b:'boss.kortex'}, df:{n:9, b:'boss.corruptus'},
             nv:{n:9, b:'boss.infox'}, ml:{n:9, b:'boss.phisher'} };
var RANG_DIFF = { easy:0, tranquille:0, medium:1, normal:1, hard:2, heroique:2, extreme:3 };

function entier(v, def){ var n = parseInt(v, 10); return isNaN(n) ? def : n; }
function lireJson(v){ try{ return JSON.parse(v || 'null'); }catch(e){ return null; } }
function atelier(id){
  var A = window.ATELIERS || [];
  for(var i = 0; i < A.length; i++) if(A[i].id === id) return A[i];
  return id === 'autre' ? AUTRE : null;
}

/* ---------------------------------------------------------------------------
   3. Couleur d'UN niveau d'atelier, d'après les clés de progression brutes
      d       {clé: valeur} — Store.snapshot() côté élève, progression côté prof
      badges  objet badges_v1 déjà décodé
   Renvoie un statut, ou 'saute' : niveau débloqué sans avoir été joué (placé là
   par le professeur, ou « Tout débloquer » du devkit). Il ne prouve rien : on ne
   le compte pas.
   --------------------------------------------------------------------------- */
function statutNiveau(d, badges, at, n){
  var a = atelier(at); if(!a || !a.niveaux) return 'nt';
  var nb = a.niveaux.length;
  var u = Math.max(1, entier(d[at + '_unlocked'], 1));
  var bossDef = BOSS[at] && BOSS[at].n === n ? BOSS[at] : null;
  var bossGagne = bossDef ? badges[bossDef.b] : null;
  var maitre = !!badges[at + '.master'];
  var fini = n < u || (n === nb && maitre) || !!bossGagne;
  var aEtape = d[at + '_step_l' + n] != null;
  var etape = entier(d[at + '_step_l' + n], 0);

  var signal = false, etoiles = null;
  if(at === 'ms' || at === 'kb'){
    signal = entier(d[at + '_ease_l' + n], 0) > 0;          /* « Plus facile » activé */
  }else if(at === 'tt' || at === 'df'){
    signal = d[at + '_err_l' + n] === '1';                  /* au moins une erreur */
  }else if(at === 'nv' || at === 'ml'){
    var carte = lireJson(d[at + '_stars']) || {};
    var tot = (a.missions && a.missions[n - 1]) || 0, vus = 0, mini = 3;
    for(var i = 1; i <= tot; i++){
      var s = entier(carte[n + '.' + i], 0);
      if(s > 0){ vus++; if(s < mini) mini = s; }
    }
    etoiles = { vus: vus, tot: tot, mini: mini };
    signal = vus > 0 && mini <= 1;                          /* une mission à 1 étoile */
  }

  if(fini){
    var joue = aEtape || signal || !!bossGagne || (etoiles && etoiles.vus > 0) || (n === nb && maitre);
    if(!joue) return 'saute';
    if(bossGagne && typeof bossGagne === 'object' && bossGagne.d != null && RANG_DIFF[bossGagne.d] != null){
      var r = RANG_DIFF[bossGagne.d];
      return r >= 2 ? 'tbm' : r === 1 ? 'ms' : 'mf';
    }
    if(signal) return 'mf';
    if(etoiles && etoiles.vus) return (etoiles.vus === etoiles.tot && etoiles.mini >= 3) ? 'tbm' : 'ms';
    if(etoiles || bossGagne) return 'ms';                   /* fini, mais sans détail connu */
    return 'tbm';
  }
  if(n > u) return 'nt';
  if(signal) return 'mi';
  return (etape > 0 || (etoiles && etoiles.vus > 0)) ? 'enc' : 'nt';
}

/* ---------------------------------------------------------------------------
   4. Couleur d'un « Je sais »
   --------------------------------------------------------------------------- */
function agreger(sts, mode){
  sts = sts.filter(function(s){ return s !== 'saute'; });
  if(!sts.length) return 'nt';
  var finis = sts.filter(function(s){ return s === 'tbm' || s === 'ms' || s === 'mf'; });
  var aMi = sts.indexOf('mi') >= 0, aEnc = sts.indexOf('enc') >= 0;
  if(mode === 'meilleur'){
    if(finis.length) return finis.reduce(function(m, s){ return SCORE[s] > SCORE[m] ? s : m; });
    return aMi ? 'mi' : aEnc ? 'enc' : 'nt';
  }
  if(finis.length === sts.length) return finis.reduce(function(m, s){ return SCORE[s] < SCORE[m] ? s : m; });
  if(aMi) return 'mi';
  if(finis.length) return 'mf';            /* une partie seulement des niveaux sources */
  return aEnc ? 'enc' : 'nt';
}

/* Le PC : chaque chapitre fini porte 1 à 3 étoiles (dépôt le-pc). */
function statutLePc(d){
  var st = (lireJson(d.pc_progression) || {}).state;
  if(!st || !st.results) return { st:'nt', detail:[] };
  var app = (window.APPS_LIEES || []).filter(function(x){ return x.id === 'pc'; })[0];
  var chap = app ? app.chapitres : [];
  var detail = chap.map(function(c){
    var r = st.results[c.id];
    var s = !r ? 'nt' : !r.done ? 'enc' : (r.stars >= 3 ? 'tbm' : r.stars === 2 ? 'ms' : 'mf');
    return { nom: c.nom, st: s };
  });
  return { st: agreger(detail.map(function(x){ return x.st; })), detail: detail };
}

/* ---------------------------------------------------------------------------
   5. Évaluation complète d'un élève
      ctx.connecte  l'élève s'est déjà connecté à son compte
   Renvoie { js: {id: {st, detail:[{n, nom, st}]}}, items: {code: {st, moy, js:[id…]}} }
   --------------------------------------------------------------------------- */
function evaluer(d, ctx){
  d = d || {}; ctx = ctx || {};
  var badges = lireJson(d.badges_v1) || {};
  var manuel = lireJson(d.comp_manuel) || {};
  var js = {};

  JE_SAIS.forEach(function(j){
    var res;
    if(j.type === 'connexion') res = { st: ctx.connecte ? 'ms' : 'nt', detail: [] };
    else if(j.type === 'manuel') res = { st: STATUTS[manuel[j.id]] && SCORE[manuel[j.id]] ? manuel[j.id] : 'nt', detail: [], manuel: true };
    else if(j.type === 'lepc') res = statutLePc(d);
    else {
      var a = atelier(j.at);
      var detail = j.src.map(function(n){
        return { n: n, nom: a ? a.niveaux[n - 1] : '', st: statutNiveau(d, badges, j.at, n) };
      });
      res = { st: agreger(detail.map(function(x){ return x.st; }), j.mode), detail: detail };
    }
    js[j.id] = res;
  });

  var items = {};
  JE_SAIS.forEach(function(j){
    [].concat(j.c || [], j.s || [], j.m || []).forEach(function(code){
      (items[code] = items[code] || { js: [] }).js.push(j.id);
    });
  });
  Object.keys(items).forEach(function(code){
    var it = items[code], somme = 0, nb = 0, enc = false;
    it.js.forEach(function(id){
      var s = js[id].st;
      if(SCORE[s]){ somme += SCORE[s]; nb++; } else if(s === 'enc') enc = true;
    });
    it.moy = nb ? somme / nb : null;
    it.st = !nb ? (enc ? 'enc' : 'nt')
          : it.moy >= 3.5 ? 'tbm' : it.moy >= 2.5 ? 'ms' : it.moy >= 1.75 ? 'mf' : 'mi';
  });
  return { js: js, items: items };
}

/* ---------------------------------------------------------------------------
   6. Référentiels à afficher, regroupés
      onglet 'crcn' | 'socle' | 'mat' ; cycle 3 (6e) ou 4
   Chaque item : {code, texte, niveau?, couvert} — couvert = au moins un « Je sais »
   le nourrit. Les items non couverts restent affichés, en gris (choix du professeur) :
     CRCN   tous les items des niveaux 1 à 3 (au cycle 3, le positionnement s'arrête
            là), plus les items couverts des niveaux 4 et 5 au cycle 4 ;
     socle  les phrases des éléments signifiants qu'on travaille ;
     matières  les compétences travaillées dont au moins un item est couvert.
   --------------------------------------------------------------------------- */
var COUVERTS = (function(){
  var o = {};
  JE_SAIS.forEach(function(j){ [].concat(j.c || [], j.s || [], j.m || []).forEach(function(c){ o[c] = true; }); });
  return o;
})();

function referentiel(onglet, cycle){
  var groupes = [], parCle = {};
  function groupe(cle, titre, sous){
    if(!parCle[cle]){ parCle[cle] = { cle: cle, titre: titre, sous: sous || '', items: [] }; groupes.push(parCle[cle]); }
    return parCle[cle];
  }
  if(onglet === 'crcn'){
    Object.keys(CRCN.comp).forEach(function(c){
      groupe(c, c + ' ' + CRCN.comp[c], CRCN.domaines[c.split('.')[0]]);
    });
    CRCN.items.forEach(function(it){
      var code = it[0], niv = it[1], couvert = !!COUVERTS[code];
      if(niv > 3 && (cycle === 3 || !couvert)) return;
      parCle[code.split('·')[0]].items.push({ code: code, texte: it[2], niveau: niv, couvert: couvert });
    });
  }else if(onglet === 'socle'){
    var elemsVus = {};
    SOCLE.forEach(function(r){ if(COUVERTS[r[0]]) elemsVus[r[1] + '|' + r[3]] = true; });
    SOCLE.forEach(function(r){
      if(!elemsVus[r[1] + '|' + r[3]]) return;
      groupe(r[1] + '|' + r[3], r[1] + ' · ' + r[3], r[2]).items.push({ code: r[0], texte: r[4], couvert: !!COUVERTS[r[0]] });
    });
  }else{
    var grVus = {};
    MATIERES.forEach(function(r){ if(COUVERTS[r[0]]) grVus[r[1] + '|' + r[2]] = true; });
    MATIERES.forEach(function(r){
      if(!grVus[r[1] + '|' + r[2]]) return;
      groupe(r[1] + '|' + r[2], r[2], MATIERES_NOMS[r[1]]).items.push({ code: r[0], texte: r[3], couvert: !!COUVERTS[r[0]] });
    });
  }
  return groupes.filter(function(g){ return g.items.length; });
}

/* Libellé complet d'un code, quel que soit son référentiel. */
var LIBELLES = (function(){
  var o = {};
  CRCN.items.forEach(function(it){ o[it[0]] = it[2]; });
  SOCLE.forEach(function(r){ o[r[0]] = r[4]; });
  MATIERES.forEach(function(r){ o[r[0]] = r[3]; });
  return o;
})();

/* Noms des compétences numériques d'un « Je sais » : ce que la page élève affiche
   sous chaque phrase (« Gérer des données »), sans code ni jargon de niveau. */
function competencesDe(j){
  var vu = {}, out = [];
  (j.c || []).forEach(function(code){
    var c = code.split('·')[0];
    if(!vu[c]){ vu[c] = true; out.push({ code: c, nom: CRCN.comp[c] }); }
  });
  return out;
}

/* « Naviguer sur internet N3 « Chercher sur internet » » : d'où vient un item. */
function sourcesDe(code){
  return JE_SAIS.filter(function(j){ return [].concat(j.c || [], j.s || [], j.m || []).indexOf(code) >= 0; });
}

return {
  CRCN: CRCN, SOCLE: SOCLE, MATIERES: MATIERES, MATIERES_NOMS: MATIERES_NOMS,
  JE_SAIS: JE_SAIS, STATUTS: STATUTS, ORDRE: ORDRE, SCORE: SCORE, AUTRE: AUTRE,
  atelier: atelier, statutNiveau: statutNiveau, evaluer: evaluer, referentiel: referentiel,
  libelle: function(code){ return LIBELLES[code] || ''; },
  competencesDe: competencesDe, sourcesDe: sourcesDe, couvert: function(c){ return !!COUVERTS[c]; }
};
})();
