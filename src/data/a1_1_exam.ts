export type ExamSkillId = "hoeren" | "lesen" | "schreiben" | "sprechen";

export interface ExamSectionDetail {
  id: ExamSkillId;
  titleDe: string;
  titleEn: string;
  duration: string;
  points: string;
  weight: string;
  simpleGoal: string;
  parts: Array<{
    partLabel: string;
    whatYouSee: string;
    taskType: string;
  }>;
  sampleTitle: string;
  sampleContextEn: string;
  sampleDe: string;
  sampleAnswerNote: string;
  tips: string[];
}

export interface SpeakingStepExample {
  id: "part1" | "part2" | "part3";
  stepLabel: string;
  title: string;
  simpleSummary: string;
  examinerPromptDe: string;
  examinerPromptEn: string;
  cards: Array<{
    keyword: string;
    questionDe: string;
    questionEn: string;
    replyDe: string;
    replyEn: string;
  }>;
}

export interface ExamTipPair {
  id: string;
  topic: string;
  doTitle: string;
  doDetail: string;
  avoidTitle: string;
  avoidDetail: string;
  sampleDe?: string;
}

export interface PrepStage {
  stage: string;
  title: string;
  focus: string;
  targetView: "alphabet" | "curriculum" | "grammar" | "vocabulary" | "pronunciation";
  actionLabel: string;
}

export interface ReadinessChecklistItem {
  id: string;
  label: string;
  detail: string;
  targetView: "alphabet" | "curriculum" | "grammar" | "vocabulary" | "pronunciation";
  targetLabel: string;
}

export const EXAM_COACH_AVATAR = "/src/assets/images/exam_coach_avatar_1796746737141.jpg";
export const EXAM_PARTNER_AVATAR = "/src/assets/images/exam_partner_avatar_1796746738998.jpg";
export const EXAM_ORIENTATION_SCENE = "/src/assets/images/exam_orientation_scene_1796746739364.jpg";

