import {
  ActionItem,
  ClarificationOption,
  GraphNode,
  LanguageMode,
  SchemeEvaluationSummary,
  WorkflowSession,
} from "../types/api";

export function pickReply(session: WorkflowSession, lang: LanguageMode): string {
  if (lang === "ta") return session.assistant_reply_ta || session.assistant_reply_en;
  if (lang === "te") return session.assistant_reply_te || session.assistant_reply_en;
  if (lang === "hi") return session.assistant_reply_hi || session.assistant_reply_en;
  if (lang === "tanglish") return session.assistant_reply_tanglish || session.assistant_reply_en;
  return session.assistant_reply_en;
}

export function pickSpeechBundle(session: WorkflowSession) {
  return {
    en: session.assistant_reply_en,
    ta: session.assistant_reply_ta || session.assistant_reply_en,
    tanglish: session.assistant_reply_tanglish || session.assistant_reply_en,
    te: session.assistant_reply_te || session.assistant_reply_en,
    hi: session.assistant_reply_hi || session.assistant_reply_en,
  };
}

export function pickLocalizedQuestion(
  item: {
    question_en: string;
    question_ta: string;
    question_tanglish: string;
    question_te?: string;
    question_hi?: string;
  },
  lang: LanguageMode
): string {
  if (lang === "ta") return item.question_ta || item.question_en;
  if (lang === "te") return item.question_te || item.question_en;
  if (lang === "hi") return item.question_hi || item.question_en;
  if (lang === "tanglish") return item.question_tanglish || item.question_en;
  return item.question_en;
}

export function pickOptionLabel(opt: ClarificationOption, lang: LanguageMode): string {
  if (lang === "ta") return opt.label_ta || opt.label;
  if (lang === "te") return opt.label_te || opt.label;
  if (lang === "hi") return opt.label_hi || opt.label;
  if (lang === "tanglish") return opt.label_tanglish || opt.label;
  return opt.label;
}

export function pickActionLabel(act: ActionItem, lang: LanguageMode): string {
  if (lang === "ta") return act.label_ta || act.label;
  if (lang === "te") return act.label_te || act.label;
  if (lang === "hi") return act.label_hi || act.label;
  if (lang === "tanglish") return act.label_tanglish || act.label;
  return act.label;
}

export function pickSchemeName(s: SchemeEvaluationSummary, lang: LanguageMode): string {
  if (lang === "ta") return s.scheme_name_ta || s.scheme_name;
  if (lang === "te") return s.scheme_name_te || s.scheme_name;
  if (lang === "hi") return s.scheme_name_hi || s.scheme_name;
  if (lang === "tanglish") return s.scheme_name_tanglish || s.scheme_name;
  return s.scheme_name;
}

export interface LocalizedUiStrings {
  brandBadge: string;
  tagline: string;
  startOver: string;
  noiseReduction: string;
  heroTitle: string;
  heroHint: string;
  tapToSpeak: string;
  listening: string;
  inputPlaceholder: string;
  askBtn: string;
  step1Label: string;
  step2Label: string;
  step3Label: string;
  examplesLabel: string;
  noticeTitle: string;
  noticeConsent: string;
  noticeBtn: string;
  uploadBtn: string;
  listenBtn: string;
  stopAudioBtn: string;
  youSaidLabel: string;
  clarifyHeader: string;
  rejectionResultHeader: string;
  allReadyBanner: string;
  docsCheckedBanner: string;
  savingsBanner: (requests: number, actions: number) => string;
  stepWord: string;
  unlocksWord: string;
  gotThisBtn: string;
  readyToApply: string;
  blockedLabel: string;
  itemsNeeded: (count: number) => string;
  stillNeeded: string;
  checklistProgress: string;
  completenessDisclaimer: string;
  completeStepsFirst: string;
  confirmedReady: string;
  confirmBtn: string;
  downloadBtn: string;
  howItConnectsToggle: string;
  officialSourcesTitle: string;
  footerNote: string;
  examples: Array<{ tag: string; text: string; confidence?: number; noiseDb?: number }>;
}

