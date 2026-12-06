import { plain, stem } from './normalize';

/**
 * Dizionario parola → emoji + reparto (reparti come le sezioni della lista "Spesa" di Promemoria).
 * Formato: [emoji, reparto, "parole separate da virgola"] (anche frasi di più parole).
 * La ricerca usa il primo termine riconosciuto nel nome: "succo d'arancia" → succo → 🧃 Bibite.
 * A parità di posizione vince la frase più lunga: "burro di arachidi" → Dolci, "burro" → Frigo.
 */
const DICT: [string, string, string][] = [
  // ---------- Bibite ----------
  ['💧', 'bevande', 'acqua,acqua frizzante,acqua naturale'],
  ['🧃', 'bevande', 'succo,succhi,spremuta,the freddo,estathe'],
  ['🥤', 'bevande', 'coca cola,coca,cola,aranciata,gassosa,chinotto,ginger,ginger beer,tassoni,cedrata,acqua tonica,analcolico,crodino,sanbitter,bibita,bibite,tonica,energy drink,sprite,aprite,fanta,molecola'],
  ['🍺', 'bevande', 'birra,birre,vacca mora'],
  ['🍷', 'bevande', 'vino,vino rosso,vino bianco,prosecco,spumante,champagne,lambrusco,rose'],
  ['🥃', 'bevande', 'liquore,amaro,grappa,whisky,rum,gin,vodka,limoncello,aperol,campari,vermouth,cynar,select,baileys,baylis,jagermeister,jaggermaister,sambuca,amaretto,mirto'],
  ['🫧', 'bevande', 'bicarbonato,effervescente'],
  // ---------- Tè e Caffè ----------
  ['☕', 'te-caffe', 'caffe,capsule,cialde,orzo solubile,ginseng,decaffeinato'],
  ['🍵', 'te-caffe', 'te,the,tisana,tisane,camomilla,infuso,matcha,melatonina'],
  ['🍬', 'te-caffe', 'zucchero,zucchero semolato,zucchero di canna,zucchero canna,dolcificante'],
  // ---------- Persona ----------
  ['🧼', 'persona', 'sapone,saponetta,sapone mani,bagnoschiuma,docciaschiuma,shampoo,balsamo,deodorante,detergente intimo,igienizzante mani,igenizzante mani,nivea'],
  ['🧴', 'persona', 'crema,crema mani,crema solare,crema viso,lozione,doposole'],
  ['🪥', 'persona', 'dentifricio,spazzolino,collutorio,colluttorio,filo interdentale'],
  ['🧻', 'persona', 'fazzoletti,salviette'],
  ['🪒', 'persona', 'rasoio,lamette,schiuma da barba,cotton fioc,dischetti,dischetti cotone,assorbenti,salvaslip,pannolini'],
  ['🦟', 'persona', 'zecche,anti zecche,antizecche,repellente'],
  ['💊', 'persona', 'medicine,farmaci,cerotti,tachipirina,aspirina,vitamine,integratori'],
  // ---------- Casa e Pulizia ----------
  ['🧻', 'casa', 'carta igienica,scottex,carta da cucina,tovaglioli,rotoloni,carta assorbente'],
  ['🧴', 'casa', 'detersivo,detergente,ammoniaca,wc,gel wc,lavastoviglie,sgrassante,ammorbidente,candeggina,anticalcare,decalcificante,decalcare,sgrassatore,detersivo piatti,pastiglie lavastoviglie,brillantante,sale lavastoviglie,vetril,cif,ace,smacchiatore,profumatore,igienizzante,igenizzante,amuchina,vulcano'],
  ['🧽', 'casa', 'spugna,spugne,panno,panni,guanti,stracci,mocio'],
  ['🗑️', 'casa', 'sacchetti,sacchi,sacchi spazzatura,buste,pellicola,alluminio,carta forno,carta stagnola,domopak,freezer bag'],
  ['🦟', 'casa', 'zanzare,vape,antizanzare,antivespe,vespe,insetticida'],
  ['💡', 'casa', 'prolunga,prolunghe,adesivo,pinze,mollette,lampadina,lampadine,pile,batterie,candele,fiammiferi,accendino'],
  ['🐾', 'casa', 'crocchette,cibo gatto,cibo cane,lettiera,scatolette gatto'],
  // ---------- Dolci e merende ----------
  ['🥐', 'dolci', 'brioche,cornetto,cornetti,croissant'],
  ['🍪', 'dolci', 'biscotti,biscotto,frollini,wafer,merendine,merendina,savoiardi,pavesini,crostatine,cantucci,oreo,gocciole,ringo,pan di stelle,macine,oro saiwa,lotus'],
  ['🥣', 'dolci', 'cereali,muesli,granola,corn flakes,fiocchi di avena,porridge,riso soffiato'],
  ['🍯', 'dolci', 'miele,marmellata,confettura,crema spalmabile,nutella,nocciolata,crema nocciola,crema di nocciole,crema lotus,burro di arachidi,sciroppo d acero'],
  ['🍫', 'dolci', 'cioccolato,cioccolata,cioccolatini,ovetti,ciuccetti,nippon,poket,pocket coffee,kinder'],
  ['🍬', 'dolci', 'caramelle,gomme,chewing gum,haribo,liquirizia,liquirizie'],
  ['🍮', 'dolci', 'budino,budini'],
  ['🍰', 'dolci', 'torta,dolce,dolci,pandoro,panettone,colomba,crostata,pasticcini,tiramisu'],
  // ---------- Farine e Pasticceria ----------
  ['🌾', 'farine', 'farina,farine,manitoba,semola,fecola,amido,maizena,lievito,polenta'],
  ['🍞', 'farine', 'pangrattato,pane grattugiato'],
  ['🍫', 'farine', 'cacao,cacao amaro,gocce di cioccolato,cioccolato pasticceria,cioccolato fondente'],
  ['🍬', 'farine', 'zucchero a velo,vaniglia,vanillina,canditi,colla di pesce,gelatina'],
  ['🥥', 'farine', 'cocco grattugiato,farina di cocco'],
  ['🍇', 'farine', 'uvetta'],
  ['🌰', 'farine', 'mandorle lamelle,lamelle,granella'],
  // ---------- Panificati ----------
  ['🍞', 'panetteria', 'pane,pancarre,pan carre,pane in cassetta,pagnotta,tramezzini'],
  ['🥖', 'panetteria', 'baguette,filone,sfilatino,ciabatta,rosetta,rosette,michetta'],
  ['🫓', 'panetteria', 'piadina,piadine,focaccia,pinsa,tortilla,tortillas,wrap,pane arabo,pita'],
  ['🥨', 'panetteria', 'grissini,crackers,cracker,taralli,friselle,fette biscottate,crostini,gallette,schiacciatine'],
  // ---------- Pasta ----------
  ['🍝', 'pasta', 'pasta,spaghetti,penne,fusilli,rigatoni,linguine,bucatini,tagliatelle,lasagne,farfalle,orecchiette,paccheri,maccheroni,mezze maniche,tortiglioni,ditalini,trofie,risoni,minestrina,pastina,spaghettoni,pappardelle,fettuccine'],
  ['🍜', 'pasta', 'ramen,udon,soba,noodles,noodle,spaghetti di riso,spaghetti riso,tagliatelle di riso'],
  ['🍚', 'pasta', 'riso,carnaroli,arborio,basmati,risotto,venere,cous cous,couscous,farro,orzo,quinoa,bulgur,miglio,grano saraceno'],
  // ---------- Spezie e condimenti ----------
  ['🫒', 'spezie', 'olio,olio extravergine,olio evo,olio di semi,aceto,aceto balsamico'],
  ['🧂', 'spezie', 'sale,sale fino,sale grosso,pepe,spezie,paprika,curry,cannella,noce moscata,origano,curcuma,cumino,zafferano,chiodi di garofano,peperoncino secco,brodo,dado,dadi,sesamo'],
  ['🌿', 'spezie', 'basilico,prezzemolo,rosmarino,salvia,timo,menta,erba cipollina,aneto,coriandolo,maggiorana,alloro,erbe aromatiche'],
  ['🌊', 'spezie', 'alga,alghe,wakame,nori'],
  ['🍄', 'spezie', 'funghi secchi,porcini secchi'],
  // ---------- Legumi e scatolame ----------
  ['🫘', 'legumi', 'fagioli,ceci,lenticchie,legumi,cannellini,borlotti'],
  ['🫒', 'legumi', 'olive,capperi,sottoli,sottaceti'],
  ['🥫', 'legumi', 'tonno,tonno in scatola,mais in scatola,scatolame,sgombro in scatola'],
  ['🌱', 'legumi', 'semi,semi di chia,semi di girasole,semi di lino'],
  // ---------- Passate e salse ----------
  ['🥫', 'salse', 'passata,pelati,polpa di pomodoro,concentrato,sugo,sughi,pesto,ragu'],
  ['🫙', 'salse', 'salsa,maionese,ketchup,senape,salsa di soia,soia,teriyaki,tahina,tahin,miso,latte di cocco,latte cocco,nduja'],
  // ---------- Snack ----------
  ['🍿', 'snack', 'patatine,chips,popcorn,pop corn,snack,salatini,tyrell,rustiche,triangoli,tuk'],
  // ---------- Latte e uova ----------
  ['🥛', 'latte-uova', 'latte,panna,panna da cucina,panna fresca,panna dolci,latticello,kefir,latte di soia,latte soia,latte di mandorla,latte di avena,latte d avena,bevanda vegetale,latte di riso'],
  ['🥚', 'latte-uova', 'uovo,uova,albumi,tuorli'],
  // ---------- Frutta e Verdura ----------
  ['🍎', 'frutta-verdura', 'mela,mele,frutta'],
  ['🍐', 'frutta-verdura', 'pera,pere'],
  ['🍌', 'frutta-verdura', 'banana,banane'],
  ['🍊', 'frutta-verdura', 'arancia,arance,mandarino,mandarini,clementina,clementine,mandarancio,pompelmo'],
  ['🍋', 'frutta-verdura', 'limone,limoni,lime,cedro'],
  ['🍇', 'frutta-verdura', 'uva'],
  ['🍓', 'frutta-verdura', 'fragola,fragole'],
  ['🫐', 'frutta-verdura', 'mirtillo,mirtilli,lampone,lamponi,ribes,frutti di bosco,more'],
  ['🍒', 'frutta-verdura', 'ciliegia,ciliegie,amarena,amarene'],
  ['🍑', 'frutta-verdura', 'pesca,pesche,albicocca,albicocche,nettarina,nettarine,prugna,prugne,susina,susine'],
  ['🥭', 'frutta-verdura', 'mango,papaya'],
  ['🍍', 'frutta-verdura', 'ananas'],
  ['🥝', 'frutta-verdura', 'kiwi'],
  ['🍉', 'frutta-verdura', 'anguria,angurie,cocomero'],
  ['🍈', 'frutta-verdura', 'melone,meloni'],
  ['🥥', 'frutta-verdura', 'cocco'],
  ['🥑', 'frutta-verdura', 'avocado'],
  ['🍈', 'frutta-verdura', 'fico,fichi,cachi,cacomela,cacomele,melograno,melagrana'],
  ['🍅', 'frutta-verdura', 'pomodoro,pomodori,pomodorini,ciliegini,datterini,pachino'],
  ['🥒', 'frutta-verdura', 'zucchina,zucchine,zucchino,zucchini,cetriolo,cetrioli'],
  ['🥕', 'frutta-verdura', 'carota,carote'],
  ['🥔', 'frutta-verdura', 'patata,patate'],
  ['🍠', 'frutta-verdura', 'patata dolce,patate dolci,batata'],
  ['🧅', 'frutta-verdura', 'cipolla,cipolle,cipollotto,cipollotti,scalogno,porro,porri'],
  ['🧄', 'frutta-verdura', 'aglio'],
  ['🌶️', 'frutta-verdura', 'peperoncino,peperoncini'],
  ['🫑', 'frutta-verdura', 'peperone,peperoni,friggitelli'],
  ['🍆', 'frutta-verdura', 'melanzana,melanzane'],
  ['🥦', 'frutta-verdura', 'broccolo,broccoli,cavolfiore,cavolo,cavoli,cavolini,verza,cime di rapa,friarielli'],
  ['🥬', 'frutta-verdura', 'insalata,lattuga,rucola,spinaci,spinacio,bietola,bietole,coste,spinacino,pack choi,pak choi,bok choy,radicchio,indivia,valeriana,songino,scarola,cicoria,iceberg,misticanza,lattughino,catalogna,cavolo nero'],
  ['🌽', 'frutta-verdura', 'mais,pannocchia'],
  ['🍄', 'frutta-verdura', 'fungo,funghi,funghi freschi,champignon,porcini,pleurotus'],
  ['🎃', 'frutta-verdura', 'zucca'],
  ['🌰', 'frutta-verdura', 'castagne,castagna,marroni'],
  ['🫛', 'frutta-verdura', 'fagiolini,taccole,fave,edamame'],
  ['🫚', 'frutta-verdura', 'zenzero,curcuma fresca'],
  ['🥗', 'frutta-verdura', 'sedano,finocchio,finocchi,carciofo,carciofi,asparago,asparagi,ravanelli,rapa,barbabietola,germogli'],
  ['🥜', 'frutta-verdura', 'arachidi,noci,nocciole,mandorle,pistacchi,anacardi,pinoli,frutta secca'],
  // ---------- Vegan ----------
  ['🌱', 'vegan', 'planted,beyond,tofu,seitan,tempeh,vuna,veghini,garden gourmet,unconventional,dream farm,wurstel veg,philadelphia veg,burger vegetale,burger vegano,vegan burger,macinato vegetale,macinato veg,parmigiano vegano,formaggio vegano,lievito alimentare,lievito in scaglie'],
  ['🍔', 'vegan', 'burger'],
  ['🫘', 'vegan', 'hummus'],
  // ---------- Frigo ----------
  ['🧀', 'frigo', 'formaggio,formaggi,parmigiano,parmiggiano,grana,pecorino,mozzarella,mozzarelle,burrata,stracciatella,ricotta,mascarpone,gorgonzola,fontina,provola,scamorza,asiago,taleggio,emmental,stracchino,crescenza,squacquerone,philadelphia,spalmabile,feta,brie,camembert,caciocavallo,provolone,fiocchi di latte,quartirolo,montasio,sottilette'],
  ['🧈', 'frigo', 'burro,margarina'],
  ['🍶', 'frigo', 'yogurt,yogurt greco,skyr'],
  ['🌭', 'frigo', 'wurstel,würstel'],
  ['🥟', 'frigo', 'gnocchi,tortellini,ravioli,cappelletti,pasta fresca,pasta ripiena,pasta sfoglia,pasta brisee,pasta frolla'],
  // ---------- Carne ----------
  ['🐄', 'carne', 'manzo,vacca,vitello,vitellone,bovino,macinato,hamburger,bistecca,bistecche,fiorentina,tagliata,roast beef,arrosto,spezzatino,ossobuco,brasato,carpaccio,fesa,girello,scottona,controfiletto,filetto,lesso,bollito,polpette'],
  ['🐖', 'carne', 'maiale,suino,salsiccia,salsicce,costine,costolette,lonza,braciola,braciole,arista,porchetta,cotechino,zampone,stinco,pancetta,guanciale,lardo,coppa,capocollo,spiedini'],
  ['🥓', 'carne', 'speck,bacon,pancetta affumicata'],
  ['🍖', 'carne', 'prosciutto,prosciutto crudo,prosciutto cotto,salame,salami,mortadella,bresaola,salumi,salamino,affettati,culatello,fiocco'],
  ['🐔', 'carne', 'pollo,petto di pollo,cosce di pollo,sovracosce,ali di pollo,alette,tacchino,fesa di tacchino,gallina,cappone,faraona,anatra,pollame,cotoletta,cotolette,nuggets'],
  ['🐎', 'carne', 'cavallo,sfilacci,equino'],
  ['🐑', 'carne', 'agnello,abbacchio,capretto,montone,pecora'],
  ['🐇', 'carne', 'coniglio,cinghiale,cervo,selvaggina'],
  ['🥩', 'carne', 'carne,trippa,fegato,rognone'],
  ['🐟', 'carne', 'pesce,pesci,merluzzo,baccala,stoccafisso,orata,orate,branzino,spigola,sogliola,platessa,nasello,trota,sardine,sarde,acciughe,alici,sgombro,pesce spada,cernia,dentice,rombo,halibut,persico,filetti di pesce,surimi'],
  ['🍣', 'carne', 'salmone,salmone affumicato,tonno fresco,sushi'],
  ['🦐', 'carne', 'gamberi,gambero,gamberetti,mazzancolle,scampi,aragosta,astice,granchio,crostacei'],
  ['🦑', 'carne', 'calamari,calamaro,totani,seppia,seppie,moscardini'],
  ['🐙', 'carne', 'polpo,polipo'],
  ['🦪', 'carne', 'cozze,cozza,vongole,vongola,ostriche,capesante,frutti di mare,telline,fasolari'],
  // ---------- Surgelati ----------
  ['🧊', 'surgelati', 'surgelati,surgelato,ghiaccio,minestrone surgelato,verdure surgelate,spinaci surgelati'],
  ['🫛', 'surgelati', 'piselli,pisello'],
  ['🍨', 'surgelati', 'gelato,gelati,ghiaccioli,sorbetto,semifreddo'],
  ['🍕', 'surgelati', 'pizza,pizze,pizzette,pizza surgelata,sofficini,cotolette surgelate,bastoncini,bastoncini di pesce'],
  ['🍟', 'surgelati', 'patatine fritte'],
  ['🍄', 'surgelati', 'chiodini,famigliola'],
];

