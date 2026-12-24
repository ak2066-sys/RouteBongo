import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const SRC_NETWORK = path.join(ROOT, "src", "data", "kolkata-network.json");
const SRC_WBTC_HTML = path.join(ROOT, "src", "data", "official-wbtc-routes.html");
const SRC_GEOCODED = path.join(ROOT, "src", "data", "geocoded-stops.json");
const OUT_FILE = path.join(ROOT, "public", "data", "routebongo-data.json");

// Verified Kolkata Metro station coordinates (Blue, Green, Orange, Purple, Yellow lines)
const METRO_STATIONS = [
  { station: "Dakshineswar", line: "Blue", lat: 22.654, lng: 88.3638 },
  { station: "Baranagar", line: "Blue", lat: 22.6431, lng: 88.3788 },
  { station: "Noapara", line: "Blue", lat: 22.6396, lng: 88.3941 },
  { station: "Dum Dum", line: "Blue", lat: 22.6213, lng: 88.3929 },
  { station: "Belgachia", line: "Blue", lat: 22.6062, lng: 88.3877 },
  { station: "Shyambazar", line: "Blue", lat: 22.6006, lng: 88.3681 },
  { station: "Shobhabazar Sutanuti", line: "Blue", lat: 22.596, lng: 88.3653 },
  { station: "Girish Park", line: "Blue", lat: 22.5869, lng: 88.3633 },
  { station: "Mahatma Gandhi Road", line: "Blue", lat: 22.5795, lng: 88.3605 },
  { station: "Central", line: "Blue", lat: 22.5724, lng: 88.3569 },
  { station: "Chandni Chowk", line: "Blue", lat: 22.5673, lng: 88.3536 },
  { station: "Esplanade", line: "Blue", lat: 22.5649, lng: 88.3517 },
  { station: "Park Street", line: "Blue", lat: 22.5552, lng: 88.3501 },
  { station: "Maidan", line: "Blue", lat: 22.5494, lng: 88.3491 },
  { station: "Rabindra Sadan", line: "Blue", lat: 22.5412, lng: 88.3473 },
  { station: "Netaji Bhavan", line: "Blue", lat: 22.5327, lng: 88.3461 },
  { station: "Jatin Das Park", line: "Blue", lat: 22.5243, lng: 88.3465 },
  { station: "Kalighat", line: "Blue", lat: 22.5167, lng: 88.346 },
  { station: "Rabindra Sarobar", line: "Blue", lat: 22.507, lng: 88.3452 },
  { station: "Mahanayak Uttam Kumar (Tollygunge)", line: "Blue", lat: 22.4955, lng: 88.345 },
  { station: "Netaji", line: "Blue", lat: 22.4812, lng: 88.3451 },
  { station: "Masterda Surya Sen", line: "Blue", lat: 22.4735, lng: 88.3578 },
  { station: "Gitanjali", line: "Blue", lat: 22.4721, lng: 88.3688 },
  { station: "Kavi Nazrul", line: "Blue", lat: 22.4724, lng: 88.3802 },
  { station: "Shahid Khudiram", line: "Blue", lat: 22.469, lng: 88.391 },
  { station: "Kavi Subhash (New Garia)", line: "Blue", lat: 22.4723, lng: 88.3983 },
  { station: "Howrah Maidan", line: "Green", lat: 22.5844, lng: 88.3292 },
  { station: "Howrah", line: "Green", lat: 22.5831, lng: 88.341 },
  { station: "Mahakaran", line: "Green", lat: 22.572, lng: 88.3505 },
  { station: "Sealdah", line: "Green", lat: 22.5666, lng: 88.3703 },
  { station: "Phoolbagan", line: "Green", lat: 22.5726, lng: 88.3919 },
  { station: "Salt Lake Stadium", line: "Green", lat: 22.5698, lng: 88.4046 },
  { station: "Bengal Chemical", line: "Green", lat: 22.5761, lng: 88.4092 },
  { station: "City Centre", line: "Green", lat: 22.5863, lng: 88.4094 },
  { station: "Central Park", line: "Green", lat: 22.5892, lng: 88.4148 },
  { station: "Karunamoyee", line: "Green", lat: 22.5863, lng: 88.4215 },
  { station: "Salt Lake Sector V", line: "Green", lat: 22.5735, lng: 88.4319 },
  { station: "Satyajit Ray", line: "Orange", lat: 22.4793, lng: 88.3999 },
  { station: "Jyotirindra Nandi", line: "Orange", lat: 22.4903, lng: 88.4017 },
  { station: "Kavi Sukanta", line: "Orange", lat: 22.4988, lng: 88.4024 },
  { station: "Hemanta Mukhopadhyay (Ruby)", line: "Orange", lat: 22.505, lng: 88.403 },
  { station: "VIP Bazar", line: "Orange", lat: 22.5186, lng: 88.4004 },
  { station: "Ritwik Ghatak", line: "Orange", lat: 22.5256, lng: 88.4003 },
  { station: "Barun Sengupta (Science City)", line: "Orange", lat: 22.5364, lng: 88.3982 },
  { station: "Beleghata", line: "Orange", lat: 22.5594, lng: 88.4017 },
  { station: "Dum Dum Cantonment", line: "Yellow", lat: 22.6348, lng: 88.4152 },
  { station: "Jessore Road", line: "Yellow", lat: 22.6416, lng: 88.4314 },
  { station: "Jai Hind (Airport)", line: "Yellow", lat: 22.6524, lng: 88.4455 },
  { station: "Joka", line: "Purple", lat: 22.4525, lng: 88.3039 },
  { station: "Thakurpukur", line: "Purple", lat: 22.4634, lng: 88.3069 },
  { station: "Sakher Bazar", line: "Purple", lat: 22.4737, lng: 88.31 },
  { station: "Behala Chowrasta", line: "Purple", lat: 22.4875, lng: 88.3134 },
  { station: "Behala Bazar", line: "Purple", lat: 22.4979, lng: 88.3168 },
  { station: "Taratala", line: "Purple", lat: 22.5105, lng: 88.3189 },
  { station: "Majherhat", line: "Purple", lat: 22.5162, lng: 88.3274 },
];