export const COPY: Record<LanguageMode, LocalizedUiStrings> = {
  en: {
    brandBadge: "Voice-First Welfare Helper",
    tagline: "Voice Helper for Government Welfare & Rejections",
    startOver: "Start Over",
    noiseReduction: "Noise Reduction",
    heroTitle: "Tell JanSeva what happened to your benefit application",
    heroHint: "Speak in your own language — JanSeva finds what's blocking your benefits and builds a simple checklist.",
    tapToSpeak: "Tap Microphone & Speak",
    listening: "Listening... Speak clearly (Tap to stop)",
    inputPlaceholder: "Or dictate with Wispr Flow / type here (e.g., My farm subsidy was rejected over land records)",
    askBtn: "Check My Case",
    step1Label: "1. Speak or Pick Your Issue",
    step2Label: "2. What JanSeva Found",
    step3Label: "3. Your Simple Action Steps",
    examplesLabel: "Or tap an example question to try immediately:",
    noticeTitle: "Have a rejection letter or notice?",
    noticeConsent: "Allow reading uploaded notice details to check matching schemes (do not enter real Aadhaar/bank PINs)",
    noticeBtn: "Load Sample Notice",
    uploadBtn: "Upload Notice",
    listenBtn: "Listen / Replay",
    stopAudioBtn: "Stop Audio",
    youSaidLabel: "You said:",
    clarifyHeader: "Please choose one option so JanSeva doesn't guess:",
    rejectionResultHeader: "Rejection Notice Result",
    allReadyBanner: "All checks complete! Confirm below to download your application checklist.",
    docsCheckedBanner: "Documents verified! Answer the remaining question above to finish checking eligibility.",
    savingsBanner: (req, act) =>
      `Good news: Instead of doing ${req} separate tasks across schemes, just complete ${act} simple step(s) below:`,
    stepWord: "Step",
    unlocksWord: "Unlocks:",
    gotThisBtn: "I Got This",
    readyToApply: "Ready to Apply",
    blockedLabel: "Not Eligible / Blocked",
    itemsNeeded: (n) => `${n} Item(s) Needed`,
    stillNeeded: "Still needed:",
    checklistProgress: "Checklist Progress",
    completenessDisclaimer: "Checks document completeness only — official approval is decided by government officers.",
    completeStepsFirst: "Complete Steps Above First",
    confirmedReady: "Confirmed! Ready Below",
    confirmBtn: "Confirm Everything Is Correct",
    downloadBtn: "Download My Action Packet",
    howItConnectsToggle: "See how 1 document unlocks multiple schemes",
    officialSourcesTitle: "Official Government Scheme Directory",
    footerNote: "Guidance service only — official filings must be submitted on authorized government portals.",
    examples: [
      {
        tag: "Rejected Farm Subsidy",
        text: "My agriculture subsidy was rejected because of a land document Patta mismatch. What should I do?",
      },
      {
        tag: "Income Clarification (₹8,000)",
        text: "My family income is 8000, and my agriculture subsidy had a Patta mismatch.",
      },
      {
        tag: "Women's Aid & Farmer Check",
        text: "I want women's aid KMUT and farmer benefits. Our annual income is 95000.",
      },
      {
        tag: "Quick Benefit Inquiry",
        text: "subsidy venum 15000",
        confidence: 0.42,
        noiseDb: 84,
      },
    ],
  },
  ta: {
    brandBadge: "குரல் வழி நலத்திட்ட உதவியாளர்",
    tagline: "அரசு நலத்திட்டம் & நிராகரிப்பு குரல் உதவியாளர்",
    startOver: "புதிதாக தொடங்கு",
    noiseReduction: "இரைச்சல் குறைப்பு",
    heroTitle: "உங்கள் நலத்திட்ட விண்ணப்பத்தில் என்ன சிக்கல் என்பதைச் சொல்லுங்கள்",
    heroHint: "தமிழில் இயல்பாகப் பேசுங்கள் — தேவையான சான்றிதழ்களையும் எளிய தீர்வுகளையும் ஜனசேவா காட்டும்.",
    tapToSpeak: "மைக்கைத் தட்டிப் பேசுங்கள்",
    listening: "கேட்கிறது... தெளிவாகப் பேசுங்கள் (நிறுத்த தட்டவும்)",
    inputPlaceholder: "அல்லது இங்கே தட்டச்சு செய்யுங்கள் / குரல் மூலம் பேசுங்கள்...",
    askBtn: "சரிபார்க்கவும்",
    step1Label: "1. உங்கள் சிக்கலைப் பேசுங்கள்",
    step2Label: "2. ஜனசேவா கண்டறிந்தது",
    step3Label: "3. நீங்கள் செய்ய வேண்டிய எளிய படிகள்",
    examplesLabel: "அல்லது உடனடியாகச் சரிபார்க்க ஒன்றைத் தேர்ந்தெடுக்கவும்:",
    noticeTitle: "நிராகரிப்பு கடிதம் அல்லது பட்டா அறிவிப்பு உள்ளதா?",
    noticeConsent: "பதிவேற்றிய கடித விவரங்களைச் சரிபார்க்க அனுமதி (உண்மையான ஆதார் / வங்கி PIN வேண்டாம்)",
    noticeBtn: "மாதிரி அறிவிப்பை ஏற்று",
    uploadBtn: "கடிதம் பதிவேற்று",
    listenBtn: "கேட்க / மீண்டும் கேட்க",
    stopAudioBtn: "ஒலியை நிறுத்து",
    youSaidLabel: "நீங்கள் சொன்னது:",
    clarifyHeader: "தவறாக கணிக்காமல் இருக்க, கீழே ஒன்றைத் தேர்ந்தெடுக்கவும்:",
    rejectionResultHeader: "நிராகரிப்பு கடித ஆய்வு முடிவு",
    allReadyBanner: "அனைத்துச் சரிபார்ப்புகளும் முடிந்தன! கீழே உறுதிசெய்து தொகுப்பைப் பதிவிறக்கவும்.",
    docsCheckedBanner: "ஆவணங்கள் சரிபார்க்கப்பட்டன! மேலே உள்ள கேள்விக்குப் பதிலளிக்கவும்.",
    savingsBanner: (req, act) =>
      `நல்ல செய்தி: திட்டங்களுக்குத் தனித்தனியாக ${req} முறை அலைவதற்குப் பதிலாக, கீழே உள்ள ${act} எளிய படிகளை மட்டும் செய்யுங்கள்:`,
    stepWord: "படி",
    unlocksWord: "கிடைக்கும் திட்டங்கள்:",
    gotThisBtn: "இது என்னிடம் உள்ளது ✓",
    readyToApply: "விண்ணப்பிக்கத் தயார்",
    blockedLabel: "தகுதி இல்லை / தடை",
    itemsNeeded: (n) => `${n} தேவைப்படுகிறது`,
    stillNeeded: "இன்னும் தேவை:",
    checklistProgress: "ஆவணத் தயார்நிலை",
    completenessDisclaimer: "இது ஆவணத் தயார்நிலையை மட்டுமே சரிபார்க்கும் — இறுதி ஒப்புதல் அரசு அலுவலர்களின் முடிவாகும்.",
    completeStepsFirst: "மேலே உள்ள படிகளை முதலில் முடிக்கவும்",
    confirmedReady: "உறுதிப்படுத்தப்பட்டது — கீழே பதிவிறக்கவும்",
    confirmBtn: "அனைத்தும் சரியாக உள்ளன — உறுதிசெய்",
    downloadBtn: "செயல் திட்டத்தைப் பதிவிறக்குக",
    howItConnectsToggle: "ஒரு சான்றிதழ் எப்படி பல திட்டங்களை இணைக்கிறது என்பதைக் காண்க",
    officialSourcesTitle: "அதிகாரப்பூர்வ அரசுத் திட்ட விவரங்கள்",
    footerNote: "வழிகாட்டுதல் சேவை மட்டுமே — இறுதி விண்ணப்பங்களை அங்கீகரிக்கப்பட்ட அரசு போர்டல்களில் சமர்ப்பிக்கவும்.",
    examples: [
      {
        tag: "விவசாய மானியம் நிராகரிப்பு",
        text: "எனக்கு விவசாய மானியம் பட்டா சர்வே எண் தவறு என நிராகரிக்கப்பட்டது, என்ன செய்வது?",
      },
      {
        tag: "மகளிர் உரிமை & விவசாய உதவி",
        text: "எனக்கு மகளிர் உரிமைத் தொகை மற்றும் விவசாய மானியம் வேண்டும், வருமானம் 90000 வருடம்",
      },
      {
        tag: "வருமானத் தெளிவுபடுத்தல் (₹8,000)",
        text: "என் குடும்ப வருமானம் 8000, பட்டா சிட்டா பிரச்சனை உள்ளது",
      },
      {
        tag: "விரைவு மானிய விசாரணை",
        text: "மானியம் வேண்டும் 15000",
        confidence: 0.42,
        noiseDb: 84,
      },
    ],
  },
  tanglish: {
    brandBadge: "Voice-First Welfare Helper",
    tagline: "Government Welfare & Rejection Voice Helper",
    startOver: "Start Over",
    noiseReduction: "Noise Reduction",
    heroTitle: "Unga welfare application-la enna problem nu pesunga",
    heroHint: "Tamil / Tanglish-la natural-a pesunga — JanSeva ungalukku enna missing nu simple steps-la sollum.",
    tapToSpeak: "Mic Tap Panni Pesunga",
    listening: "Ketkuthu... Pesunga (Stop panna tap pannunga)",
    inputPlaceholder: "Illa Wispr Flow-la dictate pannunga / inga type pannunga...",
    askBtn: "Check Pannu",
    step1Label: "1. Unga Problem Pesunga",
    step2Label: "2. JanSeva Enna Kandupidichathu",
    step3Label: "3. Neenga Seyya Vendiya Simple Steps",
    examplesLabel: "Quick citizen inquiries:",
    noticeTitle: "Have a rejection letter or notice?",
    noticeConsent: "Allow reading uploaded notice details (avoid entering real Aadhaar/bank PINs)",
    noticeBtn: "Load Sample Notice",
    uploadBtn: "Upload Notice",
    listenBtn: "Kelunga / Replay",
    stopAudioBtn: "Audio Stop",
    youSaidLabel: "Neenga sonnathu:",
    clarifyHeader: "Wrong-a guess pannaama irukka, keela onnu select pannunga:",
    rejectionResultHeader: "Rejection Notice Vivaram",
    allReadyBanner: "Ellam check panniyachu! Keela confirm panni packet download pannunga.",
    docsCheckedBanner: "Documents check aayiduchu! Mela irukura kelvikku answer kudunga.",
    savingsBanner: (req, act) =>
      `Nalla news: Ovvoru scheme-kkum ${req} thadava alaiyama, keela irukura ${act} simple steps mattum mudinga:`,
    stepWord: "Step",
    unlocksWord: "Unlock aagum schemes:",
    gotThisBtn: "I Got This ✓",
    readyToApply: "Apply Panna Ready",
    blockedLabel: "Blocked / Not Eligible",
    itemsNeeded: (n) => `${n} Item(s) Venum`,
    stillNeeded: "Innum thevai:",
    checklistProgress: "Checklist Progress",
    completenessDisclaimer: "Idhu documents ready-a irukka nu mattum check pannum — final approval govt officers decision.",
    completeStepsFirst: "Mela Ulla Steps Mudinga",
    confirmedReady: "Confirm Aayiduchu — Keela Download Pannunga",
    confirmBtn: "Confirm — Ellam Correct-a Irukku",
    downloadBtn: "Action Packet Download Pannu",
    howItConnectsToggle: "1 document eppadi multi-schemes unlock pannuthu nu paarunga",
    officialSourcesTitle: "Official Government Scheme Directory",
    footerNote: "Guidance service only — submit final applications on authorized government portals.",
    examples: [
      {
        tag: "Madurai Farmer Rejection",
        text: "Enakku agriculture subsidy venum, aana last time land document issue nu reject pannitaanga. Enna panrathu?",
      },
      {
        tag: "Income Clarification (₹8,000)",
        text: "En family income 8000, agriculture subsidy Patta mismatch irukku",
      },
      {
        tag: "KMUT + Farmer Check",
        text: "Enakku magalir urimai thogai and agriculture subsidy venum, annual income 95000 varusham",
      },
      {
        tag: "Quick Benefit Inquiry",
        text: "subsidy venum 15000",
        confidence: 0.42,
        noiseDb: 84,
      },
    ],
  },
  te: {
    brandBadge: "వాయిస్ సంక్షేమ సహాయకుడు",
    tagline: "ప్రభుత్వ సంక్షేమ & తిరస్కరణ వాయిస్ సహాయకుడు",
    startOver: "మళ్లీ ప్రారంభించు",
    noiseReduction: "శబ్ద తగ్గింపు",
    heroTitle: "మీ దరఖాస్తులో ఏ సమస్య వచ్చిందో తెలుగులో చెప్పండి",
    heroHint: "సహజంగా మాట్లాడండి — ఏ పత్రాలు తక్కువగా ఉన్నాయో మరియు తదుపరి దశలు ఏమిటో జనసేవ సులభంగా చెబుతుంది.",
    tapToSpeak: "మైక్ నొక్కి మాట్లాడండి",
    listening: "వింటున్నాను... స్పష్టంగా చెప్పండి (ఆపడానికి నొక్కండి)",
    inputPlaceholder: "లేదా ఇక్కడ టైప్ చేయండి / వాయిస్ ద్వారా చెప్పండి...",
    askBtn: "తనిఖీ చేయండి",
    step1Label: "1. మీ సమస్యను చెప్పండి",
    step2Label: "2. జనసేవ గుర్తించిన వివరాలు",
    step3Label: "3. మీరు చేయవలసిన సులభమైన దశలు",
    examplesLabel: "వెంటనే తనిఖీ చేయడానికి ఒక సమస్యను ఎంచుకోండి:",
    noticeTitle: "తిరస్కరణ నోటీసు లేదా పట్టా పత్రం ఉందా?",
    noticeConsent: "అప్‌లోడ్ చేసిన పత్రాన్ని పరిశీలించడానికి అనుమతి (నిజమైన ఆధార్ / బ్యాంక్ పిన్ వద్దు)",
    noticeBtn: "నమూనా నోటీసు లోడ్ చేయండి",
    uploadBtn: "నోటీసు అప్‌లోడ్",
    listenBtn: "వినండి / మళ్లీ వినండి",
    stopAudioBtn: "ఆడియో ఆపు",
    youSaidLabel: "మీరు చెప్పినది:",
    clarifyHeader: "తప్పుగా అంచనా వేయకుండా ఉండటానికి, క్రింది వాటిలో ఒకదాన్ని ఎంచుకోండి:",
    rejectionResultHeader: "తిరస్కరణ నోటీసు వివరాలు",
    allReadyBanner: "అన్ని తనిఖీలు పూర్తయ్యాయి! క్రింద నిర్ధారించి మీ జాబితాను డౌన్‌లోడ్ చేసుకోండి.",
    docsCheckedBanner: "పత్రాలు తనిఖీ చేయబడ్డాయి! పైన ఉన్న ప్రశ్నకు సమాధానం ఎంచుకోండి.",
    savingsBanner: (req, act) =>
      `శుభవార్త: పథకాల కోసం విడివిడిగా ${req} సార్లు తిరగకుండా, క్రింది ${act} సులభమైన దశలను పూర్తి చేయండి:`,
    stepWord: "దశ",
    unlocksWord: "అందుబాటులోకి వచ్చే పథకాలు:",
    gotThisBtn: "నా దగ్గర ఉంది ✓",
    readyToApply: "దరఖాస్తుకు సిద్ధం",
    blockedLabel: "అర్హత లేదు / నిలిచిపోయింది",
    itemsNeeded: (n) => `${n} అవసరం`,
    stillNeeded: "ఇంకా కావలసినది:",
    checklistProgress: "పత్రాల సిద్ధత",
    completenessDisclaimer: "ఇది పత్రాల పూర్తిస్థాయిని మాత్రమే చూపుతుంది — తుది ఆమోదం ప్రభుత్వ అధికారుల నిర్ణయం.",
    completeStepsFirst: "ముందుగా పైన ఉన్న దశలను పూర్తి చేయండి",
    confirmedReady: "నిర్ధారించబడింది — క్రింద డౌన్‌లోడ్ చేయండి",
    confirmBtn: "అన్నీ సరైనవే — నిర్ధారించండి",
    downloadBtn: "నా ప్రణాళిక డౌన్‌లోడ్ చేయండి",
    howItConnectsToggle: "ఒక పత్రం అనేక పథకాలను ఎలా అన్‌లాక్ చేస్తుందో చూడండి",
    officialSourcesTitle: "అధికారిక ప్రభుత్వ పథక వివరాలు",
    footerNote: "మార్గదర్శక సేవ మాత్రమే — తుది దరఖాస్తులను అధికారిక ప్రభుత్వ పోర్టల్‌లో సమర్పించండి.",
    examples: [
      {
        tag: "రైతు సబ్సిడీ తిరస్కరణ",
        text: "నాకు వ్యవసాయ సబ్సిడీ భూమి పట్టా సమస్య వల్ల తిరస్కరించబడింది, ఏమి చేయాలి?",
      },
      {
        tag: "మహిళా సహాయం & రైతు పథకం",
        text: "నాకు మహిళా పథకం మరియు రైతు సబ్సిడీ కావాలి, సంవత్సర ఆదాయం 95000",
      },
      {
        tag: "ఆదాయం స్పష్టత (₹8,000)",
        text: "మా కుటుంబ ఆదాయం 8000, పట్టా సరిపోలిక సమస్య ఉంది",
      },
      {
        tag: "త్వరిత పథక విచారణ",
        text: "సబ్సిడీ కావాలి 15000",
        confidence: 0.42,
        noiseDb: 84,
      },
    ],
  },
  hi: {
    brandBadge: "वॉइस कल्याण सहायक",
    tagline: "सरकारी योजना और आवेदन सहायता के लिए वॉइस सहायक",
    startOver: "फिर से शुरू करें",
    noiseReduction: "शोर कम करें",
    heroTitle: "बताएं कि आपके सरकारी आवेदन में क्या समस्या आ रही है",
    heroHint: "अपनी भाषा में बोलें — जनसेवा अधूरे दस्तावेज़ और आगे का आसान रास्ता बताएगा।",
    tapToSpeak: "माइक दबाएं और बोलें",
    listening: "सुन रहे हैं... स्पष्ट बोलें (रोकने के लिए दबाएं)",
    inputPlaceholder: "या यहाँ टाइप करें / बोलकर लिखें...",
    askBtn: "जांच करें",
    step1Label: "1. अपनी समस्या बोलें",
    step2Label: "2. जनसेवा की जांच",
    step3Label: "3. आपके आसान कदम",
    examplesLabel: "तुरंत जांच के लिए एक समस्या चुनें:",
    noticeTitle: "क्या आपके पास अस्वीकृति पत्र या नोटिस है?",
    noticeConsent: "अपलोड किए गए पत्र का विवरण पढ़ने की अनुमति दें (असली आधार / बैंक पिन न डालें)",
    noticeBtn: "नमूना नोटिस लोड करें",
    uploadBtn: "नोटिस अपलोड करें",
    listenBtn: "सुनें / फिर सुनें",
    stopAudioBtn: "ऑडियो रोकें",
    youSaidLabel: "आपने कहा:",
    clarifyHeader: "सही जानकारी के लिए कृपया नीचे एक विकल्प चुनें:",
    rejectionResultHeader: "अस्वीकृति पत्र की जांच",
    allReadyBanner: "सभी जांच पूरी हुईं! नीचे पुष्टि करें और अपनी कार्य-योजना डाउनलोड करें।",
    docsCheckedBanner: "दस्तावेज़ जांचे गए! पात्रता पूरी करने के लिए ऊपर दिए प्रश्न का उत्तर चुनें।",
    savingsBanner: (req, act) =>
      `अच्छी खबर: अलग-अलग योजनाओं के लिए ${req} बार भटकने के बजाय, बस नीचे दिए गए ${act} आसान कदम पूरे करें:`,
    stepWord: "कदम",
    unlocksWord: "लाभ मिलने वाली योजनाएं:",
    gotThisBtn: "मेरे पास यह है ✓",
    readyToApply: "आवेदन के लिए तैयार",
    blockedLabel: "अपात्र / रुका हुआ",
    itemsNeeded: (n) => `${n} आवश्यक`,
    stillNeeded: "अभी ज़रूरी:",
    checklistProgress: "दस्तावेज़ तैयारी",
    completenessDisclaimer: "यह केवल दस्तावेज़ों की पूर्णता जांचता है — अंतिम स्वीकृति सरकारी अधिकारी देते हैं।",
    completeStepsFirst: "पहले ऊपर दिए कदम पूरे करें",
    confirmedReady: "पुष्टि हो गई — नीचे डाउनलोड करें",
    confirmBtn: "सब सही है — पुष्टि करें",
    downloadBtn: "कार्य-योजना डाउनलोड करें",
    howItConnectsToggle: "देखें कि 1 दस्तावेज़ कैसे कई योजनाएं खोलता है",
    officialSourcesTitle: "अधिकृत सरकारी योजना निर्देशिका",
    footerNote: "केवल नागरिक मार्गदर्शन सेवा — अंतिम आवेदन अधिकृत सरकारी पोर्टल पर ही जमा करें।",
    examples: [
      {
        tag: "किसान सब्सिडी खारिज",
        text: "मेरी कृषि सब्सिडी जमीन पट्टा समस्या के कारण खारिज हो गई, मुझे क्या करना चाहिए?",
      },
      {
        tag: "महिला सहायता एवं किसान योजना",
        text: "मुझे महिला सहायता और किसान योजना चाहिए, परिवार की सालाना आय 95000 है",
      },
      {
        tag: "आय स्पष्टीकरण (₹8,000)",
        text: "हमारे परिवार की आय 8000 है और पट्टा रिकॉर्ड में अंतर है",
      },
      {
        tag: "त्वरित सब्सिडी जांच",
        text: "सब्सिडी चाहिए 15000",
        confidence: 0.42,
        noiseDb: 84,
      },
    ],
  },
};

