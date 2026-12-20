/* Sikiza Visits · Day 15 Lab concept on tedthie.cc
   A community health worker narrates a home visit and the form fills itself. Everything here is invented
   and scripted, so every step can be checked. Nothing is listened to.

   Rehema and the patient talk; the app listens to both. Readings come only from Rehema, the patient's and family's own words
   fill what they can speak to (symptoms, missed doses, mood), with their words kept. Anything that can't be placed waits,
   unfilled, for questions at the end, one at a time. Only a danger sign interrupts the visit.
*/

window.VISITS = (function () {
  var TODAY = { label: "Tuesday 12 January", clock: "10:05" };
  var WORKER = { name: "Rehema Wafula", first: "Rehema", role: "Community health promoter", unit: "Kahawa West unit" };

  var TEMPLATES = {
    postnatal: {
      name: "Postnatal home visit",
      sections: [
        { id: "mother", title: "Mother", fields: [
          { id: "m_bp", q: "Mother's blood pressure?", label: "Blood pressure", unit: "mmHg", kind: "bp" },
          { id: "m_temp", q: "Mother's temperature?", label: "Temperature", unit: "°C", kind: "num", min: 35, max: 41 },
          { id: "m_bleed", q: "How is the mother's bleeding?", label: "Bleeding", kind: "choice", options: ["Normal", "Heavy", "With clots"] },
          { id: "m_bf", q: "How is breastfeeding going?", label: "Breastfeeding", kind: "choice", options: ["Going well", "Some trouble"] },
          { id: "m_mood", q: "How are the mother's mood and sleep?", label: "Mood and sleep", kind: "text" },
          { id: "m_fp", q: "Did you talk about family planning?", label: "Family planning talked about", kind: "choice", options: ["Yes", "No"] }
        ] },
        { id: "baby", title: "Baby", fields: [
          { id: "b_weight", q: "The baby's weight?", label: "Weight", unit: "kg", kind: "num", min: 1.5, max: 6 },
          { id: "b_temp", q: "The baby's temperature?", label: "Temperature", unit: "°C", kind: "num", min: 34, max: 41 },
          { id: "b_feed", q: "How is the baby feeding?", label: "Feeding", kind: "choice", options: ["Well", "Poorly"] },
          { id: "b_cord", q: "How does the cord look?", label: "Cord", kind: "choice", options: ["Clean and dry", "Red or smelly"] },
          { id: "b_yellow", q: "Any yellow in the eyes or skin?", label: "Yellow eyes or skin", kind: "choice", options: ["No", "Yes"] },
          { id: "b_danger", q: "Any danger signs?", label: "Danger signs", kind: "text" }
        ] },
        { id: "plan", title: "Next", fields: [
          { id: "next", q: "When is the next visit?", label: "Next visit", kind: "text" }
        ] }
      ]
    },
    chronic: {
      name: "Chronic care visit",
      sections: [
        { id: "vitals", title: "Readings", fields: [
          { id: "bp1", q: "His first BP reading?", label: "BP, first reading", unit: "mmHg", kind: "bp" },
          { id: "bp2", q: "His second BP reading?", label: "BP, 5 minutes later", unit: "mmHg", kind: "bp" },
          { id: "sugar", q: "His blood sugar?", label: "Blood sugar", unit: "mmol/L", kind: "num", min: 2, max: 30 },
          { id: "weight", q: "His weight?", label: "Weight", unit: "kg", kind: "num", min: 30, max: 150, last: 64, lastWhen: "15 December" }
        ] },
        { id: "body", title: "Body", fields: [
          { id: "swell", q: "Are his feet swollen?", label: "Swollen feet", kind: "choice", options: ["No", "Yes"] },
          { id: "feet", q: "What did the foot check show?", label: "Foot check", kind: "text" },
          { id: "symptoms", q: "Any symptoms?", label: "Symptoms", kind: "text" }
        ] },
        { id: "meds", title: "Medicines", fields: [
          { id: "missed", q: "Any missed doses?", label: "Missed doses", kind: "text" },
          { id: "pills", q: "How many pills are left?", label: "Pills left", kind: "text" }
        ] },
        { id: "plan", title: "Next", fields: [
          { id: "next", q: "When is the next visit?", label: "Next visit", kind: "text" }
        ] }
      ]
    }
  };

  /* The clinic's rules. Set by the clinic, shown as the clinic's, never as the app's judgement. */
  var RULES = [
    { id: "baby-fever", template: "postnatal", urgent: true,
      test: function (f) { return f.b_temp && parseFloat(f.b_temp.v) >= 37.5; },
      title: "Refer the baby to the clinic today",
      why: "Upendo's rule for postnatal visits: a baby's temperature of 37.5 °C or more on a home visit is seen at the clinic the same day." },
    { id: "baby-feed", template: "postnatal", urgent: true,
      test: function (f) { return f.b_feed && f.b_feed.v === "Poorly"; },
      title: "Refer the baby to the clinic today",
      why: "Upendo's rule for postnatal visits: a baby who isn't feeding well is seen at the clinic the same day." },
    { id: "bp-high", template: "chronic", urgent: false,
      test: function (f) {
        function hi(x) { if (!x) return false; var p = String(x.v).split("/"); return +p[0] >= 140 || +p[1] >= 90; }
        return hi(f.bp1) && hi(f.bp2);
      },
      title: "Flag for the clinic: BP above his target twice",
      why: "Upendo's rule for chronic care visits: two readings at 140/90 or above go to the clinician to review his medicines. Not urgent." }
  ];

  var PATIENTS = [
    { id: "faith", name: "Faith Moraa", sub: "Antenatal, 32 weeks", area: "Zimmerman", status: "done", doneAt: "08:40",
      demo: false, note: "Visited at 08:40. Sent to the clinic at 08:55." },
    { id: "joyce", name: "Joyce Nduta and baby", short: "Joyce", sub: "Postnatal, day 7", area: "Kahawa West, by the chief's camp",
      template: "postnatal", status: "next", initials: "JN", speakers: { p: "Joyce" },
      about: "Joyce, 26. Second child, a boy, born in hospital on 5 January.",
      tags: ["Postnatal", "Baby, 7 days old"],
      plan: ["Mother: BP, temperature, bleeding, breastfeeding, mood", "Baby: weight, temperature, feeding, cord, yellowing", "Family planning", "Book the day-14 visit"],
      trend: { label: "Baby's weight", unit: "kg", points: [["Birth", 3.2], ["Day 3", 3.05]], note: "A small dip by day 3 is expected." },
      meds: ["Mother: iron and folic acid, once a day"],
      last: "Day 3 visit, 8 January: mother and baby well." },
    { id: "mzee", name: "Mzee Josephat Kiprono", short: "Mzee Josephat", sub: "BP and sugar check", area: "Githurai 45, behind the market",
      template: "chronic", status: "later", flag: "BP higher each visit", initials: "JK", speakers: { p: "Mzee", f: "Ruth, his daughter" },
      about: "Josephat, 68. Lives with his daughter Ruth. High blood pressure and type 2 diabetes since 2019.",
      tags: ["Hypertension", "Type 2 diabetes"],
      plan: ["BP twice, 5 minutes apart", "Blood sugar and weight", "Feet", "Medicines: missed doses and pills left", "Refill due 14 January"],
      trend: { label: "BP, top number", unit: "mmHg", points: [["Oct", 138], ["Nov", 144], ["Dec", 150]], note: "Higher each visit." },
      meds: ["Amlodipine 10 mg, once a day", "Metformin 500 mg, twice a day"],
      last: "15 December: BP 150/94, sugar 8.1 mmol/L, weight 64 kg." },
    { id: "zuri", name: "Baby Zuri Yusuf", sub: "Growth check, 9 months", area: "Kahawa West", status: "later", demo: false,
      note: "Not part of this demo." },
    { id: "paul", name: "Paul Otieno", sub: "BP check", area: "Githurai 44", status: "later", demo: false,
      note: "Not part of this demo." }
  ];

  /* Each visit is a conversation. r: Rehema, p: the patient, f: family (Ruth, Mzee's daughter).
     listen   what Rehema just said she's about to check; the next reading she gives fills it
     set      fields: [value, words heard, confidence, extra]; extra.from "p" or "f" keeps the speaker's own words
     note     something worth keeping that isn't a reading (a number the patient gives is never used as one) */
  var V = {
    clean: {
      id: "clean", patient: "joyce", n: 1, title: "A clean visit",
      blurb: "Rehema and Joyce talk through the visit. Rehema says what she's checking and reads out the result; Joyce answers in her own words. No signal: it sends once Rehema is back on the road.",
      signal: "none", signalBack: 4,
      lines: [
        { r: "Habari Joyce. Leo ni day seven. Tutaanza na wewe, kisha mtoto.", section: "mother" },
        { p: "Sawa, karibu." },
        { r: "Nitakupima BP sasa.", listen: "m_bp" },
        { r: "One eighteen over seventy-six. Iko sawa.", set: { m_bp: ["118/76", "one eighteen over seventy-six", 0.96] } },
        { r: "Sasa temperature.", listen: "m_temp" },
        { r: "Thirty-six point eight.", set: { m_temp: ["36.8", "thirty-six point eight", 0.95] } },
        { r: "Bleeding iko aje?" },
        { p: "Imepungua. Hakuna clots.", set: { m_bleed: ["Normal", "imepungua, hakuna clots", 0.9, { from: "p" }] } },
        { r: "Na kunyonyesha?" },
        { p: "Ananyonya vizuri, sina maumivu.", set: { m_bf: ["Going well", "ananyonya vizuri, sina maumivu", 0.91, { from: "p" }] } },
        { r: "Unalala aje? Unajiskia aje?" },
        { p: "Silali sana, lakini niko sawa.", set: { m_mood: ["Sleeps little, feels okay", "silali sana, lakini niko sawa", 0.88, { from: "p" }] } },
        { r: "Tumeongea kuhusu family planning. Utakuja clinic tuongee zaidi.", set: { m_fp: ["Yes", "tumeongea kuhusu family planning", 0.93] } },
        { r: "Sasa mtoto. Nitampima uzito.", section: "baby", listen: "b_weight" },
        { r: "Three point three kilos.", set: { b_weight: ["3.3", "three point three kilos", 0.95] } },
        { r: "Temperature yake.", listen: "b_temp" },
        { r: "Thirty-six point nine.", set: { b_temp: ["36.9", "thirty-six point nine", 0.94] } },
        { r: "Ananyonya mara ngapi?" },
        { p: "Kila masaa mbili. Vizuri tu.", set: { b_feed: ["Well", "kila masaa mbili, vizuri tu", 0.9, { from: "p" }] } },
        { r: "Cord iko dry na clean. Macho hayana yellow. Hakuna danger signs.",
          set: { b_cord: ["Clean and dry", "cord iko dry na clean", 0.93], b_yellow: ["No", "macho hayana yellow", 0.92], b_danger: ["None", "hakuna danger signs", 0.95] } },
        { r: "Nitarudi Tuesday ijayo, day fourteen.", set: { next: ["Tuesday 19 January (day 14)", "nitarudi Tuesday ijayo, day fourteen", 0.93] } },
        { p: "Asante, Rehema." }
      ]
    },
    whose: {
      id: "whose", patient: "joyce", n: 2, title: "Mother or baby?",
      blurb: "Rehema reads out a temperature without saying whose it is, and a baby's weight that can't be right. Neither stops the visit: the app asks about both at the end.",
      signal: "none", signalBack: 4,
      answers: {
        "hold:temp": { say: "Ya mama.", pick: 0 },
        b_weight: { say: "Three point one kilos.", v: "3.1" },
        m_mood: { say: "Mama anasema analala vizuri, yuko sawa.", v: "Sleeps well, feels okay", reported: true },
        m_fp: { say: "Ndio, tumeongea.", v: "Yes" }
      },
      lines: [
        { r: "Habari Joyce. Day seven leo." },
        { p: "Habari Rehema." },
        { r: "Thirty-seven point two.",
          hold: { key: "temp", q: "37.2 °C: whose temperature?", why: "Rehema didn't say whose it was, and she hadn't started on mother or baby yet. So it wasn't filled in.", heard: "thirty-seven point two",
            options: [
              { label: "Mother's", set: { m_temp: ["37.2", "thirty-seven point two", 0.97] } },
              { label: "Baby's", set: { b_temp: ["37.2", "thirty-seven point two", 0.97] } }
            ] } },
        { r: "Joyce, nitakupima BP.", section: "mother", listen: "m_bp" },
        { r: "One twenty over seventy-eight.", set: { m_bp: ["120/78", "one twenty over seventy-eight", 0.95] } },
        { r: "Bleeding na kunyonyesha ziko sawa?" },
        { p: "Ndio, ziko sawa.", set: { m_bleed: ["Normal", "ndio, ziko sawa", 0.86, { from: "p" }], m_bf: ["Going well", "ndio, ziko sawa", 0.86, { from: "p" }] } },
        { r: "Sasa nitampima mtoto uzito.", section: "baby", listen: "b_weight" },
        { r: "Thirty-one.", set: { b_weight: ["31", "thirty-one", 0.9] } },
        { r: "Temperature yake thirty-six point eight. Cord clean, hakuna yellow.",
          set: { b_temp: ["36.8", "temperature yake thirty-six point eight", 0.93], b_cord: ["Clean and dry", "cord clean", 0.92], b_yellow: ["No", "hakuna yellow", 0.92] } },
        { p: "Ananyonya vizuri sana.", set: { b_feed: ["Well", "ananyonya vizuri sana", 0.92, { from: "p" }] } },
        { r: "Hakuna danger signs. Nitarudi day fourteen.",
          set: { b_danger: ["None", "hakuna danger signs", 0.95], next: ["Tuesday 19 January (day 14)", "nitarudi day fourteen", 0.93] } }
      ]
    },
    danger: {
      id: "danger", patient: "joyce", n: 3, title: "A danger sign",
      blurb: "Joyce says the baby stopped feeding well yesterday, and the baby has a temperature. The clinic's rule asks for a referral today. It shows at once and goes first, even on one bar of signal.",
      signal: "weak",
      answers: {
        m_mood: { say: "Ana wasiwasi kuhusu mtoto, lakini analala.", v: "Worried about the baby, sleeping okay", reported: true },
        m_fp: { say: "Hatujaongea leo.", v: "No" }
      },
      lines: [
        { r: "Habari Joyce. Tuanze na wewe. Nitakupima BP.", section: "mother", listen: "m_bp" },
        { r: "One twenty-two over eighty.", set: { m_bp: ["122/80", "one twenty-two over eighty", 0.95] } },
        { r: "Temperature.", listen: "m_temp" },
        { r: "Thirty-seven.", set: { m_temp: ["37.0", "thirty-seven", 0.92] } },
        { p: "Rehema, mtoto hanyonyi vizuri tangu jana. Analala tu.",
          set: { b_feed: ["Poorly", "mtoto hanyonyi vizuri tangu jana", 0.88, { from: "p" }], m_bf: ["Some trouble", "mtoto hanyonyi vizuri tangu jana", 0.86, { from: "p" }] } },
        { r: "Sawa, ngoja nimwangalie sasa hivi. Temperature yake.", section: "baby", listen: "b_temp" },
        { r: "Thirty-eight point four.", set: { b_temp: ["38.4", "thirty-eight point four", 0.95] } },
        { r: "Na bleeding yako iko aje?" },
        { p: "Kawaida tu.", set: { m_bleed: ["Normal", "kawaida tu", 0.88, { from: "p" }] } },
        { r: "Uzito wake three point one. Cord clean, hakuna yellow.",
          set: { b_weight: ["3.1", "uzito wake three point one", 0.94], b_cord: ["Clean and dry", "cord clean", 0.92], b_yellow: ["No", "hakuna yellow", 0.91] } },
        { r: "Mtoto ni lethargic kidogo. Joyce, tutaenda clinic leo, pamoja.",
          set: { b_danger: ["Fever, poor feeding, sleepy", "mtoto ni lethargic kidogo", 0.88], next: ["Clinic today, then day 14", "tutaenda clinic leo", 0.9] } },
        { p: "Sawa. Nitajiandaa sasa." }
      ]
    },
    correct: {
      id: "correct", patient: "mzee", n: 4, title: "Units and a correction",
      blurb: "Mzee and his daughter Ruth join in. He gives a BP number from the chemist, which isn't used as a reading. Ruth corrects him on missed doses. The sugar unit and his weight are sorted out at the end.",
      signal: "good",
      answers: {
        "hold:sugar": { say: "Ni mg per dL.", pick: 0 },
        weight: { say: "Nimepima tena. Sixty-four point five.", v: "64.5" }
      },
      lines: [
        { r: "Habari Mzee. Nitakupima BP mara mbili leo. Ya kwanza sasa.", listen: "bp1" },
        { r: "One forty-eight over ninety-four. Sorry, one fifty-eight over ninety-four.", set: { bp1: ["158/94", "sorry, one fifty-eight over ninety-four", 0.95, { was: "148/94", spoken: true }] } },
        { p: "Kwa chemist walisema BP yangu ni one forty wiki iliyopita.",
          note: "A chemist measured his BP at 140 last week, he says. Not used as a reading." },
        { r: "Sawa, asante. Sasa sugar.", listen: "sugar" },
        { r: "One forty.",
          hold: { key: "sugar", q: "Sugar 140: which unit?", why: "140 can't be a reading in mmol/L, so it wasn't filled in. Meters set to mg/dL show numbers like this.", heard: "one forty",
            options: [
              { label: "mg/dL, so 7.8 mmol/L", set: { sugar: ["7.8", "one forty (mg/dL)", 0.97, { was: "140 mg/dL", fixed: true }] } }
            ] } },
        { r: "Simama kwa mizani tafadhali.", listen: "weight" },
        { r: "Seventy-one.", set: { weight: ["71", "seventy-one", 0.88] } },
        { r: "Miguu haijavimba, na hakuna sores.", set: { swell: ["No", "miguu haijavimba", 0.92], feet: ["No sores", "hakuna sores", 0.91] } },
        { r: "Mzee, umekuwa ukimeza dawa kila siku?" },
        { p: "Eeh… nimesahau siku moja ama mbili.", set: { missed: ["1 or 2 days", "nimesahau siku moja ama mbili", 0.82, { from: "p" }] } },
        { f: "Ni siku tatu wiki hii. Mimi ndiye humkumbusha.", set: { missed: ["3 days this week", "ni siku tatu wiki hii", 0.9, { from: "f" }] } },
        { r: "Na unajiskia aje siku hizi?" },
        { p: "Kichwa kinauma asubuhi.", set: { symptoms: ["Headaches in the morning", "kichwa kinauma asubuhi", 0.9, { from: "p" }] } },
        { r: "Wacha nihesabu dawa. Amlodipine four, Metformin ten.", set: { pills: ["Amlodipine 4, Metformin 10", "Amlodipine four, Metformin ten", 0.9] } },
        { r: "BP ya pili sasa.", listen: "bp2" },
        { r: "One fifty-two over ninety-two.", set: { bp2: ["152/92", "one fifty-two over ninety-two", 0.95] } },
        { r: "Nitarudi baada ya wiki mbili, Tuesday ishirini na sita.", set: { next: ["Tuesday 26 January", "baada ya wiki mbili", 0.91] } },
        { f: "Asante sana, Rehema." }
      ]
    },
    sync: {
      id: "sync", patient: "mzee", n: 5, title: "Sync trouble",
      blurb: "Two visits waiting on a weak signal. One sends, one drops halfway, and then the clinic's record disagrees with Rehema's.",
      signal: "weak", startAt: "sync"
    }
  };
  var ORDER = ["clean", "whose", "danger", "correct", "sync"];

  /* A visit Rehema did earlier, already on her phone, for the sync-trouble demo. */
  var QUEUED_MZEE = {
    bp1: { v: "158/94", c: 0.99, st: "checked" }, bp2: { v: "152/92", c: 0.99, st: "checked" },
    sugar: { v: "7.8", c: 0.99, st: "checked" }, weight: { v: "64.5", c: 0.99, st: "changed", was: "71" },
    swell: { v: "No", c: 0.99, st: "checked" }, feet: { v: "No sores", c: 0.99, st: "checked" },
    symptoms: { v: "Headaches in the morning", c: 0.99, st: "checked", from: "p", quote: "Kichwa kinauma asubuhi." },
    missed: { v: "3 days this week", c: 0.99, st: "checked", from: "f", quote: "Ni siku tatu wiki hii. Mimi ndiye humkumbusha.", also: "Mzee said 1 or 2 days" },
    pills: { v: "Amlodipine 4, Metformin 10", c: 0.99, st: "checked" }, next: { v: "Tuesday 26 January", c: 0.99, st: "checked" }
  };
  var CONFLICT = {
    clinic: "Refilled at the clinic on 11 January: 30 days of Amlodipine and Metformin. Ruth collected them.",
    phone: "Pills left: Amlodipine 4, Metformin 10. Refill due 14 January."
  };

  /* The visit forms Upendo has set up. Sikiza Visits runs any form a facility builds; two are built for this demo. */
  var FORMS = [
    { name: "Postnatal home visit", fields: 13, rules: 2, demo: true },
    { name: "Chronic care visit", fields: 10, rules: 1, demo: true },
    { name: "Antenatal visit", fields: 11, rules: 3 },
    { name: "Growth check", fields: 7, rules: 1 },
    { name: "TB treatment follow-up", fields: 9, rules: 2 },
    { name: "Missed immunisation follow-up", fields: 6, rules: 0 }
  ];

  /* Reports the clinic already has from this morning. Invented. */
  var EARLIER = [
    { time: "08:55", patient: "Faith Moraa", type: "Antenatal visit", by: "Rehema Wafula", flags: [], changed: 0, total: 9 },
    { time: "09:20", patient: "Hassan Omar", type: "Chronic care visit", by: "Lydia Nasimiyu", flags: [], changed: 1, total: 10 },
    { time: "09:48", patient: "Baby Neema Chege", type: "Growth check", by: "Lydia Nasimiyu", flags: [], changed: 0, total: 7 }
  ];

  var FACILITY = "Upendo Health Centre";
  return { FACILITY: FACILITY, FORMS: FORMS, TODAY: TODAY, WORKER: WORKER, TEMPLATES: TEMPLATES, RULES: RULES, PATIENTS: PATIENTS, V: V, ORDER: ORDER,
    QUEUED_MZEE: QUEUED_MZEE, CONFLICT: CONFLICT, EARLIER: EARLIER };
})();