export const EXAM_SECTIONS: ExamSectionDetail[] = [
  {
    id: "hoeren",
    titleDe: "Hören",
    titleEn: "Listening",
    duration: "20 min",
    points: "25 pts",
    weight: "25%",
    simpleGoal:
      "Understand short everyday conversations, train station or shop announcements, and brief phone messages.",
    parts: [
      {
        partLabel: "Part 1 · 6 Short Dialogues",
        whatYouSee: "Multiple-choice A / B / C with numbers, prices, times, or pictures.",
        taskType: "Audio plays twice. Listen for exact prices, clock times, and platforms.",
      },
      {
        partLabel: "Part 2 · 4 Public Announcements",
        whatYouSee: "True / False (Richtig / Falsch) statements.",
        taskType: "Audio plays ONCE only (airport, supermarket, train). Focus on the final correction.",
      },
      {
        partLabel: "Part 3 · 5 Voicemail Messages",
        whatYouSee: "Multiple-choice A / B / C.",
        taskType: "Audio plays twice. Check why someone called and when they will arrive.",
      },
    ],
    sampleTitle: "Typical Part 2 Announcement Trap",
    sampleContextEn: "Listen carefully until the end—speakers often correct the platform or time.",
    sampleDe: "Achtung! Der Zug nach München fährt heute nicht auf Gleis vier, sondern auf Gleis sieben ab.",
    sampleAnswerNote: "Correct answer: Gleis 7 (not Gleis 4 — notice 'nicht ..., sondern ...').",
    tips: [
      "Read the question and underline key numbers or times BEFORE the audio starts.",
      "In Part 2 (played only once), never stop listening after the first number—wait for corrections like 'nicht vier, sondern sieben'.",
      "If you miss one item, move immediately to the next question so you do not miss two in a row.",
    ],
  },
  {
    id: "lesen",
    titleDe: "Lesen",
    titleEn: "Reading",
    duration: "25 min",
    points: "25 pts",
    weight: "25%",
    simpleGoal:
      "Get the main message from short personal notes, simple website ads, and everyday street or building signs.",
    parts: [
      {
        partLabel: "Part 1 · 5 Short Messages",
        whatYouSee: "Two brief emails or notes + True / False statements.",
        taskType: "Match who, when, and where—watch out for opposites like 'geöffnet' vs. 'geschlossen'.",
      },
      {
        partLabel: "Part 2 · 5 Website / Ad Matches",
        whatYouSee: "A situation (e.g., 'You want a cheap dictionary') + Website A vs. Website B.",
        taskType: "Pick the website that matches all requirements (topic, price, or day).",
      },
      {
        partLabel: "Part 3 · 5 Public Signs",
        whatYouSee: "Real-world signs (café door, museum, doctor's office) + True / False.",
        taskType: "Check opening hours, rules ('Bitte nicht rauchen'), and days of the week.",
      },
    ],
    sampleTitle: "Typical Part 3 Building Sign",
    sampleContextEn: "Check both the opening days and whether the day mentioned in the question matches.",
    sampleDe: "Unsere Bäckerei ist von Montag bis Samstag von sechs Uhr bis achtzehn Uhr geöffnet. Sonntag geschlossen.",
    sampleAnswerNote: "If the prompt says 'You can buy bread here on Sunday', mark Falsch (geschlossen).",
    tips: [
      "Always verify days of the week (Montag–Sonntag) and negative words (kein, nicht, geschlossen).",
      "In Part 2, compare the two ads side-by-side and eliminate the one missing a key detail.",
      "Do not try to translate every single unknown word—look for verbs, times, and familiar nouns.",
    ],
  },
  {
    id: "schreiben",
    titleDe: "Schreiben",
    titleEn: "Writing",
    duration: "20 min",
    points: "25 pts",
    weight: "25%",
    simpleGoal:
      "Fill out 5 missing blanks on a simple booking form and write a short ~30-word message covering 3 bullet points.",
    parts: [
      {
        partLabel: "Part 1 · Form Filling (5 Blanks)",
        whatYouSee: "A hotel, course, or travel form for an imaginary person.",
        taskType: "Write exact details from the prompt: number of nights, payment method, date, postal code.",
      },
      {
        partLabel: "Part 2 · Short Email (~30 Words)",
        whatYouSee: "A simple prompt asking you to write to a friend or office with 3 bullet points.",
        taskType: "Include a greeting (Anrede), 1–2 short sentences for EACH of the 3 bullets, and a closing (Gruß).",
      },
    ],
    sampleTitle: "Ready-to-Use 3-Bullet Email Blueprint",
    sampleContextEn: "Simple, clear V2 sentences earn full marks—long complex sentences only invite mistakes.",
    sampleDe:
      "Hallo Anna, am Samstag habe ich Geburtstag. Ich möchte eine kleine Party machen. Kommst du um neunzehn Uhr? Viele Grüße, Lukas",
    sampleAnswerNote: "Includes greeting ('Hallo Anna'), all 3 points (why, what, when), and closing ('Viele Grüße').",
    tips: [
      "NEVER skip a bullet point! Each bullet is graded separately (up to 3 points each + 1 point for greeting/closing).",
      "Keep sentences short in Subject–Verb–Rest order (V2 rule) and capitalize all nouns (Tag, Zeit, Kaffee).",
      "Memorize two clean templates: formal ('Sehr geehrte Damen und Herren, ... Mit freundlichen Grüßen') and informal ('Liebe/Lieber ..., ... Viele Grüße').",
    ],
  },
  {
    id: "sprechen",
    titleDe: "Sprechen",
    titleEn: "Speaking",
    duration: "15 min",
    points: "25 pts",
    weight: "25%",
    simpleGoal:
      "Participate calmly with 3 other candidates in three short guided rounds: self-introduction, word-card questions, and polite requests.",
    parts: [
      {
        partLabel: "Part 1 · Introduce Yourself",
        whatYouSee: "7 cue words on the board: Name, Alter, Land, Wohnort, Sprachen, Beruf, Hobby.",
        taskType: "Say 5–7 short sentences, then spell one word (often your name) and say a number or phone number.",
      },
      {
        partLabel: "Part 2 · Ask & Answer Word Cards",
        whatYouSee: "A small card with a topic and one German word (e.g., 'Einkaufen: Obst').",
        taskType: "Ask your neighbor a simple question using the word; then answer your neighbor's question.",
      },
      {
        partLabel: "Part 3 · Make & Answer Requests",
        whatYouSee: "A picture card of an everyday object (e.g., bottle of water, pen, window).",
        taskType: "Make a polite request ('Können Sie mir bitte ... geben?'). Your partner responds naturally.",
      },
    ],
    sampleTitle: "Polite Rescue Phrase (Earns Communication Points!)",
    sampleContextEn: "If you did not hear your partner or examiner clearly, never stay silent—ask politely.",
    sampleDe: "Entschuldigung, können Sie das bitte noch einmal langsam wiederholen?",
    sampleAnswerNote: "Asking politely shows real A1 communication skill and never loses points.",
    tips: [
      "Use polite formal 'Sie' ('Haben Sie...?', 'Können Sie bitte...?') consistently with your speaking partner.",
      "Practice spelling your first & last name aloud using German letter names (A, E, I, O, U, V = fau, W = we, Y = ypsilon).",
      "Smile, speak loudly enough for everyone at the table, and keep answers short and friendly.",
    ],
  },
];