type Hit = { emoji: string; aisleId: string };

const exact = new Map<string, Hit>();
const stemmed = new Map<string, Hit>();
const phrases: { words: string[]; hit: Hit }[] = [];

for (const [emoji, aisleId, words] of DICT) {
  for (const raw of words.split(',')) {
    const w = plain(raw);
    if (!w) continue;
    const hit = { emoji, aisleId };
    if (w.includes(' ')) {
      phrases.push({ words: w.split(' ').map(stem), hit });
    } else {
      if (!exact.has(w)) exact.set(w, hit);
      const s = stem(w);
      if (!stemmed.has(s)) stemmed.set(s, hit);
    }
  }
}
phrases.sort((a, b) => b.words.length - a.words.length);

function containsSeq(hay: string[], needle: string[]) {
  outer: for (let i = 0; i <= hay.length - needle.length; i++) {
    for (let j = 0; j < needle.length; j++) if (hay[i + j] !== needle[j]) continue outer;
    return i;
  }
  return -1;
}

/**
 * Parole che trasformano frutta/verdura in prodotto da scaffale, e dove va a finire:
 * "pomodoro passata" → Passate e salse, "peperoni sott'olio" → Scatolame, "aglio in polvere" → Spezie.
 * "Fichi secchi" e "prugne secche" restano invece in Frutta e Verdura, come nella lista di casa.
 */