const OFFICE_CHANNEL_MAP: Record<string, Record<LanguageMode, string>> = {
  "Taluk e-Sevai Revenue Portal": {
    en: "Taluk e-Sevai Revenue Portal",
    tanglish: "Taluk e-Sevai Revenue Portal",
    ta: "தாலுகா இ-சேவை வருவாய்த் துறை",
    te: "తాలూకా ఇ-సేవ రెవెన్యూ పోర్టల్",
    hi: "तहसील ई-सेवा राजस्व पोर्टल",
  },
  "Tamil Nilam / VAO & Taluk Surveyor Desk": {
    en: "Tamil Nilam / VAO & Taluk Surveyor Desk",
    tanglish: "VAO / Taluk Surveyor Desk",
    ta: "கிராம நிர்வாக அலுவலர் (VAO) / நில அளவையர்",
    te: "గ్రామ రెవెన్యూ అధికారి / తాలూకా సర్వేయర్",
    hi: "ग्राम राजस्व अधिकारी / तहसील सर्वेयर डेस्क",
  },
  "TNPDS / Taluk e-Sevai Centre": {
    en: "TNPDS / Taluk e-Sevai Centre",
    tanglish: "Ration / Taluk e-Sevai Centre",
    ta: "குடும்ப அட்டை / தாலுகா இ-சேவை மையம்",
    te: "రేషన్ / తాలూకా ఇ-సేవ కేంద్రం",
    hi: "राशन / तहसील ई-सेवा केंद्र",
  },
  "e-Sevai / DigiLocker Verified ID": {
    en: "e-Sevai / DigiLocker Verified ID",
    tanglish: "e-Sevai / ID Verification",
    ta: "இ-சேவை / அடையாளச் சரிபார்ப்பு",
    te: "ఇ-సేవ / గుర్తింపు నిర్ధారణ",
    hi: "ई-सेवा / पहचान सत्यापन",
  },
  "Authorized CSC / e-Sevai Counter": {
    en: "Authorized CSC / e-Sevai Counter",
    tanglish: "CSC / e-Sevai Counter",
    ta: "அங்கீகரிக்கப்பட்ட இ-சேவை மையம்",
    te: "అధికారిక ఇ-సేవ కేంద్రం",
    hi: "अधिकृत ई-सेवा / जनसेवा केंद्र",
  },
};