export const SPEAKING_PART_WALKTHROUGH: SpeakingStepExample[] = [
  {
    id: "part1",
    stepLabel: "Round 1",
    title: "Sich vorstellen (Introduce Yourself)",
    simpleSummary:
      "Speak for ~45 seconds covering the 7 cue words, then be ready when the examiner asks you to spell your name or say your phone number.",
    examinerPromptDe: "Bitte stellen Sie sich kurz vor. Und buchstabieren Sie bitte Ihren Nachnamen.",
    examinerPromptEn: "Please introduce yourself briefly. And please spell your last name.",
    cards: [
      {
        keyword: "Name · Alter · Land",
        questionDe: "Wie heißen Sie, wie alt sind Sie und woher kommen Sie?",
        questionEn: "What is your name, age, and home country?",
        replyDe: "Ich heiße Sara, ich bin vierundzwanzig Jahre alt und komme aus Indonesien.",
        replyEn: "My name is Sara, I am 24 years old, and I come from Indonesia.",
      },
      {
        keyword: "Wohnort · Sprachen",
        questionDe: "Wo wohnen Sie jetzt und welche Sprachen sprechen Sie?",
        questionEn: "Where do you live now and which languages do you speak?",
        replyDe: "Jetzt wohne ich in Berlin. Ich spreche Englisch und ein bisschen Deutsch.",
        replyEn: "Now I live in Berlin. I speak English and a little German.",
      },
      {
        keyword: "Beruf · Hobby",
        questionDe: "Was machen Sie beruflich und was ist Ihr Hobby?",
        questionEn: "What is your job and what is your hobby?",
        replyDe: "Ich bin Studentin und mein Hobby ist Musik hören und lesen.",
        replyEn: "I am a student and my hobby is listening to music and reading.",
      },
    ],
  },
  {
    id: "part2",
    stepLabel: "Round 2",
    title: "Um Informationen bitten (Word Card Q&A)",
    simpleSummary:
      "Draw one word card (for example, 'Kaffee' or 'Uhrzeit') and ask your partner a simple question. Then answer their card in 1 sentence.",
    examinerPromptDe: "Nehmen Sie bitte eine Karte und stellen Sie Ihrem Nachbarn eine Frage.",
    examinerPromptEn: "Please take a card and ask your neighbor a question.",
    cards: [
      {
        keyword: "Karte: Frühstück",
        questionDe: "Was essen Sie gern zum Frühstück?",
        questionEn: "What do you like to eat for breakfast?",
        replyDe: "Ich esse gern ein Brötchen und trinke eine Tasse Kaffee.",
        replyEn: "I like to eat a bread roll and drink a cup of coffee.",
      },
      {
        keyword: "Karte: Uhrzeit / Arbeit",
        questionDe: "Um wie viel Uhr beginnen Sie mit der Arbeit?",
        questionEn: "At what time do you start work?",
        replyDe: "Ich beginne jeden Tag um halb neun mit der Arbeit.",
        replyEn: "I start work every day at 8:30 (halb neun).",
      },
      {
        keyword: "Karte: Einkaufen",
        questionDe: "Wann kaufen Sie am Wochenende ein?",
        questionEn: "When do you go shopping on the weekend?",
        replyDe: "Am Samstagvormittag kaufe ich Obst und Brot ein.",
        replyEn: "On Saturday morning I shop for fruit and bread.",
      },
    ],
  },
  {
    id: "part3",
    stepLabel: "Round 3",
    title: "Bitten formulieren (Polite Picture Requests)",
    simpleSummary:
      "Look at an everyday object picture (water, pen, door, book) and make a polite request using 'bitte' or 'Können Sie...'.",
    examinerPromptDe: "Bitte nehmen Sie eine Bildkarte und formulieren Sie eine Bitte.",
    examinerPromptEn: "Please take a picture card and make a polite request.",
    cards: [
      {
        keyword: "Bild: Ein Glas Wasser",
        questionDe: "Können Sie mir bitte ein Glas Wasser geben?",
        questionEn: "Could you please give me a glass of water?",
        replyDe: "Ja, natürlich! Hier, bitte schön.",
        replyEn: "Yes, of course! Here you go.",
      },
      {
        keyword: "Bild: Das Fenster",
        questionDe: "Es ist warm hier. Können Sie bitte das Fenster öffnen?",
        questionEn: "It is warm here. Could you please open the window?",
        replyDe: "Ja, gern. Einen Moment, bitte.",
        replyEn: "Yes, gladly. One moment, please.",
      },
      {
        keyword: "Bild: Eine Zeitung",
        questionDe: "Darf ich bitte Ihre Zeitung lesen?",
        questionEn: "May I please read your newspaper?",
        replyDe: "Tut mir leid, ich lese sie gerade noch.",
        replyEn: "Sorry, I am still reading it right now.",
      },
    ],
  },
];

