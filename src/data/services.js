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
  const t = (transcript || "").toLowerCase();
  const matches = [];
  if (t.includes("aay") || t.includes("income") || t.includes("salary") || t.includes("scholarship")) {
    const s = SERVICES.find((x) => x.id === "income");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (t.includes("janm") || t.includes("birth") || t.includes("bachche") || t.includes("baby")) {
    const s = SERVICES.find((x) => x.id === "birth");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (t.includes("mrityu") || t.includes("death")) {
    const s = SERVICES.find((x) => x.id === "death");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (t.includes("niwas") || t.includes("residence") || t.includes("domicile")) {
    const s = SERVICES.find((x) => x.id === "residence");
    if (s && !matches.includes(s)) matches.push(s);
  }
  if (t.includes("ration") || t.includes("rashan")) {
    const s = SERVICES.find((x) => x.id === "ration");
    if (s && !matches.includes(s)) matches.push(s);
  }
  return matches;
}

export function detectServiceFromSpeech(transcript) {
  const matches = detectServiceMatches(transcript);
  return matches[0] || SERVICES[0];
}