export function translateOfficeChannel(channel: string, lang: LanguageMode): string {
  return OFFICE_CHANNEL_MAP[channel]?.[lang] || channel;
}

const DOC_NODE_LABELS: Record<string, Record<LanguageMode, string>> = {
  identity_proof: {
    en: "Identity Proof",
    tanglish: "Identity Proof",
    ta: "அடையாளச் சான்று",
    te: "గుర్తింపు కార్డు",
    hi: "पहचान पत्र",
  },
  income_certificate: {
    en: "Revenue Income Certificate",
    tanglish: "Income Certificate",
    ta: "வருமானச் சான்றிதழ்",
    te: "ఆదాయ ధృవీకరణ పత్రం",
    hi: "आय प्रमाण पत्र",
  },
  residence_proof: {
    en: "Residence / Ration Card",
    tanglish: "Ration / Residence Proof",
    ta: "இருப்பிட / குடும்ப அட்டை",
    te: "నివాస / రేషన్ కార్డు",
    hi: "निवास / राशन कार्ड",
  },
  ration_card_alt: {
    en: "Alt Residence Proof",
    tanglish: "Alt Residence Proof",
    ta: "மாற்று இருப்பிடச் சான்று",
    te: "ప్రత్యామ్నాయ నివాస పత్రం",
    hi: "वैकल्पिक निवास प्रमाण",
  },
  patta_chitta_corrected: {
    en: "Corrected Patta / Chitta",
    tanglish: "Corrected Patta / Chitta",
    ta: "சரிசெய்யப்பட்ட பட்டா / சிட்டா",
    te: "సవరించిన పట్టా / చిట్టా",
    hi: "सुधारा हुआ पट्टा / चिट्टा",
  },
};

export function translateBlocker(
  raw: string,
  schemeSummaries: SchemeEvaluationSummary[],
  lang: LanguageMode
): string {
  if (lang === "en") return raw;

  const sepIdx = raw.indexOf(":");
  const rawScheme = sepIdx > -1 ? raw.slice(0, sepIdx).trim() : "";
  const rawMsg = sepIdx > -1 ? raw.slice(sepIdx + 1).trim() : raw;

  const matchedScheme = schemeSummaries.find((s) => s.scheme_name === rawScheme);
  const localizedScheme = matchedScheme ? pickSchemeName(matchedScheme, lang) : rawScheme;

  let localizedMsg = rawMsg;
  if (/yearly income/i.test(rawMsg)) {
    localizedMsg =
      lang === "ta"
        ? "உங்கள் குடும்ப ஆண்டு வருமானத்தைத் தெரிவிக்கவும்."
        : lang === "tanglish"
          ? "Unga family annual income sollunga."
          : lang === "te"
            ? "దయచేసి మీ కుటుంబ వార్షిక ఆదాయాన్ని చెప్పండి."
            : "कृपया अपने परिवार की सालाना आय बताएं।";
  } else if (/land size/i.test(rawMsg)) {
    localizedMsg =
      lang === "ta"
        ? "உங்கள் விவசாய நில அளவை (ஏக்கரில்) தெரிவிக்கவும்."
        : lang === "tanglish"
          ? "Unga vivasaya land size (acres) sollunga."
          : lang === "te"
            ? "మీ వ్యవసాయ భూమి విస్తీర్ణం (ఎకరాలలో) చెప్పండి."
            : "कृपया अपनी कृषि भूमि का आकार (एकड़ में) बताएं।";
  } else if (/survey verification/i.test(rawMsg) || /survey mismatch/i.test(rawMsg) || /patta/i.test(rawMsg)) {
    localizedMsg =
      lang === "ta"
        ? "பட்டா / சிட்டா சர்வே எண் சரிபார்ப்பு தேவை."
        : lang === "tanglish"
          ? "Patta / Chitta survey verification venum."
          : lang === "te"
            ? "పట్టా / చిట్టా సర్వే నంబర్ నిర్ధారణ అవసరం."
            : "पट्टा / चिट्टा सर्वे नंबर सत्यापन आवश्यक है।";
  } else if (/household head/i.test(rawMsg)) {
    localizedMsg =
      lang === "ta"
        ? "குடும்பத் தலைவர் தகுதியை உறுதிப்படுத்தவும்."
        : lang === "tanglish"
          ? "Kudumba thalaivar eligibility confirm pannunga."
          : lang === "te"
            ? "కుటుంబ పెద్ద అర్హతను నిర్ధారించండి."
            : "परिवार की महिला मुखिया की पात्रता की पुष्टि करें।";
  } else if (/clarification/i.test(rawMsg)) {
    localizedMsg =
      lang === "ta"
        ? "மேலே உள்ள கேள்வியில் தெளிவான பதிலைத் தேர்ந்தெடுக்கவும்."
        : lang === "tanglish"
          ? "Mela ulla kelvikku clear-a answer select pannunga."
          : lang === "te"
            ? "దయచేసి పైన ఉన్న ప్రశ్నకు స్పష్టమైన సమాధానం ఎంచుకోండి."
            : "कृपया ऊपर दिए गए प्रश्न का स्पष्ट उत्तर चुनें।";
  }

  return localizedScheme ? `${localizedScheme}: ${localizedMsg}` : localizedMsg;
}

export function translateConflict(raw: string, lang: LanguageMode): string {
  if (lang === "en") return raw;
  const nums = raw.match(/\(([^)]+)\)/g)?.map((s) => s.slice(1, -1)) || [];
  if (/conflicts with Chitta/i.test(raw) && nums.length >= 2) {
    if (lang === "ta") {
      return `விண்ணப்ப சர்வே எண் (${nums[0]}) சிட்டா ஆவண சர்வே எண்ணுடன் (${nums[1]}) முரண்படுகிறது.`;
    }
    if (lang === "tanglish") {
      return `Application Survey No. (${nums[0]}) Chitta extract (${nums[1]}) kooda match aagala.`;
    }
    if (lang === "te") {
      return `దరఖాస్తు సర్వే నం. (${nums[0]}) చిట్టా పత్రం సర్వే నం. (${nums[1]}) తో సరిపోలడం లేదు.`;
    }
    if (lang === "hi") {
      return `आवेदन का सर्वे नंबर (${nums[0]}) चिट्टा रिकॉर्ड के सर्वे नंबर (${nums[1]}) से मेल नहीं खा रहा है।`;
    }
  }
  if (/Untrusted instruction text/i.test(raw)) {
    if (lang === "ta") return "பதிவேற்றிய கோப்பிலிருந்த சந்தேகத்திற்கிடமான கட்டளை உரை பாதுகாப்பாக நீக்கப்பட்டது.";
    if (lang === "tanglish") return "Upload panna notice-la irundha untrusted text safely remove aayiduchu.";
    if (lang === "te") return "అప్‌లోడ్ చేసిన పత్రంలోని అనుమానాస్పద సూచనలు సురక్షితంగా తొలగించబడ్డాయి.";
    if (lang === "hi") return "अपलोड की गई फ़ाइल से संदिग्ध निर्देश सुरक्षित रूप से हटा दिए गए हैं।";
  }
  return raw;
}

