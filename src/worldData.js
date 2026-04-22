/* Action Description: Mappa Vault of Horrors nya bakgrunder till sju nivaer, definiera rumsordning, rationaliseringar och tekniska hotspots for progression fran Countess-introt till Gregors lair. */

export const LOGICAL_RESOLUTION = Object.freeze({ width: 284, height: 160 });
export const ROOM_INTERACTION_RADIUS = 50;

export const CLUE_DEFINITIONS = Object.freeze({
  brine: {
    id: "brine",
    title: "Saltsparet",
    summary: "Matsalen och katakomberna binds samman av salt, havslukt och ritual snarare an blod.",
  },
  ledger: {
    id: "ledger",
    title: "Liggaren",
    summary: "Biblioteket avslöjar att huset drivits mot förbjuden kosmologi, inte vampyrisk slakttradition.",
  },
  heraldry: {
    id: "heraldry",
    title: "Heraldiken",
    summary: "Galleriet visar att Nocturne-släkten bytt gotiska laster mot något abyssalt och tentakelliknande.",
  },
  solvent: {
    id: "solvent",
    title: "Lösningen",
    summary: "Laboratoriet ger Edmund den brinnande kemiska blandning som faktiskt kan bryta Gregors bojor.",
  },
  name: {
    id: "name",
    title: "Namnet",
    summary: "I katakomberna nämns Cthulhu uttryckligen; Gregor är slav, inte herre.",
  },
});

export const STORY_LEVELS = Object.freeze([
  {
    id: "level-1",
    title: "Nocturne's Summons",
    rooms: ["countess-intro"],
  },
  {
    id: "level-2",
    title: "The Ash Road",
    rooms: ["road-to-castle"],
  },
  {
    id: "level-3",
    title: "The Threshold",
    rooms: ["castle-courtyard", "castle-hall"],
  },
  {
    id: "level-4",
    title: "Feast of Dust",
    rooms: ["dining-room"],
  },
  {
    id: "level-5",
    title: "Paper and Varnish",
    rooms: ["library", "gallery-corridor"],
  },
  {
    id: "level-6",
    title: "Air and Alchemy",
    rooms: ["laboratory", "catacombs"],
  },
  {
    id: "level-7",
    title: "The Last Hypothesis",
    rooms: ["gregor-lair"],
  },
  {
    id: "level-8",
    title: "Curtain Call",
    rooms: ["countess-epilogue"],
  },
]);

export const ROOM_SEQUENCE = Object.freeze(STORY_LEVELS.flatMap((level) => level.rooms));