export const EXAM_TIPS_AND_TRICKS: ExamTipPair[] = [
  {
    id: "tip-pass-score",
    topic: "Scoring Strategy",
    doTitle: "Aim for 60+ combined points across all 4 parts",
    doDetail:
      "Goethe A1 requires 60 out of 100 total points. Strong Speaking and Writing scores easily balance out one tricky Listening question.",
    avoidTitle: "Don't panic if 1 audio item passes too fast",
    avoidDetail:
      "Each question is only ~1.6 points. Never freeze on a missed blank while the next audio plays.",
  },
  {
    id: "tip-writing-bullets",
    topic: "Writing Part 2",
    doTitle: "Check off all 3 bullet points + greeting + closing",
    doDetail:
      "Write 1 crisp V2 sentence per bullet point. Greeting ('Hallo ...') and closing ('Viele Grüße') are easy guaranteed points.",
    avoidTitle: "Don't write long English-style clauses",
    avoidDetail:
      "Untested complex grammar increases errors. Short sentences like 'Am Samstag habe ich Zeit.' score full marks.",
    sampleDe: "Hallo Tom, am Samstag habe ich Zeit. Kommst du um acht Uhr? Viele Grüße!",
  },
  {
    id: "tip-listening-trap",
    topic: "Listening Traps",
    doTitle: "Wait for the final correction in Part 2 announcements",
    doDetail:
      "Announcements often say 'nicht um zehn Uhr, sondern um elf Uhr' or change the gate/platform right at the end.",
    avoidTitle: "Don't circle the very first number you hear",
    avoidDetail:
      "Speakers deliberately mention distractor numbers, days, or prices before stating the real answer.",
    sampleDe: "Der Kurs beginnt nicht am Montag, sondern am Dienstag um neun Uhr.",
  },
  {
    id: "tip-speaking-silence",
    topic: "Speaking Confidence",
    doTitle: "Use rescue phrases if you don't understand",
    doDetail:
      "Saying 'Wie bitte?' or 'Noch einmal, bitte' keeps the dialogue going and shows real communicative control.",
    avoidTitle: "Don't sit in silence or answer in English",
    avoidDetail:
      "Examiners can only grade German words you say aloud—even 'Ja, gern' or 'Ich weiß nicht' counts positively.",
    sampleDe: "Wie bitte? Können Sie das bitte noch einmal sagen?",
  },
];