export function translateEscalation(raw: string, lang: LanguageMode): string {
  if (lang === "en") return raw;
  if (lang === "ta") {
    return "அசல் அறிவிப்புக் குறிப்புடன் அருகிலுள்ள அங்கீகரிக்கப்பட்ட தமிழ்நாடு இ-சேவை மையம் (CSC) அல்லது தாலுகா குறைதீர் மேசையை அணுகவும்.";
  }
  if (lang === "tanglish") {
    return "Original notice reference eduthukittu nearest TN e-Sevai / Taluk Grievance Desk-la neradiya check pannunga.";
  }
  if (lang === "te") {
    return "అసలు నోటీసు రిఫరెన్స్‌తో మీ సమీప e-Sevai / తహసీల్దార్ కార్యాలయాన్ని సంప్రదించండి.";
  }
  if (lang === "hi") {
    return "अपने मूल नोटिस नंबर के साथ नजदीकी ई-सेवा (CSC) या तहसील शिकायत केंद्र से संपर्क करें।";
  }
  return raw;
}

export function getRetryPhrase(optValue: unknown, lang: LanguageMode): string {
  const key = String(optValue || "");
  if (key === "agri_rejection") {
    if (lang === "ta") return "எனக்கு விவசாய மானியம் பட்டா சர்வே எண் தவறு என நிராகரிக்கப்பட்டது";
    if (lang === "tanglish") return "Enakku agriculture subsidy Patta mismatch nu reject aayiduchu";
    if (lang === "te") return "నాకు వ్యవసాయ సబ్సిడీ భూమి పట్టా సమస్య వల్ల తిరస్కరించబడింది";
    if (lang === "hi") return "मेरी कृषि सब्सिडी पट्टा जमीन समस्या के कारण खारिज हो गई";
    return "My agriculture subsidy was rejected due to Patta land mismatch";
  }
  if (key === "kmut_check") {
    if (lang === "ta") return "எனக்கு மகளிர் உரிமைத் தொகை மற்றும் ஓய்வூதியம் வேண்டும், வருமானம் 95000 வருடம்";
    if (lang === "tanglish") return "Enakku KMUT magalir urimai and pension venum, annual income 95000 varusham";
    if (lang === "te") return "నాకు మహిళా సహాయం మరియు పెన్షన్ కావాలి, వార్షిక ఆదాయం 95000";
    if (lang === "hi") return "मुझे महिला सहायता और पेंशन चाहिए, सालाना आय 95000 है";
    return "I want women's aid KMUT and pension, income 95000 year";
  }
  if (lang === "ta") return "எனக்குத் தகுதியான திட்டங்களைச் சரிபார்க்கவும், ஆண்டு வருமானம் 95000";
  if (lang === "tanglish") return "Eligible schemes check pannunga, annual income 95000 varusham";
  if (lang === "te") return "నాకు అర్హమైన పథకాలు తనిఖీ చేయండి, సంవత్సర ఆదాయం 95000";
  if (lang === "hi") return "मेरी पात्र योजनाएं जांचें, सालाना आय 95000 है";
  return "Check my eligible schemes, annual income 95000";
}

const NODE_STATUS_LABELS: Record<string, Record<LanguageMode, string>> = {
  SATISFIED: { en: "SATISFIED", tanglish: "READY", ta: "தயார்", te: "సిద్ధం", hi: "तैयार" },
  AVAILABLE: { en: "AVAILABLE", tanglish: "AVAILABLE", ta: "உள்ளது", te: "ఉంది", hi: "उपलब्ध" },
  SELECTED_ACTION: { en: "NEEDED", tanglish: "NEEDED", ta: "தேவை", te: "అవసరం", hi: "ज़रूरी" },
  RECOMMENDED: { en: "NEXT STEP", tanglish: "NEXT STEP", ta: "அடுத்த படி", te: "తదుపరి దశ", hi: "अगला कदम" },
  MISSING: { en: "MISSING", tanglish: "MISSING", ta: "இல்லை", te: "లేదు", hi: "अधूरा" },
  UNSATISFIED: { en: "BLOCKED", tanglish: "BLOCKED", ta: "தடை", te: "నిలిచింది", hi: "रुका हुआ" },
  BLOCKED: { en: "BLOCKED", tanglish: "BLOCKED", ta: "தடை", te: "నిలిచింది", hi: "रुका हुआ" },
  ALTERNATIVE_SKIPPED: { en: "SKIPPED", tanglish: "SKIPPED", ta: "தேவையில்லை", te: "అవసరం లేదు", hi: "छोड़ा गया" },
};

export function getGraphStrings(lang: LanguageMode) {
  const headings: Record<
    LanguageMode,
    {
      title: string;
      satisfied: string;
      action: string;
      blocked: string;
      colSchemes: string;
      colDocs: string;
      colActions: string;
      mobileSchemes: string;
      mobileDocs: string;
      mobileActions: (n: number) => string;
      allSatisfied: string;
    }
  > = {
    en: {
      title: "Interactive Welfare Dependency Graph (Tap any Document node to toggle)",
      satisfied: "Satisfied",
      action: "Consolidated Action",
      blocked: "Blocked",
      colSchemes: "ELIGIBLE SCHEMES",
      colDocs: "SHARED DOCUMENTS (AND / OR)",
      colActions: "MINIMUM ACTIONS",
      mobileSchemes: "1. Eligible Schemes",
      mobileDocs: "2. Shared Documents (Tap to Toggle)",
      mobileActions: (n) => `3. Minimum Consolidated Actions (${n})`,
      allSatisfied: "All required documents satisfied",
    },
    ta: {
      title: "நலத்திட்ட ஆவணத் தொடர்பு வரைபடம் (ஆவணத்தைத் தட்டி மாற்றலாம்)",
      satisfied: "நிறைவடைந்தது",
      action: "ஒருங்கிணைந்த படி",
      blocked: "தடை",
      colSchemes: "தகுதியான திட்டங்கள்",
      colDocs: "பகிரப்பட்ட ஆவணங்கள்",
      colActions: "குறைந்தபட்ச படிகள்",
      mobileSchemes: "1. தகுதியான திட்டங்கள்",
      mobileDocs: "2. பகிரப்பட்ட ஆவணங்கள் (தட்டி மாற்றவும்)",
      mobileActions: (n) => `3. குறைந்தபட்ச செயல் படிகள் (${n})`,
      allSatisfied: "அனைத்துத் தேவையான ஆவணங்களும் உள்ளன",
    },
    tanglish: {
      title: "Welfare Dependency Graph (Document-a tap panni toggle pannunga)",
      satisfied: "Ready",
      action: "Common Step",
      blocked: "Blocked",
      colSchemes: "ELIGIBLE SCHEMES",
      colDocs: "SHARED DOCUMENTS",
      colActions: "MINIMUM STEPS",
      mobileSchemes: "1. Eligible Schemes",
      mobileDocs: "2. Shared Documents (Tap to Toggle)",
      mobileActions: (n) => `3. Minimum Steps (${n})`,
      allSatisfied: "Ella documents-um ready",
    },
    te: {
      title: "సంక్షేమ పత్రాల అనుసంధాన చిత్రం (మార్చడానికి పత్రంపై నొక్కండి)",
      satisfied: "పూర్తయింది",
      action: "ఉమ్మడి దశ",
      blocked: "నిలిచింది",
      colSchemes: "అర్హమైన పథకాలు",
      colDocs: "ఉమ్మడి పత్రాలు",
      colActions: "కనీస దశలు",
      mobileSchemes: "1. అర్హమైన పథకాలు",
      mobileDocs: "2. ఉమ్మడి పత్రాలు (మార్చడానికి నొక్కండి)",
      mobileActions: (n) => `3. కనీస దశలు (${n})`,
      allSatisfied: "అవసరమైన పత్రాలన్నీ సిద్ధంగా ఉన్నాయి",
    },
    hi: {
      title: "कल्याण योजना दस्तावेज़ मानचित्र (बदलने के लिए दस्तावेज़ पर टैप करें)",
      satisfied: "पूर्ण",
      action: "साझा कदम",
      blocked: "रुका हुआ",
      colSchemes: "पात्र योजनाएं",
      colDocs: "साझा दस्तावेज़",
      colActions: "न्यूनतम कदम",
      mobileSchemes: "1. पात्र योजनाएं",
      mobileDocs: "2. साझा दस्तावेज़ (टैप करें)",
      mobileActions: (n) => `3. न्यूनतम कदम (${n})`,
      allSatisfied: "सभी आवश्यक दस्तावेज़ तैयार हैं",
    },
  };
  return headings[lang];
}

export function translateNodeStatus(status: string, lang: LanguageMode): string {
  return NODE_STATUS_LABELS[status]?.[lang] || status.replace("_", " ");
}

export function translateGraphNodeLabel(
  node: GraphNode,
  schemeSummaries: SchemeEvaluationSummary[],
  actions: ActionItem[],
  lang: LanguageMode
): string {
  if (lang === "en") return node.label;
  if (node.kind === "scheme") {
    const schemeId = node.id.replace(/^scheme_/, "");
    const found = schemeSummaries.find((s) => s.scheme_id === schemeId || s.scheme_name === node.label);
    if (found) return pickSchemeName(found, lang);
  }
  if (node.kind === "document") {
    const docId = String(node.meta.document_id || "");
    if (DOC_NODE_LABELS[docId]?.[lang]) return DOC_NODE_LABELS[docId][lang];
  }
  if (node.kind === "action") {
    const act = actions.find((a) => `action_${a.id}` === node.id || a.id === node.id || a.label === node.label);
    if (act) return pickActionLabel(act, lang);
  }
  return node.label;
}