// Official Kolkata Metro station sequences (no duplicated bus-stop aliases!)
const OFFICIAL_METRO_LINES = [
  {
    code: "Metro Blue Line",
    stops: [
      "Dakshineswar",
      "Baranagar",
      "Noapara",
      "Dum Dum",
      "Belgachia",
      "Shyambazar",
      "Shobhabazar Sutanuti",
      "Girish Park",
      "Mahatma Gandhi Road",
      "Central",
      "Chandni Chowk",
      "Esplanade",
      "Park Street",
      "Maidan",
      "Rabindra Sadan",
      "Netaji Bhavan",
      "Jatin Das Park",
      "Kalighat",
      "Rabindra Sarobar",
      "Mahanayak Uttam Kumar (Tollygunge)",
      "Netaji",
      "Masterda Surya Sen",
      "Gitanjali",
      "Kavi Nazrul",
      "Shahid Khudiram",
      "Kavi Subhash (New Garia)",
    ],
  },
  {
    code: "Metro Green Line",
    stops: [
      "Howrah Maidan",
      "Howrah",
      "Mahakaran",
      "Esplanade",
      "Sealdah",
      "Phoolbagan",
      "Salt Lake Stadium",
      "Bengal Chemical",
      "City Centre",
      "Central Park",
      "Karunamoyee",
      "Salt Lake Sector V",
    ],
  },
  {
    code: "Metro Orange Line",
    stops: [
      "Kavi Subhash (New Garia)",
      "Satyajit Ray",
      "Jyotirindra Nandi",
      "Kavi Sukanta",
      "Hemanta Mukhopadhyay (Ruby)",
      "VIP Bazar",
      "Ritwik Ghatak",
      "Barun Sengupta (Science City)",
      "Beleghata",
    ],
  },
  {
    code: "Metro Purple Line",
    stops: [
      "Joka",
      "Thakurpukur",
      "Sakher Bazar",
      "Behala Chowrasta",
      "Behala Bazar",
      "Taratala",
      "Majherhat",
    ],
  },
  {
    code: "Metro Yellow Line",
    stops: [
      "Noapara",
      "Dum Dum Cantonment",
      "Jessore Road",
      "Jai Hind (Airport)",
    ],
  },
];

