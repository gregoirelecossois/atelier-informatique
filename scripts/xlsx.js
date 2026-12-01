/* ============================================================================
   xlsx.js — fabrique un classeur Excel (.xlsx) dans le navigateur, sans bibliothèque
   ----------------------------------------------------------------------------
   Un .xlsx est un ZIP de fichiers XML. On l'écrit en entier ici (ZIP « stocké », sans
   compression) : pas de CDN, donc l'export marche aussi hors ligne et ne dépend
   d'aucun service extérieur.

   Xlsx.classeur(feuilles) → Blob
   Xlsx.telecharger(feuilles, nomFichier)

   Une feuille :
     nom        31 caractères au plus (coupé sinon), sans : \ / ? * [ ]
     lignes     tableau de lignes ; une ligne = tableau de cellules
                cellule = null | texte | nombre | { v: texte|nombre, s: style }
     colonnes   largeurs, en caractères (index 0 = colonne A)
     hauteurs   { index de ligne (0 = ligne 1): hauteur en points }
     fusions    [ 'A1:C1', … ]
     figer      { col: n, lig: n } — colonnes / lignes figées à gauche / en haut
     filtre     'A12:F200' — filtre automatique
     repeter    { lignes: '1:4', colonnes: 'A:C' } — répétés à l'impression
     paysage    true pour imprimer en paysage
     ajuster    avec paysage : false pour NE PAS réduire la feuille à la largeur d'une
                page (feuille très large : elle s'imprime alors sur plusieurs pages)

   Un style : { gras, italique, taille, couleur:'#rrggbb', fond:'#rrggbb', retour
                (renvoi à la ligne), rotation (degrés), h:'left|center|right',
                v:'top|center|bottom', bordure:true }
   ============================================================================ */