export interface SiteBrandCopy {
  headerHelplineLabel: string;
  helplineNumber: string;
  deskPhone: string;
  email: string;
  brandSubtitle: string;
  navAssistant: string;
  navNotice: string;
  navChecklist: string;
  navSchemes: string;
  navContact: string;
  newCaseBtn: string;
  heroBadge1: string;
  heroBadge2: string;
  heroBadge3: string;
  missionText: string;
  safeBadge: string;
  contactTitle: string;
  tollFreeLabel: string;
  deskPhoneLabel: string;
  emailLabel: string;
  hoursLabel: string;
  hoursValue: string;
  addressLabel: string;
  addressValue: string;
  linksTitle: string;
  linkEseva: string;
  linkUzhavar: string;
  linkPmKisan: string;
  linkKmut: string;
  backToTop: string;
  copyright: string;
}

const SITE_BRAND_COPY: Record<LanguageMode, SiteBrandCopy> = {
  en: {
    headerHelplineLabel: "Citizen Helpline",
    helplineNumber: "1800-425-0108",
    deskPhone: "+91 44-2250-0108",
    email: "helpdesk@janseva-tn.in",
    brandSubtitle: "Citizen Welfare & Document Portal",
    navAssistant: "Assistant",
    navNotice: "Notice Check",
    navChecklist: "Action Plan",
    navSchemes: "Schemes",
    navContact: "Contact",
    newCaseBtn: "New Check",
    heroBadge1: "Uzhavar Pathukappu · PM-KISAN · KMUT",
    heroBadge2: "5 Languages + Voice Audio",
    heroBadge3: "Private Local Processing",
    missionText:
      "Helping citizens turn welfare application rejections and scattered paperwork into clear, verified action steps across Tamil Nadu.",
    safeBadge: "Citizen Guidance Mode · Official Submissions via e-Sevai",
    contactTitle: "Citizen Helpdesk & Contact",
    tollFreeLabel: "Toll-Free Citizen Helpline",
    deskPhoneLabel: "State Support Desk",
    emailLabel: "Official Support Email",
    hoursLabel: "Service Hours",
    hoursValue: "Mon–Sat · 9:00 AM – 6:00 PM IST",
    addressLabel: "Regional Assistance Centre",
    addressValue: "JanSeva Civic Assistance Centre, Guindy, Chennai — 600032",
    linksTitle: "Official State & Central Portals",
    linkEseva: "Tamil Nadu e-Sevai Portal",
    linkUzhavar: "CM's Uzhavar Pathukappu",
    linkPmKisan: "PM-KISAN Portal",
    linkKmut: "Kalaignar Magalir Urimai (KMUT)",
    backToTop: "Back to Top",
    copyright: "© 2026 JanSeva Citizen Assistance Portal",
  },
  ta: {
    headerHelplineLabel: "உதவி எண்",
    helplineNumber: "1800-425-0108",
    deskPhone: "+91 44-2250-0108",
    email: "helpdesk@janseva-tn.in",
    brandSubtitle: "குடிமக்கள் நலத்திட்ட உதவித் தளம்",
    navAssistant: "குரல் உதவி",
    navNotice: "நிராகரிப்பு ஆய்வு",
    navChecklist: "செயல் பட்டியல்",
    navSchemes: "திட்டங்கள்",
    navContact: "தொடர்பு",
    newCaseBtn: "புதிய சரிபார்ப்பு",
    heroBadge1: "உழவர் பாதுகாப்பு · பிஎம்-கிசான் · மகளிர் உரிமை",
    heroBadge2: "5 மொழிகள் + குரல் ஒலி",
    heroBadge3: "பாதுகாப்பான தகவல் செயல்பாடு",
    missionText:
      "நலத்திட்ட விண்ணப்ப நிராகரிப்புகள் மற்றும் ஆவணச் சிக்கல்களைத் தமிழிலேயே எளிய செயல் படிகளாக மாற்றும் குடிமக்கள் உதவித் தளம்.",
    safeBadge: "வழிகாட்டுதல் சேவை · அரசு போர்டல்களில் இறுதி சமர்ப்பிப்பு",
    contactTitle: "குடிமக்கள் உதவி & தொடர்பு விவரம்",
    tollFreeLabel: "கட்டணமில்லா உதவி எண்",
    deskPhoneLabel: "மாநில உதவி மையம்",
    emailLabel: "மின்னஞ்சல்",
    hoursLabel: "சேவை நேரம்",
    hoursValue: "திங்கள்–சனி · காலை 9:00 – மாலை 6:00",
    addressLabel: "மண்டல மையம்",
    addressValue: "ஜனசேவா குடிமக்கள் உதவி மையம், கிண்டி, சென்னை — 600032",
    linksTitle: "அதிகாரப்பூர்வ அரசுத் திட்ட இணையதளங்கள்",
    linkEseva: "தமிழ்நாடு இ-சேவை தளம்",
    linkUzhavar: "உழவர் பாதுகாப்புத் திட்டம்",
    linkPmKisan: "பிரதமர் கிசான் தளம்",
    linkKmut: "மகளிர் உரிமைத் தொகை தளம்",
    backToTop: "மேலே செல்ல",
    copyright: "© 2026 ஜனசேவா குடிமக்கள் உதவித் தளம்",
  },
  tanglish: {
    headerHelplineLabel: "Helpline",
    helplineNumber: "1800-425-0108",
    deskPhone: "+91 44-2250-0108",
    email: "helpdesk@janseva-tn.in",
    brandSubtitle: "Citizen Welfare & Document Portal",
    navAssistant: "Assistant",
    navNotice: "Notice Check",
    navChecklist: "Action Plan",
    navSchemes: "Schemes",
    navContact: "Contact",
    newCaseBtn: "New Check",
    heroBadge1: "Uzhavar Pathukappu · PM-KISAN · KMUT",
    heroBadge2: "5 Languages + Voice Audio",
    heroBadge3: "Safe Citizen Processing",
    missionText:
      "Tamil Nadu makkalukku welfare application rejections & document doubts-a voice moolama simple steps-la solve pannum civic helpdesk.",
    safeBadge: "Citizen Guidance Mode · Submit via Official e-Sevai",
    contactTitle: "Citizen Helpdesk & Contact",
    tollFreeLabel: "Toll-Free Number",
    deskPhoneLabel: "Chennai Support Desk",
    emailLabel: "Support Email",
    hoursLabel: "Working Hours",
    hoursValue: "Mon–Sat · 9:00 AM – 6:00 PM IST",
    addressLabel: "Office Address",
    addressValue: "JanSeva Civic Assistance Centre, Guindy, Chennai — 600032",
    linksTitle: "Official Government Portals",
    linkEseva: "TN e-Sevai Portal",
    linkUzhavar: "Uzhavar Pathukappu Thittam",
    linkPmKisan: "PM-KISAN Portal",
    linkKmut: "Magalir Urimai Thogai (KMUT)",
    backToTop: "Back to Top",
    copyright: "© 2026 JanSeva Citizen Assistance Portal",
  },
  te: {
    headerHelplineLabel: "సహాయ సంఖ్య",
    helplineNumber: "1800-425-0108",
    deskPhone: "+91 44-2250-0108",
    email: "helpdesk@janseva-tn.in",
    brandSubtitle: "పౌర సంక్షేమ & దరఖాస్తు సహాయ పోర్టల్",
    navAssistant: "సహాయకుడు",
    navNotice: "నోటీసు తనిఖీ",
    navChecklist: "పత్రాల జాబితా",
    navSchemes: "పథకాలు",
    navContact: "సంప్రదించండి",
    newCaseBtn: "కొత్త తనిఖీ",
    heroBadge1: "ఉళవర్ రైతు భద్రత · పీఎం-కిసాన్ · మహిళా పథకం",
    heroBadge2: "5 భాషలు + వాయిస్ ఆడియో",
    heroBadge3: "సురక్షిత పౌర సేవ",
    missionText:
      "ప్రభుత్వ సంక్షేమ దరఖాస్తు తిరస్కరణలు మరియు పత్రాల సందేహాలను సులభమైన వాయిస్ మార్గదర్శకత్వంతో పరిష్కరించే పౌర సేవ.",
    safeBadge: "పౌర మార్గదర్శక సేవ · తుది దరఖాస్తు ప్రభుత్వ పోర్టల్ ద్వారా",
    contactTitle: "పౌర సహాయ కేంద్రం & సంప్రదింపు వివరాలు",
    tollFreeLabel: "టోల్-ఫ్రీ హెల్ప్‌లైన్",
    deskPhoneLabel: "రాష్ట్ర సహాయ కేంద్రం",
    emailLabel: "సపోర్ట్ ఇమెయిల్",
    hoursLabel: "పని వేళలు",
    hoursValue: "సోమ–శని · ఉదయం 9:00 – సాయంత్రం 6:00",
    addressLabel: "కార్యాలయ చిరునామా",
    addressValue: "జనసేవ పౌర సహాయ కేంద్రం, గిండి, చెన్నై — 600032",
    linksTitle: "అధికారిక ప్రభుత్వ పోర్టల్ లింకులు",
    linkEseva: "తమిళనాడు ఇ-సేవ పోర్టల్",
    linkUzhavar: "ఉళవర్ రైతు భద్రత పథకం",
    linkPmKisan: "పీఎం-కిసాన్ పోర్టల్",
    linkKmut: "మహిళా సహాయ పథకం పోర్టల్",
    backToTop: "పైకి వెళ్లండి",
    copyright: "© 2026 జనసేవ పౌర సహాయ పోర్టల్",
  },
  hi: {
    headerHelplineLabel: "हेल्पलाइन",
    helplineNumber: "1800-425-0108",
    deskPhone: "+91 44-2250-0108",
    email: "helpdesk@janseva-tn.in",
    brandSubtitle: "नागरिक कल्याण एवं आवेदन सहायता पोर्टल",
    navAssistant: "सहायक",
    navNotice: "नोटिस जांच",
    navChecklist: "कार्य सूची",
    navSchemes: "योजनाएं",
    navContact: "संपर्क",
    newCaseBtn: "नई जांच",
    heroBadge1: "किसान सुरक्षा · पीएम-किसान · महिला योजना",
    heroBadge2: "5 भाषाएं + वॉइस ऑडियो",
    heroBadge3: "सुरक्षित नागरिक सेवा",
    missionText:
      "सरकारी योजना आवेदन की अस्वीकृति और अधूरे दस्तावेज़ों की समस्या को आपकी भाषा में सरल चरणों में सुलझाने वाला पोर्टल।",
    safeBadge: "नागरिक मार्गदर्शन सेवा · अंतिम आवेदन आधिकारिक पोर्टल पर",
    contactTitle: "नागरिक सहायता एवं संपर्क विवरण",
    tollFreeLabel: "टोल-फ्री हेल्पलाइन",
    deskPhoneLabel: "राज्य सहायता डेस्क",
    emailLabel: "सहायता ईमेल",
    hoursLabel: "कार्य समय",
    hoursValue: "सोमवार–शनिवार · सुबह 9:00 – शाम 6:00",
    addressLabel: "कार्यालय पता",
    addressValue: "जनसेवा नागरिक सहायता केंद्र, गिंडी, चेन्नई — 600032",
    linksTitle: "अधिकृत सरकारी योजना पोर्टल",
    linkEseva: "तमिलनाडु ई-सेवा पोर्टल",
    linkUzhavar: "किसान सुरक्षा योजना",
    linkPmKisan: "पीएम-किसान पोर्टल",
    linkKmut: "महिला सहायता योजना पोर्टल",
    backToTop: "ऊपर जाएं",
    copyright: "© 2026 जनसेवा नागरिक सहायता पोर्टल",
  },
};

