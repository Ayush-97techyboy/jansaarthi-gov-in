export const SERVICES = [
  {
    id: "income",
    name: "Income Certificate",
    hindiName: "आय प्रमाण पत्र (Aay Praman Patra)",
    department: "Revenue / Tehsil Office",
    counter: "Counter 2",
    icon: "₹",
    checklist: [
      "Aadhaar Card (or Voter ID / Ration Card for Sahayak override)",
      "Self-declaration of annual family income",
      "Passport-size photo (at counter)"
    ],
    questions: [
      {
        key: "village",
        label: "Village / Ward / Mohalla",
        promptHi: "Apne gaon ya ward ka naam batayein.",
        placeholder: "e.g., Rampur",
        sampleSpeech: "Mera gaon Rampur hai"
      },
      {
        key: "annualIncome",
        label: "Annual Family Income (INR)",
        promptHi: "Apni saalana parivaar aay (annual income) batayein.",
        placeholder: "e.g., 65000",
        sampleSpeech: "Saalana aay 65000 rupaye hai"
      },
      {
        key: "purpose",
        label: "Purpose of Certificate",
        promptHi: "Yeh praman patra kis kaam ke liye chahiye?",
        placeholder: "e.g., Scholarship / Ration Subsidy",
        sampleSpeech: "Beti ki scholarship ke liye chahiye"
      }
    ]
  },
  {
    id: "birth",
    name: "Birth Certificate",
    hindiName: "जन्म प्रमाण पत्र (Janm Praman Patra)",
    department: "Municipal Corporation / Gram Panchayat",
    counter: "Counter 1",
    icon: "👶",
    checklist: [
      "Hospital discharge slip or Anganwadi record",
      "Parents' Aadhaar Card",
      "Address proof"
    ],
    questions: [
      {
        key: "village",
        label: "Place of Birth / Hospital",
        promptHi: "Janm sthan ya hospital ka naam batayein.",
        placeholder: "e.g., District Hospital Sitapur",
        sampleSpeech: "District Hospital Sitapur"
      },
      {
        key: "childName",
        label: "Child's Full Name",
        promptHi: "Bachche ka poora naam batayein.",
        placeholder: "e.g., Aarav Kumar",
        sampleSpeech: "Aarav Kumar"
      },
      {
        key: "purpose",
        label: "Registration Type",
        promptHi: "Kya yeh naya registration hai ya late entry?",
        placeholder: "e.g., School Admission",
        sampleSpeech: "School admission ke liye chahiye"
      }
    ]
  },
  {
    id: "death",
    name: "Death Certificate",
    hindiName: "मृत्यु प्रमाण पत्र (Mrityu Praman Patra)",
    department: "Municipal Corporation / Gram Panchayat",
    counter: "Counter 4",
    icon: "📄",
    checklist: [
      "Medical / Hospital cause-of-death slip or Panchayat memo",
      "Applicant's Aadhaar Card",
      "Deceased person's ID"
    ],
    questions: [
      {
        key: "village",
        label: "Place of Death / Ward",
        promptHi: "Mrityu sthan ya ward ka naam batayein.",
        placeholder: "e.g., Ward 7, Barabanki",
        sampleSpeech: "Ward 7 Barabanki"
      },
      {
        key: "relation",
        label: "Applicant Relation",
        promptHi: "Aapka unse kya rishta hai?",
        placeholder: "e.g., Son / Daughter / Spouse",
        sampleSpeech: "Main unka beta hoon"
      },
      {
        key: "purpose",
        label: "Purpose",
        promptHi: "Kis kaam ke liye chahiye—pension ya bank transfer?",
        placeholder: "e.g., Widow Pension / Bank Claim",
        sampleSpeech: "Pension aur bank claim ke liye"
      }
    ]
  },
  {
    id: "residence",
    name: "Residence Certificate",
    hindiName: "निवास प्रमाण पत्र (Niwas Praman Patra)",
    department: "Revenue / Tehsil Office",
    counter: "Counter 3",
    icon: "🏠",
    checklist: [
      "Aadhaar Card",
      "Electricity bill or Ration Card",
      "Years of stay at current address"
    ],
    questions: [
      {
        key: "village",
        label: "Current Address / Village",
        promptHi: "Apna vartaman pata ya gaon batayein.",
        placeholder: "e.g., Rampur, Block Sadar",
        sampleSpeech: "Rampur Block Sadar"
      },
      {
        key: "yearsOfStay",
        label: "Years at Address",
        promptHi: "Aap yahan kitne saal se reh rahe hain?",
        placeholder: "e.g., 15 years",
        sampleSpeech: "15 saal se reh raha hoon"
      },
      {
        key: "purpose",
        label: "Purpose",
        promptHi: "Niwas praman patra kis kaam ke liye chahiye?",
        placeholder: "e.g., State Govt Exam / Subsidy",
        sampleSpeech: "Sarkari naukri ke form ke liye"
      }
    ]
  },
  {
    id: "ration",
    name: "Ration Card",
    hindiName: "राशन कार्ड (Ration Card Update)",
    department: "Food & Civil Supplies Dept",
    counter: "Counter 5",
    icon: "🌾",
    checklist: [
      "Head of family Aadhaar Card",
      "Family member Aadhaar numbers",
      "Bank passbook copy"
    ],
    questions: [
      {
        key: "village",
        label: "Fair Price Shop / Village",
        promptHi: "Apne gaon aur ration dukaan ka naam batayein.",
        placeholder: "e.g., Rampur Kot",
        sampleSpeech: "Rampur Kot"
      },
      {
        key: "familyMembers",
        label: "Total Family Members",
        promptHi: "Parivaar mein kul kitne sadasya hain?",
        placeholder: "e.g., 5 members",
        sampleSpeech: "Parivaar mein 5 log hain"
      },
      {
        key: "purpose",
        label: "Request Type",
        promptHi: "Naya card banwana hai ya naam jodna hai?",
        placeholder: "e.g., Add family member / New Card",
        sampleSpeech: "Naya ration card banwana hai"
      }
    ]
  }
];