window.Xlsx = (function(){
'use strict';

/* ---- ZIP ------------------------------------------------------------------ */
var CRC = (function(){
  var t = new Uint32Array(256);
  for(var n = 0; n < 256; n++){
    var c = n;
    for(var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(o){
  var c = 0xFFFFFFFF;
  for(var i = 0; i < o.length; i++) c = CRC[(c ^ o[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function utf8(s){ return new TextEncoder().encode(s); }

function zip(fichiers){                     /* [{nom, texte}] → Uint8Array */
  var d = new Date();
  var heure = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  var jour = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  var morceaux = [], central = [], decalage = 0;
  fichiers.forEach(function(f){
    var nom = utf8(f.nom), data = utf8(f.texte), crc = crc32(data);
    var loc = new DataView(new ArrayBuffer(30));
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true);
    loc.setUint16(8, 0, true); loc.setUint16(10, heure, true); loc.setUint16(12, jour, true);
    loc.setUint32(14, crc, true); loc.setUint32(18, data.length, true); loc.setUint32(22, data.length, true);
    loc.setUint16(26, nom.length, true); loc.setUint16(28, 0, true);
    var cen = new DataView(new ArrayBuffer(46));
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true);
    cen.setUint16(8, 0x0800, true); cen.setUint16(10, 0, true); cen.setUint16(12, heure, true);
    cen.setUint16(14, jour, true); cen.setUint32(16, crc, true); cen.setUint32(20, data.length, true);
    cen.setUint32(24, data.length, true); cen.setUint16(28, nom.length, true);
    cen.setUint32(42, decalage, true);
    morceaux.push(new Uint8Array(loc.buffer), nom, data);
    central.push(new Uint8Array(cen.buffer), nom);
    decalage += 30 + nom.length + data.length;
  });
  var tailleCentral = central.reduce(function(t, m){ return t + m.length; }, 0);
  var fin = new DataView(new ArrayBuffer(22));
  fin.setUint32(0, 0x06054b50, true); fin.setUint16(8, fichiers.length, true);
  fin.setUint16(10, fichiers.length, true); fin.setUint32(12, tailleCentral, true);
  fin.setUint32(16, decalage, true);
  var tout = morceaux.concat(central, [new Uint8Array(fin.buffer)]);
  var out = new Uint8Array(decalage + tailleCentral + 22), p = 0;
  tout.forEach(function(m){ out.set(m, p); p += m.length; });
  return out;
}

/* ---- Outils XML ---------------------------------------------------------------- */
function x(s){
  return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function lettre(i){                         /* 0 → A, 26 → AA */
  var s = ''; i++;
  while(i > 0){ var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
  return s;
}
function argb(c){ return 'FF' + String(c).replace('#', '').toUpperCase(); }
function nomFeuille(n){ return String(n).replace(/[:\\\/?*\[\]]/g, ' ').slice(0, 31) || 'Feuille'; }
function refFeuille(n){ return "'" + nomFeuille(n).replace(/'/g, "''") + "'"; }
function absolu(plage){                     /* '1:4' → $1:$4, 'A:C' → $A:$C */
  return plage.split(':').map(function(p){ return '$' + p; }).join(':');
}

/* ---- Styles (dédoublonnés) --------------------------------------------------- */
function Styles(){
  var polices = ['<font><sz val="11"/><name val="Calibri"/><family val="2"/></font>'];
  var fonds = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>'];
  var bordures = ['<border><left/><right/><top/><bottom/><diagonal/></border>',
    '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right>' +
    '<top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>'];
  var xfs = ['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'];
  var index = { '{}': 0 };
  function cherche(liste, xml){ var i = liste.indexOf(xml); if(i < 0){ liste.push(xml); i = liste.length - 1; } return i; }

  this.id = function(s){
    if(!s) return 0;
    var cle = JSON.stringify(s);
    if(index[cle] != null) return index[cle];
    var police = '<font>' + (s.gras ? '<b/>' : '') + (s.italique ? '<i/>' : '') +
      '<sz val="' + (s.taille || 11) + '"/>' + (s.couleur ? '<color rgb="' + argb(s.couleur) + '"/>' : '') +
      '<name val="Calibri"/><family val="2"/></font>';
    var f = cherche(polices, police);
    var fo = s.fond ? cherche(fonds, '<fill><patternFill patternType="solid"><fgColor rgb="' + argb(s.fond) +
      '"/><bgColor indexed="64"/></patternFill></fill>') : 0;
    var b = s.bordure ? 1 : 0;
    var al = '';
    if(s.h || s.v || s.retour || s.rotation){
      al = '<alignment' + (s.h ? ' horizontal="' + s.h + '"' : '') + ' vertical="' + (s.v || 'center') + '"' +
        (s.retour ? ' wrapText="1"' : '') + (s.rotation ? ' textRotation="' + s.rotation + '"' : '') + '/>';
    }
    xfs.push('<xf numFmtId="0" fontId="' + f + '" fillId="' + fo + '" borderId="' + b + '" xfId="0"' +
      (f ? ' applyFont="1"' : '') + (fo ? ' applyFill="1"' : '') + (b ? ' applyBorder="1"' : '') +
      (al ? ' applyAlignment="1">' + al + '</xf>' : '/>'));
    return (index[cle] = xfs.length - 1);
  };
  this.xml = function(){
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="' + polices.length + '">' + polices.join('') + '</fonts>' +
      '<fills count="' + fonds.length + '">' + fonds.join('') + '</fills>' +
      '<borders count="' + bordures.length + '">' + bordures.join('') + '</borders>' +
      '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="' + xfs.length + '">' + xfs.join('') + '</cellXfs>' +
      '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
      '</styleSheet>';
  };
}

/* ---- Une feuille ------------------------------------------------------------------ */
function feuilleXml(f, styles, premiere){
  var lignes = f.lignes || [], hauteurs = f.hauteurs || {};
  var maxCol = 0;
  var data = lignes.map(function(l, r){
    l = l || [];
    if(l.length > maxCol) maxCol = l.length;
    var cellules = l.map(function(c, k){
      if(c == null || c === '') return '';
      var o = typeof c === 'object' ? c : { v: c };
      var ref = lettre(k) + (r + 1), s = styles.id(o.s), attr = ' r="' + ref + '"' + (s ? ' s="' + s + '"' : '');
      if(o.v == null || o.v === '') return s ? '<c' + attr + '/>' : '';
      if(typeof o.v === 'number' && isFinite(o.v)) return '<c' + attr + '><v>' + o.v + '</v></c>';
      return '<c' + attr + ' t="inlineStr"><is><t xml:space="preserve">' + x(o.v) + '</t></is></c>';
    }).join('');
    var h = hauteurs[r];
    return '<row r="' + (r + 1) + '"' + (h ? ' ht="' + h + '" customHeight="1"' : '') + '>' + cellules + '</row>';
  }).join('');

  var vue = '<sheetView workbookViewId="0"' + (premiere ? ' tabSelected="1"' : '') + '>';
  if(f.figer && (f.figer.col || f.figer.lig)){
    var coin = lettre(f.figer.col || 0) + ((f.figer.lig || 0) + 1);
    var pane = f.figer.col && f.figer.lig ? 'bottomRight' : f.figer.col ? 'topRight' : 'bottomLeft';
    vue += '<pane' + (f.figer.col ? ' xSplit="' + f.figer.col + '"' : '') + (f.figer.lig ? ' ySplit="' + f.figer.lig + '"' : '') +
      ' topLeftCell="' + coin + '" activePane="' + pane + '" state="frozen"/>' +
      '<selection pane="' + pane + '" activeCell="' + coin + '" sqref="' + coin + '"/>';
  }
  vue += '</sheetView>';

  var cols = (f.colonnes || []).map(function(w, k){
    return w ? '<col min="' + (k + 1) + '" max="' + (k + 1) + '" width="' + w + '" customWidth="1"/>' : '';
  }).join('');

  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    (f.paysage && f.ajuster !== false ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : '') +
    '<dimension ref="A1:' + lettre(Math.max(0, maxCol - 1)) + Math.max(1, lignes.length) + '"/>' +
    '<sheetViews>' + vue + '</sheetViews>' +
    '<sheetFormatPr defaultRowHeight="15"/>' +
    (cols ? '<cols>' + cols + '</cols>' : '') +
    '<sheetData>' + data + '</sheetData>' +
    (f.filtre ? '<autoFilter ref="' + f.filtre + '"/>' : '') +
    (f.fusions && f.fusions.length ? '<mergeCells count="' + f.fusions.length + '">' +
      f.fusions.map(function(m){ return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
    '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>' +
    (f.paysage ? '<pageSetup paperSize="9" orientation="landscape"' +
      (f.ajuster !== false ? ' fitToWidth="1" fitToHeight="0"' : '') + '/>' : '') +
    '</worksheet>';
}

/* ---- Le classeur -------------------------------------------------------------------- */
function classeur(feuilles){
  var styles = new Styles();
  var vus = {};
  feuilles.forEach(function(f){       /* noms uniques, sinon Excel refuse d'ouvrir */
    var n = nomFeuille(f.nom), base = n, i = 2;
    while(vus[n.toLowerCase()]){ n = base.slice(0, 28) + ' ' + i++; }
    vus[n.toLowerCase()] = true; f.nom = n;
  });
  var fichiers = feuilles.map(function(f, i){
    return { nom: 'xl/worksheets/sheet' + (i + 1) + '.xml', texte: feuilleXml(f, styles, i === 0) };
  });

  var noms = [];
  feuilles.forEach(function(f, i){
    if(f.filtre){
      var p = f.filtre.split(':').map(function(c){ return c.replace(/^([A-Z]+)(\d+)$/, '$$$1$$$2'); }).join(':');
      noms.push('<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">' + x(refFeuille(f.nom)) + '!' + p + '</definedName>');
    }
    if(f.repeter && (f.repeter.lignes || f.repeter.colonnes)){
      var parts = [];
      if(f.repeter.colonnes) parts.push(x(refFeuille(f.nom)) + '!' + absolu(f.repeter.colonnes));
      if(f.repeter.lignes) parts.push(x(refFeuille(f.nom)) + '!' + absolu(f.repeter.lignes));
      noms.push('<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">' + parts.join(',') + '</definedName>');
    }
  });

  var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    feuilles.map(function(f, i){
      return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
    }).join('') +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>' +
    '</Types>';
  var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
    '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
    '<Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/>' +
    '</Relationships>';
  var maintenant = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
    'xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" ' +
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
    '<dc:creator>Atelier informatique</dc:creator>' +
    '<dcterms:created xsi:type="dcterms:W3CDTF">' + maintenant + '</dcterms:created>' +
    '<dcterms:modified xsi:type="dcterms:W3CDTF">' + maintenant + '</dcterms:modified>' +
    '</cp:coreProperties>';
  var app = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>Atelier informatique</Application></Properties>';
  var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
    'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
    '<bookViews><workbookView/></bookViews><sheets>' +
    feuilles.map(function(f, i){
      return '<sheet name="' + x(f.nom) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>';
    }).join('') + '</sheets>' +
    (noms.length ? '<definedNames>' + noms.join('') + '</definedNames>' : '') +
    '</workbook>';
  var wbRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    feuilles.map(function(f, i){
      return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>';
    }).join('') +
    '<Relationship Id="rId' + (feuilles.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
    '</Relationships>';

  var tout = [
    { nom: '[Content_Types].xml', texte: ct },
    { nom: '_rels/.rels', texte: rels },
    { nom: 'docProps/core.xml', texte: core },
    { nom: 'docProps/app.xml', texte: app },
    { nom: 'xl/workbook.xml', texte: wb },
    { nom: 'xl/_rels/workbook.xml.rels', texte: wbRels }
  ].concat(fichiers, [{ nom: 'xl/styles.xml', texte: styles.xml() }]);   /* styles en dernier : rempli par les feuilles */
  return new Blob([zip(tout)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
}

function telecharger(feuilles, nomFichier){
  var blob = classeur(feuilles);
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url; a.download = nomFichier; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(function(){ URL.revokeObjectURL(url); }, 4000);
  return blob;
}

return { classeur: classeur, telecharger: telecharger, colonne: lettre };
})();
