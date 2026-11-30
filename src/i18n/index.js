import i18n from "i18next";
import { initReactI18next } from "react-i18next";

export const LANGUAGE_OPTIONS = [
  { code: "en", label: "English", speechLang: "en-IN" },
  { code: "hi", label: "हिन्दी (Hindi)", speechLang: "hi-IN" },
  { code: "ta", label: "தமிழ் (Tamil)", speechLang: "ta-IN" },
  { code: "te", label: "తెలుగు (Telugu)", speechLang: "te-IN" },
  { code: "mr", label: "मराठी (Marathi)", speechLang: "mr-IN" }
];

const resources = {
  en: {
    translation: {
      brandName: "JanSaarthi",
      nav: {
        dashboard: "Dashboard Overview",
        app: "Citizen Voice App",
        kiosk: "Lobby Kiosk",
        desk: "Unified Desk Portal"
      },
      auth: {
        signIn: "Sign in",
        signInGoogle: "Sign in with Google",
        logout: "Logout",
        modalTitle: "Sign in to JanSaarthi",
        citizenModalTitle: "Citizen Sign In",
        modalSubtitle: "Choose your portal role below. Counter Officer requires a verified Government Google email (.gov.in / .nic.in).",
        tabCitizen: "Citizen Login",
        tabSahayak: "Kiosk Sahayak Login",
        tabOfficer: "Counter Officer (Govt)",
        citizenDesc: "Access your personal Certificate Wallet, 6-digit tokens, and Representative Codes across devices.",
        sahayakDesc: "Helper access for lobby kiosks: verify physical IDs and route citizens to counters using your Unique Sahayak ID.",
        officerDesc: "Official government counter access (.gov.in / .nic.in Google email required) to review and approve certificates.",
        continueGoogle: "Continue with Google",
        continueDemo: "Continue in Demo Mode (No Key)",
        sahayakIdLabel: "Unique Sahayak ID",
        sahayakPinLabel: "Sahayak PIN (demo: 1234)",
        govEmailHint: "Requires a .gov.in or .nic.in Google account (or Department PIN 0000 for testing).",
        deptPinLabel: "Department Verification PIN (demo: 0000)"
      },
      portal: {
        officerTitle: "JanSaarthi Officer",
        officerSubtitle: "Sign in to access Counter Desk",
        sahayakTitle: "JanSaarthi Sahayak",
        sahayakSubtitle: "Sign in with Unique ID & PIN or Google to access Helper Kiosk",
        tabSignIn: "Sign In",
        tabAccessInfo: "Access Rules",
        signInBtn: "Sign in",
        offlineDemoBtn: "Offline Demo Mode",
        backToForm: "Back to Sign In"
      },
      dash: {
        citizenHeading: "JanSaarthi Citizen Services",
        citizenWelcome: "Welcome, {{name}}",
        citizenSub: "Speak in your language to apply for government certificates, track your token, or generate a family print code.",
        sahayakSub: "Helper workspace: assist citizens without Aadhaar-linked phones and route applications to the right counter.",
        officerSub: "Counter Officer command desk: triage departmental queues, resolve bottlenecks, and approve certificates.",
        newVoiceIntake: "New Voice Intake",
        launchKiosk: "Launch Kiosk",
        openDesk: "Desk Print / QR",
        officerPortalBtn: "Officer / Sahayak Login",
        metricTotal: "Total Applications",
        metricPending: "Pending Counter Review",
        metricDisposal: "Disposal Rate",
        metricSahayak: "Sahayak Assisted",
        metricLocks: "Active 20-Min Edit Locks",
        walletTitle: "Citizen Certificate Wallet",
        walletSub: "Track counter progress, get your 6-digit print token, or copy a Representative Code for family visits.",
        applyNew: "Apply for New Certificate",
        copyRep: "Copy Rep Code",
        copied: "Copied",
        openPrintQr: "Open Print / QR Slip",
        renewalBtn: "Renewal / Correction",
        queueTitle: "Unified Applications Queue",
        queueSub: "Select any row to inspect Aadhaar-verified fields, SLA wait time, and actions.",
        searchPlaceholder: "Search name, token, service, REP",
        deptTitle: "Department & Counter Bottlenecks",
        channelTitle: "Intake Channel Mix",
        activityTitle: "Cross-Channel Activity Feed",
        healthTitle: "System, Auth & Lock Health",
        resetDemo: "Reset Demo"
      },
      intake: {
        badgeApp: "CITIZEN MOBILE APP",
        badgeKiosk: "LOBBY VOICE KIOSK",
        titleApp: "JanSaarthi Citizen Companion",
        titleKiosk: "JanSaarthi Self-Service Kiosk",
        subtitle: "Speak in your regional language — zero typing needed.",
        tapToSpeak: "Tap to Speak (Bolkar Batayein)",
        listening: "Listening... Speak now",
        dictatePlaceholder: "Or dictate with Wispr Flow / type your request",
        submitVoice: "Submit Voice Text →",
        simNoise: "Simulate Lobby Noise",
        newSession: "New Session"
      },
      desk: {
        title: "Jan Seva Kendra, Cyber Café & Officer Desk",
        subtitle: "Open print-only handoff for Jan Seva Kendras / Cyber Cafés; verified workflow routing for Counter Officers.",
        qrHeading: "Option 1: Scan QR to Download PDF Slip",
        otpHeading: "Option 2: Enter 6-Digit OTP",
        fetchPrint: "Fetch & Print"
      }
    }
  },
  hi: {
    translation: {
      brandName: "जनसारथी (JanSaarthi)",
      nav: {
        dashboard: "डैशबोर्ड अवलोकन",
        app: "नागरिक वॉइस ऐप",
        kiosk: "लॉबी कियोस्क",
        desk: "डेस्क पोर्टल"
      },
      auth: {
        signIn: "लॉगिन करें",
        signInGoogle: "Google से लॉगिन करें",
        logout: "लॉगआउट",
        modalTitle: "जनसारथी में लॉगिन करें",
        citizenModalTitle: "नागरिक लॉगिन",
        modalSubtitle: "अपनी भूमिका चुनें। काउंटर अधिकारी लॉगिन के लिए सरकारी Google ईमेल (.gov.in / .nic.in) आवश्यक है।",
        tabCitizen: "नागरिक लॉगिन",
        tabSahayak: "कियोस्क सहायक लॉगिन",
        tabOfficer: "काउंटर अधिकारी (सरकारी)",
        citizenDesc: "अपना प्रमाणपत्र वॉलेट, 6-अंकीय टोकन और परिवार प्रतिनिधि कोड देखें।",
        sahayakDesc: "सहायक एक्सेस: भौतिक आईडी जांचें और अपनी यूनिक सहायक आईडी से सही काउंटर चुनें।",
        officerDesc: "अधिकारी एक्सेस (.gov.in / .nic.in ईमेल आवश्यक): आवेदन जांचें और प्रमाणपत्र स्वीकृत करें।",
        continueGoogle: "Google से जारी रखें",
        continueDemo: "डेमो मोड में जारी रखें",
        sahayakIdLabel: "यूनिक सहायक आईडी",
        sahayakPinLabel: "सहायक पिन (डेमो: 1234)",
        govEmailHint: "सरकारी ईमेल (.gov.in / .nic.in) या विभागीय पिन 0000 आवश्यक है।",
        deptPinLabel: "विभागीय सत्यापन पिन (डेमो: 0000)"
      },
      portal: {
        officerTitle: "जनसारथी अधिकारी पोर्टल",
        officerSubtitle: "काउंटर डेस्क खोलने के लिए साइन इन करें",
        sahayakTitle: "जनसारथी सहायक पोर्टल",
        sahayakSubtitle: "यूनिक आईडी व पिन या Google से लॉगिन करें",
        tabSignIn: "साइन इन",
        tabAccessInfo: "नियम और जानकारी",
        signInBtn: "साइन इन करें",
        offlineDemoBtn: "ऑफ़लाइन डेमो मोड",
        backToForm: "लॉगिन पर वापस जाएं"
      },
      dash: {
        citizenHeading: "जनसारथी नागरिक सेवाएं",
        citizenWelcome: "स्वागत है, {{name}}",
        citizenSub: "अपनी भाषा में बोलकर सरकारी प्रमाणपत्र आवेदन करें, टोकन ट्रैक करें, या प्रिंट कोड पाएं।",
        sahayakSub: "सहायक कार्यक्षेत्र: बिना आधार-लिंक्ड फोन वाले नागरिकों की मदद करें और काउंटर नंबर असाइन करें।",
        officerSub: "अधिकारी डेस्क: विभागीय कतार जांचें और प्रमाणपत्र स्वीकृत करें।",
        newVoiceIntake: "नया वॉइस आवेदन",
        launchKiosk: "कियोस्क खोलें",
        openDesk: "प्रिंट / QR डेस्क",
        officerPortalBtn: "अधिकारी / सहायक लॉगिन",
        metricTotal: "कुल आवेदन",
        metricPending: "काउंटर समीक्षा लंबित",
        metricDisposal: "स्वीकृति दर",
        metricSahayak: "सहायक सहायता",
        metricLocks: "सक्रिय 20-मिनट एडिट लॉक",
        walletTitle: "नागरिक प्रमाणपत्र वॉलेट",
        walletSub: "काउंटर स्थिति देखें, 6-अंकीय प्रिंट कोड पाएं, या परिवार के लिए प्रतिनिधि कोड कॉपी करें।",
        applyNew: "नया प्रमाणपत्र आवेदन",
        copyRep: "कोड कॉपी करें",
        copied: "कॉपी हुआ",
        openPrintQr: "प्रिंट / QR स्लिप खोलें",
        renewalBtn: "नवीनीकरण / सुधार",
        queueTitle: "एकीकृत आवेदन कतार",
        queueSub: "विवरण, प्रतीक्षा समय और कार्रवाई देखने के लिए किसी भी पंक्ति पर क्लिक करें।",
        searchPlaceholder: "नाम, टोकन, सेवा या कोड खोजें",
        deptTitle: "विभाग और काउंटर स्थिति",
        channelTitle: "आवेदन माध्यम",
        activityTitle: "लाइव गतिविधि लॉग",
        healthTitle: "सिस्टम, लॉगिन और लॉक स्थिति",
        resetDemo: "डेमो रीसेट"
      },
      intake: {
        badgeApp: "नागरिक मोबाइल ऐप",
        badgeKiosk: "लॉबी वॉइस कियोस्क",
        titleApp: "जनसारथी नागरिक साथी",
        titleKiosk: "जनसारथी सेल्फ-सर्विस कियोस्क",
        subtitle: "अपनी क्षेत्रीय भाषा में बोलें — टाइप करने की आवश्यकता नहीं।",
        tapToSpeak: "बोलने के लिए दबाएं (Tap to Speak)",
        listening: "सुन रहा है... कृपया बोलें",
        dictatePlaceholder: "या Wispr Flow से बोलें / टाइप करें",
        submitVoice: "आगे बढ़ें →",
        simNoise: "शोर परीक्षण",
        newSession: "नया सत्र"
      },
      desk: {
        title: "जन सेवा केंद्र, साइबर कैफे और अधिकारी डेस्क",
        subtitle: "जन सेवा केंद्र के लिए प्रिंट-ओनली एक्सेस; काउंटर अधिकारियों के लिए सत्यापित वर्कफ़्लो।",
        qrHeading: "विकल्प 1: PDF स्लिप डाउनलोड के लिए QR स्कैन करें",
        otpHeading: "विकल्प 2: 6-अंकीय OTP दर्ज करें",
        fetchPrint: "खोजें और प्रिंट करें"
      }
    }
  },
  ta: {
    translation: {
      brandName: "ஜன்சாரதி (JanSaarthi)",
      nav: {
        dashboard: "டாஷ்போர்டு",
        app: "குடிமக்கள் குரல் ஆப்",
        kiosk: "லாபி கியோஸ்க்",
        desk: "அலுவலக டெஸ்க்"
      },
      auth: {
        signIn: "உள்நுழைக",
        signInGoogle: "Google உடன் உள்நுழைக",
        logout: "வெளியேறு",
        modalTitle: "ஜன்சாரதியில் உள்நுழைக",
        citizenModalTitle: "குடிமக்கள் உள்நுழைவு",
        modalSubtitle: "உங்கள் பங்கைத் தேர்ந்தெடுக்கவும். அதிகாரி உள்நுழைவுக்கு அரசு Google மின்னஞ்சல் (.gov.in / .nic.in) தேவை.",
        tabCitizen: "குடிமக்கள் உள்நுழைவு",
        tabSahayak: "கியோஸ்க் சஹாயக்",
        tabOfficer: "கவுண்டர் அதிகாரி (அரசு)",
        citizenDesc: "உங்கள் சான்றிதழ் நிலை, 6-இலக்க டோக்கன் மற்றும் குடும்ப குறியீட்டைப் பார்க்கவும்.",
        sahayakDesc: "உதவியாளர் அணுகல்: நேரடி அடையாள அட்டையை சரிபார்த்து சரியான கவுண்டரை ஒதுக்கவும்.",
        officerDesc: "அரசு அதிகாரி அணுகல் (.gov.in / .nic.in மின்னஞ்சல் தேவை): சான்றிதழ்களை அங்கீகரிக்கவும்.",
        continueGoogle: "Google உடன் தொடரவும்",
        continueDemo: "டெமோ முறையில் தொடரவும்",
        sahayakIdLabel: "தனிப்பட்ட சஹாயக் ஐடி",
        sahayakPinLabel: "சஹாயக் PIN (டெமோ: 1234)",
        govEmailHint: ".gov.in / .nic.in Google கணக்கு அல்லது துறை PIN 0000 தேவை.",
        deptPinLabel: "துறை சரிபார்ப்பு PIN (டெமோ: 0000)"
      },
      portal: {
        officerTitle: "ஜன்சாரதி அதிகாரி போர்டல்",
        officerSubtitle: "கவுண்டர் டெஸ்க் அணுக உள்நுழைக",
        sahayakTitle: "ஜன்சாரதி சஹாயக் போர்டல்",
        sahayakSubtitle: "யுனிக் ஐடி & PIN அல்லது Google மூலம் உள்நுழைக",
        tabSignIn: "உள்நுழைக",
        tabAccessInfo: "அணுகல் விதிகள்",
        signInBtn: "உள்நுழைக",
        offlineDemoBtn: "ஆஃப்லைன் டெமோ முறை",
        backToForm: "உள்நுழைவுக்குத் திரும்புக"
      },
      dash: {
        citizenHeading: "ஜன்சாரதி குடிமக்கள் சேவைகள்",
        citizenWelcome: "வணக்கம், {{name}}",
        citizenSub: "உங்கள் மொழியில் பேசி அரசு சான்றிதழ்களுக்கு விண்ணப்பிக்கவும், டோக்கனைக் கண்காணிக்கவும்.",
        sahayakSub: "உதவியாளர் தளம்: குடிமக்களுக்கு உதவவும் மற்றும் கவுண்டர் எண் ஒதுக்கவும்.",
        officerSub: "அதிகாரி தளம்: துறை வரிசைகளை சரிபார்த்து சான்றிதழ்களை அங்கீகரிக்கவும்.",
        newVoiceIntake: "புதிய குரல் விண்ணப்பம்",
        launchKiosk: "கியோஸ்க் திற",
        openDesk: "அச்சு / QR டெஸ்க்",
        officerPortalBtn: "அதிகாரி / சஹாயக் உள்நுழைவு",
        metricTotal: "மொத்த விண்ணப்பங்கள்",
        metricPending: "நிலுவை ஆய்வு",
        metricDisposal: "அங்கீகார விகிதம்",
        metricSahayak: "சஹாயக் உதவி",
        metricLocks: "செயலில் உள்ள 20-நிமிட பூட்டு",
        walletTitle: "குடிமக்கள் சான்றிதழ் பெட்டகம்",
        walletSub: "உங்கள் கவுண்டர் முன்னேற்றம் மற்றும் 6-இலக்க அச்சு குறியீட்டைப் பார்க்கவும்.",
        applyNew: "புதிய சான்றிதழ் விண்ணப்பம்",
        copyRep: "குறியீட்டை நகலெடு",
        copied: "நகலெடுக்கப்பட்டது",
        openPrintQr: "அச்சு / QR சீட்டு திற",
        renewalBtn: "புதுப்பித்தல் / திருத்தம்",
        queueTitle: "ஒருங்கிணைந்த விண்ணப்ப வரிசை",
        queueSub: "விவரங்கள் மற்றும் நடவடிக்கைகளுக்கு எந்த வரிசையையும் தேர்ந்தெடுக்கவும்.",
        searchPlaceholder: "பெயர், டோக்கன், சேவை தேடு",
        deptTitle: "துறை மற்றும் கவுண்டர் நிலை",
        channelTitle: "விண்ணப்ப வழிகள்",
        activityTitle: "நேரடி செயல்பாட்டு பதிவு",
        healthTitle: "கணினி மற்றும் அங்கீகார நிலை",
        resetDemo: "டெமோ மீட்டமை"
      },
      intake: {
        badgeApp: "குடிமக்கள் மொபைல் ஆப்",
        badgeKiosk: "லாபி குரல் கியோஸ்க்",
        titleApp: "ஜன்சாரதி குடிமக்கள் துணை",
        titleKiosk: "ஜன்சாரதி சுயசேவை கியோஸ்க்",
        subtitle: "உங்கள் மொழியில் பேசுங்கள் — தட்டச்சு தேவையில்லை.",
        tapToSpeak: "பேச தட்டவும் (Tap to Speak)",
        listening: "கேட்கிறது... பேசுங்கள்",
        dictatePlaceholder: "அல்லது Wispr Flow மூலம் பேசவும் / தட்டச்சு செய்யவும்",
        submitVoice: "தொடரவும் →",
        simNoise: "சத்தம் சோதனை",
        newSession: "புதிய அமர்வு"
      },
      desk: {
        title: "ஜன் சேவா கேந்திரா, சைபர் கபே & அதிகாரி டெஸ்க்",
        subtitle: "சைபர் கபேக்களுக்கு அச்சு மட்டும்; அதிகாரிகளுக்கு சரிபார்க்கப்பட்ட பணிப்பாய்வு.",
        qrHeading: "விருப்பம் 1: PDF ரசீதுக்கு QR ஸ்கேன் செய்யவும்",
        otpHeading: "விருப்பம் 2: 6-இலக்க OTP உள்ளிடவும்",
        fetchPrint: "எடுத்து அச்சிடுக"
      }
    }
  },
  te: {
    translation: {
      brandName: "జన్ సారథి (JanSaarthi)",
      nav: {
        dashboard: "డాష్‌బోర్డ్",
        app: "పౌర వాయిస్ యాప్",
        kiosk: "లాబీ కియోస్క్",
        desk: "డెస్క్ పోర్టల్"
      },
      auth: {
        signIn: "లాగిన్",
        signInGoogle: "Google తో లాగిన్",
        logout: "లాగౌట్",
        modalTitle: "జన్ సారథిలో సైన్ ఇన్ చేయండి",
        citizenModalTitle: "పౌర సైన్ ఇన్",
        modalSubtitle: "మీ పాత్రను ఎంచుకోండి. కౌంటర్ అధికారికి ప్రభుత్వ Google ఇమెయిల్ (.gov.in / .nic.in) అవసరం.",
        tabCitizen: "పౌర లాగిన్",
        tabSahayak: "కియోస్క్ సహాయక్",
        tabOfficer: "కౌంటర్ అధికారి (ప్రభుత్వ)",
        citizenDesc: "మీ సర్టిఫికేట్ స్థితి, 6-అంకెల టోకెన్ మరియు కుటుంబ కోడ్‌ను చూడండి.",
        sahayakDesc: "సహాయక యాక్సెస్: గుర్తింపు కార్డును ధృవీకరించి సరైన కౌంటర్‌కు పంపండి.",
        officerDesc: "ప్రభుత్వ అధికారి యాక్సెస్ (.gov.in / .nic.in ఇమెయిల్ అవసరం): సర్టిఫికేట్లను ఆమోదించండి.",
        continueGoogle: "Google తో కొనసాగండి",
        continueDemo: "డెమో మోడ్‌లో కొనసాగండి",
        sahayakIdLabel: "ప్రత్యేక సహాయక్ ఐడి",
        sahayakPinLabel: "సహాయక్ PIN (డెమో: 1234)",
        govEmailHint: ".gov.in / .nic.in Google ఇమెయిల్ లేదా విభాగ PIN 0000 అవసరం.",
        deptPinLabel: "విభాగ ధృవీకరణ PIN (డెమో: 0000)"
      },
      portal: {
        officerTitle: "జన్ సారథి అధికారి పోర్టల్",
        officerSubtitle: "కౌంటర్ డెస్క్ యాక్సెస్ కోసం సైన్ ఇన్ చేయండి",
        sahayakTitle: "జన్ సారథి సహాయక్ పోర్టల్",
        sahayakSubtitle: "యూనిక్ ఐడి & PIN లేదా Google తో సైన్ ఇన్ చేయండి",
        tabSignIn: "సైన్ ఇన్",
        tabAccessInfo: "నిబంధనలు",
        signInBtn: "సైన్ ఇన్",
        offlineDemoBtn: "ఆఫ్‌లైన్ డెమో మోడ్",
        backToForm: "సైన్ ఇన్‌కు తిరిగి వెళ్ళండి"
      },
      dash: {
        citizenHeading: "జన్ సారథి పౌర సేవలు",
        citizenWelcome: "స్వాగతం, {{name}}",
        citizenSub: "మీ భాషలో మాట్లాడి ప్రభుత్వ సర్టిఫికేట్లకు దరఖాస్తు చేయండి మరియు టోకెన్ ట్రాక్ చేయండి.",
        sahayakSub: "సహాయక వర్క్‌స్పేస్: పౌరులకు సహాయం చేసి కౌంటర్ నంబర్ కేటాయించండి.",
        officerSub: "అధికారి డెస్క్: విభాగ క్యూలను పరిశీలించి సర్టిఫికేట్లను ఆమోదించండి.",
        newVoiceIntake: "కొత్త వాయిస్ దరఖాస్తు",
        launchKiosk: "కియోస్క్ తెరవండి",
        openDesk: "ప్రింట్ / QR డెస్క్",
        officerPortalBtn: "అధికారి / సహాయక్ లాగిన్",
        metricTotal: "మొత్తం దరఖాస్తులు",
        metricPending: "పెండింగ్ సమీక్ష",
        metricDisposal: "ఆమోద రేటు",
        metricSahayak: "సహాయక్ సహాయం",
        metricLocks: "యాక్టివ్ 20-నిమిషాల లాక్స్",
        walletTitle: "పౌర సర్టిఫికేట్ వాలెట్",
        walletSub: "కౌంటర్ స్థితిని మరియు 6-అంకెల ప్రింట్ టోకెన్‌ను చూడండి.",
        applyNew: "కొత్త సర్టిఫికేట్ దరఖాస్తు",
        copyRep: "కోడ్ కాపీ చేయండి",
        copied: "కాపీ అయింది",
        openPrintQr: "ప్రింట్ / QR స్లిప్ తెరవండి",
        renewalBtn: "పునరుద్ధరణ / సవరణ",
        queueTitle: "ఏకీకృత దరఖాస్తు క్యూ",
        queueSub: "వివరాలు మరియు చర్యల కోసం ఏదైనా వరుసను ఎంచుకోండి.",
        searchPlaceholder: "పేరు, టోకెన్, సేవ వెతకండి",
        deptTitle: "విభాగం & కౌంటర్ స్థితి",
        channelTitle: "దరఖాస్తు మార్గాలు",
        activityTitle: "లైవ్ యాక్టివిటీ ఫీడ్",
        healthTitle: "సిస్టమ్ & లాగిన్ స్థితి",
        resetDemo: "డెమో రీసెట్"
      },
      intake: {
        badgeApp: "పౌర మొబైల్ యాప్",
        badgeKiosk: "లాబీ వాయిస్ కియోస్క్",
        titleApp: "జన్ సారథి పౌర సహాయకుడు",
        titleKiosk: "జన్ సారథి సెల్ఫ్-సర్వీస్ కియోస్క్",
        subtitle: "మీ భాషలో మాట్లాడండి — టైప్ చేయాల్సిన అవసరం లేదు.",
        tapToSpeak: "మాట్లాడటానికి నొక్కండి (Tap to Speak)",
        listening: "వింటోంది... మాట్లాడండి",
        dictatePlaceholder: "లేదా Wispr Flow తో మాట్లాడండి / టైప్ చేయండి",
        submitVoice: "కొనసాగండి →",
        simNoise: "శబ్ద పరీక్ష",
        newSession: "కొత్త సెషన్"
      },
      desk: {
        title: "జన్ సేవా కేంద్రం, సైబర్ కేఫ్ & అధికారి డెస్క్",
        subtitle: "సైబర్ కేఫ్‌లకు ప్రింట్-మాత్రమే; కౌంటర్ అధికారులకు ఆమోద వర్క్‌ఫ్లో.",
        qrHeading: "ఎంపిక 1: PDF స్లిప్ డౌన్‌లోడ్‌కు QR స్కాన్ చేయండి",
        otpHeading: "ఎంపిక 2: 6-అంకెల OTP నమోదు చేయండి",
        fetchPrint: "పొందండి & ప్రింట్ చేయండి"
      }
    }
  },
  mr: {
    translation: {
      brandName: "जनसारथी (JanSaarthi)",
      nav: {
        dashboard: "डॅशबोर्ड",
        app: "नागरिक व्हॉइस अ‍ॅप",
        kiosk: "लॉबी किओस्क",
        desk: "डेस्क पोर्टल"
      },
      auth: {
        signIn: "लॉगिन करा",
        signInGoogle: "Google ने लॉगिन करा",
        logout: "लॉगआउट",
        modalTitle: "जनसारथीमध्ये साइन इन करा",
        citizenModalTitle: "नागरिक साइन इन",
        modalSubtitle: "तुमची भूमिका निवडा. काउंटर अधिकाऱ्यासाठी सरकारी Google ईमेल (.gov.in / .nic.in) आवश्यक आहे.",
        tabCitizen: "नागरिक लॉगिन",
        tabSahayak: "कियोस्क सहायक",
        tabOfficer: "काउंटर अधिकारी (सरकारी)",
        citizenDesc: "तुमचे प्रमाणपत्र वॉलेट, 6-अंकी टोकन आणि प्रतिनिधी कोड पहा.",
        sahayakDesc: "मदतनीस प्रवेश: ओळखपत्र तपासा आणि युनिक सहायक आयडीने योग्य काउंटर द्या.",
        officerDesc: "अधिकारी प्रवेश (.gov.in / .nic.in आवश्यक): अर्ज तपासा आणि प्रमाणपत्र मंजूर करा.",
        continueGoogle: "Google सह पुढे जा",
        continueDemo: "डेमो मोडमध्ये पुढे जा",
        sahayakIdLabel: "युनिक सहायक आयडी",
        sahayakPinLabel: "सहायक PIN (डेमो: 1234)",
        govEmailHint: ".gov.in / .nic.in ईमेल किंवा विभागीय PIN 0000 आवश्यक आहे.",
        deptPinLabel: "विभागीय पडताळणी PIN (डेमो: 0000)"
      },
      portal: {
        officerTitle: "जनसारथी अधिकारी पोर्टल",
        officerSubtitle: "काउंटर डेस्कसाठी साइन इन करा",
        sahayakTitle: "जनसारथी सहायक पोर्टल",
        sahayakSubtitle: "युनिक आयडी आणि PIN किंवा Google ने साइन इन करा",
        tabSignIn: "साइन इन",
        tabAccessInfo: "प्रवेश नियम",
        signInBtn: "साइन इन करा",
        offlineDemoBtn: "ऑफलाइन डेमो मोड",
        backToForm: "लॉगिनवर परत जा"
      },
      dash: {
        citizenHeading: "जनसारथी नागरिक सेवा",
        citizenWelcome: "स्वागत आहे, {{name}}",
        citizenSub: "तुमच्या भाषेत बोलून सरकारी प्रमाणपत्रांसाठी अर्ज करा आणि टोकन तपासा.",
        sahayakSub: "मदतनीस कार्यक्षेत्र: नागरिकांना मदत करा आणि काउंटर क्रमांक नेमून द्या.",
        officerSub: "अधिकारी डेस्क: रांगा तपासा आणि प्रमाणपत्रे मंजूर करा.",
        newVoiceIntake: "नवीन व्हॉइस अर्ज",
        launchKiosk: "कियोस्क उघडा",
        openDesk: "प्रिंट / QR डेस्क",
        officerPortalBtn: "अधिकारी / सहायक लॉगिन",
        metricTotal: "एकूण अर्ज",
        metricPending: "प्रलंबित तपासणी",
        metricDisposal: "मंजुरी दर",
        metricSahayak: "सहायक मदत",
        metricLocks: "सक्रिय 20-मिनिट लॉक्स",
        walletTitle: "नागरिक प्रमाणपत्र वॉलेट",
        walletSub: "काउंटर स्थिती आणि 6-अंकी प्रिंट टोकन पहा.",
        applyNew: "नवीन प्रमाणपत्रासाठी अर्ज",
        copyRep: "कोड कॉपी करा",
        copied: "कॉपी केले",
        openPrintQr: "प्रिंट / QR स्लिप उघडा",
        renewalBtn: "नूतनीकरण / दुरुस्ती",
        queueTitle: "एकत्रित अर्ज रांग",
        queueSub: "तपशील पाहण्यासाठी कोणत्याही ओळीवर क्लिक करा.",
        searchPlaceholder: "नाव, टोकन, सेवा शोधा",
        deptTitle: "विभाग आणि काउंटर स्थिती",
        channelTitle: "अर्ज माध्यमे",
        activityTitle: "लाइव्ह हालचाली",
        healthTitle: "सिस्टीम आणि लॉगिन स्थिती",
        resetDemo: "डेमो रीसेट"
      },
      intake: {
        badgeApp: "नागरिक मोबाईल अ‍ॅप",
        badgeKiosk: "लॉबी व्हॉइस किओस्क",
        titleApp: "जनसारथी नागरिक साथी",
        titleKiosk: "जनसारथी सेल्फ-सर्व्हिस किओस्क",
        subtitle: "तुमच्या भाषेत बोला — टायपिंगची गरज नाही.",
        tapToSpeak: "बोलण्यासाठी दाबा (Tap to Speak)",
        listening: "ऐकत आहे... कृपया बोला",
        dictatePlaceholder: "किंवा Wispr Flow ने बोला / टाइप करा",
        submitVoice: "पुढे जा →",
        simNoise: "आवाज चाचणी",
        newSession: "नवीन सत्र"
      },
      desk: {
        title: "जन सेवा केंद्र, सायबर कॅफे आणि अधिकारी डेस्क",
        subtitle: "सायबर कॅफेसाठी प्रिंट-ओन्ली; अधिकाऱ्यांसाठी मंजुरी प्रक्रिया.",
        qrHeading: "पर्याय 1: PDF स्लिपसाठी QR स्कॅन करा",
        otpHeading: "पर्याय 2: 6-अंकी OTP टाका",
        fetchPrint: "शोधा आणि प्रिंट करा"
      }
    }
  }
};

const savedLang =
  typeof window !== "undefined" ? window.localStorage.getItem("jansaarthi_lang") || "en" : "en";

i18n.use(initReactI18next).init({
  resources,
  lng: LANGUAGE_OPTIONS.some((l) => l.code === savedLang) ? savedLang : "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false
  }
});

export function getSpeechLangForCode(code) {
  return LANGUAGE_OPTIONS.find((l) => l.code === code)?.speechLang || "hi-IN";
}

export default i18n;
