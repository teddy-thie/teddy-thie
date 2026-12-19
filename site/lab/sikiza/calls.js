/* Sikiza · Day 14 Lab concept on tedthie.cc
   Every call here is scripted, so every step can be checked. Nothing is recognised live.

   A call is a list of turns, played in order:
     a:  Sikiza speaks          c:  the caller speaks          s:  a staff member speaks
     sys: a system event row    silence: seconds of no speech
   Turn options:
     l      language of the line: "en", "sw" or "mix"
     cut    Sikiza stops after this many characters because the caller talks over it
     set    fields Sikiza now holds: { field: [value, confidence 0–1, status] }
            status: "heard" | "checking" | "confirmed" | "corrected" | "known"
     confirm  fields the caller confirmed in the read-back
     node   the step of the call map this turn belongs to
     slot   { t: "10:00", state: "held" | "booked" | "free" | "taken" }
     line2  text for the second line, when another caller is on it
     urgent banner text      handoff { to, kind }      sms  text sent to the caller
   In a caller's line, {{words|confidence|note}} marks words Sikiza wasn't sure of. */

window.SIKIZA = (function () {
  var CLINIC = "Upendo Mama na Mtoto Clinic";
  var GREET = "Habari! You've reached Upendo Mama na Mtoto Clinic. I'm Sikiza, the clinic's automated booking assistant. Unaweza kuongea Kiswahili au English. Nikusaidie vipi?";

  var TODAY = { label: "Tuesday 12 January", clock: "10:42" };

  var CALLS = [
    {
      id: "booking", group: "Book", title: "A booking in two languages",
      blurb: "Halima switches between Swahili and English. Sikiza follows, offers times and reads it all back once.",
      caller: { name: "Halima Hassan", phone: "4821" },
      slots: { day: "Thursday 14 January", times: ["08:30", "10:00", "11:30"] },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Hi, nataka ku-book clinic ya mimba, ile ya kawaida.", l: "mix", node: "understand",
          set: { visit: ["Antenatal visit", 0.94, "heard"] } },
        { a: "Sawa, an antenatal visit. What name should I put the booking under?", l: "mix" },
        { c: "Halima Hassan.", l: "en", set: { name: ["Halima Hassan", 0.9, "heard"] } },
        { a: "Asante, Halima. Ungependa kuja siku gani?", l: "sw" },
        { c: "Thursday, {{asubuhi|0.88|Asubuhi means morning.}} kama inawezekana.", l: "mix",
          set: { date: ["Thursday 14 January", 0.93, "heard"], time: ["Morning", 0.88, "heard"] } },
        { a: "Thursday morning I have 8:30, 10:00 or 11:30. Which one suits you?", l: "en", node: "offer" },
        { c: "Ten.", l: "en", set: { time: ["10:00", 0.96, "heard"] }, slot: { t: "10:00", state: "held" } },
        { a: "Let me check I heard you right. Halima Hassan, antenatal visit, Thursday 14 January at 10 in the morning. Is that correct?", l: "en", node: "readback",
          checking: ["name", "visit", "date", "time"] },
        { c: "Ndio, sawa kabisa.", l: "sw", node: "confirm", confirm: ["name", "visit", "date", "time"], slot: { t: "10:00", state: "booked" } },
        { a: "You're booked. I'm sending an SMS to the number ending 4821. Please bring your mother and child health booklet. Kuna kingine?", l: "mix", node: "sms",
          sms: "Upendo Mama na Mtoto Clinic: Halima, your antenatal visit is booked for Thursday 14 January at 10:00. Bring your mother and child health booklet. Reply 2 to change it." },
        { c: "Hapana, asante.", l: "sw" },
        { a: "Karibu, Halima. Kwaheri!", l: "sw", end: true }
      ],
      outcome: { kind: "booked", head: "Booked", detail: "Antenatal visit · Thursday 14 January, 10:00" }
    },
    {
      id: "mishear", group: "Repair", title: "A mishear, caught in time",
      blurb: "The line drops one word, so “the day after tomorrow” becomes “tomorrow”. Sikiza is unsure, so it checks the date straight away.",
      caller: { name: "Mercy Chebet", phone: "0377" },
      slots: { day: "Thursday 14 January", times: ["08:30", "09:00"] },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Habari. Nataka kuleta mtoto kwa sindano za six weeks.", l: "mix", node: "understand",
          set: { visit: ["Immunisation, 6 weeks", 0.92, "heard"] } },
        { a: "Sawa, the six-week immunisations. What name should the booking be under?", l: "mix" },
        { c: "Mercy Chebet.", l: "en", set: { name: ["Mercy Chebet", 0.9, "heard"] } },
        { a: "Thank you, Mercy. Which day would you like?", l: "en" },
        { c: "{{Kesho …|0.58|Heard “kesho” (tomorrow). The word after it was lost on the line.}} in the morning.", spoken: "Kesho kutwa, in the morning.", l: "mix",
          set: { date: ["Wednesday 13 January", 0.58, "heard"], time: ["Morning", 0.86, "heard"] } },
        { a: "Just to check the day: tomorrow, Wednesday 13 January?", l: "en", node: "lowconf", checking: ["date"] },
        { c: "Hapana, kesho kutwa. Thursday.", l: "mix", correction: true,
          set: { date: ["Thursday 14 January", 0.97, "corrected"] } },
        { a: "Sorry about that. Thursday 14 January. For immunisations I have 8:30 or 9 in the morning.", l: "en", node: "offer" },
        { c: "Nine.", l: "en", set: { time: ["09:00", 0.96, "heard"] }, slot: { t: "09:00", state: "held" } },
        { a: "Mercy Chebet, six-week immunisations, Thursday 14 January at 9 in the morning. Is that right?", l: "en", node: "readback",
          checking: ["name", "visit", "time"] },
        { c: "Yes.", l: "en", node: "confirm", confirm: ["name", "visit", "date", "time"], slot: { t: "09:00", state: "booked" } },
        { a: "Done. I'm sending an SMS to the number ending 0377. Bring the baby's clinic booklet. Kwaheri!", l: "mix", node: "sms", end: true,
          sms: "Upendo Mama na Mtoto Clinic: Mercy, your baby's six-week immunisations are booked for Thursday 14 January at 09:00. Bring the baby's clinic booklet. Reply 2 to change it." }
      ],
      outcome: { kind: "booked", head: "Booked", detail: "Immunisation, 6 weeks · Thursday 14 January, 09:00" }
    },
    {
      id: "interrupt", group: "Repair", title: "The caller talks over Sikiza",
      blurb: "Joyce cuts in halfway through the list of times, in Swahili time. Sikiza stops at once and works out what she meant.",
      caller: { name: "Joyce Nduta", phone: "5512" },
      slots: { day: "Wednesday 13 January", times: ["09:00", "14:30"] },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Hello, I need a postnatal check for me and the baby. Tulitoka hospital last week.", l: "mix", node: "understand",
          set: { visit: ["Postnatal check, mother and baby", 0.93, "heard"] } },
        { a: "Hongera! A postnatal check for you and the baby. What name should I book it under?", l: "mix" },
        { c: "Joyce Nduta.", l: "en", set: { name: ["Joyce Nduta", 0.91, "heard"] } },
        { a: "Thanks, Joyce. The next free times are Wednesday at 9:00, Wednesday at 2:30, Thursday at 11:00, and Friday at 8:30.", cut: 88, l: "en", node: "offer" },
        { c: "{{Saa nane na nusu|0.9|Swahili time counts from 6 a.m., so saa nane na nusu is 2:30 p.m.}}, Jumatano!", spoken: "Saa nane na nusu, Jumatano!", l: "sw", node: "interrupt",
          set: { date: ["Wednesday 13 January", 0.95, "heard"], time: ["14:30", 0.9, "heard"] }, slot: { t: "14:30", state: "held" } },
        { a: "Wednesday at 2:30 in the afternoon. So that's Joyce Nduta, postnatal check for you and the baby, Wednesday 13 January at 2:30 p.m. Is that right?", l: "en", node: "readback",
          checking: ["name", "visit", "date", "time"] },
        { c: "Yes, that's it.", l: "en", node: "confirm", confirm: ["name", "visit", "date", "time"], slot: { t: "14:30", state: "booked" } },
        { a: "Booked. An SMS is on its way to the number ending 5512. Kwaheri, and congratulations again.", l: "mix", node: "sms", end: true,
          sms: "Upendo Mama na Mtoto Clinic: Joyce, your postnatal check for you and the baby is booked for Wednesday 13 January at 14:30. Reply 2 to change it." }
      ],
      outcome: { kind: "booked", head: "Booked", detail: "Postnatal check · Wednesday 13 January, 14:30" }
    },
    {
      id: "silence", group: "Repair", title: "Silence on the line",
      blurb: "The caller goes quiet. Sikiza asks once, then texts a booking link instead of holding the line open.",
      caller: { name: null, phone: "7703" },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Hi, I wanted to book an appointment for …", l: "en", node: "understand" },
        { silence: 6 },
        { a: "Are you still there? You can tell me the kind of visit, like antenatal or immunisation.", l: "en", node: "silence" },
        { silence: 6 },
        { a: "I can't hear you right now. I'll send a booking link by SMS to this number, so you can book in your own time. Kwaheri.", l: "mix", node: "silence", end: true,
          sms: "Upendo Mama na Mtoto Clinic: we couldn't hear you on the line. Book a visit here: upendo.example/book, or call back any time." }
      ],
      outcome: { kind: "link", head: "Link sent", detail: "No booking yet · the caller can book by SMS link" }
    },
    {
      id: "noisy", group: "Repair", title: "A noisy line",
      blurb: "Matatu noise drowns out most of what the caller says. After two tries, Sikiza stops guessing and offers a text or a person.",
      caller: { name: null, phone: "2290" },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "{{[unclear]|0.2|Too much background noise to read.}} appointment ya {{[unclear]|0.2|Too much background noise to read.}} … {{Friday|0.34|Might be “Friday”. Not sure enough to use.}} {{[unclear]|0.2|Too much background noise to read.}}",
          spoken: "Mm, appointment ya, mm, Friday, mm.", l: "mix", node: "understand",
          set: { date: ["Friday 15 January?", 0.34, "heard"] } },
        { a: "Sorry, the line is noisy and I missed some of that. Which day did you want, and what kind of visit?", l: "en", node: "noisy" },
        { c: "{{[unclear]|0.2|Too much background noise to read.}} … {{Fri…|0.3|Cut off.}} {{[unclear]|0.2|Too much background noise to read.}} {{mtoto|0.55|Mtoto means child.}}",
          spoken: "Mm, Fri, mm, mtoto.", l: "mix", set: { visit: ["Something for a child?", 0.4, "heard"] } },
        { a: "I'm still not catching it, and I don't want to book the wrong thing. I can text you a booking link, or put you through to the front desk. Which would you prefer?", l: "en", node: "noisy" },
        { c: "Text! Tuma text.", l: "mix" },
        { a: "Sending it now to the number ending 2290. Kwaheri.", l: "mix", node: "sms", end: true,
          sms: "Upendo Mama na Mtoto Clinic: sorry about the noisy line. Book a visit here: upendo.example/book, or call back and ask for the front desk." }
      ],
      outcome: { kind: "link", head: "Link sent", detail: "Two failed tries on a noisy line · the caller chose a text" }
    },
    {
      id: "urgent", group: "Hand over", title: "A medical worry, put through at once",
      blurb: "Faith mentions bleeding while booking. Sikiza gives no advice and puts her through to the nurse, without asking anything else first.",
      caller: { name: null, phone: "9046" },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Hi. Nataka ku-book ANC visit, lakini pia {{nimeona damu kidogo|0.93|“I've seen a little blood.” Bleeding in pregnancy goes straight to the nurse.}} since morning. Ni normal?", l: "mix", node: "medical",
          set: { visit: ["Antenatal visit", 0.9, "heard"] }, urgent: "Bleeding mentioned in pregnancy. Sikiza is putting the caller through to the nurse on duty." },
        { a: "I can't give medical advice, and because you mentioned bleeding, I'm putting you through to the nurse on duty now. If the bleeding gets heavy, or you have strong pain, go to the nearest hospital straight away. Please stay on the line.", l: "en", node: "medical" },
        { sys: "Put through to Esther, the nurse on duty, with what the caller said so far", handoff: { to: "Esther · nurse on duty", kind: "urgent" } },
        { s: "Hi, this is Esther, the nurse on duty. I can see you told the assistant about the bleeding since this morning, so you don't need to repeat it. Tell me how you're feeling right now.", who: "Esther", l: "en", end: true }
      ],
      outcome: { kind: "urgent", head: "Put through to the nurse", detail: "Urgent · bleeding mentioned in pregnancy · the call carries on with Esther" }
    },
    {
      id: "robot", group: "Book", title: "“Am I talking to a robot?”",
      blurb: "Brenda asks straight out. Sikiza says yes, offers a person, then moves her visit to next week.",
      caller: { name: "Brenda Kerubo", phone: "6634" },
      slots: { day: "Monday 18 January", times: ["09:30", "11:00", "15:00"] },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Hello. Wait, niko na robot au mtu?", l: "mix", node: "robot" },
        { a: "I'm an automated assistant, not a person. I can book, move or cancel visits, or put you through to the front desk. Ungependa nikuunganishe na mtu?", l: "mix", node: "robot" },
        { c: "No, it's okay. Nataka kubadilisha appointment yangu ya Friday.", l: "mix", node: "understand" },
        { a: "Sure. I can see one booking for this number: a family planning visit on Friday 15 January at 11:00, for Brenda Kerubo. Is that the one?", l: "en",
          set: { name: ["Brenda Kerubo", 0.99, "known"], visit: ["Family planning visit", 0.99, "known"] } },
        { c: "Yes.", l: "en" },
        { a: "Which day would suit you instead?", l: "en" },
        { c: "Next week Monday, any time.", l: "en", set: { date: ["Monday 18 January", 0.92, "heard"] } },
        { a: "On Monday 18 January I have 9:30, 11:00 or 3 in the afternoon.", l: "en", node: "offer" },
        { c: "Eleven.", l: "en", set: { time: ["11:00", 0.95, "heard"] }, slot: { t: "11:00", state: "held" } },
        { a: "Moving your family planning visit from Friday 15 January at 11:00 to Monday 18 January at 11:00. Is that right?", l: "en", node: "readback",
          checking: ["date", "time"] },
        { c: "Ndio.", l: "sw", node: "confirm", confirm: ["name", "visit", "date", "time"], slot: { t: "11:00", state: "booked" } },
        { a: "Done. Your Friday slot is free for someone else now, and an SMS is on its way to the number ending 6634. Kwaheri!", l: "mix", node: "sms", end: true,
          sms: "Upendo Mama na Mtoto Clinic: Brenda, your family planning visit has moved to Monday 18 January at 11:00. Reply 2 to change it." }
      ],
      outcome: { kind: "moved", head: "Moved", detail: "Family planning visit · now Monday 18 January, 11:00" }
    },
    {
      id: "lastslot", group: "Book", title: "Two callers, one slot left",
      blurb: "Saturday has one time left and another caller wants it too. Sikiza holds it for Amina while they finish, and line 2 is offered the next time.",
      caller: { name: "Amina Yusuf", phone: "3318" },
      slots: { day: "Saturday 16 January", times: ["10:30"], last: true },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Habari, nataka kuleta mtoto apimwe uzito, Saturday.", l: "mix", node: "understand",
          set: { visit: ["Growth monitoring (weighing)", 0.9, "heard"], date: ["Saturday 16 January", 0.95, "heard"] } },
        { a: "Saturday has one time left, 10:30. I'm holding it for you for two minutes while we finish. What name should I book it under?", l: "en", node: "hold",
          set: { time: ["10:30", 0.99, "heard"] }, slot: { t: "10:30", state: "held" }, line2: "Line 2 · also asking for Saturday" },
        { c: "Amina Yusuf.", l: "en", set: { name: ["Amina Yusuf", 0.92, "heard"] },
          line2: "Line 2 · offered Monday 18 January or the Saturday waiting list" },
        { a: "Amina Yusuf, growth monitoring for your child, Saturday 16 January at 10:30. Is that correct?", l: "en", node: "readback",
          checking: ["name", "visit", "date", "time"] },
        { c: "Yes.", l: "en", node: "confirm", confirm: ["name", "visit", "date", "time"], slot: { t: "10:30", state: "booked" } },
        { a: "Booked. An SMS is on its way to the number ending 3318. Kwaheri!", l: "mix", node: "sms", end: true,
          line2: "Line 2 · joined the Saturday waiting list",
          sms: "Upendo Mama na Mtoto Clinic: Amina, your child's growth monitoring visit is booked for Saturday 16 January at 10:30. Reply 2 to change it." }
      ],
      outcome: { kind: "booked", head: "Booked", detail: "Growth monitoring · Saturday 16 January, 10:30 · line 2 on the waiting list" }
    },
    {
      id: "person", group: "Hand over", title: "The caller wants a person",
      blurb: "Purity has lost her child's immunisation card, which Sikiza can't fix. It puts her through and passes on what she said.",
      caller: { name: null, phone: "1185" },
      turns: [
        { a: GREET, l: "mix", node: "greet" },
        { c: "Hi. {{Nimepoteza kadi ya chanjo|0.9|“I've lost the immunisation card.”}} ya mtoto, and the school is asking for it.", l: "mix", node: "understand",
          set: { visit: ["Lost immunisation card", 0.9, "heard"] } },
        { a: "Sorry to hear that. I can't replace a card, but the front desk can. Would you like me to put you through?", l: "en", node: "person" },
        { c: "Yes please, nataka kuongea na mtu.", l: "mix" },
        { a: "Putting you through to Grace at the front desk now. I'll tell her you've lost your child's immunisation card, so you won't need to repeat it.", l: "en", node: "person" },
        { sys: "Put through to Grace at the front desk, with what the caller said so far", handoff: { to: "Grace · front desk", kind: "person" } },
        { s: "Hi, this is Grace. I can see you've lost your child's immunisation card. Let's sort that out.", who: "Grace", l: "en", end: true }
      ],
      outcome: { kind: "handoff", head: "Put through to the front desk", detail: "Lost immunisation card · the call carries on with Grace" }
    }
  ];

  /* The steps of a call, and the repairs that hang off them. "node" in a turn lights one up. */
  var MAP = {
    main: [
      { id: "greet", title: "Greet", text: "Says it's an automated assistant, and that Swahili and English both work." },
      { id: "understand", title: "Understand", text: "Pulls out the visit, name, day and time. Each gets its own confidence." },
      { id: "offer", title: "Offer times", text: "Three times at most, nearest first." },
      { id: "readback", title: "Read back", text: "Says the whole booking back once, in plain words." },
      { id: "confirm", title: "Confirm", text: "Books only after a clear yes." },
      { id: "sms", title: "Send SMS", text: "Sends the details, and what to bring." }
    ],
    repairs: [
      { id: "lowconf", after: "Understand", when: "A field is below 85% sure", then: "Check that field straight away, not at the end." },
      { id: "interrupt", after: "Offer times", when: "The caller talks over Sikiza", then: "Stop mid-sentence and listen. Never finish the list." },
      { id: "silence", after: "Any step", when: "6 seconds of silence", then: "Ask once more. After a second silence, text a booking link and end the call." },
      { id: "noisy", after: "Understand", when: "Two tries in a row below 50%", then: "Stop guessing. Offer a text link or a person." },
      { id: "hold", after: "Offer times", when: "The last free time is chosen", then: "Hold it for 2 minutes, so another line can't take it mid-call." },
      { id: "robot", after: "Any step", when: "“Am I talking to a robot?”", then: "Say yes, plainly, and offer a person." },
      { id: "medical", after: "Any step", when: "A medical question or symptom", then: "No advice. Bleeding, pain or a baby who won't feed goes to the nurse at once." },
      { id: "person", after: "Any step", when: "The caller asks for a person, or Sikiza can't help", then: "Put them through with what they've said, so they don't repeat it." }
    ]
  };

  /* Ten ways callers ask, and how Sikiza reads each. */
  var PHRASES = [
    ["Nataka ku-book clinic ya mimba", "I want to book the pregnancy clinic", "Antenatal visit", "sure", "Offer times"],
    ["Sindano za six weeks", "The six-week injections", "Baby immunisation, 6 weeks", "sure", "Offer immunisation times"],
    ["Kesho kutwa", "The day after tomorrow", "A date two days ahead, not tomorrow", "check", "Say the date back at once"],
    ["Saa nane na nusu", "Half past the eighth hour", "2:30 p.m. (Swahili time counts from 6 a.m.)", "sure", "Say it back in both: “2:30 in the afternoon”"],
    ["Asubuhi mapema", "Early morning", "The first slots, 8:00 to 9:00", "check", "Offer the first two times"],
    ["Wiki ijayo", "Next week", "No day yet", "check", "Ask which day"],
    ["Ile ya kawaida", "The usual one", "The same visit as the last booking on this number", "check", "Name the visit and ask"],
    ["Apimwe uzito", "To be weighed", "Growth monitoring", "sure", "Offer times"],
    ["Mtoto anakohoa", "The baby is coughing", "A health worry", "handover", "No advice. Offer the nurse"],
    ["Nimeona damu", "I've seen blood", "Urgent: bleeding", "handover", "Nurse now, hospital if heavy"]
  ];

  /* Calls already handled this morning, for the numbers at the top of the console. Invented. */
  var EARLIER = [
    ["08:02", "Lucy Wangari", "booked", 71, 0], ["08:09", "•••• 4410", "link", 49, 0],
    ["08:15", "Rose Adhiambo", "booked", 96, 1], ["08:31", "Zainab Ali", "moved", 64, 0],
    ["08:44", "•••• 8823", "handoff", 38, 0], ["08:58", "Naomi Jeptoo", "booked", 83, 0],
    ["09:12", "Esther Mumbua", "booked", 102, 1], ["09:26", "•••• 1902", "urgent", 27, 0],
    ["09:40", "Sharon Auma", "booked", 77, 0], ["09:51", "Mary Kemunto", "takeover", 58, 0],
    ["10:05", "Fatuma Abdi", "moved", 69, 0], ["10:18", "Lilian Muthoni", "booked", 88, 0],
    ["10:27", "•••• 6650", "handoff", 44, 0], ["10:36", "Agnes Nekesa", "booked", 74, 0]
  ];

  return { CLINIC: CLINIC, TODAY: TODAY, CALLS: CALLS, MAP: MAP, PHRASES: PHRASES, EARLIER: EARLIER };
})();
