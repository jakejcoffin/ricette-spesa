import { plain, stem } from './normalize';

/**
 * Dizionario parola → emoji + reparto.
 * Formato: [emoji, reparto, "parole separate da virgola"] (anche frasi di più parole).
 * La ricerca usa il primo termine riconosciuto nel nome: "succo d'arancia" → succo → 🧃 Bevande.
 */
const DICT: [string, string, string][] = [
  // ---------- Frutta ----------
  ['🍎', 'frutta-verdura', 'mela,mele,frutta'],
  ['🍐', 'frutta-verdura', 'pera,pere'],
  ['🍌', 'frutta-verdura', 'banana,banane'],
  ['🍊', 'frutta-verdura', 'arancia,arance,mandarino,mandarini,clementina,clementine,mandarancio,pompelmo'],
  ['🍋', 'frutta-verdura', 'limone,limoni,lime,cedro'],
  ['🍇', 'frutta-verdura', 'uva,uvetta'],
  ['🍓', 'frutta-verdura', 'fragola,fragole'],
  ['🫐', 'frutta-verdura', 'mirtillo,mirtilli,lampone,lamponi,ribes,frutti di bosco,more'],
  ['🍒', 'frutta-verdura', 'ciliegia,ciliegie,amarena,amarene'],
  ['🍑', 'frutta-verdura', 'pesca,pesche,albicocca,albicocche,nettarina,nettarine,prugna,prugne,susina,susine'],
  ['🥭', 'frutta-verdura', 'mango,papaya'],
  ['🍍', 'frutta-verdura', 'ananas'],
  ['🥝', 'frutta-verdura', 'kiwi'],
  ['🍉', 'frutta-verdura', 'anguria,cocomero'],
  ['🍈', 'frutta-verdura', 'melone,meloni'],
  ['🥥', 'frutta-verdura', 'cocco'],
  ['🥑', 'frutta-verdura', 'avocado'],
  ['🍈', 'frutta-verdura', 'fico,fichi,cachi,cacomela,cacomele,melograno,melagrana'],
  // ---------- Verdura ----------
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
  ['🍄', 'frutta-verdura', 'fungo,funghi,champignon,porcini,chiodini,pleurotus'],
  ['🎃', 'frutta-verdura', 'zucca'],
  ['🌰', 'frutta-verdura', 'castagne,castagna,marroni'],
  ['🫛', 'frutta-verdura', 'piselli,pisello,fagiolini,taccole,fave,edamame'],
  ['🫚', 'frutta-verdura', 'zenzero,curcuma fresca'],
  ['🌿', 'frutta-verdura', 'basilico,prezzemolo,rosmarino,salvia,timo,menta,erba cipollina,aneto,coriandolo,maggiorana,alloro,erbe aromatiche,origano fresco'],
  ['🥗', 'frutta-verdura', 'sedano,finocchio,finocchi,carciofo,carciofi,asparago,asparagi,ravanelli,rapa,barbabietola,cetrioli,germogli,songino'],
  // ---------- Pane e forno ----------
  ['🍞', 'panetteria', 'pane,pancarre,pan carre,pane in cassetta,pagnotta,tramezzini'],
  ['🥖', 'panetteria', 'baguette,filone,sfilatino,ciabatta,rosetta,rosette,michetta'],
  ['🥐', 'panetteria', 'cornetto,cornetti,croissant,brioche'],
  ['🫓', 'panetteria', 'piadina,piadine,focaccia,pizza,pinsa,tortilla,tortillas,wrap,pane arabo,pita'],
  ['🥨', 'panetteria', 'grissini,crackers,cracker,taralli,friselle,fette biscottate,crostini,pane grattugiato,pangrattato'],
  // ---------- Carne ----------
  ['🐄', 'carne', 'manzo,vacca,vacca mora,burger,vitello,vitellone,bovino,macinato,hamburger,bistecca,bistecche,fiorentina,tagliata,roast beef,arrosto,spezzatino,ossobuco,brasato,carpaccio,fesa,girello,scottona,controfiletto,filetto,lesso,bollito,polpette'],
  ['🐖', 'carne', 'maiale,suino,salsiccia,salsicce,costine,costolette,lonza,braciola,braciole,arista,porchetta,cotechino,zampone,stinco,pancetta,guanciale,lardo,coppa,capocollo,wurstel,würstel'],
  ['🥓', 'carne', 'speck,bacon,pancetta affumicata'],
  ['🍖', 'carne', 'prosciutto,prosciutto crudo,prosciutto cotto,salame,salami,mortadella,bresaola,salumi,salamino,affettati,nduja,culatello,fiocco'],
  ['🐔', 'carne', 'pollo,petto di pollo,cosce di pollo,sovracosce,ali di pollo,alette,tacchino,fesa di tacchino,gallina,cappone,faraona,anatra,pollame,cotoletta,cotolette,nuggets'],
  ['🌱', 'carne', 'planted,beyond,tofu,seitan,tempeh,burger vegetale,burger vegano,vegan burger'],
  ['🐎', 'carne', 'cavallo,sfilacci,equino'],
  ['🐑', 'carne', 'agnello,abbacchio,capretto,montone,pecora'],
  ['🐇', 'carne', 'coniglio,cinghiale,cervo,selvaggina'],
  ['🥩', 'carne', 'carne,trippa,fegato,rognone'],
  // ---------- Pesce ----------
  ['🐟', 'pesce', 'pesce,pesci,merluzzo,baccala,stoccafisso,orata,orate,branzino,spigola,sogliola,platessa,nasello,trota,sardine,sarde,acciughe,alici,sgombro,pesce spada,cernia,dentice,rombo,halibut,persico,filetti di pesce,bastoncini,surimi'],
  ['🍣', 'pesce', 'salmone,salmone affumicato,tonno fresco,sushi'],
  ['🦐', 'pesce', 'gamberi,gambero,gamberetti,mazzancolle,scampi,aragosta,astice,granchio,crostacei'],
  ['🦑', 'pesce', 'calamari,calamaro,totani,seppia,seppie,moscardini'],
  ['🐙', 'pesce', 'polpo,polipo'],
  ['🦪', 'pesce', 'cozze,cozza,vongole,vongola,ostriche,capesante,frutti di mare,telline,fasolari'],
  // ---------- Latticini e uova ----------
  ['🥛', 'latticini', 'latte,panna,panna da cucina,panna fresca,latticello,kefir'],
  ['🧀', 'latticini', 'formaggio,formaggi,parmigiano,parmiggiano,grana,pecorino,mozzarella,mozzarelle,burrata,stracciatella,ricotta,mascarpone,gorgonzola,fontina,provola,scamorza,asiago,taleggio,emmental,stracchino,crescenza,squacquerone,philadelphia,spalmabile,feta,brie,camembert,caciocavallo,provolone,fiocchi di latte,quartirolo,montasio,sottilette'],
  ['🧈', 'latticini', 'burro,margarina'],
  ['🍶', 'latticini', 'yogurt,yogurt greco,skyr,budino,budini'],
  ['🥚', 'latticini', 'uovo,uova,albumi,tuorli'],
  // ---------- Dispensa ----------
  ['🍝', 'dispensa', 'pasta,spaghetti,penne,fusilli,rigatoni,linguine,bucatini,tagliatelle,lasagne,farfalle,orecchiette,paccheri,maccheroni,mezze maniche,tortiglioni,ditalini,trofie,risoni,minestrina,pastina,spaghettoni,pappardelle,fettuccine,gnocchi,tortellini,ravioli,cappelletti,pasta fresca,pasta ripiena'],
  ['🍜', 'dispensa', 'ramen,udon,soba,noodles,noodle,spaghetti di riso,spaghetti riso,tagliatelle di riso'],
  ['🍚', 'dispensa', 'riso,carnaroli,arborio,basmati,risotto,venere'],
  ['🌾', 'dispensa', 'farina,farine,manitoba,bicarbonato,semola,fecola,amido,maizena,lievito,cous cous,couscous,farro,orzo,quinoa,avena,polenta,bulgur,miglio,grano saraceno'],
  ['🫘', 'dispensa', 'fagioli,ceci,lenticchie,legumi,cannellini,borlotti,hummus'],
  ['🥫', 'dispensa', 'passata,pelati,polpa di pomodoro,concentrato,sugo,sughi,salsa,pesto,ragu,tonno,tonno in scatola,mais in scatola,scatolame,olive,capperi,sottoli,sottaceti,brodo,dado,dadi'],
  ['🫒', 'dispensa', 'olio,olio extravergine,olio evo,olio di semi,aceto,aceto balsamico'],
  ['🧂', 'dispensa', 'sale,pepe,spezie,paprika,curry,cannella,noce moscata,origano,curcuma,cumino,zafferano,chiodi di garofano,peperoncino secco'],
  ['🥜', 'dispensa', 'arachidi,noci,nocciole,mandorle,pistacchi,anacardi,pinoli,frutta secca,semi,semi di chia,semi di girasole,sesamo'],
  ['🫙', 'dispensa', 'maionese,ketchup,senape,salsa di soia,soia,tahina,tahin,barattolo,alga,alghe,wakame,nori,miso'],
  ['🍿', 'dispensa', 'patatine,chips,popcorn,pop corn,snack,salatini,tyrell,rustiche,vulcano,schiacciatine,pizzette,tuk'],
  // ---------- Colazione e dolci ----------
  ['☕', 'colazione', 'caffe,capsule,cialde,orzo solubile,ginseng,decaffeinato'],
  ['🍵', 'colazione', 'te,the,tisana,tisane,camomilla,infuso,matcha'],
  ['🥣', 'colazione', 'cereali,muesli,granola,corn flakes,fiocchi di avena,porridge'],
  ['🍪', 'colazione', 'biscotti,biscotto,frollini,wafer,merendine,merendina,savoiardi,pavesini,crostatine,cantucci,oreo,gocciole,ringo,pan di stelle,macine'],
  ['🍯', 'colazione', 'miele,marmellata,confettura,crema spalmabile,nutella,crema di nocciole,sciroppo d acero'],
  ['🍫', 'colazione', 'cioccolato,cioccolata,cacao,gocce di cioccolato,cioccolatini,ovetti,ciuccetti,nippon,poket,pocket coffee,kinder'],
  ['🍬', 'colazione', 'caramelle,gomme,chewing gum,zucchero,zucchero a velo,dolcificante,vanillina,vaniglia,canditi,colla di pesce,gelatina'],
  ['🍰', 'colazione', 'torta,dolce,dolci,pandoro,panettone,colomba,crostata,pasticcini,tiramisu'],
  // ---------- Surgelati ----------
  ['🧊', 'surgelati', 'surgelati,surgelato,ghiaccio,minestrone surgelato,verdure surgelate,spinaci surgelati,piselli surgelati'],
  ['🍨', 'surgelati', 'gelato,gelati,ghiaccioli,sorbetto,semifreddo'],
  ['🍕', 'surgelati', 'pizza surgelata,pizze surgelate,bastoncini di pesce,sofficini,cotolette surgelate'],
  // ---------- Bevande ----------
  ['💧', 'bevande', 'acqua,acqua frizzante,acqua naturale'],
  ['🧃', 'bevande', 'succo,succhi,spremuta,the freddo,estathe'],
  ['🥤', 'bevande', 'coca cola,coca,cola,aranciata,gassosa,chinotto,ginger,ginger beer,tassoni,cedrata,acqua tonica,analcolico,crodino,sanbitter,bibita,bibite,tonica,energy drink,sprite,fanta'],
  ['🍺', 'bevande', 'birra,birre'],
  ['🍷', 'bevande', 'vino,vino rosso,vino bianco,prosecco,spumante,champagne,lambrusco,rose'],
  ['🥃', 'bevande', 'liquore,amaro,grappa,whisky,rum,gin,vodka,limoncello,aperol,campari,vermouth,cynar,select,baileys,baylis,jagermeister,jaggermaister,sambuca,amaretto,mirto'],
  ['🥛', 'bevande', 'latte di soia,latte di mandorla,latte di avena,bevanda vegetale,latte di riso'],
  // ---------- Casa e igiene ----------
  ['🧻', 'casa', 'carta igienica,scottex,carta da cucina,tovaglioli,fazzoletti,rotoloni,carta assorbente'],
  ['🧼', 'casa', 'sapone,saponetta,bagnoschiuma,docciaschiuma,shampoo,balsamo,deodorante,igienizzante,igenizzante,detergente intimo,nivea'],
  ['🪥', 'casa', 'dentifricio,spazzolino,collutorio,colluttorio,filo interdentale'],
  ['🧴', 'casa', 'crema,crema solare,lozione,detersivo,detergente,ammoniaca,wc,lavastoviglie,sgrassante,ammorbidente,candeggina,anticalcare,sgrassatore,detersivo piatti,pastiglie lavastoviglie,brillantante,sale lavastoviglie,vetril,cif,ace,smacchiatore,profumatore'],
  ['🧽', 'casa', 'spugna,spugne,panno,panni,guanti,stracci,mocio'],
  ['🗑️', 'casa', 'sacchetti,sacchi,sacchi spazzatura,buste,pellicola,alluminio,carta forno,carta stagnola,domopak,freezer bag'],
  ['🪒', 'casa', 'rasoio,lamette,schiuma da barba,cotton fioc,dischetti,assorbenti,salvaslip,pannolini,salviette'],
  ['🦟', 'casa', 'zanzare,vape,antizanzare,antivespe,vespe,zecche,anti zecche,insetticida'],
  ['💡', 'casa', 'prolunga,prolunghe,adesivo,pinze,mollette,lampadina,lampadine,pile,batterie,candele,fiammiferi,accendino'],
  ['🐾', 'casa', 'crocchette,cibo gatto,cibo cane,lettiera,scatolette gatto'],
  ['💊', 'casa', 'medicine,farmaci,effervescente,cerotti,tachipirina,aspirina,vitamine,integratori'],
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

/** Parole che trasformano frutta/verdura in prodotto da scaffale: "pomodoro passata", "fichi secchi", "funghi sott'olio". */
const PROCESSED = new Set(
  'passata,pelati,pelato,concentrato,secchi,secche,secco,secca,sott,sottolio,sottaceto,sottaceti,scatola,scatoletta,polvere,disidratata,disidratato,disidratati,fritta,fritto,fritti,fritte,pronta,pronto,essiccati,essiccate,confettura'
    .split(',')
    .map(stem),
);

/** Suggerisce emoji e reparto partendo dal nome. */
export function guess(name: string): Hit | null {
  const hit = baseGuess(name);
  if (hit?.aisleId === 'frutta-verdura' && plain(name).split(' ').some((w) => PROCESSED.has(stem(w))))
    return { emoji: hit.emoji, aisleId: 'dispensa' };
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