export const ROOM_DEFINITIONS = Object.freeze({
  "countess-intro": {
    id: "countess-intro",
    title: "Countess Intro",
    type: "cinematic",
    levelId: "level-1",
    background: {
      key: "bg-countess-intro",
      path: "./assets/backgrounds/countess.intro.png",
    },
    actors: [],
    welcomeOverlay: {
      title: "Countess Intro",
      message: "Countess Nocturne sitter i sin tron och ser ut som om hon precis har läst hela internet och inte hittat ett enda roligt skämt. Hon betraktar dig som en särskilt kladdig fläck på en fin matta.",
      prompt: "Välj hur Edmund tänker missförstå situationen.",
    },
    promptText: "[E] Låt Countess börja förolämpa verkligheten",
    entryText: "Countess glider fram ur mörkret som om hela kvällen redan vore hennes och Edmund bara ett rekvisitafel med puls.",
    rationalization: "Loggbok: Värdinnan är outhärdlig men sannolikt inte huvudproblemet. Målet för undersökningen är fortfarande Gregor, trots att alla här gör sitt bästa för att försvåra det faktumet.",
    tint: 0x140f18,
  },
  "countess-crypt": {
    id: "countess-crypt",
    title: "Countess Crypt",
    type: "room",
    levelId: "level-1",
    background: {
      key: "bg-countess-crypt",
      path: "./assets/backgrounds/countess.crypt/countess-crypt-base.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 44, y: 142 },
      { id: "countess-nocturne", x: 216, y: 140 },
    ],
    task: {
      id: "inspect-sarcophagus-seal",
      prompt: "[E] Undersok sigillet pa Countess sarkofag",
      point: { x: 148, y: 108 },
      color: 0xd6bc6b,
      completionText: "Loggbok: Sarkofagens sigill består av tråd, vax och gammal fukt med storhetsvansinne. Jag ser ännu inget som kräver annat än handskar och tålamod.",
    },
    walkBounds: { left: 22, right: 256, top: 92, bottom: 144 },
    exitPoint: { x: 258, y: 132 },
    entryText: "Kryptan luktar kall sten, gammal parfym och beslut som borde ha avråtts av jurist. Countess ser på Edmund som om han redan blivit ett dåligt porträtt.",
    exitPrompt: "[E] Backa ut ur kryptan med värdigheten i behåll",
    lockedDoorText: "Dörren trilskas. Edmund vägrar kalla det förbannelse innan han först har kallat det mekaniskt slarv.",
    rationalization: "Loggbok: De viskande luftstråken i kryptan förklaras bäst av venturi-effekt, gamla murfogar och en arkitekt med aktivt förakt för stillhet.",
    tint: 0x0f0b16,
  },
  "road-to-castle": {
    id: "road-to-castle",
    title: "Road to the Castle",
    type: "cinematic",
    levelId: "level-2",
    background: {
      key: "bg-road-to-castle",
      path: "./assets/backgrounds/road.to.castle.png",
    },
    actors: [],
    obstacle: {
      id: "flying-fish",
      title: "Flying Fish",
      description: "En alg-täckt flygfisk svimmar framför vagnen och kräver pass. Edmund stirrar på den med professionell avsmak.",
      countessReaction: "Att se en doktor debattera med en makrill är precis den nivå av drama jag förväntat mig av denna undersökning.",
      options: [
        {
          label: "Förklara att fiskar saknar lungor för gränspolishandlingar",
          outcome: "Edmund håller ett poänglöst föredrag om andningsbiologi. Fisken dör av tristess och ger upp hindret av ren leda.",
          correct: true,
        },
        {
          label: "Erbjud ett blodsoffer i form av en snigel",
          outcome: "Fisken stirrar förnärmat på snigeln och kräver ännu striktare passkontroll. -20 ReasonPoints.",
          correct: false,
        },
        {
          label: "Försök fånga fisken med ett magiskt nät",
          outcome: "Nätet fastnar i vagnen, i dimman och i Edmunds självrespekt. Fisken vägrar flytta sig. -20 ReasonPoints.",
          correct: false,
        },
      ],
    },
    welcomeOverlay: {
      title: "Road to the Castle",
      message: "Dimman luktar som en fiskmarknad i en bastu. Edmund putsar sina glasögon så hårt att de gnisslar.",
      prompt: "Välj hur Edmund förklarar det oförklarliga med dåligt självförtroende och sämre fysik.",
    },
    promptText: "[E] Kliv vidare mot slottet trots alla goda skäl att låta bli",
    entryText: "Vägen mot slottet ligger kvar i dimman som ett dåligt beslut någon redan hunnit romantisera.",
    rationalization: "Loggbok: Den självlysande dimman längs vägen motsvarar sannolikt temperaturinversion, sankmarksdis och den sortens trötthet som får naturen att verka personligt fientlig.",
    tint: 0x10141b,
  },
  "castle-courtyard": {
    id: "castle-courtyard",
    title: "Castle Courtyard",
    type: "cinematic",
    levelId: "level-3",
    background: {
      key: "bg-castle-courtyard",
      path: "./assets/backgrounds/castle.courtyard.jpg",
    },
    actors: [],
    obstacle: {
      id: "depressed-gargoyle",
      title: "Depressed Gargoyle",
      description: "En bedrövlig stensymbol sitter framför porten och vägrar röra på sig. Den ser ut att lida av existentiell ångest av det värsta tänkbara stensortens.",
      countessReaction: "Descartes skulle vrida sig i sin grav om han såg vilka argument du använder för att mobba en stenskulptur under ordinarie arbetstid.",
      options: [
        {
          label: "Mät gargoylens vinklar med linjal för att bevisa att den är arkitektoniskt osannolik",
          outcome: "Edmund drar fram linjalen och påvisar tre geometriska självmotsägelser. Gargoylen öppnar porten av ren yrkesmässig skam.",
          correct: true,
        },
        {
          label: "Skvätt heligt vatten på gargoylen",
          outcome: "Vattnet rinner av stenen utan effekt. Gargoylen ser uttråkad ut och låser porten hårdare. -20 ReasonPoints.",
          correct: false,
        },
        {
          label: "Sjung en psalm om existens",
          outcome: "Psalmens tredje vers får gargoylen att gäspa, men inte att öppna. Edmund tappar både ton och tålamod. -20 ReasonPoints.",
          correct: false,
        },
      ],
    },
    welcomeOverlay: {
      title: "Castle Courtyard",
      message: "Slottsgården är tom, bortsett från statyer som ser ut att lida av extremt dåligt samvete.",
      prompt: "Välj hur Edmund bortförklarar gårdens uppenbara dåliga omen.",
    },
    promptText: "[E] Gå mot hallen som om detta vore ett rimligt nästa steg",
    entryText: "Slottsgården står upplyst som en scenbild, alldeles för stilla och alldeles för redo att låtsas vara normal.",
    rationalization: "Loggbok: Statyer som tycks flytta sig är nästan alltid ett resultat av dåligt månljus, överdriven inbillning och undermåligt vin. Jag vägrar uppgradera detta till magi.",
    tint: 0x131017,
  },
  "castle-hall": {
    id: "castle-hall",
    title: "Castle Hall",
    type: "room",
    levelId: "level-3",
    background: {
      key: "bg-castle-hall",
      path: "./assets/backgrounds/castle.hall.jpg",
    },
    actors: [
      { id: "dr-edmund-graves", x: 36, y: 140, displayHeight: 58 },
      { id: "gregor", x: 220, y: 142, controller: "ambient", defaultFacing: "west", displayHeight: 66 },
    ],
    task: {
      id: "speak-with-gregor",
      prompt: "[E] Tala med Gregor under ljuskronan",
      scenePrompt: "Gregor öppnar dörren. Han ser ut som en begravningsentreprenör som precis blivit överkörd av sin egen vagn.",
      obstacle: {
        id: "screaming-mirror",
        title: "Screaming Mirror",
        description: "Hallens enorma spegel vägrar visa Edmund korrekt. Den skriker om hans klädval medan Gregor suckar djupt och håller för öronen.",
        countessReaction: "Sju års olycka är ingenting jämfört med att lyssna på din röst i fem minuter. Spegeln har mitt fulla stöd.",
        options: [
          {
            label: "Håll ett föredrag om ljusbrytningens fysik",
            outcome: "Edmund analyserar reflexvinklar och dispersionsindex tills spegeln spricker av intellektuell utmattning.",
            correct: true,
          },
          {
            label: "Utför en latinsk exorcism på glaset",
            outcome: "Latinet studsar tillbaka som dålig akustik. Spegeln förolämpar Edmunds uttal i tre oktaver. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Täck ansiktet och be om förlåtelse",
            outcome: "Spegeln tolkar ursäkten som erkännande och skriker dubbelt så högt om slipsens moral. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 206, y: 136 },
      color: 0xc5a86a,
      dialogue: [
        {
          speaker: "Gregor",
          text: "Valkommen till Nocturne Hall, doktor. Grevinnan beklagar att huset tar emot er fore personalen.",
        },
        {
          speaker: "Edmund",
          text: "Er arbetsgivare odlar dramatik. Jag foredrar ljus, forklaringar och mindre overrumplande hallvakter.",
        },
        {
          speaker: "Gregor",
          text: "Da ar ni illa placerad, sir. I detta hus kommer forklaringarna alltid efter obehaget.",
        },
      ],
      completionText: "Loggbok: Gregors uppsyn kan ännu förklaras med svår undernäring, usel belysning och ett ansikte som borde be om ursäkt innan det visar sig offentligt.",
    },
    walkBounds: { left: 18, right: 258, top: 92, bottom: 144 },
    exitPoint: { x: 258, y: 136 },
    entryText: "I hallen står Gregor redan och väntar, för märklig för att kännas frisk men nästan för artig för att vara rätt sorts monster.",
    exitPrompt: "[E] Fortsätt mot matsalen och fler dåliga nyheter",
    lockedDoorText: "Gregor gör hallen för tryckt för spontan heroism. Edmund måste först formulera något som åtminstone ser ut som förnuft.",
    rationalization: "Loggbok: Gregors fysionomi är otrevlig men inte automatiskt övernaturlig. Huset knakar, ljuset svajar och jag tänker inte ge en fladdermus äran för vanlig byggnadsskam.",
    tint: 0x17121d,
  },
  "dining-room": {
    id: "dining-room",
    title: "Dining Room",
    type: "room",
    levelId: "level-4",
    background: {
      key: "bg-dining-room",
      path: "./assets/backgrounds/dining.room.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 36, y: 140, displayHeight: 58 },
      { id: "gregor", x: 214, y: 142, controller: "ambient", defaultFacing: "west", displayHeight: 66 },
    ],
    task: {
      id: "inspect-abandoned-feast",
      prompt: "[E] Inspektera den overgivna serveringen",
      scenePrompt: "Bordet är dukat. Det luktar som om en bläckfisk har dött i en kastrull med vitlök. Gregor sitter vid bordet och försöker förtvivlat peta i en soppa som ser ut att andas.",
      obstacle: {
        id: "knotty-fork",
        title: "Knotty Fork",
        description: "Bordsgaffeln har knutit sig i ett demonstrativt vrångknut. Gregor ser trött på medan besticken organiserar sig mot förnuftet.",
        countessReaction: "Att se dig äta ärtor med en medicinsk påle är en visuell tragedi som jag dessvärre inte kan oskådliggjord.",
        options: [
          {
            label: "Förklara för gaffeln att metall inte har fackliga rättigheter",
            outcome: "Edmund håller ett torrt arbetsrättsligt föredrag. Gaffeln rätar ut sig av rädsla för nästa paragraf.",
            correct: true,
          },
          {
            label: "Försök välsigna gaffeln med en silverpilsner",
            outcome: "Gaffeln fräser till, snurrar ett varv och knyter sig hårdare än tidigare. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Be en bön för gaffelns själ",
            outcome: "Bönen avbryts av ett metalliskt hostljud. Gaffeln vägrar fortsatt samarbete. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 152, y: 110 },
      color: 0xd09a61,
      clueId: "brine",
      completionText: "Loggbok: Matsalen känns nyss övergiven, men det kräver ingen vampyr. Det kräver bara kall luft, blankt silver och gäster med god instinkt för katastrofer.",
    },
    walkBounds: { left: 20, right: 258, top: 94, bottom: 144 },
    exitPoint: { x: 258, y: 136 },
    entryText: "Tallrikar och glas står framdukade som om middagen avbrutits av panik med god bordsskick. Gregor försöker agera värd trots att både soppan och kvällen aktivt motsätter sig det.",
    exitPrompt: "[E] Fortsätt mot biblioteket och dess uppblåsta självförtroende",
    lockedDoorText: "Matsalen ligger kvar som ett dåligt minne. Edmund vill först skriva ned något torrt och värdigt innan han går vidare.",
    rationalization: "Loggbok: Skramlet från bordet orsakas av drag, sten som satt sig och serveringskärl som tydligen också vill vara dramatiska. Inget av detta behöver huggtänder.",
    tint: 0x190f13,
  },
  library: {
    id: "library",
    title: "Library",
    type: "room",
    levelId: "level-5",
    background: {
      key: "bg-library",
      path: "./assets/backgrounds/library-base.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 34, y: 140, displayHeight: 62 },
      { id: "gregor", x: 220, y: 142, controller: "ambient", defaultFacing: "west", displayHeight: 66 },
    ],
    task: {
      id: "find-nocturne-ledger",
      prompt: "[E] Granska familjen Nocturnes liggare",
      scenePrompt: "Biblioteket är fullt av böcker inbundna i något som ser ut som hud, men Edmund insisterar på att det är billigt grisskinn. Gregor står bredvid med ett ljus och mumlar att hyllorna letar efter en kokbok för mänskliga själar.",
      obstacle: {
        id: "moving-shelves",
        title: "Moving Shelves",
        description: "Bokhyllorna har vandrat och kräver att bli alfabetiserade efter doft. Gregor mumlar: 'De letar efter en kokbok för mänskliga själar, ignorera dem.'",
        countessReaction: "Du har lyckats med det genuint omöjliga: att tråka ut döda träd. Det kräver en speciell form av ihärdighet.",
        options: [
          {
            label: "Läs anatomibok högt i allt för högt tempo",
            outcome: "Edmund läser om matsmältningssystemet tills hela biblioteket somnar av klinisk leda. Hyllorna stannar.",
            correct: true,
          },
          {
            label: "Använd en sökformel för att hitta rätt bok",
            outcome: "Formeln hittar bara fler formler. Hyllorna börjar flytta sig snabbare av irritation. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Offra ett bokmärke till bibliotekets ande",
            outcome: "Bokmärket försvinner dramatiskt och återkommer som konfetti. Hyllorna vägrar stillna. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 160, y: 100 },
      color: 0xb5b06f,
      clueId: "ledger",
      completionText: "Loggbok: Släkten Nocturne visar sig vara mindre odödlig än bara skamlöst dysfunktionell. Skulder, havsresor och familjeförfall förklarar pinsamt mycket.",
    },
    walkBounds: { left: 18, right: 258, top: 94, bottom: 144 },
    exitPoint: { x: 258, y: 136 },
    entryText: "Bibliotekets hyllor andas damm, fernissa och havsdoft. Gregor håller ett ljus med den uppgivna hållning som bara långvarig familjetjänst kan ge.",
    exitPrompt: "[E] Gå vidare till galleriet och dess oönskade ögonkontakt",
    lockedDoorText: "Sidorna prasslar utan vind. Edmund vägrar låta sig skrämmas av litteratur innan han först hunnit förolämpa den i skrift.",
    rationalization: "Loggbok: Böcker som prasslar utan hjälp beror sannolikt på gnagare, dålig luftcirkulation eller ett bibliotek som vägrar förstå sin roll i naturvetenskapen.",
    tint: 0x11130f,
  },
  "gallery-corridor": {
    id: "gallery-corridor",
    title: "Gallery Corridor",
    type: "room",
    levelId: "level-5",
    background: {
      key: "bg-gallery-corridor",
      path: "./assets/backgrounds/gallery-corridor-base.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 34, y: 140, displayHeight: 60 },
      { id: "gregor", x: 220, y: 142, controller: "ambient", defaultFacing: "west", displayHeight: 66 },
    ],
    task: {
      id: "inspect-portrait-plaque",
      prompt: "[E] Las plaketten under det spruckna portrattet",
      scenePrompt: "Porträtten följer Edmund med blicken. Vissa av dem har för många fingrar och för lite ansikte. Gregor krymper bredvid och försöker undvika ögonkontakt med sina förfäder.",
      obstacle: {
        id: "gilled-count",
        title: "The Gilled Count",
        description: "Ett porträtt av en greve med mäktiga gälar kräver att Edmund förklarar varför han bär byxor. Gregor viskar: 'Säg inget om sömmarna, han är känslig.'",
        countessReaction: "Det krävs en alldeles speciell man för att stå och föreleda för en oljemålning om modern textilindustri. Du är den mannen.",
        options: [
          {
            label: "Visa upp tygets trådtäthet och hävda att byxorna är pansar mot dålig smak",
            outcome: "Edmund demonstrerar sömmarnas densitet med kirurgisk noggrannhet. Porträttet blir tyst av textilteknisk övermakt.",
            correct: true,
          },
          {
            label: "Gör korstecknet mot tavlan",
            outcome: "Porträttet rullar med ögonen och himlar med gälarna. Korridoren förblir blockerad. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Ge tavlan en flaska blod som muta",
            outcome: "Flaskan sugs in i duken och spotta ut korkad tillbaka i pannan på Edmund. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 144, y: 98 },
      color: 0xb88a6b,
      clueId: "heraldry",
      completionText: "Loggbok: Plaketten bekräftar generationer av skandal, dålig smak och genetiskt högmod. Porträtten behöver ingen förbannelse; deras ansikten räcker gott.",
    },
    walkBounds: { left: 18, right: 258, top: 94, bottom: 144 },
    exitPoint: { x: 258, y: 136 },
    entryText: "Porträtten i galleriet står så stilla att varje blick känns nytillverkad och personligt oförskämd. Gregor ser skamsen ut på ett sätt som antyder släktskap.",
    exitPrompt: "[E] Fortsätt till laboratoriet och dess kemiska vanheder",
    lockedDoorText: "Korridoren verkar längre än den nyss var. Edmund noterar detta som ett geometriskt haveri innan han går vidare.",
    rationalization: "Loggbok: Att porträtten verkar följa mig med blicken beror på fernissa, fladdrande ljus och min växande irritation. Jag tänker inte bli överlistad av oljefärg.",
    tint: 0x161015,
  },
  laboratory: {
    id: "laboratory",
    title: "Laboratory",
    type: "room",
    levelId: "level-6",
    background: {
      key: "bg-laboratory",
      path: "./assets/backgrounds/laboratory.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 34, y: 140, displayHeight: 60 },
      { id: "gregor", x: 220, y: 142, controller: "ambient", defaultFacing: "west", displayHeight: 66 },
    ],
    task: {
      id: "stabilize-retort",
      prompt: "[E] Stabiliserar den skakande retorten",
      scenePrompt: "Laboratoriet innehåller retorter fyllda med slem som pulserar i takt med Edmunds hjärtslag. Gregor står intill och ser sjukligt van ut, som om detta vore en vanlig tisdag.",
      obstacle: {
        id: "singing-flask",
        title: "Singing Flask",
        description: "En kolv med turkost slem sjunger sorgliga visor om havet och vägrar samarbeta. Gregor snyftar i takt till musiken och ser redan trött på nästa vers.",
        countessReaction: "Din röst är tydligen mer frätande än vad som helst i mina förråd. Det är nästan imponerande, på ett kemiskt sätt.",
        options: [
          {
            label: "Sjung en duett om brittisk skattelagstiftning",
            outcome: "Edmund matchar kolvens melankoli med paragrafsång. Slemmet tappar rytmen och lämnar passagen fri.",
            correct: true,
          },
          {
            label: "Kasta heligt salt i kolven",
            outcome: "Saltet gör slemmet ännu mer harmoniskt och väggarna börjar sjunga stämmor. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Håll en seans för slemmet",
            outcome: "Seansen framkallar tre nya refränger och noll framsteg. Kolven blockerar vägen lika hårt. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 156, y: 102 },
      color: 0x80b59f,
      clueId: "solvent",
      completionText: "Loggbok: Retorten beter sig som om den hade puls, vilket är djupt opassande för glas. Jag skyller tills vidare på restvärme, felblandade kemikalier och rent professionellt förakt.",
    },
    walkBounds: { left: 18, right: 258, top: 94, bottom: 144 },
    exitPoint: { x: 258, y: 136 },
    entryText: "Kolvar och retorter pulserar i dunklet som om laboratoriet själv försökte låtsas vara vid liv. Gregor ser blekare ut än glaset.",
    exitPrompt: "[E] Gå ned i katakomberna och gör allt värre",
    lockedDoorText: "En stickande lukt ligger kvar över stenplattorna. Edmund kräver först en anteckning, sedan ett bättre ventilationssystem.",
    rationalization: "Loggbok: Stanken i laboratoriet förklaras bäst av usel ventilation, otvättat glas och en forskningsmoral som borde ha begravts med ägaren.",
    tint: 0x121816,
  },
  catacombs: {
    id: "catacombs",
    title: "Catacombs",
    type: "room",
    levelId: "level-6",
    background: {
      key: "bg-catacombs",
      path: "./assets/backgrounds/catacombs.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 34, y: 140, displayHeight: 60 },
      { id: "gregor", x: 222, y: 142, displayHeight: 68 },
    ],
    task: {
      id: "trace-whisper-echo",
      prompt: "[E] Folj viskningarnas eko mellan nischerna",
      scenePrompt: "I mörkret viskar rösterna namn som Edmund vägrar stava till. Gregor leder vägen med den sorts uppgivenhet som bara kommer av rutin.",
      obstacle: {
        id: "probability-bridge",
        title: "Bridge of Probability",
        description: "En bro gjord av sannolikhet svajar över avgrunden. Gregor går över den som om han vore gjord av luft och blir irriterad när Edmund stannar.",
        countessReaction: "Du korsar en bro av ren dårskap och ser ändå ut som en skattetjänsteman på väg till ett möte han inte ville ha.",
        options: [
          {
            label: "Hävda att broar utan Newtonska lagar saknar bygglov från kommunen",
            outcome: "Edmund åberopar kommunala byggnormer med iskall övertygelse. Bron stelnar av byråkratisk skräck.",
            correct: true,
          },
          {
            label: "Gå över bron på knä och be",
            outcome: "Varje knästeg får sannolikheten att fnysa. Bron svajar hotfullt och vägrar stabilisera sig. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Tro helhjärtat på brons magiska kraft",
            outcome: "Bron uppskattar tron men inte fysiken och börjar rasa ändå. Edmund backar i panik. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 140, y: 110 },
      color: 0x6ea8a8,
      clueId: "name",
      completionText: "Loggbok: Rösterna i katakomberna låter personliga, men jag vägrar ge efter för sådant trams. Akustik är fullt kapabelt att uppträda som ett as på egen hand.",
    },
    walkBounds: { left: 18, right: 258, top: 96, bottom: 144 },
    exitPoint: { x: 258, y: 136 },
    entryText: "Katakomberna gör varje fotsteg till ett eko som låter som en procession för dåliga beslut. Här börjar Gregor se mindre ut som vampyr och mer som underpersonal åt själva avgrunden.",
    exitPrompt: "[E] Följ Gregor till lyan och hoppas på en medicinsk förklaring",
    lockedDoorText: "Viskningarna blir för tydliga. Edmund kräver en rationell formulering innan han går djupare ned i eländet.",
    rationalization: "Loggbok: Viskningarna orsakas sannolikt av resonans genom gravnischerna, även om resonansen här tycks ha en ovanligt otrevlig personlighet.",
    tint: 0x0f1210,
  },
  "gregor-lair": {
    id: "gregor-lair",
    title: "Gregor's Lair",
    type: "room",
    levelId: "level-7",
    background: {
      key: "bg-gregor-lair",
      path: "./assets/backgrounds/gregor.lair.png",
    },
    actors: [
      { id: "dr-edmund-graves", x: 34, y: 140, displayHeight: 60 },
      { id: "gregor", x: 226, y: 142, displayHeight: 72 },
    ],
    task: {
      id: "confront-gregor",
      prompt: "[E] Konfrontera Gregor i hans lya",
      sceneTitle: "Final Transformation",
      scenePrompt: "Gregor börjar rämna, kastar av sig rökrocken och avslöjar ett tentakelkaos under huden. Edmund ser på med blicken hos en man som just upptäckt ett fel på kvittot.",
      obstacle: {
        id: "math-lesson",
        title: "The Math Lesson",
        description: "Gregor börjar rämna i avgrundens ljus och hävdar med tentakulär säkerhet att 1+1=3.",
        countessReaction: "Aritmetik framför överlevnad. Det är nästan beundransvärt. Nästan, men inte riktigt – det är fortfarande mest bara tröttsamt.",
        options: [
          {
            label: "Slå Gregor med läkarväskan och skrik 'MATEMATIKEN LJUGER ALDRIG!'",
            outcome: "Edmund kastar sig fram med väskan. Gregor tappar ett ögonblick sin tentakulära koncentration. Nu är det din tur att anfalla.",
            correct: true,
          },
          {
            label: "Acceptera den nya matematiken som mörk visdom",
            outcome: "Gregor ler för första gången i kväll. Edmund känner sitt förnuft lämna kroppen. -20 ReasonPoints.",
            correct: false,
          },
          {
            label: "Rita en skyddande cirkel i sanden",
            outcome: "Cirkeln blir mer oval än skyddande. Gregor kliver över den med förakt. -20 ReasonPoints.",
            correct: false,
          },
        ],
      },
      point: { x: 190, y: 132 },
      color: 0xb85c5c,
      completionText: "Loggbok: Gregor kollapsar när eld och salt reducerar hela mardrömmen till något nästan kemiskt. Jag överlever, vilket är mer än vad min världsbild lyckas med.",
    },
    walkBounds: { left: 18, right: 258, top: 96, bottom: 144 },
    exitPoint: { x: 224, y: 134 },
    entryText: "Gregors lya luktar varm metall, salt och sömnbrist. Edmunds vampyrjakt har nu gått så långt fel att själva ordet börjar kännas pinsamt otillräckligt.",
    exitPrompt: "[E] Lämna lyan som en man med nya trauman",
    lockedDoorText: "Gregor stirrar tillbaka genom dunklet. Edmund tvingar fram en sista rationell anteckning innan han riskerar att bli en fotnot.",
    rationalization: "Loggbok: Om Gregor ser ut som ett tentakelproblem från före skapelsen beror det säkert på stress, feldoserad kemi och en kväll som borde ha ställts in.",
    finalText: "Loggbok: Gregor ligger kvar som ett argument mot både marinbiologi och självsäkerhet. Jag överlever natten, men vetenskapen får skriva om sina ursäkter själv.",
    tint: 0x1a1010,
  },
  "countess-epilogue": {
    id: "countess-epilogue",
    title: "Epilogue",
    type: "cinematic",
    levelId: "level-8",
    background: {
      key: "bg-countess-epilogue",
      path: "./assets/backgrounds/countess.intro.png",
    },
    actors: [],
    welcomeOverlay: {
      title: "Epilogue",
      message: "Countess Nocturne stänger boken med en tung smäll. Dammet yr i kryptans blå sken. Hon ser rakt på dig och ser nästan nöjd ut.",
      prompt: "Välj hur Countess får sista ordet och Edmund förlorar det.",
    },
    promptText: "[E] Låt Countess vrida om kniven en sista gång",
    entryText: "Countess tar tillbaka scenen som om hela natten bara varit ett långt upplägg för hennes sista förolämpning.",
    rationalization: "Loggbok: Gregor var aldrig en vampyr, bara en betydligt värre arbetsmiljörisk. Countess visste det förstås och lät mig kliva i fällan med öppna ögon.",
    finalText: "Loggbok: Utredningen är avslutad. Vampyrteorin ligger död på golvet, och jag tänker inte skriva vem som dödade den.",
    tint: 0x140f18,
  },
});

const ROOM_LOOKUP = new Map(Object.entries(ROOM_DEFINITIONS));
const LEVEL_LOOKUP = new Map(STORY_LEVELS.map((level) => [level.id, level]));

export function getRoomDefinition(roomId) {
  return ROOM_LOOKUP.get(roomId) ?? null;
}

export function getLevelDefinition(levelId) {
  return LEVEL_LOOKUP.get(levelId) ?? null;
}

export function getLevelForRoom(roomId) {
  const room = getRoomDefinition(roomId);
  return room ? getLevelDefinition(room.levelId) : null;
}

export function getNextRoomId(roomId) {
  const roomIndex = ROOM_SEQUENCE.indexOf(roomId);
  if (roomIndex === -1 || roomIndex === ROOM_SEQUENCE.length - 1) {
    return null;
  }

  return ROOM_SEQUENCE[roomIndex + 1];
}