const BENGALI_NAMES = {
  "Esplanade": "এসপ্ল্যানেড",
  "Howrah": "হাওড়া",
  "Howrah Station": "হাওড়া স্টেশন",
  "Howrah Maidan": "হাওড়া ময়দান",
  "Mahakaran": "মহাকরণ",
  "Salt Lake Sector V": "সল্টলেক সেক্টর ফাইভ",
  "Salt Lake Stadium": "সল্টলেক স্টেডিয়াম",
  "Bengal Chemical": "বেঙ্গল কেমিক্যাল",
  "City Centre": "সিটি সেন্টার",
  "Central Park": "সেন্ট্রাল পার্ক",
  "Sealdah": "শিয়ালদহ স্টেশন",
  "Barabazar": "বড়বাজার",
  "BBD Bag": "বিবাদী বাগ",
  "Park Street": "পার্ক স্ট্রিট",
  "Rabindra Sadan": "রবীন্দ্র সদন",
  "Exide": "এক্সাইড মোড়",
  "Maidan": "ময়দান",
  "Eden Gardens": "ইডেন গার্ডেনস",
  "Babughat": "বাবুঘাট",
  "Park Circus": "পার্ক সার্কাস",
  "Moulali": "মৌলালি",
  "Wellington": "ওয়েলিংটন",
  "Chandni Chowk": "চাঁদনি চক",
  "Central": "সেন্ট্রাল",
  "MG Road": "এমজি রোড",
  "Girish Park": "গিরিশ পার্ক",
  "Shyambazar": "শ্যামবাজার",
  "Hatibagan": "হাতিবাগান",
  "Bagbazar": "বাগবাজার",
  "Ultadanga": "উল্টোডাঙা",
  "Ultadanga Hudco": "উল্টোডাঙা (হুডকো)",
  "Maniktala": "মানিকতলা",
  "Rajabazar": "রাজাবাজার",
  "Khanna Cinema": "খান্না সিনেমা",
  "Belgachia": "বেলগাছিয়া",
  "RG Kar": "আরজি কর",
  "Dunlop": "ডানলপ",
  "Dakshineswar": "দক্ষিণেশ্বর",
  "Barasat": "বারাসাত",
  "Madhyamgram": "মধ্যমগ্রাম",
  "Airport Gate 1": "বিমানবন্দর গেট ১",
  "Airport Terminal": "কলকাতা বিমানবন্দর",
  "Airport Gate": "বিমানবন্দর গেট",
  "Baguiati": "বাগুইআটি",
  "Kestopur": "কেষ্টপুর",
  "Kaikhali": "কৈখালি",
  "Nager Bazar": "নাগেরবাজার",
  "Diamond Plaza": "ডায়মন্ড প্লাজা",
  "Bangur Avenue": "বাঙ্গুর অ্যাভিনিউ",
  "Patipukur": "পাতিপুকুর",
  "Newtown": "নিউ টাউন",
  "Narkelbagan": "নারকেলবাগান (বিশ্ব বাংলা গেট)",
  "Eco Park": "ইকো পার্ক",
  "Sector V": "সল্টলেক সেক্টর ফাইভ",
  "College More": "কলেজ মোড় (সেক্টর ৫)",
  "SDF": "এসডিএফ মোড় (সেক্টর ৫)",
  "Wipro": "উইপ্রো মোড়",
  "Karunamoyee": "করুণাময়ী",
  "Phoolbagan": "ফুলবাগান",
  "Saltlake Stadium": "সল্টলেক স্টেডিয়াম",
  "Beleghata": "বেলেঘাটা",
  "Chingrighata": "চিংড়িঘাটা",
  "Science City": "সায়েন্স সিটি",
  "Ruby": "রুবি হাসপাতাল",
  "Gariahat": "গড়িয়াহাট",
  "Ballygunge Station": "বালিগঞ্জ স্টেশন",
  "Golpark": "গোলপার্ক",
  "Dhakuria": "ঢাকুরিয়া",
  "Jadavpur 8B": "যাদবপুর ৮বি",
  "Jadavpur PS": "যাদবপুর থানা",
  "Jodhpur Park": "যোধপুর পার্ক",
  "South City": "সাউথ সিটি",
  "Anwar Shah Road": "আনোয়ার শাহ রোড",
  "Lake Gardens": "লেক গার্ডেনস",
  "Kalighat": "কালীঘাট",
  "Rashbehari": "রাসবিহারী",
  "Hazra": "হাজরা মোড়",
  "Alipore Zoo": "আলিপুর চিড়িয়াখানা",
  "Mominpore": "মোমিনপুর",
  "Ekbalpur": "একবালপুর",
  "Kidderpore": "খিদিরপুর",
  "Hastings": "হেস্টিংস",
  "Fort William": "ফোর্ট উইলিয়াম",
  "Majherhat": "মাঝেরহাট",
  "Taratala": "তারাতলা",
  "New Alipore": "নিউ আলিপুর",
  "Behala Chowrasta": "বেহালা চৌরাস্তা",
  "Behala 14 No": "বেহালা ১৪ নং",
  "Sakher Bazar": "সখের বাজার",
  "Thakurpukur": "ঠাকুরপুকুর",
  "Joka": "জোকা",
  "Tollygunge": "টালিগঞ্জ",
  "Tollygunge Phari": "টালিগঞ্জ ফাঁড়ি",
  "Tollygunge Metro": "টালিগঞ্জ মেট্রো",
  "Bansdroni": "বাঁশদ্রোণী",
  "Naktala": "নাকতলা",
  "Baghajatin": "বাঘাযতীন",
  "Garia Metro": "গড়িয়া (কবি সুভাষ)",
  "Garia Bus Stand": "গড়িয়া বাস স্ট্যান্ড",
  "Patuli": "পাটুলি",
  "Mukundapur": "মুকুন্দপুর",
  "Kasba": "কসবা",
  "Anandapur": "আনন্দপুর",
  "College Street": "কলেজ স্ট্রিট",
  "Sodepur": "সোদপুর",
  "Kamarhati": "কামারহাটি",
  "Bonhooghly": "বনহুগলি",
  "Sinthi": "সিঁথি",
  "Cossipore": "কাশীপুর",
  "Dumdum": "দমদম",
  "Dum Dum": "দমদম",
  "Dum Dum Park": "দমদম পার্ক",
  "Dumdum Park": "দমদম পার্ক",
  "Dum Dum Cantonment": "দমদম ক্যান্টনমেন্ট",
  "Dumdum Park": "দমদম পার্ক",
  "Kankurgachi": "কাঁকুড়গাছি",
  "Kavi Subhash": "কবি সুভাষ",
  "Victoria Memorial": "ভিক্টোরিয়া মেমোরিয়াল",
  "Nabanna": "নবান্ন",
  "Santragachi": "সাঁতরাগাছি",
  "Barrackpore": "ব্যারাকপুর",
  "Baruipur": "বারুইপুর",
};

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function findNearestMetro(lat, lng) {
  if (typeof lat !== "number" || typeof lng !== "number") return null;
  let best = null;
  let bestDist = Infinity;
  for (const m of METRO_STATIONS) {
    const d = haversineMeters(lat, lng, m.lat, m.lng);
    if (d < bestDist) {
      bestDist = d;
      best = m;
    }
  }
  if (!best || bestDist > 1600) return null;
  const streetMeters = Math.max(50, Math.round((bestDist * 1.22) / 10) * 10);
  const roundedMeters =
    streetMeters >= 1000
      ? Math.round(streetMeters / 50) * 50
      : Math.round(streetMeters / 20) * 20;
  const walkMinutes = Math.max(1, Math.round(roundedMeters / 80));
  const distanceLabel =
    roundedMeters >= 1000
      ? `~${(roundedMeters / 1000).toFixed(1)} km`
      : `~${roundedMeters} m`;
  return {
    station: best.station,
    line: best.line,
    approxDistanceMeters: roundedMeters,
    distanceLabel,
    walkMinutes,
    lat: best.lat,
    lng: best.lng,
  };
}