export const VOICE_PRESETS = [
  {
    label: "Hindi / Hinglish: Income Certificate (Counter 3 bounced)",
    text: "Mera aay praman patra banwana hai, counter 3 ne wapas bhej diya",
    serviceId: "income"
  },
  {
    label: "Devanagari: आय प्रमाण पत्र",
    text: "आय प्रमाण पत्र बनवाना है",
    serviceId: "income"
  },
  {
    label: "Hindi / Hinglish: Death Certificate",
    text: "Death certificate banwana hai",
    serviceId: "death"
  },
  {
    label: "Devanagari: मृत्यु प्रमाण पत्र",
    text: "मुझे मृत्यु प्रमाण पत्र बनवाना है",
    serviceId: "death"
  },
  {
    label: "Hinglish: Ration Card",
    text: "Ration card banwana hai, parivaar ke naam jodne hain",
    serviceId: "ration"
  },
  {
    label: "Hindi: Residence Certificate",
    text: "Mujhe niwas praman patra chahiye sarkari form ke liye",
    serviceId: "residence"
  },
  {
    label: "English / Mixed: Birth Certificate",
    text: "Birth certificate apply karna hai school admission ke liye",
    serviceId: "birth"
  }
];

export function detectServiceMatches(transcript) {
  const raw = (transcript || "").trim();
  const t = raw.toLowerCase();
  const matches = [];

  const incomeKeywords = [
    "income", "aay", "aaya", "aaye", "salary", "scholarship", "kamai", "tankhwa", "pension",
    "आय", "इनकम", "सैलरी", "वेतन", "छात्रवृत्ति", "कमाई", "तनख्वाह", "पेंशन", "सालाना",
    "வருமானம்", "ఆదాయం", "उत्पन्न",
    "counter 2", "counter two", "काउंटर 2", "काउंटर दो", "2 नंबर", "दो नंबर"
  ];

  const birthKeywords = [
    "birth", "janm", "janam", "bachche", "bachcha", "baby", "born", "child", "navjaat", "newborn",
    "जन्म", "बर्थ", "बच्चा", "बच्चे", "नवजात", "शिशु", "पैदाइश", "बालक",
    "பிறப்பு", "జనన",
    "counter 1", "counter one", "काउंटर 1", "काउंटर एक", "1 नंबर", "एक नंबर"
  ];

  const deathKeywords = [
    "death", "mrityu", "maut", "maran", "inteqal", "guzar", "expired", "died", "demise",
    "मृत्यु", "डेथ", "मौत", "मरण", "इंतकाल", "गुजर", "स्वर्गवास", "दिवंगत", "मयत",
    "இறப்பு", "మరణ", "मृत्यू",
    "counter 4", "counter four", "काउंटर 4", "काउंटर चार", "4 नंबर", "चार नंबर"
  ];

  const residenceKeywords = [
    "residence", "niwas", "domicile", "sthanik", "address", "mool niwas", "rahivasi", "residential",
    "निवास", "रेजिडेंस", "डोमिसाइल", "मूल निवास", "स्थानीय", "पते", "रहिवासी", "रहवासी",
    "இருப்பிடம்", "నివాస", "अधिवास",
    "counter 3", "counter three", "काउंटर 3", "काउंटर तीन", "3 नंबर", "तीन नंबर"
  ];

  const rationKeywords = [
    "ration", "rashan", "khorak", "khadya", "food card", "bpl", "pds",
    "राशन", "राशन कार्ड", "रेशन", "खाद्य", "अनाज", "कोटा", "पर्ची",
    "ரேஷன்", "குடும்ப அட்டை", "ఆహార కార్డు", "शिधापत्रिका",
    "counter 5", "counter five", "काउंटर 5", "काउंटर पांच", "5 नंबर", "पांच नंबर"
  ];

  const check = (keywords) => keywords.some((kw) => t.includes(kw) || raw.includes(kw));

  if (check(incomeKeywords)) {
    const s = SERVICES.find((x) => x.id === "income");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (check(birthKeywords)) {
    const s = SERVICES.find((x) => x.id === "birth");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (check(deathKeywords)) {
    const s = SERVICES.find((x) => x.id === "death");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (check(residenceKeywords)) {
    const s = SERVICES.find((x) => x.id === "residence");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (check(rationKeywords)) {
    const s = SERVICES.find((x) => x.id === "ration");
    if (s && !matches.includes(s)) matches.push(s);
  }

  // Fallback: check exact service name/hindiName or id matches
  if (matches.length === 0) {
    for (const svc of SERVICES) {
      if (
        t.includes(svc.id) ||
        t.includes(svc.name.toLowerCase()) ||
        raw.includes(svc.hindiName) ||
        t.includes(svc.counter.toLowerCase())
      ) {
        if (!matches.includes(svc)) matches.push(svc);
      }
    }
  }

  return matches;
}

export function detectServiceFromSpeech(transcript) {
  const matches = detectServiceMatches(transcript);
  return matches[0] || SERVICES[0];
}

export function getServiceAnnouncement(svc) {
  if (!svc) return "";
  const name = (svc.name || "").toLowerCase();
  const counterNum = (svc.counter || "").replace(/[^0-9]/g, "");
  const counterStr = counterNum ? `counter ${counterNum}` : (svc.counter || "counter 1").toLowerCase();
  if (svc.id === "death") {
    return `${name} के लिए ${counterStr} लगेगा, शुरू करने के लिए आधार बताएं.`;
  }
  return `${name} के लिए ${counterStr} लगेगा, शुरू करने के लिए अपना आधार बताएं.`;
}