export function getSiteBrandCopy(lang: LanguageMode): SiteBrandCopy {
  return SITE_BRAND_COPY[lang];
}

export interface ActionSlipControls {
  downloadPdfBtn: string;
  printSheetBtn: string;
  downloadJsonBtn: string;
  copyAppealBtn: string;
  copiedAppealBtn: string;
  appealDraftTitle: string;
}

const ACTION_SLIP_CONTROLS: Record<LanguageMode, ActionSlipControls> = {
  en: {
    downloadPdfBtn: "Download Printable Slip (PDF)",
    printSheetBtn: "Print Action Sheet",
    downloadJsonBtn: "Export Data (JSON)",
    copyAppealBtn: "Copy Request Letter",
    copiedAppealBtn: "Copied to Clipboard",
    appealDraftTitle: "Draft Request for VAO / e-Sevai Officer:",
  },
  ta: {
    downloadPdfBtn: "அச்சிடக்கூடிய சீட்டு (PDF) பதிவிறக்கு",
    printSheetBtn: "செயல் தாளை அச்சிடு",
    downloadJsonBtn: "தரவு கோப்பு (JSON)",
    copyAppealBtn: "கோரிக்கைக் கடிதத்தை நகலெடு",
    copiedAppealBtn: "நகலெடுக்கப்பட்டது ✓",
    appealDraftTitle: "VAO / இ-சேவை அலுவலருக்கான கோரிக்கை வரைவு:",
  },
  tanglish: {
    downloadPdfBtn: "Action Slip PDF Download Pannu",
    printSheetBtn: "Action Sheet Print Pannu",
    downloadJsonBtn: "Raw Data (JSON)",
    copyAppealBtn: "Request Letter Copy Pannu",
    copiedAppealBtn: "Copy Aayiduchu ✓",
    appealDraftTitle: "VAO / e-Sevai Request Letter Draft:",
  },
  te: {
    downloadPdfBtn: "ప్రింట్ చేయదగిన స్లిప్ (PDF) డౌన్‌లోడ్",
    printSheetBtn: "యాక్షన్ షీట్ ప్రింట్ చేయండి",
    downloadJsonBtn: "డేటా ఫైల్ (JSON)",
    copyAppealBtn: "అభ్యర్థన లేఖను కాపీ చేయండి",
    copiedAppealBtn: "కాపీ చేయబడింది ✓",
    appealDraftTitle: "VAO / ఇ-సేవ అధికారి కోసం అభ్యర్థన నమూనా:",
  },
  hi: {
    downloadPdfBtn: "प्रिंट करने योग्य पर्ची (PDF) डाउनलोड",
    printSheetBtn: "कार्य-सूची प्रिंट करें",
    downloadJsonBtn: "डेटा फ़ाइल (JSON)",
    copyAppealBtn: "आवेदन पत्र कॉपी करें",
    copiedAppealBtn: "कॉपी हो गया ✓",
    appealDraftTitle: "VAO / ई-सेवा अधिकारी के लिए अनुरोध पत्र मसौदा:",
  },
};

export function getActionSlipControls(lang: LanguageMode): ActionSlipControls {
  return ACTION_SLIP_CONTROLS[lang];
}

export interface QuestionSuggestionItem {
  tag: string;
  text: string;
  confidence?: number;
  noiseDb?: number;
}

const ALT_EXAMPLES: Record<LanguageMode, QuestionSuggestionItem[]> = {
  en: [
    {
      tag: "PM-KISAN 1.5 Acres",
      text: "Check my PM-KISAN farmer eligibility, I have 1.5 acres and income is one lakh",
    },
    {
      tag: "Alternative Residence Proof",
      text: "I don't have a Ration Card — can I use Voter ID or EB bill as alternative residence proof?",
    },
    {
      tag: "How to Fix Patta Issue",
      text: "How do I fix my Patta survey mismatch with the VAO or e-Sevai desk?",
    },
    {
      tag: "Patta Fixed Update",
      text: "My Patta survey mismatch is corrected now, annual income 90000",
    },
  ],
  ta: [
    {
      tag: "பிஎம்-கிசான் 1.5 ஏக்கர்",
      text: "எனக்கு 1.5 ஏக்கர் விவசாய நிலம் உள்ளது, ஆண்டு வருமானம் ஒரு லட்சம் — பிஎம்-கிசான் கிடைக்குமா?",
    },
    {
      tag: "மாற்று இருப்பிடச் சான்று",
      text: "குடும்ப அட்டை இல்லை; வாக்காளர் அட்டை அல்லது மின் கட்டண ரசீது மாற்று சான்றாக ஏற்கப்படுமா?",
    },
    {
      tag: "பட்டா சிக்கலை சரிசெய்ய",
      text: "பட்டா சர்வே எண் தவறை VAO மூலம் எப்படி சரிசெய்வது?",
    },
    {
      tag: "பட்டா சரிசெய்யப்பட்டது",
      text: "என் பட்டா சரிசெய்யப்பட்டது, ஆண்டு வருமானம் 90000",
    },
  ],
  tanglish: [
    {
      tag: "PM-KISAN 1.5 Acres",
      text: "Enakku 1.5 acre land irukku, annual income oru latcham — PM-KISAN kedaikuma?",
    },
    {
      tag: "Voter ID Alternative",
      text: "Ration card illa — Voter ID illa EB bill alternative residence proof-a use pannalama?",
    },
    {
      tag: "Fix Patta Mismatch",
      text: "Patta survey mismatch-a VAO kitta eppadi fix panrathu?",
    },
    {
      tag: "Patta Corrected Update",
      text: "En Patta survey corrected aayiduchu, varusha varumaanam 90000",
    },
  ],
  te: [
    {
      tag: "పీఎం-కిసాన్ 1.5 ఎకరాలు",
      text: "నాకు 1.5 ఎకరాల భూమి ఉంది, సంవత్సర ఆదాయం ఒక లక్ష — పీఎం-కిసాన్ అర్హత ఉందా?",
    },
    {
      tag: "ప్రత్యామ్నాయ నివాస పత్రం",
      text: "రేషన్ కార్డు లేదు — ఓటర్ ఐడి లేదా కరెంట్ బిల్లు ప్రత్యామ్నాయ పత్రంగా చెల్లుతుందా?",
    },
    {
      tag: "పట్టా సమస్య పరిష్కారం",
      text: "పట్టా సర్వే నంబర్ తేడాను VAO వద్ద ఎలా సరిచేసుకోవాలి?",
    },
    {
      tag: "పట్టా సరిపోయింది",
      text: "నా పట్టా సరిపోయింది, వార్షిక ఆదాయం 90000",
    },
  ],
  hi: [
    {
      tag: "पीएम-किसान 1.5 एकड़",
      text: "मेरे पास 1.5 एकड़ खेती है और सालाना आय एक लाख है — क्या पीएम-किसान मिलेगा?",
    },
    {
      tag: "वैकल्पिक निवास प्रमाण",
      text: "राशन कार्ड नहीं है — क्या वोटर आईडी या बिजली बिल वैकल्पिक निवास प्रमाण में चलेगा?",
    },
    {
      tag: "पट्टा त्रुटि कैसे सुधारें",
      text: "पट्टा सर्वे नंबर की गड़बड़ी VAO या ई-सेवा केंद्र से कैसे ठीक कराएं?",
    },
    {
      tag: "पट्टा सुधर गया",
      text: "मेरा पट्टा ठीक हो गया है, सालाना आय 90000 है",
    },
  ],
};