const PROCESSED = new Map<string, string>();
for (const [aisleId, words] of [
  ['salse', 'passata,pelati,pelato,concentrato'],
  ['legumi', 'sott,sottolio,sottaceto,sottaceti,scatola,scatoletta'],
  ['spezie', 'polvere,disidratata,disidratato,disidratati,fritta,fritte'],
  ['farine', 'pronta,pronto'],
  ['dolci', 'confettura'],
] as const)
  for (const w of words.split(',')) PROCESSED.set(stem(w), aisleId);

/** Suggerisce emoji e reparto partendo dal nome. */
export function guess(name: string): Hit | null {
  const hit = baseGuess(name);
  if (hit?.aisleId === 'frutta-verdura') {
    for (const w of plain(name).split(' ')) {
      const aisleId = PROCESSED.get(stem(w));
      if (aisleId) return { emoji: hit.emoji, aisleId };
    }
  }
  return hit;
}

function baseGuess(name: string): Hit | null {
  const words = plain(name).split(' ').filter(Boolean);
  if (!words.length) return null;
  const st = words.map(stem);

  // Frase più lunga che compare il prima possibile nel nome.
  let best: { pos: number; len: number; hit: Hit } | null = null;
  for (const p of phrases) {
    const pos = containsSeq(st, p.words);
    if (pos >= 0 && (!best || pos < best.pos || (pos === best.pos && p.words.length > best.len)))
      best = { pos, len: p.words.length, hit: p.hit };
  }
  for (let i = 0; i < words.length; i++) {
    if (best && best.pos <= i) return best.hit;
    const h = exact.get(words[i]) || stemmed.get(st[i]);
    if (h) return h;
  }
  return best?.hit ?? null;
}

