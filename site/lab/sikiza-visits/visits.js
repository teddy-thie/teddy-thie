/* Sikiza Visits · Day 15 Lab concept on tedthie.cc
   A community health worker narrates a home visit and the form fills itself. Everything here is invented
   and scripted, so every step can be checked. Nothing is listened to.

   Rehema talks through the whole visit without being stopped. Each narration line may:
     set     fill fields: { fieldId: [value, words heard, confidence 0–1, extra] }
             extra: { was: old value, reported: true (the patient said it), assigned: "why it went to mother or baby" }
     hold    a reading that can't be placed yet (whose? which unit?). It waits, unfilled, for the questions at the end.
   At the end the app asks, one at a time, about every hold, every reading that doesn't fit, and every field not covered.
   "answers" holds Rehema's scripted spoken replies to those questions. Only a danger sign interrupts the visit.
   The clinic's own rules (rules below) decide referrals and flags. The app never interprets a reading itself. */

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
      why: "Upendo's rule: a baby's temperature of 37.5 °C or more on a home visit is seen at the clinic the same day." },
    { id: "baby-feed", template: "postnatal", urgent: true,
      test: function (f) { return f.b_feed && f.b_feed.v === "Poorly"; },
      title: "Refer the baby to the clinic today",
      why: "Upendo's rule: a baby who isn't feeding well is seen at the clinic the same day." },
    { id: "bp-high", template: "chronic", urgent: false,
      test: function (f) {
        function hi(x) { if (!x) return false; var p = String(x.v).split("/"); return +p[0] >= 140 || +p[1] >= 90; }
        return hi(f.bp1) && hi(f.bp2);
      },
      title: "Flag for the clinic: BP above his target twice",
      why: "Upendo's rule: two readings at 140/90 or above go to the clinician to review his medicines. Not urgent." }
  ];

  var PATIENTS = [
    { id: "faith", name: "Faith Moraa", sub: "Antenatal, 32 weeks", area: "Zimmerman", status: "done", doneAt: "08:40",
      demo: false, note: "Visited at 08:40. Sent to the clinic at 08:55." },
    { id: "joyce", name: "Joyce Nduta and baby", short: "Joyce", sub: "Postnatal, day 7", area: "Kahawa West, by the chief's camp",
      template: "postnatal", status: "next", initials: "JN",
      about: "Joyce, 26. Second child, a boy, born in hospital on 5 January.",
      tags: ["Postnatal", "Baby, 7 days old"],
      plan: ["Mother: BP, temperature, bleeding, breastfeeding, mood", "Baby: weight, temperature, feeding, cord, yellowing", "Family planning", "Book the day-14 visit"],
      trend: { label: "Baby's weight", unit: "kg", points: [["Birth", 3.2], ["Day 3", 3.05]], note: "A small dip by day 3 is expected." },
      meds: ["Mother: iron and folic acid, once a day"],
      last: "Day 3 visit, 8 January: mother and baby well." },
    { id: "mzee", name: "Mzee Josephat Kiprono", short: "Mzee Josephat", sub: "BP and sugar check", area: "Githurai 45, behind the market",
      template: "chronic", status: "later", flag: "BP higher each visit", initials: "JK",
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

  var V = {
    clean: {
      id: "clean", patient: "joyce", n: 1, title: "A clean visit",
      blurb: "Joyce and her baby, no signal in the house. Rehema talks, the form fills, and it sends once she's back on the road.",
      signal: "none", signalBack: 4,
      lines: [
        { say: "Postnatal visit, day seven. Tuanze na mama.", section: "mother" },
        { say: "BP one eighteen over seventy-six.", set: { m_bp: ["118/76", "one eighteen over seventy-six", 0.96, { assigned: "Mother: you said “tuanze na mama”." }] } },
        { say: "Temperature thirty-six point eight.", set: { m_temp: ["36.8", "thirty-six point eight", 0.94, { assigned: "Mother: you said “tuanze na mama”." }] } },
        { say: "Bleeding ni kawaida, hakuna clots.", set: { m_bleed: ["Normal", "bleeding ni kawaida, hakuna clots", 0.91] } },
        { say: "Ananyonyesha vizuri, hana pain kwa breasts.", set: { m_bf: ["Going well", "ananyonyesha vizuri", 0.9] } },
        { say: "Mama anasema analala kidogo, lakini yuko sawa.", set: { m_mood: ["Sleeps little, feels okay", "mama anasema analala kidogo, lakini yuko sawa", 0.88, { reported: true }] } },
        { say: "Family planning tumeongea.", set: { m_fp: ["Yes", "family planning tumeongea", 0.93] } },
        { say: "Sasa mtoto.", section: "baby" },
        { say: "Uzito three point three kilos.", set: { b_weight: ["3.3", "three point three kilos", 0.95, { assigned: "Baby: you said “sasa mtoto”." }] } },
        { say: "Temperature thirty-six point nine.", set: { b_temp: ["36.9", "thirty-six point nine", 0.94, { assigned: "Baby: you said “sasa mtoto”." }] } },
        { say: "Ananyonya vizuri. Cord iko dry, clean.", set: { b_feed: ["Well", "ananyonya vizuri", 0.92], b_cord: ["Clean and dry", "cord iko dry, clean", 0.93] } },
        { say: "Hakuna yellow kwa macho. Hakuna danger signs.", set: { b_yellow: ["No", "hakuna yellow kwa macho", 0.92], b_danger: ["None", "hakuna danger signs", 0.95] } },
        { say: "Next visit day fourteen.", set: { next: ["Tuesday 19 January (day 14)", "next visit day fourteen", 0.93] } }
      ]
    },
    whose: {
      id: "whose", patient: "joyce", n: 2, title: "Mother or baby?",
      blurb: "Rehema gives a temperature without saying whose it is, and a weight that can't be right. Neither stops her: the app asks about both at the end.",
      signal: "none", signalBack: 4,
      answers: {
        "hold:temp": { say: "Ya mama.", pick: 0 },
        b_weight: { say: "Three point one kilos.", v: "3.1" },
        m_mood: { say: "Mama anasema analala vizuri, yuko sawa.", v: "Sleeps well, feels okay", reported: true },
        m_fp: { say: "Ndio, tumeongea.", v: "Yes" }
      },
      lines: [
        { say: "Postnatal visit, day seven." },
        { say: "Temperature thirty-seven point two.",
          hold: { key: "temp", q: "37.2 °C: whose temperature?", why: "You didn't say mother or baby, so it wasn't filled in.", heard: "temperature thirty-seven point two", at: 6,
            options: [
              { label: "Mother's", set: { m_temp: ["37.2", "temperature thirty-seven point two", 0.97, { assigned: "Mother: you said so at the end." }] } },
              { label: "Baby's", set: { b_temp: ["37.2", "temperature thirty-seven point two", 0.97, { assigned: "Baby: you said so at the end." }] } }
            ] } },
        { say: "BP ya mama one twenty over seventy-eight. Bleeding kawaida, ananyonyesha vizuri.", section: "mother",
          set: { m_bp: ["120/78", "BP ya mama one twenty over seventy-eight", 0.95], m_bleed: ["Normal", "bleeding kawaida", 0.9], m_bf: ["Going well", "ananyonyesha vizuri", 0.9] } },
        { say: "Mtoto: uzito thirty-one.", section: "baby", set: { b_weight: ["31", "mtoto: uzito thirty-one", 0.9] } },
        { say: "Temperature yake thirty-six point eight. Cord clean. Hakuna yellow.",
          set: { b_temp: ["36.8", "temperature yake thirty-six point eight", 0.93, { assigned: "Baby: you'd moved on to the baby." }], b_cord: ["Clean and dry", "cord clean", 0.92], b_yellow: ["No", "hakuna yellow", 0.92] } },
        { say: "Ananyonya vizuri. Hakuna danger signs. Next visit day fourteen.",
          set: { b_feed: ["Well", "ananyonya vizuri", 0.92], b_danger: ["None", "hakuna danger signs", 0.95], next: ["Tuesday 19 January (day 14)", "next visit day fourteen", 0.93] } }
      ]
    },
    danger: {
      id: "danger", patient: "joyce", n: 3, title: "A danger sign",
      blurb: "The baby has a temperature and isn't feeding. The clinic's rule asks for a referral today, and it goes first, even on one bar of signal.",
      signal: "weak",
      answers: {
        m_mood: { say: "Ana wasiwasi kuhusu mtoto, lakini analala.", v: "Worried about the baby, sleeping okay", reported: true },
        m_fp: { say: "Hatujaongea leo.", v: "No" }
      },
      lines: [
        { say: "Postnatal visit, day seven. Tuanze na mama. BP one twenty-two over eighty, temperature thirty-seven.", section: "mother",
          set: { m_bp: ["122/80", "one twenty-two over eighty", 0.95], m_temp: ["37.0", "temperature thirty-seven", 0.92, { assigned: "Mother: you said “tuanze na mama”." }] } },
        { say: "Bleeding kawaida. Mama anasema mtoto hanyonyi vizuri tangu jana.",
          set: { m_bleed: ["Normal", "bleeding kawaida", 0.9], m_bf: ["Some trouble", "mtoto hanyonyi vizuri tangu jana", 0.87, { reported: true }], b_feed: ["Poorly", "mtoto hanyonyi vizuri tangu jana", 0.87, { reported: true }] } },
        { say: "Sasa mtoto. Temperature thirty-eight point four.", section: "baby",
          set: { b_temp: ["38.4", "temperature thirty-eight point four", 0.95, { assigned: "Baby: you said “sasa mtoto”." }] } },
        { say: "Uzito three point one. Cord clean, hakuna yellow.",
          set: { b_weight: ["3.1", "uzito three point one", 0.94], b_cord: ["Clean and dry", "cord clean", 0.92], b_yellow: ["No", "hakuna yellow", 0.91] } },
        { say: "Mtoto ni lethargic kidogo. Nitawapeleka clinic leo.",
          set: { b_danger: ["Fever, poor feeding, sleepy", "mtoto ni lethargic kidogo", 0.88], next: ["Clinic today, then day 14", "nitawapeleka clinic leo", 0.9] } }
      ]
    },
    correct: {
      id: "correct", patient: "mzee", n: 4, title: "Units and a correction",
      blurb: "Mzee's sugar meter is set to another unit, Rehema corrects a BP out loud, and his weight doesn't match his history. The questions at the end sort out both.",
      signal: "good",
      answers: {
        "hold:sugar": { say: "Ni mg per dL.", pick: 0 },
        weight: { say: "Nimepima tena. Sixty-four point five.", v: "64.5" }
      },
      lines: [
        { say: "Chronic care visit. BP ya kwanza one forty-eight over ninety-four. Sorry, one fifty-eight over ninety-four.",
          set: { bp1: ["158/94", "sorry, one fifty-eight over ninety-four", 0.95, { was: "148/94", spoken: true }] } },
        { say: "Sugar one forty.",
          hold: { key: "sugar", q: "Sugar 140: which unit?", why: "140 can't be a reading in mmol/L, so it wasn't filled in. Meters set to mg/dL show numbers like this.", heard: "sugar one forty", at: 9,
            options: [
              { label: "mg/dL, so 7.8 mmol/L", set: { sugar: ["7.8", "sugar one forty (mg/dL)", 0.97, { was: "140 mg/dL", fixed: true }] } }
            ] } },
        { say: "Uzito seventy-one.", set: { weight: ["71", "uzito seventy-one", 0.88] } },
        { say: "Miguu haijavimba. Foot check, hakuna sores.", set: { swell: ["No", "miguu haijavimba", 0.92], feet: ["No sores", "foot check, hakuna sores", 0.91] } },
        { say: "Mzee anasema alisahau dawa siku tatu wiki hii, na ana headache asubuhi.",
          set: { missed: ["3 days this week", "alisahau dawa siku tatu wiki hii", 0.9, { reported: true }], symptoms: ["Headaches in the morning", "ana headache asubuhi", 0.89, { reported: true }] } },
        { say: "Amlodipine imebaki four tablets, Metformin ten.", set: { pills: ["Amlodipine 4, Metformin 10", "Amlodipine imebaki four tablets, Metformin ten", 0.9] } },
        { say: "BP ya pili one fifty-two over ninety-two. Next visit after two weeks.",
          set: { bp2: ["152/92", "BP ya pili one fifty-two over ninety-two", 0.95], next: ["Tuesday 26 January", "next visit after two weeks", 0.91] } }
      ]
    },
    sync: {
      id: "sync", patient: "mzee", n: 5, title: "Sync trouble",
      blurb: "Two visits waiting on a weak signal. One sends, one drops halfway, and then the clinic's record disagrees with hers.",
      signal: "weak", startAt: "sync"
    }
  };
  var ORDER = ["clean", "whose", "danger", "correct", "sync"];

  /* A visit Rehema did earlier, already on her phone, for the sync-trouble demo. */
  var QUEUED_MZEE = {
    bp1: { v: "158/94", c: 0.99, st: "checked" }, bp2: { v: "152/92", c: 0.99, st: "checked" },
    sugar: { v: "7.8", c: 0.99, st: "checked" }, weight: { v: "64.5", c: 0.99, st: "changed", was: "71" },
    swell: { v: "No", c: 0.99, st: "checked" }, feet: { v: "No sores", c: 0.99, st: "checked" },
    symptoms: { v: "Headaches in the morning", c: 0.99, st: "checked", reported: true },
    missed: { v: "3 days this week", c: 0.99, st: "checked", reported: true },
    pills: { v: "Amlodipine 4, Metformin 10", c: 0.99, st: "checked" }, next: { v: "Tuesday 26 January", c: 0.99, st: "checked" }
  };
  var CONFLICT = {
    clinic: "Refilled at the clinic on 11 January: 30 days of Amlodipine and Metformin. Ruth collected them.",
    phone: "Pills left: Amlodipine 4, Metformin 10. Refill due 14 January."
  };

  /* Reports the clinic already has from this morning. Invented. */
  var EARLIER = [
    { time: "08:55", patient: "Faith Moraa", type: "Antenatal visit", by: "Rehema Wafula", flags: [], changed: 0, total: 9 },
    { time: "09:20", patient: "Hassan Omar", type: "Chronic care visit", by: "Lydia Nasimiyu", flags: [], changed: 1, total: 10 },
    { time: "09:48", patient: "Baby Neema Chege", type: "Growth check", by: "Lydia Nasimiyu", flags: [], changed: 0, total: 7 }
  ];

  return { TODAY: TODAY, WORKER: WORKER, TEMPLATES: TEMPLATES, RULES: RULES, PATIENTS: PATIENTS, V: V, ORDER: ORDER,
    QUEUED_MZEE: QUEUED_MZEE, CONFLICT: CONFLICT, EARLIER: EARLIER };
})();