const INTERACTIVE_UI_COPY: Record<
  LanguageMode,
  {
    shuffleBtn: string;
    schemeCheckCta: string;
    officialSiteLink: string;
    schemesDirectorySub: string;
    followUpHeading: string;
  }
> = {
  en: {
    shuffleBtn: "Show Different Questions",
    schemeCheckCta: "Check This Scheme",
    officialSiteLink: "Official portal",
    schemesDirectorySub: "Tap any welfare card below to check its exact criteria and required documents",
    followUpHeading: "Try a different follow-up question:",
  },
  ta: {
    shuffleBtn: "வேறு கேள்விகளைக் காட்டு",
    schemeCheckCta: "தகுதியைச் சரிபார்",
    officialSiteLink: "அதிகாரப்பூர்வ தளம்",
    schemesDirectorySub: "கீழே உள்ள எந்தத் திட்டத்தையும் தட்டி அதன் தகுதியையும் ஆவணங்களையும் உடனே சரிபார்க்கவும்",
    followUpHeading: "வேறு தொடர் கேள்வியைத் தேர்ந்தெடுக்கவும்:",
  },
  tanglish: {
    shuffleBtn: "Different Questions Kaattu",
    schemeCheckCta: "Indha Scheme Check Pannu",
    officialSiteLink: "Official link",
    schemesDirectorySub: "Keela irukura entha scheme-ayum tap panni eligibility & missing documents paarunga",
    followUpHeading: "Vera oru follow-up question try pannunga:",
  },
  te: {
    shuffleBtn: "వేరే ప్రశ్నలు చూపించు",
    schemeCheckCta: "అర్హత తనిఖీ చేయండి",
    officialSiteLink: "అధికారిక సైట్",
    schemesDirectorySub: "క్రింది ఏ పథకంపై నొక్కినా దాని అర్హత మరియు అవసరమైన పత్రాలు తనిఖీ చేయబడతాయి",
    followUpHeading: "మరో తదుపరి ప్రశ్నను ప్రయత్నించండి:",
  },
  hi: {
    shuffleBtn: "अन्य प्रश्न दिखाएं",
    schemeCheckCta: "पात्रता जांचें",
    officialSiteLink: "आधिकारिक वेबसाइट",
    schemesDirectorySub: "नीचे किसी भी योजना पर टैप करें और उसकी पात्रता व ज़रूरी दस्तावेज़ तुरंत जांचें",
    followUpHeading: "कोई अलग अगला प्रश्न पूछें:",
  },
};

export function getAltExamples(lang: LanguageMode): QuestionSuggestionItem[] {
  return ALT_EXAMPLES[lang];
}

export function getInteractiveUiCopy(lang: LanguageMode) {
  return INTERACTIVE_UI_COPY[lang];
}

export function getSchemeCardPrompt(schemeId: string, lang: LanguageMode): string {
  if (schemeId === "kmut_tn") {
    if (lang === "ta") return "கலைஞர் மகளிர் உரிமைத் தொகை திட்டத்திற்கு என் தகுதியைச் சரிபார்க்கவும்";
    if (lang === "tanglish") return "Magalir Urimai Thogai KMUT scheme eligibility check pannunga";
    if (lang === "te") return "మహిళా ఆర్థిక సహాయ పథకం అర్హతను తనిఖీ చేయండి";
    if (lang === "hi") return "महिला आर्थिक सहायता योजना की पात्रता जांचें";
    return "Check my eligibility and required documents for Women's Household Aid (KMUT)";
  }
  if (schemeId === "pm_kisan_tn") {
    if (lang === "ta") return "பிஎம்-கிசான் விவசாயத் திட்டத்திற்கு தேவையான ஆவணங்கள் & தகுதியைச் சரிபார்";
    if (lang === "tanglish") return "PM-KISAN farmer scheme eligibility and documents check pannunga";
    if (lang === "te") return "పీఎం-కిసాన్ రైతు పథకం అర్హత మరియు పత్రాలను తనిఖీ చేయండి";
    if (lang === "hi") return "पीएम-किसान योजना की पात्रता और आवश्यक दस्तावेज़ जांचें";
    return "Check my PM-KISAN farmer eligibility and land document status";
  }
  if (schemeId === "pm_sym_tn") {
    if (lang === "ta") return "PM-SYM ஓய்வூதியத் திட்டத்திற்கு என் தகுதியைச் சரிபார்க்கவும்";
    if (lang === "hi") return "PM-SYM पेंशन योजना की पात्रता जांचें";
    return "Check my eligibility and required documents for PM-SYM Worker Pension";
  }
  if (schemeId === "pmay_g_tn") {
    if (lang === "ta") return "PMAY-G வீட்டுவசதித் திட்டத்திற்கு தேவையான ஆவணங்கள் என்ன?";
    if (lang === "hi") return "PMAY-G ग्रामीण आवास योजना की पात्रता और दस्तावेज़ जांचें";
    return "Check my eligibility and land/residence documents for PMAY-G Rural Housing";
  }
  if (schemeId === "nsap_oap_tn") {
    if (lang === "ta") return "NSAP முதியோர் ஓய்வூதியத் திட்டத்திற்கு என் தகுதியைச் சரிபார்க்கவும்";
    if (lang === "hi") return "NSAP वृद्धावस्था पेंशन योजना की पात्रता जांचें";
    return "Check my eligibility for NSAP Old Age Pension";
  }
  // Default: Uzhavar Pathukappu Thittam
  if (lang === "ta") return "உழவர் பாதுகாப்புத் திட்டத்திற்கு தேவையான ஆவணங்கள் மற்றும் பட்டா நிலை என்ன?";
  if (lang === "tanglish") return "Uzhavar Pathukappu farmer security scheme documents & Patta status check pannunga";
  if (lang === "te") return "ఉళవర్ రైతు భద్రత పథకం అర్హత మరియు పట్టా వివరాలు తనిఖీ చేయండి";
  if (lang === "hi") return "किसान सुरक्षा योजना (उझवर) की पात्रता और पट्टा स्थिति जांचें";
  return "Check my eligibility and documents for CM's Uzhavar Pathukappu Thittam";
}

export function getDynamicFollowUps(
  session: WorkflowSession,
  lang: LanguageMode,
  lastCitizenText: string
): QuestionSuggestionItem[] {
  const candidates: QuestionSuggestionItem[] = [];
  const hasIncome = session.facts.annual_income_inr?.confirmation_status === "CONFIRMED";
  const pattaBad = session.facts.patta_survey_consistent?.value === false;
  const hasWoman = Boolean(session.facts.has_woman_head_applicant);

  if (!hasIncome) {
    candidates.push(ALT_EXAMPLES[lang][0]);
  }
  if (pattaBad) {
    candidates.push(ALT_EXAMPLES[lang][2], ALT_EXAMPLES[lang][3]);
  } else {
    candidates.push(COPY[lang].examples[0]);
  }
  if (!session.available_documents.includes("residence_proof")) {
    candidates.push(ALT_EXAMPLES[lang][1]);
  }
  if (hasWoman) {
    candidates.push(COPY[lang].examples[2]);
  }
  // Ensure distinct suggestions different from what user just sent
  const normalizedLast = lastCitizenText.trim().toLowerCase();
  const unique: QuestionSuggestionItem[] = [];
  const seen = new Set<string>();
  for (const item of [...candidates, ...ALT_EXAMPLES[lang], ...COPY[lang].examples]) {
    const key = item.text.trim().toLowerCase();
    if (key === normalizedLast || seen.has(key)) continue;
    seen.add(key);
    unique.push(item);
    if (unique.length >= 3) break;
  }
  return unique;
}