export const PREP_ROADMAP: PrepStage[] = [
  {
    stage: "Step 1",
    title: "Lock in Sounds, Spelling & Digits",
    focus: "Master all 30 letters (especially Ä, Ö, Ü, ß, V, W, Z) and numbers 0–100 for Speaking Part 1 & Listening.",
    targetView: "alphabet",
    actionLabel: "Open Alphabet Atlas",
  },
  {
    stage: "Step 2",
    title: "Build Core Articles & V2 Word Order",
    focus: "Make der/die/das, Masculine Accusative (den/einen), possessives (mein/euer), and V2 verbs automatic.",
    targetView: "grammar",
    actionLabel: "Open Grammar Lab",
  },
  {
    stage: "Step 3",
    title: "Complete Units 01–06 & 33 Core Nouns",
    focus: "Practice greetings, café ordering, family talks, clock times ('halb'), and packaging shopping phrases.",
    targetView: "curriculum",
    actionLabel: "Study Curriculum",
  },
  {
    stage: "Step 4",
    title: "Test Articulation Out Loud",
    focus: "Speak your self-introduction and card questions aloud into the Speaking Check for real-time clarity feedback.",
    targetView: "pronunciation",
    actionLabel: "Run Speaking Check",
  },
];

export const READINESS_CHECKLIST: ReadinessChecklistItem[] = [
  {
    id: "chk-spell",
    label: "I can spell my full name clearly in German (A–Z, Ä, Ö, Ü, ß)",
    detail: "Required in Speaking Part 1 when the examiner says 'Buchstabieren Sie bitte...'.",
    targetView: "alphabet",
    targetLabel: "Practice Alphabet",
  },
  {
    id: "chk-numbers",
    label: "I understand numbers 0–100, prices, and telephone digits",
    detail: "Tested in Listening Part 1 & 3, Writing Part 1 forms, and Speaking Part 1.",
    targetView: "grammar",
    targetLabel: "Review Numbers",
  },
  {
    id: "chk-clock",
    label: "I know German clock times ('halb zwei' = 1:30, 'Viertel vor / nach')",
    detail: "Common trap in Reading signs and Listening announcements.",
    targetView: "grammar",
    targetLabel: "Open Clock Guide",
  },
  {
    id: "chk-intro",
    label: "I can give a 6-sentence self-introduction without reading notes",
    detail: "Name, Age, Country, City, Languages, Job, and Hobby.",
    targetView: "pronunciation",
    targetLabel: "Practice Speaking",
  },
  {
    id: "chk-accusative",
    label: "I remember masculine 'der/ein' shifts to 'den/einen' after verbs",
    detail: "Essential for Writing Part 2 and polite requests ('einen Kaffee', 'einen Stift').",
    targetView: "grammar",
    targetLabel: "Drill Articles",
  },
  {
    id: "chk-email",
    label: "I can write a 30-word message with Greeting + 3 Bullets + Closing",
    detail: "Guarantees strong points in Writing Part 2 with clean V2 sentences.",
    targetView: "curriculum",
    targetLabel: "Review Units",
  },
  {
    id: "chk-vocab",
    label: "I know core everyday nouns with their article (der / die / das)",
    detail: "Family, café items, packaging quantities, days of the week, and basic verbs.",
    targetView: "vocabulary",
    targetLabel: "Review 33 Nouns",
  },
  {
    id: "chk-polite",
    label: "I can ask a polite question or request with 'Sie' and 'bitte'",
    detail: "Required for Speaking Parts 2 & 3 with your partner.",
    targetView: "pronunciation",
    targetLabel: "Speak Phrases",
  },
];