export function guessEmoji(name: string, fallback = '🛒') {
  return guess(name)?.emoji ?? fallback;
}

/** Emoji suggerite nel selettore manuale. */
export const PICKER_EMOJI = [
  '🍎', '🍐', '🍊', '🍋', '🍌', '🍉', '🍇', '🍓', '🫐', '🍒', '🍑', '🥭', '🍍', '🥥', '🥝', '🥑',
  '🍅', '🍆', '🥔', '🥕', '🌽', '🌶️', '🫑', '🥒', '🥬', '🥦', '🧄', '🧅', '🍄', '🎃', '🫛', '🌿',
  '🫘', '🌰', '🥜', '🍞', '🥐', '🥖', '🫓', '🥨', '🥯', '🧀', '🥚', '🧈', '🥛', '🍶', '🍳', '🥞',
  '🐄', '🐖', '🐔', '🐑', '🐇', '🥩', '🍖', '🍗', '🥓', '🌭', '🍔', '🐟', '🍣', '🦐', '🦑', '🐙',
  '🦪', '🦀', '🍝', '🍚', '🌾', '🥫', '🫒', '🧂', '🫙', '🍯', '🍫', '🍪', '🍰', '🍬', '🍨', '🧊',
  '🍕', '☕', '🍵', '🥣', '💧', '🧃', '🥤', '🍺', '🍷', '🥃', '🧻', '🧼', '🪥', '🧴', '🧽', '🗑️',
  '🪒', '💡', '🐾', '💊', '👶', '🌸', '🎁', '🛒',
];