function decodeHtml(str) {
  return str
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function canonicalStopName(raw) {
  let s = raw
    .replace(/^via\s*:?\s*/i, "")
    .replace(/\.+$/, "")
    .replace(/\s+/g, " ")
    .trim();
  const key = s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const map = {
    howrah: "Howrah Station",
    howrahstn: "Howrah Station",
    howrahstation: "Howrah Station",
    espl: "Esplanade",
    esplanade: "Esplanade",
    esplanadeeast: "Esplanade",
    dharmatala: "Esplanade",
    bbdbag: "BBD Bag",
    dalhousie: "BBD Bag",
    sealdha: "Sealdah",
    sealdahstn: "Sealdah",
    sealdahstation: "Sealdah",
    sccity: "Science City",
    sciencecity: "Science City",
    sincecity: "Science City",
    scity: "Science City",
    ruby: "Ruby",
    rubihospital: "Ruby",
    rubyhospital: "Ruby",
    rubyxing: "Ruby",
    rbave: "Rashbehari",
    rbavenue: "Rashbehari",
    rashbihari: "Rashbehari",
    rashbehari: "Rashbehari",
    rashbeharixing: "Rashbehari",
    rashbehariave: "Rashbehari",
    parkst: "Park Street",
    parkstreet: "Park Street",
    mgrd: "MG Road",
    mgroad: "MG Road",
    mgroadxing: "MG Road",
    airport: "Airport Terminal",
    airportgateno1: "Airport Gate 1",
    airportgate1: "Airport Gate 1",
    airport1nogate: "Airport Gate 1",
    airport1no: "Airport Gate 1",
    airportgateno3: "Airport Terminal",
    narkelbagan: "Narkelbagan",
    narkelbagn: "Narkelbagan",
    burrabazar: "Barabazar",
    barrabazar: "Barabazar",
    mominpur: "Mominpore",
    khidirpore: "Kidderpore",
    khiderpore: "Kidderpore",
    khidirpur: "Kidderpore",
    khiddirpore: "Kidderpore",
    khiddirpor: "Kidderpore",
    chingrihata: "Chingrighata",
    chinrighata: "Chingrighata",
    chingrighata: "Chingrighata",
    dumdum: "Dum Dum",
    dumdumstn: "Dum Dum",
    dumdumstation: "Dum Dum",
    dumdumcantonment: "Dum Dum Cantonment",
    dumdumcanton: "Dum Dum Cantonment",
    dumdumpark: "Dum Dum Park",
    saltlakestadium: "Salt Lake Stadium",
    ecopark: "Eco Park",
    ecospace: "Eco Space",
    vipbazar: "VIP Bazar",
    ajoynagar: "Ajaynagar",
    ajaynagar: "Ajaynagar",
    newalipore: "New Alipore",
    embypass: "EM Bypass",
    beckbagan: "Beck Bagan",
    ranikuthi: "Ranikuthi",
    phoolbagan: "Phoolbagan",
    bagbazar: "Bagbazar",
    belurmath: "Belur Math",
    ballyhalt: "Bally Halt",
    rajchandrapur: "Rajchandrapur",
    carryroad: "Carry Road",
    kasbaps: "Kasba PS",
    michaelnagar: "Michael Nagar",
    sukantanagar: "Sukanta Nagar",
    hometown: "Home Town",
    bichalighat: "Bichalighat",
    kanthalberia: "Kanthalberia",
    boralighat: "Borali Ghat",
    pts: "PTS",
    btcollege: "BT College",
    "4nobridge": "4 No Bridge",
    baguihati: "Baguiati",
    jadavpore: "Jadavpur 8B",
    jadavpur: "Jadavpur 8B",
    jadavpurps: "Jadavpur PS",
    howrahbridgeeast: "Barabazar",
    tollygunjmetro: "Tollygunge Metro",
    tollygungemetro: "Tollygunge Metro",
    tollygunjphari: "Tollygunge Phari",
    tollygungephari: "Tollygunge Phari",
    chowrasta: "Behala Chowrasta",
    behalachowrastha: "Behala Chowrasta",
    behalachowrasta: "Behala Chowrasta",
    ultadanaga: "Ultadanga",
    hudcoultadanga: "Ultadanga",
    ultadangahudco: "Ultadanga",
    manicktala: "Maniktala",
    barrackpur: "Barrackpore",
    shyamazar: "Shyambazar",
    shyambazar: "Shyambazar",
    hazra: "Hazra",
    hazramore: "Hazra",
    hazracrossing: "Hazra",
    rabindrasadan: "Rabindra Sadan",
    exide: "Exide",
    ptsmore: "Rabindra Sadan",
    ecospace: "Eco Space",
    ecispace: "Eco Space",
    sec5: "Sector V",
    sector5: "Sector V",
    sapoorji: "Sapoorji",
    sapurji: "Sapoorji",
    newtown: "Newtown",
    garia: "Garia Bus Stand",
  };
  return map[key] || s;
}

function parseOfficialWbtcRoutes() {
  if (!fs.existsSync(SRC_WBTC_HTML)) return [];
  const html = fs.readFileSync(SRC_WBTC_HTML, "utf8");
  const trs = [...html.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
  const parsed = [];

  for (const m of trs) {
    const tds = [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map((x) =>
      decodeHtml(x[1])
    );
    if (tds.length < 5) continue;
    const sl = Number(tds[0]);
    if (!Number.isFinite(sl) || sl < 1) continue;

    const code = tds[1].trim();
    const origin = canonicalStopName(tds[2]);
    const dest = canonicalStopName(tds[3]);
    const rawStoppage = tds[4];
    if (!code || !origin || !dest) continue;

    const splitStops = rawStoppage
      .split(/\s*(?:,|—|–|--|-(?!\w*\s*No))\s*|\s+-\s+|\s*-\s*(?=[A-Z])/g)
      .map((x) => canonicalStopName(x))
      .filter((x) => x && x.length >= 2 && x.length <= 45);

    const stops = [origin];
    for (const st of splitStops) {
      if (st.toLowerCase() !== stops[stops.length - 1].toLowerCase()) {
        stops.push(st);
      }
    }
    if (dest.toLowerCase() !== stops[stops.length - 1].toLowerCase()) {
      stops.push(dest);
    }

    // Add both outbound and return direction for every official WBTC route
    parsed.push({
      code,
      kind: "government",
      source: "official_wbtc",
      stops,
      towards: dest,
    });
    if (stops.length >= 2 && origin.toLowerCase() !== dest.toLowerCase()) {
      parsed.push({
        code,
        kind: "government",
        source: "official_wbtc",
        stops: [...stops].reverse(),
        towards: origin,
      });
    }
  }
  return parsed;
}

function normCode(code) {
  return code.toUpperCase().replace(/[\s\-_/().]+/g, "");
}

function isValidCommunityCode(code) {
  const trimmed = code.trim();
  if (!trimmed) return false;
  // Drop bogus single-letter non-numeric codes like "C" (not in official WBTC list!)
  if (/^[A-Za-z]$/.test(trimmed)) return false;
  // Drop garbled long intercity text blobs
  if (trimmed.length > 34 && !/mini/i.test(trimmed)) return false;
  return true;
}

function detectOperator(code, kind) {
  const up = code.toUpperCase();
  if (kind === "metro") return "METRO";
  if (
    up.startsWith("AC-") ||
    up.startsWith("AC ") ||
    up.startsWith("VS-") ||
    up.startsWith("VS ") ||
    up.startsWith("V-") ||
    up === "V1" ||
    up.startsWith("V1 ") ||
    up.includes("VOLVO")
  ) {
    return "AC_VOLVO";
  }
  if (kind === "mini" || /\bmini\b/i.test(up)) return "MINIBUS";
  if (kind === "government") return "WBTC";
  return "PRIVATE";
}

function visualCueFor(op, code, source) {
  if (op === "METRO") {
    return "Kolkata Metro rapid rail line — check line color signage on platform.";
  }
  if (op === "AC_VOLVO") {
    return `Air-conditioned ${source === "official_wbtc" ? "official WBTC" : "city"} AC/Volvo bus showing '${code}' on the LED front board.`;
  }
  if (op === "WBTC") {
    return `White & blue official WBTC government bus displaying '${code}' on the front board.`;
  }
  if (op === "MINIBUS") {
    return `Compact Kolkata minibus (low doorway) marked '${code}' on the windshield.`;
  }
  return `Private bus (yellow plate) with painted/boarded route '${code}' on the front windshield.`;
}

function colorFor(op, code) {
  if (op === "METRO") {
    const up = code.toUpperCase();
    if (up.includes("GREEN")) return { body: "#059669", stripe: "#D1FAE5" };
    if (up.includes("ORANGE")) return { body: "#EA580C", stripe: "#FFEDD5" };
    if (up.includes("PURPLE")) return { body: "#7C3AED", stripe: "#EDE9FE" };
    if (up.includes("YELLOW")) return { body: "#CA8A04", stripe: "#FEF9C3" };
    return { body: "#0284C7", stripe: "#E0F2FE" };
  }
  if (op === "AC_VOLVO") return { body: "#1D4ED8", stripe: "#E0F2FE" };
  if (op === "WBTC") return { body: "#1E40AF", stripe: "#FACC15" };
  if (op === "MINIBUS") return { body: "#0F766E", stripe: "#FDE047" };
  return { body: "#D97706", stripe: "#1E293B" };
}

function estimateFare(op, stopCount) {
  if (op === "METRO") return [5, 25];
  if (op === "AC_VOLVO") {
    const max = Math.min(80, Math.max(30, Math.round((stopCount * 3.5) / 5) * 5));
    return [25, max];
  }
  if (op === "MINIBUS") {
    const max = Math.min(25, Math.max(12, Math.round((stopCount * 1.4) / 5) * 5));
    return [10, max];
  }
  const max = Math.min(35, Math.max(15, Math.round((stopCount * 1.6) / 5) * 5));
  return [10, max];
}

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function main() {
  const rawCommunity = JSON.parse(fs.readFileSync(SRC_NETWORK, "utf8"));
  const officialWbtc = parseOfficialWbtcRoutes();
  const officialCodes = new Set(officialWbtc.map((r) => normCode(r.code)));

  console.log(`Parsed ${officialWbtc.length} directional entries from ${officialCodes.size} OFFICIAL WBTC routes (wbtconline.in).`);

  // Collect official WBTC + official Kolkata Metro lines (both directions) + clean local community routes
  const officialMetroEntries = OFFICIAL_METRO_LINES.flatMap((line) => [
    {
      code: line.code,
      kind: "metro",
      source: "metro",
      stops: line.stops,
      towards: line.stops[line.stops.length - 1],
    },
    {
      code: line.code,
      kind: "metro",
      source: "metro",
      stops: [...line.stops].reverse(),
      towards: line.stops[0],
    },
  ]);

  const combinedRaw = [...officialWbtc, ...officialMetroEntries];
  let droppedInvalid = 0;
  let droppedRegional = 0;
  let droppedDupOfficial = 0;

  for (const r of rawCommunity.routes) {
    // Skip noisy upstream Metro entries (replaced with OFFICIAL_METRO_LINES above)
    if (r.kind === "metro") {
      continue;
    }

    if (!isValidCommunityCode(r.code)) {
      droppedInvalid++;
      continue;
    }

    // Keep local Kolkata/Howrah routes only (exclude NBSTC/SBSTC long-distance regional dumps)
    if (r.scope === "regional") {
      droppedRegional++;
      continue;
    }

    // Prefer official WBTC route record over community duplicate
    if (officialCodes.has(normCode(r.code))) {
      droppedDupOfficial++;
      continue;
    }

    combinedRaw.push({
      code: r.code,
      kind: r.kind,
      source: "community_directory",
      stops: r.stops,
      towards: r.towards || r.stops[r.stops.length - 1],
    });
  }

  console.log(
    `Filtered community dataset: dropped ${droppedInvalid} invalid codes (incl. bogus "C"), ${droppedRegional} regional intercity routes, ${droppedDupOfficial} duplicates superseded by official WBTC.`
  );

  // Count stop usage across final verified+cleaned routes & merge coordinates
  const coordLookup = new Map();
  for (const s of rawCommunity.stops) {
    if (typeof s.lat === "number" && typeof s.lng === "number") {
      coordLookup.set(s.name.toLowerCase(), { lat: s.lat, lng: s.lng });
    }
  }
  // Load verified geocoded stop coordinates (covers AC-23A + 100+ major Kolkata hubs)
  if (fs.existsSync(SRC_GEOCODED)) {
    const geocoded = JSON.parse(fs.readFileSync(SRC_GEOCODED, "utf8"));
    for (const [name, coord] of Object.entries(geocoded)) {
      if (coord && typeof coord.lat === "number" && typeof coord.lng === "number") {
        coordLookup.set(name.toLowerCase(), { lat: coord.lat, lng: coord.lng });
      }
    }
    console.log(`Loaded ${Object.keys(geocoded).length} verified coordinates from src/data/geocoded-stops.json.`);
  }

  // Authoritative coordinates for key hubs & official Metro stations (fixes shifted upstream bus-stop coords)
  for (const m of METRO_STATIONS) {
    coordLookup.set(m.station.toLowerCase(), { lat: m.lat, lng: m.lng });
  }
  coordLookup.set("dum dum", { lat: 22.6213, lng: 88.3929 });
  coordLookup.set("dum dum cantonment", { lat: 22.6348, lng: 88.4152 });
  coordLookup.set("dum dum park", { lat: 22.609, lng: 88.414 });
  coordLookup.set("howrah maidan", { lat: 22.5844, lng: 88.3292 });
  coordLookup.set("karunamoyee", { lat: 22.5863, lng: 88.4215 });
  coordLookup.set("eden gardens", { lat: 22.5646, lng: 88.3433 });
  coordLookup.set("babughat", { lat: 22.5636, lng: 88.3401 });
  coordLookup.set("nabanna", { lat: 22.5594, lng: 88.3204 });
  coordLookup.set("santragachi", { lat: 22.582, lng: 88.2836 });
  coordLookup.set("barrackpore", { lat: 22.7647, lng: 88.3775 });
  coordLookup.set("narkelbagan", { lat: 22.5809, lng: 88.4744 });
  coordLookup.set("airport terminal", { lat: 22.6547, lng: 88.4467 });
  coordLookup.set("salt lake stadium", { lat: 22.5698, lng: 88.4046 });
  coordLookup.set("vip bazar", { lat: 22.5186, lng: 88.4004 });
  coordLookup.set("eco park", { lat: 22.6079, lng: 88.4667 });
  coordLookup.set("eco space", { lat: 22.5808, lng: 88.4908 });
  coordLookup.set("new alipore", { lat: 22.5112, lng: 88.3324 });
  coordLookup.set("phoolbagan", { lat: 22.5726, lng: 88.3919 });
  coordLookup.set("bagbazar", { lat: 22.6046, lng: 88.3662 });

  // Strict global stop-key canonicalization & uniqueness pass
  const alnumKey = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const canonicalByKey = new Map();
  const displayScore = (name) => {
    let score = 0;
    if (BENGALI_NAMES[name]) score += 50;
    if (coordLookup.has(name.toLowerCase())) score += 40;
    if (/[a-z]/.test(name) && /[A-Z]/.test(name)) score += 20; // TitleCase preferred over ALL CAPS
    if (/\s/.test(name)) score += 10; // Spaced ("Dum Dum") preferred over merged ("Dumdum")
    if (!/\./.test(name)) score += 5; // Clean ("PTS") preferred over dotted ("P.T.S")
    if (!/-\s/.test(name)) score += 5; // Clean ("Rajchandrapur") preferred over PDF line-break ("Rajchandra- pur")
    return score;
  };

  // Pass 1: Normalize stop strings & count raw frequency per variant
  const variantFreq = new Map();
  for (const r of combinedRaw) {
    r.stops = r.stops.map((s) => canonicalStopName(s));
    for (const s of r.stops) {
      variantFreq.set(s, (variantFreq.get(s) || 0) + 1);
    }
  }
  for (const [name] of variantFreq.entries()) {
    const k = alnumKey(name);
    if (!k) continue;
    const prev = canonicalByKey.get(k);
    if (!prev) {
      canonicalByKey.set(k, name);
    } else {
      const prevScore = displayScore(prev) + Math.min(15, (variantFreq.get(prev) || 0) / 10);
      const currScore = displayScore(name) + Math.min(15, (variantFreq.get(name) || 0) / 10);
      if (currScore > prevScore) {
        canonicalByKey.set(k, name);
      }
    }
  }

  // Pass 2: Rewrite every route's stops to canonical unique name & remove adjacent duplicates
  for (const r of combinedRaw) {
    const dedupStops = [];
    for (const s of r.stops) {
      const k = alnumKey(s);
      const canon = canonicalByKey.get(k) || s;
      if (
        dedupStops.length === 0 ||
        alnumKey(dedupStops[dedupStops.length - 1]) !== alnumKey(canon)
      ) {
        dedupStops.push(canon);
      }
    }
    r.stops = dedupStops;
    r.towards = canonicalByKey.get(alnumKey(r.towards || "")) || r.stops[r.stops.length - 1];
  }

  // Pass 3: Deduplicate routes sharing same normalized (code, kind/op, from, to)
  const sourcePriority = { official_wbtc: 3, metro: 3, community_directory: 1 };
  const routeDedupMap = new Map();
  let droppedDupRoutes = 0;
  for (const r of combinedRaw) {
    if (r.stops.length < 2) continue;
    const op = detectOperator(r.code, r.kind);
    const rKey = `${normCode(r.code)}|${op}|${alnumKey(r.stops[0])}|${alnumKey(r.stops[r.stops.length - 1])}`;
    const existing = routeDedupMap.get(rKey);
    if (!existing) {
      routeDedupMap.set(rKey, r);
    } else {
      droppedDupRoutes++;
      const existingPri = sourcePriority[existing.source] || 0;
      const currPri = sourcePriority[r.source] || 0;
      if (
        currPri > existingPri ||
        (currPri === existingPri && r.stops.length > existing.stops.length)
      ) {
        routeDedupMap.set(rKey, r);
      }
    }
  }
  const uniqueRoutesRaw = Array.from(routeDedupMap.values());
  console.log(`Deduplication pass removed ${droppedDupRoutes} duplicate route entries.`);

  const stopCounts = new Map();
  const stopDisplayName = new Map();
  for (const r of uniqueRoutesRaw) {
    for (const sName of r.stops) {
      const k = alnumKey(sName);
      stopCounts.set(k, (stopCounts.get(k) || 0) + 1);
      if (!stopDisplayName.has(k)) stopDisplayName.set(k, sName);
    }
  }

  // Reverse aliases
  const reverseAliases = {};
  for (const [alias, target] of Object.entries(rawCommunity.aliases || {})) {
    const tk = alnumKey(canonicalStopName(target));
    if (!reverseAliases[tk]) reverseAliases[tk] = [];
    if (!reverseAliases[tk].includes(alias)) reverseAliases[tk].push(alias);
  }
  reverseAliases[alnumKey("Eden Gardens")] = ["Eden", "Eden Garden", "Akashvani Bhawan", "High Court"];
  reverseAliases[alnumKey("Babughat")] = ["Babu Ghat", "Outram Ghat", "Strand Road"];

  const stops = Array.from(stopCounts.entries())
    .map(([k, count]) => {
      const name = stopDisplayName.get(k);
      const coord = coordLookup.get(name.toLowerCase()) || null;
      return {
        name,
        bn: BENGALI_NAMES[name] || "",
        aliases: reverseAliases[k] || [],
        routes: count,
        lat: coord ? coord.lat : null,
        lng: coord ? coord.lng : null,
        nearestMetro: coord ? findNearestMetro(coord.lat, coord.lng) : null,
      };
    })
    .sort((a, b) => b.routes - a.routes);

  const usedSlugs = new Set();
  const routes = uniqueRoutesRaw.map((r, idx) => {
    const baseSlug = slugify(r.code) || `route-${idx + 1}`;
    const destSlug = slugify(r.towards || r.stops[r.stops.length - 1] || "");
    let slug = baseSlug;
    if (usedSlugs.has(slug)) {
      slug = destSlug ? `${baseSlug}-to-${destSlug}` : `${baseSlug}-${idx + 1}`;
    }
    let counter = 2;
    const origSlug = slug;
    while (usedSlugs.has(slug)) {
      slug = `${origSlug}-${counter++}`;
    }
    usedSlugs.add(slug);

    const op = detectOperator(r.code, r.kind);
    const colors = colorFor(op, r.code);
    const [fareMin, fareMax] = estimateFare(op, r.stops.length);
    const estKm = Number(Math.max(1.5, (r.stops.length - 1) * 0.85).toFixed(1));
    const fromName = r.stops[0] || "";
    const toName = r.stops[r.stops.length - 1] || "";
    const fromBn = BENGALI_NAMES[fromName] || "";
    const toBn = BENGALI_NAMES[toName] || "";

    return {
      slug,
      code: r.code,
      kind: r.kind,
      source: r.source,
      op,
      bodyColor: colors.body,
      stripeColor: colors.stripe,
      visualCue: visualCueFor(op, r.code, r.source),
      boardTextBn:
        fromBn && toBn ? `${fromBn} — ${toBn}` : toBn || fromBn || "",
      from: fromName,
      to: toName,
      towards: r.towards || toName,
      stops: r.stops,
      stopCount: r.stops.length,
      estKm,
      fareMin,
      fareMax,
      supportsLiveApp: r.source === "official_wbtc",
    };
  });

  const payload = {
    meta: {
      totalRoutes: routes.length,
      officialWbtcRoutes: routes.filter((r) => r.source === "official_wbtc").length,
      communityRoutes: routes.filter((r) => r.source === "community_directory").length,
      metroLines: routes.filter((r) => r.source === "metro").length,
      totalStops: stops.length,
      mappedStops: stops.filter((s) => s.lat !== null && s.lng !== null).length,
      generatedAt: new Date().toISOString(),
      source: "Official WBTC (wbtconline.in) + cleaned local Kolkata community directory",
    },
    metroStations: METRO_STATIONS,
    aliases: rawCommunity.aliases || {},
    stops,
    routes,
  };

  // Uniqueness assertions — fail build immediately if any duplicate stop or route slips through
  const seenStopKeys = new Set();
  let stopDups = 0;
  for (const s of stops) {
    const k = alnumKey(s.name);
    if (seenStopKeys.has(k)) {
      console.error("DUPLICATE STOP DETECTED:", s.name);
      stopDups++;
    }
    seenStopKeys.add(k);
  }
  const seenRouteKeys = new Set();
  let routeDups = 0;
  for (const r of routes) {
    const rk = `${normCode(r.code)}|${r.op}|${alnumKey(r.from)}|${alnumKey(r.to)}`;
    if (seenRouteKeys.has(rk)) {
      console.error("DUPLICATE ROUTE DETECTED:", r.code, r.from, "->", r.to);
      routeDups++;
    }
    seenRouteKeys.add(rk);
  }
  if (stopDups > 0 || routeDups > 0) {
    throw new Error(`Uniqueness check failed: ${stopDups} dup stops, ${routeDups} dup routes`);
  }
  console.log("UNIQUENESS CHECK PASSED: 0 duplicate stops, 0 duplicate routes.");

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  fs.writeFileSync(OUT_FILE, JSON.stringify(payload));
  const stats = fs.statSync(OUT_FILE);
  console.log(
    `Generated ${OUT_FILE}: ${payload.meta.totalRoutes} total routes (${payload.meta.officialWbtcRoutes} official WBTC, ${payload.meta.communityRoutes} local community, ${payload.meta.metroLines} metro), ${payload.meta.totalStops} stops (${payload.meta.mappedStops} mapped), ${(stats.size / 1024).toFixed(1)} KB`
  );
}

main();
