import { A1_1_LEXICON, A1_1_UNITS } from "./a1_1_curriculum";
import { GERMAN_ALPHABET } from "./a1_1_alphabet";
import { SPEAKING_PART_WALKTHROUGH } from "./a1_1_exam";
import {
  A1_1_PHONEME_DRILLS,
  CLOCK_TIMES,
  COLOR_PALETTE_VOCAB,
  GERMAN_NUMBERS_CARDS,
  OPPOSITE_ADJECTIVES,
  POSSESSIVE_MATRIX,
  PREFIX_CATEGORIES,
  PREPOSITION_GROUPS,
  SENTENCE_PATTERNS,
  SENTENCE_SCENARIOS,
  VERB_CONJUGATIONS,
} from "./a1_1_grammar";

export interface WordGlossResult {
  word: string;
  lang: "de" | "en";
  englishMeaning: string;
  germanHint?: string;
  posOrGender?: string;
  ipa?: string;
  speakText: string;
  speakLang: "de" | "en";
  source: "local" | "api";
}

interface InternalEntry {
  word: string;
  englishMeaning: string;
  posOrGender: string;
  ipa?: string;
  germanHint?: string;
}

const deMap = new Map<string, InternalEntry>();
const enMap = new Map<string, InternalEntry>();
const enToDeMap = new Map<string, string>();

export function cleanWordToken(raw: string): string {
  return raw
    .trim()
    .replace(/^[("'„«[\]{}.,!?;:—–-]+|[)"'“»[\]{}.,!?;:—–-]+$/g, "")
    .trim();
}

function addDeEntry(
  key: string,
  englishMeaning: string,
  posOrGender: string,
  ipa?: string,
  overwrite = false
) {
  const cleaned = cleanWordToken(key);
  if (!cleaned || cleaned.length < 1) return;
  const lower = cleaned.toLowerCase();
  if (!overwrite && deMap.has(lower)) return;
  deMap.set(lower, {
    word: cleaned,
    englishMeaning,
    posOrGender,
    ipa,
  });

  // Also build reverse EN -> DE helper for single-word meanings
  const primaryEn = englishMeaning
    .split(/[/(,;]/)[0]
    .trim()
    .toLowerCase();
  if (primaryEn && !primaryEn.includes(" ") && primaryEn.length >= 2 && !enToDeMap.has(primaryEn)) {
    enToDeMap.set(primaryEn, cleaned);
  }
}

function addEnEntry(key: string, englishMeaning: string, posOrGender = "English", germanHint?: string) {
  const cleaned = cleanWordToken(key);
  if (!cleaned) return;
  const lower = cleaned.toLowerCase();
  if (enMap.has(lower)) return;
  enMap.set(lower, {
    word: cleaned,
    englishMeaning,
    posOrGender,
    germanHint,
  });
}

// 1. Seed Core German A1.1 Essentials (Articles, Pronouns, Question Words, Function Words)
const CORE_DE_ENTRIES: Array<[string, string, string, string?]> = [
  ["der", "the (masculine singular Nom. / feminine Dat.)", "Definite Article", "/deːɐ̯/"],
  ["die", "the (feminine singular or all plurals)", "Definite Article", "/diː/"],
  ["das", "the (neuter singular)", "Definite Article", "/das/"],
  ["den", "the (masculine Accusative / plural Dative)", "Definite Article", "/deːn/"],
  ["dem", "the (masculine & neuter Dative)", "Definite Article", "/deːm/"],
  ["des", "of the (masculine & neuter Genitive)", "Definite Article", "/dɛs/"],
  ["ein", "a / an (masculine & neuter Nom.)", "Indefinite Article", "/aɪ̯n/"],
  ["eine", "a / an (feminine)", "Indefinite Article", "/ˈaɪ̯nə/"],
  ["einen", "a / an (masculine Accusative)", "Indefinite Article", "/ˈaɪ̯nən/"],
  ["einem", "a / an (masculine & neuter Dative)", "Indefinite Article", "/ˈaɪ̯nəm/"],
  ["einer", "a / an (feminine Dative)", "Indefinite Article", "/ˈaɪ̯nɐ/"],
  ["kein", "no / not a (masculine Nom. & neuter)", "Negation Article", "/kaɪ̯n/"],
  ["keine", "no / not any (feminine & plural)", "Negation Article", "/ˈkaɪ̯nə/"],
  ["keinen", "no / not a (masculine Accusative)", "Negation Article", "/ˈkaɪ̯nən/"],
  ["keinem", "no / not a (masculine & neuter Dative)", "Negation Article", "/ˈkaɪ̯nəm/"],
  ["ich", "I", "Personal Pronoun", "/ɪç/"],
  ["du", "you (singular informal)", "Personal Pronoun", "/duː/"],
  ["er", "he", "Personal Pronoun", "/eːɐ̯/"],
  ["sie", "she / they", "Personal Pronoun", "/ziː/"],
  ["es", "it", "Personal Pronoun", "/ɛs/"],
  ["wir", "we", "Personal Pronoun", "/viːɐ̯/"],
  ["ihr", "you all (plural informal) / her", "Pronoun / Possessive", "/iːɐ̯/"],
  ["Sie", "you (formal singular or plural)", "Formal Pronoun", "/ziː/"],
  ["mich", "me (Accusative)", "Pronoun", "/mɪç/"],
  ["mir", "to me (Dative)", "Pronoun", "/miːɐ̯/"],
  ["dich", "you (Accusative)", "Pronoun", "/dɪç/"],
  ["dir", "to you (Dative)", "Pronoun", "/diːɐ̯/"],
  ["Ihnen", "to you (formal Dative)", "Formal Pronoun", "/ˈiːnən/"],
  ["sich", "oneself / himself / herself / themselves", "Reflexive Pronoun", "/zɪç/"],
  ["man", "one / people in general", "Indefinite Pronoun", "/man/"],
  ["wer", "who", "Question Word", "/veːɐ̯/"],
  ["was", "what", "Question Word", "/vas/"],
  ["wo", "where (static location)", "Question Word", "/voː/"],
  ["woher", "where from", "Question Word", "/voˈheːɐ̯/"],
  ["wohin", "where to (movement)", "Question Word", "/voˈhɪn/"],
  ["wann", "when", "Question Word", "/van/"],
  ["wie", "how / like / as", "Question Word", "/viː/"],
  ["warum", "why", "Question Word", "/vaˈʁʊm/"],
  ["welche", "which (feminine / plural)", "Question Word", "/ˈvɛlçə/"],
  ["welcher", "which (masculine)", "Question Word", "/ˈvɛlçɐ/"],
  ["welches", "which (neuter)", "Question Word", "/ˈvɛlçəs/"],
  ["und", "and", "Conjunction", "/ʊnt/"],
  ["oder", "or", "Conjunction", "/ˈoːdɐ/"],
  ["aber", "but / however", "Conjunction", "/ˈaːbɐ/"],
  ["sondern", "but rather (after negation)", "Conjunction", "/ˈzɔndɐn/"],
  ["denn", "because / for", "Conjunction", "/dɛn/"],
  ["nicht", "not", "Negation Adverb", "/nɪçt/"],
  ["auch", "also / too", "Adverb", "/aʊ̯x/"],
  ["noch", "still / yet / another", "Adverb", "/nɔx/"],
  ["schon", "already", "Adverb", "/ʃoːn/"],
  ["sehr", "very", "Adverb", "/zeːɐ̯/"],
  ["viel", "much / a lot", "Adverb", "/fiːl/"],
  ["viele", "many", "Quantifier", "/ˈfiːlə/"],
  ["bisschen", "a little bit (ein bisschen)", "Quantifier", "/ˈbɪsçən/"],
  ["gern", "gladly / like doing something", "Adverb", "/ɡɛʁn/"],
  ["gerne", "gladly / with pleasure", "Adverb", "/ˈɡɛʁnə/"],
  ["gut", "good / well", "Adjective / Adverb", "/ɡuːt/"],
  ["schlecht", "bad / poorly", "Adjective", "/ʃlɛçt/"],
  ["schön", "beautiful / nice", "Adjective", "/ʃøːn/"],
  ["neu", "new", "Adjective", "/nɔɪ̯/"],
  ["alt", "old", "Adjective", "/alt/"],
  ["jung", "young", "Adjective", "/jʊŋ/"],
  ["richtig", "correct / true", "Adjective", "/ˈʁɪçtɪç/"],
  ["falsch", "wrong / false", "Adjective", "/falʃ/"],
  ["wichtig", "important", "Adjective", "/ˈvɪçtɪç/"],
  ["billig", "cheap / inexpensive", "Adjective", "/ˈbɪlɪç/"],
  ["teuer", "expensive", "Adjective", "/ˈtɔɪ̯ɐ/"],
  ["glücklich", "happy / fortunate", "Adjective", "/ˈɡlʏklɪç/"],
  ["müde", "tired", "Adjective", "/ˈmyːdə/"],
  ["fertig", "finished / ready", "Adjective", "/ˈfɛʁtɪç/"],
  ["freundlich", "friendly / kind", "Adjective", "/ˈfʁɔɪ̯ntlɪç/"],
  ["pünktlich", "on time / punctual", "Adjective", "/ˈpʏŋktlɪç/"],
  ["elegant", "elegant", "Adjective", "/eleˈɡant/"],
  ["klein", "small / short", "Adjective", "/klaɪ̯n/"],
  ["groß", "big / tall", "Adjective", "/ɡʁoːs/"],
  ["langsam", "slow / slowly", "Adjective / Adverb", "/ˈlaŋzaːm/"],
  ["hell", "bright / light-colored", "Adjective", "/hɛl/"],
  ["dunkel", "dark", "Adjective", "/ˈdʊŋkl̩/"],
  ["lecker", "delicious / tasty", "Adjective", "/ˈlɛkɐ/"],
  ["ja", "yes", "Particle", "/jaː/"],
  ["nein", "no", "Particle", "/naɪ̯n/"],
  ["doch", "yes (contradicting a negative question)", "Particle", "/dɔx/"],
  ["bitte", "please / you're welcome", "Polite Particle", "/ˈbɪtə/"],
  ["danke", "thank you", "Polite Particle", "/ˈdaŋkə/"],
  ["entschuldigung", "excuse me / sorry", "Polite Noun (die)", "/ɛntˈʃʊldɪɡʊŋ/"],
  ["hallo", "hello", "Greeting", "/haˈloː/"],
  ["tschüss", "bye (informal)", "Farewell", "/tʃʏs/"],
  ["auf wiedersehen", "goodbye (formal)", "Farewell"],
  ["guten", "good (inflected form in greetings)", "Adjective", "/ˈɡuːtn̩/"],
  ["morgen", "morning / tomorrow", "Time (der Morgen)", "/ˈmɔʁɡn̩/"],
  ["mittag", "noon / midday", "Time (der Mittag)", "/ˈmɪtaːk/"],
  ["nachmittag", "afternoon", "Time (der Nachmittag)", "/ˈnaːxmɪtaːk/"],
  ["abend", "evening", "Time (der Abend)", "/ˈaːbn̩t/"],
  ["nacht", "night", "Time (die Nacht)", "/naxt/"],
  ["heute", "today", "Time Adverb", "/ˈhɔɪ̯tə/"],
  ["gestern", "yesterday", "Time Adverb", "/ˈɡɛstɐn/"],
  ["jetzt", "now", "Time Adverb", "/jɛt͡st/"],
  ["gerade", "right now / just / straight", "Adverb", "/ɡəˈʁaːdə/"],
  ["dann", "then / next", "Adverb", "/dan/"],
  ["danach", "afterwards / after that", "Adverb", "/daˈnaːx/"],
  ["zuerst", "first / at first", "Adverb", "/t͡suˈeːɐ̯st/"],
  ["jeden", "every / each (masculine Accusative)", "Determiner", "/ˈjeːdn̩/"],
  ["jede", "every / each (feminine / plural)", "Determiner", "/ˈjeːdə/"],
  ["jedes", "every / each (neuter)", "Determiner", "/ˈjeːdəs/"],
  ["hier", "here", "Place Adverb", "/hiːɐ̯/"],
  ["da", "there / here", "Place Adverb", "/daː/"],
  ["dort", "over there", "Place Adverb", "/dɔʁt/"],
  ["immer", "always", "Adverb", "/ˈɪmɐ/"],
  ["oft", "often", "Adverb", "/ɔft/"],
  ["nie", "never", "Adverb", "/niː/"],
  ["natürlich", "of course / naturally", "Adverb", "/naˈtyːɐ̯lɪç/"],
  ["vielleicht", "maybe / perhaps", "Adverb", "/fiˈlaɪ̯çt/"],
  ["leider", "unfortunately", "Adverb", "/ˈlaɪ̯dɐ/"],
  ["zusammen", "together", "Adverb", "/t͡suˈzamən/"],
  ["allein", "alone", "Adverb", "/aˈlaɪ̯n/"],
  ["am", "on the / at the (an + dem)", "Contraction", "/am/"],
  ["im", "in the (in + dem)", "Contraction", "/ɪm/"],
  ["ins", "into the (in + das)", "Contraction", "/ɪns/"],
  ["ans", "to / onto the (an + das)", "Contraction", "/ans/"],
  ["zum", "to the (zu + dem)", "Contraction", "/t͡sʊm/"],
  ["zur", "to the (zu + der)", "Contraction", "/t͡suːɐ̯/"],
  ["vom", "from the (von + dem)", "Contraction", "/fɔm/"],
  ["beim", "at / near the (bei + dem)", "Contraction", "/baɪ̯m/"],
  // Days & Seasons & Months
  ["Montag", "Monday", "Day (der Montag)", "/ˈmoːntaːk/"],
  ["Dienstag", "Tuesday", "Day (der Dienstag)", "/ˈdiːnstaːk/"],
  ["Mittwoch", "Wednesday", "Day (der Mittwoch)", "/ˈmɪtvɔx/"],
  ["Donnerstag", "Thursday", "Day (der Donnerstag)", "/ˈdɔnɐstaːk/"],
  ["Freitag", "Friday", "Day (der Freitag)", "/ˈfʁaɪ̯taːk/"],
  ["Samstag", "Saturday", "Day (der Samstag)", "/ˈzamstaːk/"],
  ["Samstagvormittag", "Saturday late morning", "Time (der)", "/ˈzamstaːkˈfoːɐ̯mɪtaːk/"],
  ["Sonntag", "Sunday", "Day (der Sonntag)", "/ˈzɔntaːk/"],
  ["Woche", "week", "Noun (die Woche)", "/ˈvɔxə/"],
  ["Wochenende", "weekend", "Noun (das Wochenende)", "/ˈvɔxn̩ˌʔɛndə/"],
  ["Tag", "day", "Noun (der Tag)", "/taːk/"],
  ["Tage", "days", "Noun (die Tage)", "/ˈtaːɡə/"],
  ["Monat", "month", "Noun (der Monat)", "/ˈmoːnat/"],
  ["Jahr", "year", "Noun (das Jahr)", "/jaːɐ̯/"],
  ["Jahre", "years", "Noun (die Jahre)", "/ˈjaːʁə/"],
  ["Uhr", "clock / watch / o'clock", "Noun (die Uhr)", "/uːɐ̯/"],
  ["Uhrzeit", "clock time / time of day", "Noun (die Uhrzeit)", "/ˈuːɐ̯t͡saɪ̯t/"],
  ["Viertel", "quarter (15 minutes)", "Noun (das Viertel)", "/ˈfɪʁtl̩/"],
  ["halb", "half (half-hour before the next hour)", "Time Word", "/halp/"],
  // Exam, Study & Everyday A1.1 Nouns
  ["Deutschland", "Germany", "Country (das)", "/ˈdɔɪ̯tʃlant/"],
  ["Österreich", "Austria", "Country (das)", "/ˈøːstəʁaɪ̯ç/"],
  ["Schweiz", "Switzerland", "Country (die)", "/ʃvaɪ̯t͡s/"],
  ["Indonesien", "Indonesia", "Country (das)", "/ɪndoˈneːzi̯ən/"],
  ["Berlin", "Berlin (capital of Germany)", "City", "/bɛʁˈliːn/"],
  ["München", "Munich", "City", "/ˈmʏnçən/"],
  ["Köln", "Cologne", "City", "/kœln/"],
  ["Hamburg", "Hamburg", "City", "/ˈhambʊʁk/"],
  ["Deutsch", "German (language)", "Language (das)", "/dɔɪ̯t͡ʃ/"],
  ["Englisch", "English (language)", "Language (das)", "/ˈɛŋlɪʃ/"],
  ["Sprachen", "languages", "Noun (die · plural)", "/ˈʃpʁaːxn̩/"],
  ["Name", "name", "Noun (der Name)", "/ˈnaːmə/"],
  ["Vorname", "first name", "Noun (der Vorname)", "/ˈfoːɐ̯naːmə/"],
  ["Nachname", "last name / surname", "Noun (der Nachname)", "/ˈnaːxnaːmə/"],
  ["Nachnamen", "last name (Accusative/Dative)", "Noun (der Nachname)", "/ˈnaːxnaːmən/"],
  ["Alter", "age", "Noun (das Alter)", "/ˈaltɐ/"],
  ["Land", "country / land", "Noun (das Land)", "/lant/"],
  ["Wohnort", "place of residence / city", "Noun (der Wohnort)", "/ˈvoːnʔɔʁt/"],
  ["Beruf", "profession / job", "Noun (der Beruf)", "/bəˈʁuːf/"],
  ["beruflich", "professionally / for work", "Adverb", "/bəˈʁuːflɪç/"],
  ["Hobby", "hobby", "Noun (das Hobby)", "/ˈhɔbi/"],
  ["Musik", "music", "Noun (die Musik)", "/muˈziːk/"],
  ["Student", "male university student", "Noun (der Student)", "/ʃtuˈdɛnt/"],
  ["Studentin", "female university student", "Noun (die Studentin)", "/ʃtuˈdɛntɪn/"],
  ["Lehrer", "male teacher", "Noun (der Lehrer)", "/ˈleːʁɐ/"],
  ["Lehrerin", "female teacher", "Noun (die Lehrerin)", "/ˈleːʁəʁɪn/"],
  ["Kurs", "course / class", "Noun (der Kurs)", "/kʊʁs/"],
  ["Schule", "school", "Noun (die Schule)", "/ˈʃuːlə/"],
  ["Arbeit", "work / job", "Noun (die Arbeit)", "/ˈaʁbaɪ̯t/"],
  ["Pause", "break / pause", "Noun (die Pause)", "/ˈpaʊ̯zə/"],
  ["Mann", "man / husband", "Noun (der Mann)", "/man/"],
  ["Frau", "woman / wife / Mrs. / Ms.", "Noun (die Frau)", "/fʁaʊ̯/"],
  ["Kinder", "children", "Noun (die · plural)", "/ˈkɪndɐ/"],
  ["Kindern", "children (Dative plural)", "Noun (die · plural Dat.)", "/ˈkɪndɐn/"],
  ["Familie", "family", "Noun (die Familie)", "/faˈmiːli̯ə/"],
  ["Oma", "grandma", "Noun (die Oma)", "/ˈoːma/"],
  ["Opa", "grandpa", "Noun (der Opa)", "/ˈoːpa/"],
  ["Freund", "male friend / boyfriend", "Noun (der Freund)", "/fʁɔɪ̯nt/"],
  ["Freundin", "female friend / girlfriend", "Noun (die Freundin)", "/ˈfʁɔɪ̯ndɪn/"],
  ["Nachbarn", "neighbor (Dat./Akk.)", "Noun (der Nachbar)", "/ˈnaxbaːɐ̯n/"],
  ["Haus", "house", "Noun (das Haus)", "/haʊ̯s/"],
  ["Hause", "home (nach Hause = homeward / zu Hause = at home)", "Noun Form", "/ˈhaʊ̯zə/"],
  ["Häuser", "houses", "Noun (die · plural)", "/ˈhɔɪ̯zɐ/"],
  ["Straße", "street", "Noun (die Straße)", "/ˈʃtʁaːsə/"],
  ["Bahnhof", "train station", "Noun (der Bahnhof)", "/ˈbaːnhoːf/"],
  ["Gleis", "train platform / track", "Noun (das Gleis)", "/ɡlaɪ̯s/"],
  ["Bus", "bus", "Noun (der Bus)", "/bʊs/"],
  ["Fuß", "foot (zu Fuß = on foot)", "Noun (der Fuß)", "/fuːs/"],
  ["Taxi", "taxi", "Noun (das Taxi)", "/ˈtaksi/"],
  ["Park", "park", "Noun (der Park)", "/paʁk/"],
  ["Kino", "cinema / movie theater", "Noun (das Kino)", "/ˈkiːno/"],
  ["Hotel", "hotel", "Noun (das Hotel)", "/hoˈtɛl/"],
  ["Zimmer", "room", "Noun (das Zimmer)", "/ˈt͡sɪmɐ/"],
  ["Wand", "wall", "Noun (die Wand)", "/vant/"],
  ["Bild", "picture / image", "Noun (das Bild)", "/bɪlt/"],
  ["Bildkarte", "picture card", "Noun (die Bildkarte)", "/ˈbɪltkaʁtə/"],
  ["Karte", "card / menu / map / ticket", "Noun (die Karte)", "/ˈkaʁtə/"],
  ["Frage", "question", "Noun (die Frage)", "/ˈfʁaːɡə/"],
  ["Bitte", "request", "Noun (die Bitte)", "/ˈbɪtə/"],
  ["Bitten", "requests / to ask", "Noun / Verb", "/ˈbɪtn̩/"],
  ["Satz", "sentence", "Noun (der Satz)", "/zat͡s/"],
  ["Wort", "word", "Noun (das Wort)", "/vɔʁt/"],
  ["Wörter", "words", "Noun (die · plural)", "/ˈvœʁtɐ/"],
  ["Buchstabieren", "to spell (alphabet letters)", "Verb", "/buːxʃtaˈbiːʁən/"],
  ["buchstabieren", "to spell", "Verb", "/buːxʃtaˈbiːʁən/"],
  ["Beispiel", "example", "Noun (das Beispiel)", "/ˈbaɪ̯ʃpiːl/"],
  ["Thema", "topic / theme", "Noun (das Thema)", "/ˈteːma/"],
  ["Bäckerei", "bakery", "Noun (die Bäckerei)", "/bɛkəˈʁaɪ̯/"],
  ["Café", "café / coffeehouse", "Noun (das Café)", "/kaˈfeː/"],
  ["Frühstück", "breakfast", "Noun (das Frühstück)", "/ˈfʁyːʃtʏk/"],
  ["Essen", "food / meal / eating", "Noun (das Essen)", "/ˈɛsn̩/"],
  ["Obst", "fruit", "Noun (das Obst)", "/oːpst/"],
  ["Brot", "bread", "Noun (das Brot)", "/bʁoːt/"],
  ["Apfel", "apple", "Noun (der Apfel)", "/ˈap͡fl̩/"],
  ["Äpfel", "apples", "Noun (die · plural)", "/ˈɛp͡fl̩/"],
  ["Zucker", "sugar", "Noun (der Zucker)", "/ˈt͡sʊkɐ/"],
  ["Milch", "milk", "Noun (die Milch)", "/mɪlç/"],
  ["Wein", "wine", "Noun (der Wein)", "/vaɪ̯n/"],
  ["Bier", "beer", "Noun (das Bier)", "/biːɐ̯/"],
  ["Saft", "juice", "Noun (der Saft)", "/zaft/"],
  ["Kuchen", "cake", "Noun (der Kuchen)", "/ˈkuːxn̩/"],
  ["Schokolade", "chocolate", "Noun (die Schokolade)", "/ʃokoˈlaːdə/"],
  ["Kartoffeln", "potatoes", "Noun (die · plural)", "/kaʁˈtɔfl̩n/"],
  ["Chips", "potato chips", "Noun (die · plural)", "/tʃɪps/"],
  ["Sardinen", "sardines", "Noun (die · plural)", "/zaʁˈdiːnən/"],
  ["Joghurt", "yogurt", "Noun (der/das Joghurt)", "/ˈjoːɡʊʁt/"],
  ["Gas", "carbonation / gas (mit Gas = sparkling)", "Noun (das Gas)", "/ɡaːs/"],
  ["Euro", "euro (currency)", "Noun (der Euro)", "/ˈɔɪ̯ʁo/"],
  ["Preis", "price", "Noun (der Preis)", "/pʁaɪ̯s/"],
  ["Tasche", "bag / pocket", "Noun (die Tasche)", "/ˈtaʃə/"],
  ["Geburtstag", "birthday", "Noun (der Geburtstag)", "/ɡəˈbuːɐ̯t͡staːk/"],
  ["Party", "party", "Noun (die Party)", "/ˈpaʁti/"],
  ["Grüße", "greetings / regards (Viele Grüße)", "Noun (die · plural)", "/ˈɡʁyːsə/"],
  ["Moment", "moment (Einen Moment = one moment)", "Noun (der Moment)", "/moˈmɛnt/"],
  ["Hören", "listening (Exam Part 1)", "Exam Skill", "/ˈhøːʁən/"],
  ["Lesen", "reading (Exam Part 2)", "Exam Skill", "/ˈleːzn̩/"],
  ["Schreiben", "writing (Exam Part 3)", "Exam Skill", "/ˈʃʁaɪ̯bn̩/"],
  ["Sprechen", "speaking (Exam Part 4)", "Exam Skill", "/ˈʃpʁɛçn̩/"],
  ["Achtung", "attention / caution", "Noun (die Achtung)", "/ˈaxtʊŋ/"],
  ["geöffnet", "open (store/door state)", "Adjective / Participle", "/ɡəˈʔœfnət/"],
  ["geschlossen", "closed", "Adjective / Participle", "/ɡəˈʃlɔsn̩/"],
  ["Richtig", "True / Correct", "Exam Label", "/ˈʁɪçtɪç/"],
  ["Falsch", "False / Incorrect", "Exam Label", "/falʃ/"],
  ["Fußball", "soccer / football", "Noun (der Fußball)", "/ˈfuːsbal/"],
  ["Regen", "rain", "Noun (der Regen)", "/ˈʁeːɡn̩/"],
  ["Schnee", "snow", "Noun (der Schnee)", "/ʃneː/"],
  ["Norden", "North", "Noun (der Norden)", "/ˈnɔʁdn̩/"],
  ["Teppich", "carpet / rug", "Noun (der Teppich)", "/ˈtɛpɪç/"],
  ["Motor", "engine / motor", "Noun (der Motor)", "/ˈmoːtoːɐ̯/"],
  ["Klasse", "class / great", "Noun (die Klasse)", "/ˈklasə/"],
  ["Rose", "rose", "Noun (die Rose)", "/ˈʁoːzə/"],
  ["Limone", "lime / lemon", "Noun (die Limone)", "/liˈmoːnə/"],
  ["Mädchen", "girl", "Noun (das Mädchen)", "/ˈmɛːtçən/"],
  ["Kindlein", "little child", "Noun (das Kindlein)", "/ˈkɪntlaɪ̯n/"],
  ["Instrument", "instrument", "Noun (das Instrument)", "/ɪnstʁuˈmɛnt/"],
  ["Baby", "baby", "Noun (das Baby)", "/ˈbeːbi/"],
  ["Gold", "gold", "Noun (das Gold)", "/ɡɔlt/"],
  ["Silber", "silver", "Noun (das Silber)", "/ˈzɪlbɐ/"],
  ["Blau", "blue", "Noun / Color", "/blaʊ̯/"],
  ["Theater", "theater", "Noun (das Theater)", "/teˈaːtɐ/"],
  ["Spaghetti", "spaghetti", "Noun (die · plural)", "/ʃpaˈɡɛti/"],
  ["Wien", "Vienna", "City", "/viːn/"],
  ["Baum", "tree", "Noun (der Baum)", "/baʊ̯m/"],
  ["Bäume", "trees", "Noun (die · plural)", "/ˈbɔɪ̯mə/"],
  // Extra Verbs & Infinitives
  ["heißen", "to be called / named", "Verb", "/ˈhaɪ̯sn̩/"],
  ["heiße", "am called (ich form of heißen)", "Verb (ich)", "/ˈhaɪ̯sə/"],
  ["heißt", "are/is called (du/er/sie/es form)", "Verb", "/haɪ̯st/"],
  ["kommen", "to come", "Verb", "/ˈkɔmən/"],
  ["komme", "come (ich form of kommen)", "Verb (ich)", "/ˈkɔmə/"],
  ["kommst", "come (du form of kommen)", "Verb (du)", "/kɔmst/"],
  ["kommt", "comes / arrives (er/sie/ihr form)", "Verb", "/kɔmt/"],
  ["wohnen", "to live / reside", "Verb", "/ˈvoːnən/"],
  ["wohne", "live (ich form of wohnen)", "Verb (ich)", "/ˈvoːnə/"],
  ["wohnst", "live (du form of wohnen)", "Verb (du)", "/voːnst/"],
  ["wohnt", "lives (er/sie/ihr form)", "Verb", "/voːnt/"],
  ["lernen", "to learn / study", "Verb", "/ˈlɛʁnən/"],
  ["lerne", "learn (ich form of lernen)", "Verb (ich)", "/ˈlɛʁnə/"],
  ["lernst", "learn (du form of lernen)", "Verb (du)", "/lɛʁnst/"],
  ["lernt", "learns (er/sie/ihr form)", "Verb", "/lɛʁnt/"],
  ["trinken", "to drink", "Verb", "/ˈtʁɪŋkn̩/"],
  ["trinke", "drink (ich form of trinken)", "Verb (ich)", "/ˈtʁɪŋkə/"],
  ["trinkst", "drink (du form of trinken)", "Verb (du)", "/tʁɪŋkst/"],
  ["trinkt", "drinks (er/sie/ihr form)", "Verb", "/tʁɪŋkt/"],
  ["möchte", "would like (polite desire)", "Modal Form", "/ˈmœçtə/"],
  ["möchtest", "would like (du form)", "Modal Form", "/ˈmœçtəst/"],
  ["möchten", "would like (wir/sie/Sie form)", "Modal Form", "/ˈmœçtn̩/"],
  ["brauchen", "to need", "Verb", "/ˈbʁaʊ̯xn̩/"],
  ["brauche", "need (ich form)", "Verb (ich)", "/ˈbʁaʊ̯xə/"],
  ["brauchst", "need (du form)", "Verb (du)", "/bʁaʊ̯xst/"],
  ["braucht", "needs (er/sie/ihr form)", "Verb", "/bʁaʊ̯xt/"],
  ["kaufen", "to buy", "Verb", "/ˈkaʊ̯fn̩/"],
  ["kaufe", "buy (ich form)", "Verb (ich)", "/ˈkaʊ̯fə/"],
  ["kaufst", "buy (du form)", "Verb (du)", "/kaʊ̯fst/"],
  ["kauft", "buys (er/sie/ihr form)", "Verb", "/kaʊ̯ft/"],
  ["machen", "to do / make", "Verb", "/ˈmaxn̩/"],
  ["mache", "do / make (ich form)", "Verb (ich)", "/ˈmaxə/"],
  ["machst", "do / make (du form)", "Verb (du)", "/maxst/"],
  ["macht", "does / makes (er/sie/ihr form)", "Verb", "/maxt/"],
  ["suchen", "to search / look for", "Verb", "/ˈzuːxn̩/"],
  ["suchen", "look for (wir/sie/Sie form)", "Verb", "/ˈzuːxn̩/"],
  ["kosten", "to cost", "Verb", "/ˈkɔstn̩/"],
  ["kostet", "costs (3rd person sg.)", "Verb", "/ˈkɔstət/"],
  ["spielen", "to play", "Verb", "/ˈʃpiːlən/"],
  ["spielt", "plays (er/sie/ihr form)", "Verb", "/ʃpiːlt/"],
  ["hören", "to hear / listen", "Verb", "/ˈhøːʁən/"],
  ["höre", "listen (ich form)", "Verb (ich)", "/ˈhøːʁə/"],
  ["beginnen", "to begin / start", "Verb", "/bəˈɡɪnən/"],
  ["beginne", "begin (ich form)", "Verb (ich)", "/bəˈɡɪnə/"],
  ["beginnt", "begins (er/sie/ihr form)", "Verb", "/bəˈɡɪnt/"],
  ["geben", "to give", "Verb", "/ˈɡeːbn̩/"],
  ["gibt", "gives (es gibt = there is)", "Verb", "/ɡiːpt/"],
  ["öffnen", "to open", "Verb", "/ˈœfnən/"],
  ["hängen", "to hang", "Verb", "/ˈhɛŋən/"],
  ["hängt", "hangs", "Verb", "/hɛŋt/"],
  ["liegen", "to lie (horizontal)", "Verb", "/ˈliːɡn̩/"],
  ["liegt", "lies", "Verb", "/liːkt/"],
  ["stehen", "to stand", "Verb", "/ˈʃteːən/"],
  ["steht", "stands", "Verb", "/ʃteːt/"],
  ["halten", "to stop / hold", "Verb", "/ˈhaltn̩/"],
  ["hält", "stops / holds (er/sie form)", "Verb", "/hɛlt/"],
  ["sitzen", "to sit", "Verb", "/ˈzɪt͡sn̩/"],
  ["stellen", "to put / place / ask (eine Frage stellen)", "Verb", "/ˈʃtɛlən/"],
  ["formulieren", "to formulate / phrase", "Verb", "/fɔʁmuˈliːʁən/"],
  ["wiederholen", "to repeat", "Verb", "/viːdɐˈhoːlən/"],
  ["sagen", "to say", "Verb", "/ˈzaːɡn̩/"],
  ["weiß", "know (ich/er/sie/es form of wissen)", "Verb", "/vaɪ̯s/"],
  ["tut", "does (Tut mir leid = I am sorry)", "Verb", "/tuːt/"],
  ["leid", "sorry (Tut mir leid)", "Adjective / Phrase", "/laɪ̯t/"],
  ["vorstellen", "to introduce (sich vorstellen)", "Separable Verb", "/ˈfoːɐ̯ʃtɛlən/"],
  ["bitten", "to ask politely / request", "Verb", "/ˈbɪtn̩/"],
  ["fährt", "departs / drives (er/sie/es form of fahren)", "Verb", "/fɛːɐ̯t/"],
  ["ab", "off / away / from (separable prefix or preposition)", "Prefix / Preposition", "/ap/"],
  ["ein", "in / into (separable prefix or article 'a')", "Prefix / Article", "/aɪ̯n/"],
  ["auf", "on / up / open (separable prefix or preposition)", "Prefix / Preposition", "/aʊ̯f/"],
  ["fern", "far / TV (separable prefix of fernsehen)", "Prefix", "/fɛʁn/"],
  // Extra grammar headings & labels
  ["Nominativ", "Nominative case (sentence subject)", "Grammar Case", "/ˈnoːminatiːf/"],
  ["Akkusativ", "Accusative case (direct object)", "Grammar Case", "/ˈakuzatiːf/"],
  ["Dativ", "Dative case (indirect object / static location)", "Grammar Case", "/ˈdaːtiːf/"],
  ["Genitiv", "Genitive case (possession)", "Grammar Case", "/ˈɡeːnitiːf/"],
  ["Maskulin", "Masculine gender (der)", "Grammar Gender"],
  ["Feminin", "Feminine gender (die)", "Grammar Gender"],
  ["Neutral", "Neuter gender (das)", "Grammar Gender"],
  ["Plural", "Plural (more than one)", "Grammar Number"],
  ["Artikel", "article (der, die, das, ein)", "Grammar Noun (der)"],
  ["Verben", "verbs", "Grammar Noun (die · pl.)"],
  ["Präpositionen", "prepositions", "Grammar Noun (die · pl.)"],
  ["Zahlen", "numbers", "Grammar Noun (die · pl.)"],
  ["Farben", "colors", "Grammar Noun (die · pl.)"],
  ["Trennbar", "separable (verb prefix)", "Grammar Label"],
  ["Untrennbar", "inseparable (verb prefix)", "Grammar Label"],
  ["Vorfeld", "Position 1 before the verb in main clauses", "Grammar Term (das)"],
  ["Mittelfeld", "Middle section after the conjugated verb", "Grammar Term (das)"],
  ["Wechselpräpositionen", "two-way prepositions (Wo? Dative vs. Wohin? Accusative)", "Grammar Term (die)"],
  ["Hochdeutsch", "Standard High German", "Noun (das)"],
  ["Eszett", "German letter ß (sharp 'ss' sound)", "Letter Name (das)"],
  ["Umlaut", "vowel sound shift (ä, ö, ü)", "Linguistics Noun (der)"],
  ["Üpsilon", "German name for the letter Y", "Letter Name (das)"],
  ["Alltag", "everyday life / daily routine", "Noun (der Alltag)", "/ˈaltaːk/"],
  ["Alltagsnomen", "everyday nouns", "Grammar Noun (die · pl.)"],
  ["Begrüßung", "greeting / salutation", "Noun (die Begrüßung)", "/bəˈɡʁyːsʊŋ/"],
  ["Vorstellung", "introduction (sich vorstellen)", "Noun (die Vorstellung)", "/ˈfoːɐ̯ʃtɛlʊŋ/"],
  ["Informationen", "information / details", "Noun (die · plural)", "/ɪnfɔʁmaˈt͡si̯oːnən/"],
  ["Modalverben", "modal verbs (können, müssen, dürfen, wollen)", "Grammar Noun (die · pl.)"],
  ["Possessivartikel", "possessive articles (mein, dein, sein, ihr, unser, euer)", "Grammar Noun"],
  ["Präsens", "present tense", "Grammar Tense (das)"],
  ["Satzbau", "sentence structure / word order", "Grammar Noun (der)"],
  ["besuche", "visit (ich form of besuchen)", "Verb (ich)", "/bəˈzuːxə/"],
  ["besuchen", "to visit", "Verb", "/bəˈzuːxn̩/"],
  ["einmal", "once (noch einmal = one more time)", "Adverb", "/ˈaɪ̯nmaːl/"],
  ["früh", "early", "Adjective / Adverb", "/fʁyː/"],
  ["warm", "warm", "Adjective", "/vaʁm/"],
  ["Anna", "Anna (German given name)", "Name"],
  ["Lukas", "Lukas (German given name)", "Name"],
  ["Peter", "Peter (German given name)", "Name"],
  ["Sara", "Sara (given name)", "Name"],
  ["Tom", "Tom (given name)", "Name"],
  ["Brötchen", "bread roll", "Noun (das Brötchen)", "/ˈbʁøːtçən/"],
  ["Zeit", "time", "Noun (die Zeit)", "/t͡saɪ̯t/"],
  ["Stuhl", "chair", "Noun (der Stuhl)", "/ʃtuːl/"],
  ["Stühle", "chairs", "Noun (die · plural)", "/ˈʃtyːlə/"],
  ["Vater", "father", "Noun (der Vater)", "/ˈfaːtɐ/"],
  ["Väter", "fathers", "Noun (die · plural)", "/ˈfɛːtɐ/"],
  ["Mutter", "mother", "Noun (die Mutter)", "/ˈmʊtɐ/"],
  ["Mütter", "mothers", "Noun (die · plural)", "/ˈmʏtɐ/"],
  ["Bruder", "brother", "Noun (der Bruder)", "/ˈbʁuːdɐ/"],
  ["Brüder", "brothers", "Noun (die · plural)", "/ˈbʁyːdɐ/"],
  ["Tochter", "daughter", "Noun (die Tochter)", "/ˈtɔxtɐ/"],
  ["Töchter", "daughters", "Noun (die · plural)", "/ˈtœçtɐ/"],
  ["Sohn", "son", "Noun (der Sohn)", "/zoːn/"],
  ["Söhne", "sons", "Noun (die · plural)", "/ˈzøːnə/"],
  ["Glas", "glass", "Noun (das Glas)", "/ɡlaːs/"],
  ["Gläser", "glasses", "Noun (die · plural)", "/ˈɡlɛːzɐ/"],
  ["Sack", "sack / bag", "Noun (der Sack)", "/zak/"],
  ["Säcke", "sacks / bags", "Noun (die · plural)", "/ˈzɛkə/"],
  ["Zug", "train", "Noun (der Zug)", "/t͡suːk/"],
  ["Züge", "trains", "Noun (die · plural)", "/ˈt͡syːɡə/"],
  ["Schluss", "end / closing", "Noun (der Schluss)", "/ʃlʊs/"],
  ["Anrede", "salutation / greeting in a letter or email", "Noun (die Anrede)"],
  ["Gruß", "greeting / closing in a letter or email", "Noun (der Gruß)", "/ɡʁuːs/"],
  ["Freundlichen", "friendly / kind (Mit freundlichen Grüßen)", "Adjective (inflected)"],
  ["Mit", "with", "Preposition (Dative)", "/mɪt/"],
  ["Sehr", "very / dear (in formal letters: Sehr geehrte...)", "Adverb", "/zeːɐ̯/"],
  ["geehrte", "honored / dear (formal salutation)", "Adjective"],
  ["Damen", "ladies", "Noun (die · plural)"],
  ["Herren", "gentlemen", "Noun (die · plural)"],
  ["Liebe", "dear (feminine/plural informal salutation)", "Adjective"],
  ["Lieber", "dear (masculine informal salutation)", "Adjective"],
  ["rauchen", "to smoke", "Verb", "/ˈʁaʊ̯xn̩/"],
  ["bis", "until / to (Montag bis Samstag)", "Preposition", "/bɪs/"],
  ["sechs", "six (6)", "Number", "/zɛks/"],
  ["achtzehn", "eighteen (18)", "Number", "/ˈaxtt͡seːn/"],
  ["neunzehn", "nineteen (19)", "Number", "/ˈnɔɪ̯nt͡seːn/"],
  ["vier", "four (4)", "Number", "/fiːɐ̯/"],
  ["sieben", "seven (7)", "Number", "/ˈziːbn̩/"],
  ["acht", "eight (8)", "Number", "/axt/"],
  ["neun", "nine (9)", "Number", "/nɔɪ̯n/"],
  ["zehn", "ten (10)", "Number", "/t͡seːn/"],
  ["elf", "eleven (11)", "Number", "/ɛlf/"],
  ["zwölf", "twelve (12)", "Number", "/t͡svœlf/"],
];

for (const [w, en, pos, ipa] of CORE_DE_ENTRIES) {
  addDeEntry(w, en, pos, ipa, true);
}

// 2. Index A1_1_LEXICON
for (const item of A1_1_LEXICON) {
  const artLabel = item.article ? `${item.article} ${item.word}` : item.word;
  const gLabel =
    item.gender === "m"
      ? "Masculine Noun"
      : item.gender === "f"
        ? "Feminine Noun"
        : item.gender === "n"
          ? "Neuter Noun"
          : "Noun";
  addDeEntry(item.word, `${item.en} (${artLabel}, pl. ${item.plural})`, gLabel, item.ipa, true);
  if (item.plural && item.plural !== "—" && !item.plural.includes(" ")) {
    addDeEntry(item.plural, `${item.en} (plural of "${item.word}")`, `Plural Noun (die ${item.plural})`, item.ipa);
  }
}

// 3. Index A1_1_UNITS phrases & tokens
for (const unit of A1_1_UNITS) {
  for (const phrase of unit.phrases) {
    for (const token of phrase.tokens) {
      const cleanedWhole = cleanWordToken(token.text);
      const roleLabel =
        token.gender && token.gender !== "none"
          ? `${token.role} (${token.gender.toUpperCase()})`
          : token.role;
      addDeEntry(cleanedWhole, token.gloss, `A1.1 · ${roleLabel}`, token.ipa);

      const parts = cleanedWhole.split(/\s+/);
      if (parts.length > 1) {
        for (const p of parts) {
          const pw = cleanWordToken(p);
          if (pw && !deMap.has(pw.toLowerCase())) {
            addDeEntry(pw, `${token.gloss} (in "${cleanedWhole}")`, `A1.1 · ${roleLabel}`);
          }
        }
      }
    }
  }
}

// 4. Index VERB_CONJUGATIONS
for (const verb of VERB_CONJUGATIONS) {
  addDeEntry(verb.infinitive, verb.meaning, `${verb.group} verb infinitive`, undefined, true);
  const formMap: Array<[string, string]> = [
    ["ich", verb.forms.ich],
    ["du", verb.forms.du],
    ["er/sie/es", verb.forms.erSieEs],
    ["wir", verb.forms.wir],
    ["ihr", verb.forms.ihr],
    ["sie/Sie", verb.forms.sieSie],
  ];
  for (const [subj, formText] of formMap) {
    const mainWord = cleanWordToken(formText.replace(/\.\.\./g, " ").split(/\s+/)[0] ?? "");
    if (mainWord) {
      addDeEntry(
        mainWord,
        `${verb.meaning} (${subj} form of ${verb.infinitive})`,
        `Conjugated Verb`
      );
    }
  }
}

// 5. Index POSSESSIVE_MATRIX
for (const row of POSSESSIVE_MATRIX) {
  const cases = [
    ["Nominative", row.nom],
    ["Accusative", row.akk],
    ["Dative", row.dat],
  ] as const;
  for (const [caseName, forms] of cases) {
    for (const [genderKey, rawVal] of Object.entries(forms)) {
      for (const variant of rawVal.split("/")) {
        const w = cleanWordToken(variant);
        if (w) {
          addDeEntry(w, `${row.gloss} (${caseName} ${genderKey.toUpperCase()})`, "Possessive Article");
        }
      }
    }
  }
}

// 6. Index PREPOSITION_GROUPS, PREFIX_CATEGORIES, NUMBERS, CLOCKS, COLORS, OPPOSITES, ALPHABET, PHONEME_DRILLS
for (const group of PREPOSITION_GROUPS) {
  for (const item of group.items) {
    for (const part of item.de.split("/")) {
      const w = cleanWordToken(part);
      if (w) addDeEntry(w, `${item.en} (${group.title})`, "Preposition", undefined, true);
    }
  }
}

for (const cat of PREFIX_CATEGORIES) {
  for (const item of cat.items) {
    addDeEntry(item.example, `${item.gloss} (${cat.type})`, "Prefixed Verb", undefined, true);
  }
}

for (const num of GERMAN_NUMBERS_CARDS) {
  const base = cleanWordToken(num.de.replace(/\(ein\)/g, "ein"));
  addDeEntry(base, `number ${num.n}`, "Cardinal Number", undefined, true);
  if (num.n === 100) addDeEntry("hundert", "number 100 (short for einhundert)", "Cardinal Number");
  addDeEntry(num.ordinal, `${num.n}th (ordinal number)`, "Ordinal Number", undefined, true);
}

for (const c of COLOR_PALETTE_VOCAB) {
  for (const part of c.de.split("/")) {
    addDeEntry(cleanWordToken(part), `${c.en} (color)`, "Color Adjective", undefined, true);
  }
}

for (const pair of OPPOSITE_ADJECTIVES) {
  addDeEntry(pair.a, `${pair.enA} (opposite: ${pair.b})`, "Adjective", undefined, true);
  addDeEntry(pair.b, `${pair.enB} (opposite: ${pair.a})`, "Adjective", undefined, true);
}

for (const letter of GERMAN_ALPHABET) {
  addDeEntry(
    letter.exampleWord,
    letter.exampleGloss,
    `Alphabet Example (${letter.letter})`,
    letter.exampleIpa
  );
  addDeEntry(letter.germanName, `German spoken name for letter "${letter.letter}"`, "Alphabet Name", letter.ipa);
}

for (const drill of A1_1_PHONEME_DRILLS) {
  for (const sw of drill.sampleWords) {
    addDeEntry(sw.de, sw.en, `Phoneme Example (${drill.symbol})`, sw.ipa);
  }
}

for (const pat of SENTENCE_PATTERNS) {
  for (const slot of pat.slots) {
    addDeEntry(slot.text, slot.gloss, `Sentence Slot (${slot.role})`);
  }
}

for (const sc of SENTENCE_SCENARIOS) {
  for (const o of sc.objects) {
    for (const part of o.text.split(/\s+/)) {
      addDeEntry(part, o.gloss, "Scenario Word");
    }
  }
}

for (const clock of CLOCK_TIMES) {
  for (const phrase of [clock.germanFormal, clock.germanColloquial]) {
    for (const raw of phrase.split(/\s+/)) {
      const w = cleanWordToken(raw);
      if (w && !deMap.has(w.toLowerCase())) {
        addDeEntry(w, `${clock.english} (used in "${phrase}")`, "Clock Time Word");
      }
    }
  }
}

// 7. Seed Common English Site & Study Words (instant offline English meanings + DE translations)
const CORE_EN_ENTRIES: Array<[string, string, string?, string?]> = [
  ["curriculum", "Structured course of lessons and study units", "Noun", "der Lehrplan"],
  ["grammar", "System of rules showing how words and sentences work", "Noun", "die Grammatik"],
  ["lab", "Interactive practice workspace or laboratory", "Noun", "das Labor"],
  ["alphabet", "Set of letters (A–Z, Ä, Ö, Ü, ß) used in a language", "Noun", "das Alphabet"],
  ["vocabulary", "Collection of words known and used in a language", "Noun", "der Wortschatz"],
  ["exam", "Formal test checking language skills and knowledge", "Noun", "die Prüfung"],
  ["guide", "Helpful overview explaining steps and key rules", "Noun", "der Leitfaden"],
  ["speaking", "Producing spoken words and conversation aloud", "Noun / Verb", "sprechen"],
  ["check", "Quick verification or assessment of accuracy", "Noun / Verb", "die Kontrolle"],
  ["listening", "Paying attention to spoken audio or announcements", "Noun / Verb", "das Hören"],
  ["reading", "Understanding written signs, messages, and texts", "Noun / Verb", "das Lesen"],
  ["writing", "Composing forms, emails, or sentences on paper/screen", "Noun / Verb", "das Schreiben"],
  ["pronunciation", "How a word or sound is spoken aloud clearly", "Noun", "die Aussprache"],
  ["articulation", "Physical lip, tongue, and airflow shape making a sound", "Noun", "die Artikulation"],
  ["phoneme", "Distinct speech sound that distinguishes words", "Noun", "das Phonem"],
  ["sound", "Audible vibration or voice produced when speaking", "Noun", "der Ton"],
  ["engine", "Software or voice system powering speech playback", "Noun", "die Maschine"],
  ["local", "Running directly on your own device without cloud calls", "Adjective", "lokal"],
  ["browser", "Web application used to open and interact with websites", "Noun", "der Browser"],
  ["offline", "Working cleanly without requiring an internet connection", "Adjective", "offline"],
  ["voice", "Human or synthesized speech sound used for speaking", "Noun", "die Stimme"],
  ["speed", "How fast or slow spoken audio plays", "Noun", "das Tempo"],
  ["normal", "Standard everyday speaking pace (1.0x)", "Adjective", "normal"],
  ["slow", "Reduced learner pace (0.75x) for clear sound perception", "Adjective", "langsam"],
  ["unit", "Self-contained lesson module on a core topic", "Noun", "die Einheit"],
  ["lesson", "Focused study session teaching specific phrases and rules", "Noun", "die Lektion"],
  ["completed", "Marked as finished and practiced", "Adjective", "fertig"],
  ["complete", "Finish or mark a unit as done", "Verb / Adjective", "beenden"],
  ["mastered", "Learned thoroughly and remembered confidently", "Adjective"],
  ["progress", "Tracked learning advancement across units and words", "Noun", "der Fortschritt"],
  ["streak", "Consecutive days of active study practice", "Noun"],
  ["words", "Individual units of language carrying meaning", "Noun (Plural)", "die Wörter"],
  ["word", "Single unit of meaning in speech or writing", "Noun", "das Wort"],
  ["phrase", "Short natural group of words used together", "Noun", "der Satz"],
  ["sentence", "Complete grammatical statement or question", "Noun", "der Satz"],
  ["meaning", "What a word or expression signifies in English", "Noun", "die Bedeutung"],
  ["english", "The English language used for translations and guides", "Adjective / Noun", "Englisch"],
  ["german", "The German language (Deutsch)", "Adjective / Noun", "Deutsch"],
  ["article", "Word before a noun showing gender and case (der, die, das, ein)", "Noun", "der Artikel"],
  ["noun", "Naming word for a person, place, object, or idea (always capitalized in German)", "Noun", "das Nomen"],
  ["verb", "Action or state word (conjugates to match the subject)", "Noun", "das Verb"],
  ["adjective", "Word describing a quality of a noun (size, color, mood)", "Noun", "das Adjektiv"],
  ["preposition", "Connecting word showing time, place, or direction (mit, für, in)", "Noun", "die Präposition"],
  ["subject", "Who or what performs the verb action (Nominative)", "Noun", "das Subjekt"],
  ["object", "Person or thing receiving the verb action", "Noun", "das Objekt"],
  ["masculine", "Grammatical gender using der / den / dem", "Adjective", "maskulin"],
  ["feminine", "Grammatical gender using die / der", "Adjective", "feminin"],
  ["neuter", "Grammatical gender using das / dem", "Adjective", "neutral"],
  ["plural", "More than one item (always uses definite article die in Nom./Akk.)", "Noun / Adj.", "der Plural"],
  ["nominative", "Base subject case answering 'Who?' or 'What?'", "Grammar Case", "der Nominativ"],
  ["accusative", "Direct object case where masculine der -> den and ein -> einen", "Grammar Case", "der Akkusativ"],
  ["dative", "Indirect object or static location case (dem / der / den + -n)", "Grammar Case", "der Dativ"],
  ["conjugation", "Changing a verb ending to fit ich, du, er/sie, wir, ihr, Sie", "Noun", "die Konjugation"],
  ["separable", "Verb whose stressed prefix splits off to the end of main clauses", "Adjective", "trennbar"],
  ["inseparable", "Verb whose unstressed prefix never splits from the verb", "Adjective", "untrennbar"],
  ["modal", "Helper verb expressing ability, permission, need, or wish (kann, muss, darf)", "Adjective"],
  ["order", "Arrangement of words in a sentence (e.g., V2 rule)", "Noun", "die Ordnung"],
  ["position", "Specific slot a word occupies inside a clause", "Noun", "die Position"],
  ["question", "Sentence asking for information or a Yes/No answer", "Noun", "die Frage"],
  ["answer", "Reply or solution to a question", "Noun / Verb", "die Antwort"],
  ["example", "Sample phrase illustrating a rule or word in real use", "Noun", "das Beispiel"],
  ["practice", "Repeat and test yourself actively to build skill", "Noun / Verb", "üben"],
  ["exercise", "Short interactive drill to verify understanding", "Noun", "die Übung"],
  ["exercises", "Multiple practice drills in a lesson", "Noun (Plural)", "die Übungen"],
  ["quick", "Fast and focused", "Adjective", "schnell"],
  ["tips", "Practical advice and memory shortcuts", "Noun (Plural)", "die Tipps"],
  ["tip", "Useful piece of practical advice", "Noun", "der Tipp"],
  ["mistakes", "Common errors to watch out for and avoid", "Noun (Plural)", "die Fehler"],
  ["preparation", "Getting ready systematically before an exam", "Noun", "die Vorbereitung"],
  ["orientation", "Clear introductory overview of how something works", "Noun"],
  ["checklist", "Step-by-step list of readiness goals to tick off", "Noun"],
  ["studio", "Dedicated interactive learning workspace", "Noun", "das Studio"],
  ["hover", "Move the cursor gently over a word without clicking", "Verb"],
  ["lookup", "Instant dictionary meaning and audio check", "Noun"],
  ["coffee", "Roasted bean hot drink", "Noun", "der Kaffee"],
  ["water", "Clear drinking liquid", "Noun", "das Wasser"],
  ["tea", "Steeped leaf hot drink", "Noun", "der Tee"],
  ["pretzel", "Baked twisted salted pastry", "Noun", "die Brezel"],
  ["bread", "Baked loaf or roll", "Noun", "das Brot"],
  ["table", "Piece of furniture with a flat top", "Noun", "der Tisch"],
  ["chair", "Seat for one person", "Noun", "der Stuhl"],
  ["lamp", "Device giving light", "Noun", "die Lampe"],
  ["book", "Bound pages to read", "Noun", "das Buch"],
  ["window", "Glass opening in a wall", "Noun", "das Fenster"],
  ["apartment", "Set of residential rooms to live in", "Noun", "die Wohnung"],
  ["train", "Connected rail cars for travel", "Noun", "der Zug"],
  ["office", "Room or building where people work", "Noun", "das Büro"],
  ["newspaper", "Daily printed news publication", "Noun", "die Zeitung"],
  ["bill", "Written total amount to pay at a café or restaurant", "Noun", "die Rechnung"],
  ["brother", "Male sibling", "Noun", "der Bruder"],
  ["sister", "Female sibling", "Noun", "die Schwester"],
  ["father", "Male parent", "Noun", "der Vater"],
  ["mother", "Female parent", "Noun", "die Mutter"],
  ["child", "Young human being", "Noun", "das Kind"],
  ["children", "More than one child", "Noun (Plural)", "die Kinder"],
  ["daughter", "Female child of parents", "Noun", "die Tochter"],
  ["son", "Male child of parents", "Noun", "der Sohn"],
  ["job", "Paid occupation or work role", "Noun", "der Job"],
  ["elephant", "Large mammal with a trunk", "Noun", "der Elefant"],
  ["bottle", "Glass or plastic liquid container", "Noun", "die Flasche"],
  ["cup", "Small handled drinking vessel", "Noun", "die Tasse"],
  ["glass", "Clear drinking container", "Noun", "das Glas"],
  ["piece", "Portion or slice cut from something", "Noun", "das Stück"],
  ["bag", "Soft container or packet", "Noun", "die Tüte"],
  ["sack", "Large woven or paper storage bag", "Noun", "der Sack"],
  ["can", "Sealed metal food tin", "Noun", "die Dose"],
  ["apple", "Crisp sweet orchard fruit", "Noun", "der Apfel"],
  ["apples", "More than one apple", "Noun (Plural)", "die Äpfel"],
  ["street", "Public paved road in a town", "Noun", "die Straße"],
  ["house", "Building where people live", "Noun", "das Haus"],
  ["time", "Hour, minute, or period on a clock or calendar", "Noun", "die Zeit"],
  ["clock", "Device measuring hours and minutes", "Noun", "die Uhr"],
  ["today", "This present day", "Adverb", "heute"],
  ["tomorrow", "The day after today", "Adverb", "morgen"],
  ["hello", "Friendly greeting", "Greeting", "hallo"],
  ["please", "Polite word when making a request", "Adverb", "bitte"],
  ["thanks", "Expression of gratitude", "Noun", "danke"],
  ["yes", "Affirmative reply", "Adverb", "ja"],
  ["no", "Negative reply", "Adverb", "nein"],
  ["read", "Look at and understand written words", "Verb", "lesen"],
  ["eat", "Chew and swallow food", "Verb", "essen"],
  ["drink", "Swallow a liquid", "Verb", "trinken"],
  ["speak", "Say words aloud", "Verb", "sprechen"],
  ["learn", "Acquire new knowledge or skill", "Verb", "lernen"],
  ["work", "Perform a job or effort", "Verb / Noun", "arbeiten"],
  ["buy", "Purchase with money", "Verb", "kaufen"],
  ["open", "Unclosed or unlock", "Adjective / Verb", "offen"],
  ["closed", "Shut or not open for business", "Adjective", "geschlossen"],
  ["big", "Large in size", "Adjective", "groß"],
  ["small", "Little in size", "Adjective", "klein"],
  ["hot", "High temperature", "Adjective", "heiß"],
  ["cold", "Low temperature", "Adjective", "kalt"],
  ["clear", "Easy to see, hear, or understand", "Adjective", "klar"],
  ["simple", "Straightforward and easy to follow", "Adjective", "einfach"],
  ["daily", "Happening every day", "Adjective", "täglich"],
  ["routine", "Regular daily sequence of habits", "Noun", "die Routine"],
  ["numbers", "Counting digits and values (0–100)", "Noun (Plural)", "die Zahlen"],
  ["colors", "Visual hues like red, blue, green", "Noun (Plural)", "die Farben"],
  ["opposites", "Pairs of contrasting meanings (hot/cold)", "Noun (Plural)", "die Gegenteile"],
  ["possessive", "Showing ownership (my, your, his, our)", "Adjective"],
  ["prepositions", "Connecting location/time words (in, mit, für)", "Noun (Plural)", "die Präpositionen"],
  ["listen", "Play spoken audio to hear pronunciation", "Verb", "hören"],
  ["record", "Capture microphone audio for evaluation", "Verb", "aufnehmen"],
  ["next", "Following item in sequence", "Adjective", "nächste"],
  ["previous", "Preceding item before the current one", "Adjective", "vorherige"],
  ["close", "Dismiss or shut", "Verb", "schließen"],
  ["a", "Indefinite article referring to one unspecified thing", "English Article", "ein / eine"],
  ["an", "Indefinite article used before a vowel sound", "English Article", "ein / eine"],
  ["the", "Definite article referring to a specific noun", "English Article", "der / die / das"],
  ["in", "Inside a place, period, or language", "English Preposition", "in"],
  ["on", "Supported by a surface or occurring at a day/event", "English Preposition", "auf / an"],
  ["at", "In a specific location or clock time", "English Preposition", "an / um"],
  ["to", "Expressing direction, purpose, or infinitive verb", "English Preposition", "zu / nach"],
  ["for", "Intended to belong to or support someone/something", "English Preposition", "für"],
  ["of", "Expressing belonging, part, or relation", "English Preposition", "von"],
  ["with", "Accompanied by or using", "English Preposition", "mit"],
  ["from", "Indicating origin or starting point", "English Preposition", "aus / von"],
  ["by", "Identifying agent, means, or proximity", "English Preposition", "bei / mit"],
  ["as", "Used in the role or comparison of", "English Preposition / Conj."],
  ["and", "Connecting words, clauses, or items together", "English Conjunction", "und"],
  ["or", "Linking alternatives or choices", "English Conjunction", "oder"],
  ["but", "Introducing a contrast or exception", "English Conjunction", "aber"],
  ["not", "Expressing negation", "English Adverb", "nicht"],
  ["if", "Introducing a condition", "English Conjunction"],
  ["is", "Third-person singular present tense of 'be'", "English Verb", "ist"],
  ["are", "Present tense plural or 'you' form of 'be'", "English Verb", "sind / bist"],
  ["was", "Past tense singular of 'be'", "English Verb", "war"],
  ["were", "Past tense plural of 'be'", "English Verb", "waren"],
  ["be", "Exist or occur", "English Verb", "sein"],
  ["has", "Third-person singular present of 'have'", "English Verb", "hat"],
  ["have", "Possess or hold", "English Verb", "haben"],
  ["can", "Be able to or permitted to", "English Modal", "kann"],
  ["will", "Expressing future tense or intention", "English Auxiliary"],
  ["must", "Be obliged or required to", "English Modal", "muss"],
  ["should", "Used to indicate duty or good advice", "English Modal", "soll"],
  ["this", "Referring to a close or just-mentioned item", "English Determiner"],
  ["that", "Referring to a specific thing or clause", "English Determiner"],
  ["any", "One or some, no matter which", "English Determiner"],
  ["all", "Every one or the whole amount", "English Determiner", "alle"],
  ["some", "An unspecified amount or number", "English Determiner"],
  ["many", "A large number of", "English Determiner", "viele"],
  ["you", "Addressing the learner directly", "English Pronoun", "du / Sie"],
  ["your", "Belonging to you", "English Possessive", "dein / Ihr"],
  ["we", "The speaker/writer and others together", "English Pronoun", "wir"],
  ["our", "Belonging to us", "English Possessive", "unser"],
  ["it", "Referring to an object, concept, or situation", "English Pronoun", "es"],
  ["what", "Asking for specific information", "English Question Word", "was"],
  ["when", "Asking at what time or under what condition", "English Question Word", "wann"],
  ["where", "Asking in or to what place", "English Question Word", "wo"],
  ["which", "Asking to choose from a set", "English Question Word", "welche"],
  ["how", "Asking in what manner or degree", "English Question Word", "wie"],
  ["why", "Asking for the reason or cause", "English Question Word", "warum"],
  ["who", "Asking which person", "English Question Word", "wer"],
  ["click", "Press a button or word with the mouse", "English Verb"],
  ["tap", "Touch briefly on a touchscreen", "English Verb"],
  ["hold", "Press and keep touching for a moment", "English Verb", "halten"],
  ["move", "Shift cursor or position across the screen", "English Verb"],
  ["hear", "Perceive spoken sound with your ears", "English Verb", "hören"],
  ["see", "Notice or observe visually", "English Verb", "sehen"],
  ["show", "Display clearly on screen", "English Verb"],
  ["say", "Speak words aloud", "English Verb", "sagen"],
  ["ask", "Put a question to someone", "English Verb", "fragen"],
  ["name", "Word by which a person or thing is known", "English Noun", "der Name"],
  ["day", "24-hour period or daytime", "English Noun", "der Tag"],
  ["days", "Multiple 24-hour periods", "English Noun (Plural)", "die Tage"],
  ["one", "Single item or the number 1", "English Number", "eins"],
  ["two", "The number 2", "English Number", "zwei"],
  ["three", "The number 3", "English Number", "drei"],
  ["four", "The number 4", "English Number", "vier"],
  ["five", "The number 5", "English Number", "fünf"],
  ["six", "The number 6", "English Number", "sechs"],
  ["step", "One stage in an ordered process", "English Noun"],
  ["part", "Distinct section of an exam or lesson", "English Noun"],
  ["round", "Single turn or section in speaking practice", "English Noun"],
  ["card", "Compact prompt or info panel", "English Noun", "die Karte"],
  ["clear", "Easy to understand or remove clutter", "English Adjective", "klar"],
  ["short", "Brief in length or duration", "English Adjective", "kurz"],
  ["long", "Extended in length or duration", "English Adjective", "lang"],
  ["right", "Correct or opposite of left", "English Adjective", "richtig"],
  ["start", "Begin an action or section", "English Verb / Noun", "beginnen"],
  ["try", "Attempt or test something", "English Verb"],
  ["use", "Apply or employ for a task", "English Verb"],
  ["test", "Check knowledge or performance", "English Verb / Noun"],
  ["run", "Execute or launch an action", "English Verb"],
];

for (const [w, en, pos, deHint] of CORE_EN_ENTRIES) {
  addEnEntry(w, en, pos ?? "English", deHint);
}

// Known English stopwords so context-detection distinguishes English prose vs German examples accurately
const ENGLISH_CONTEXT_WORDS = new Set([
  "the", "and", "that", "this", "with", "from", "your", "you", "for", "are", "was", "were",
  "have", "has", "when", "what", "where", "which", "how", "why", "who", "not", "but", "can",
  "could", "would", "should", "will", "into", "about", "after", "before", "always", "never",
  "usually", "notice", "click", "press", "hear", "read", "listen", "speak", "answer", "question",
  "example", "sentence", "sentences", "means", "meaning", "english", "german", "always", "only",
  "between", "every", "word", "words", "letter", "letters", "sound", "sounds", "noun", "nouns",
  "verb", "verbs", "gender", "article", "articles", "plural", "singular", "case", "form",
  "ending", "endings", "prefix", "rule", "tips", "part", "round", "exam", "points",
]);

const GERMAN_CONTEXT_WORDS = new Set([
  "ich", "du", "er", "sie", "es", "wir", "ihr", "der", "die", "das", "den", "dem", "ein",
  "eine", "einen", "einem", "einer", "kein", "keine", "keinen", "und", "oder", "aber", "sondern",
  "nicht", "mit", "für", "aus", "bei", "nach", "von", "zu", "zum", "zur", "um", "am", "im",
  "ins", "bin", "bist", "ist", "sind", "habe", "hast", "hat", "haben", "heiße", "heißt",
  "komme", "kommt", "wohne", "wohnt", "trinke", "trinkst", "möchte", "kaufe", "gehe", "sehe",
  "heute", "morgen", "jetzt", "bitte", "danke", "uhr", "tag", "euro", "guten", "hallo",
  "warum", "wann", "wie", "woher", "wohin", "wer", "was", "sehr", "gut", "gern", "schon",
]);

// Words that are German articles/grammar keys even inside English sentences ("Notice how der Kaffee...")
const ALWAYS_GERMAN_PRIORITY = new Set([
  "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer",
  "kein", "keine", "keinen", "keinem", "ich", "du", "er", "sie", "wir", "ihr",
  "mein", "meine", "meinen", "meinem", "dein", "deine", "deinen", "sein", "seine",
  "unser", "unsere", "euer", "eure", "mit", "für", "aus", "bei", "nach", "von", "zu",
  "zum", "zur", "im", "am", "ins", "ans", "und", "nicht", "bitte", "danke", "uhr",
]);

function inferContextMetrics(contextSentence: string): { enHits: number; deHits: number } {
  const tokens = contextSentence
    .toLowerCase()
    .split(/[\s,.;:!?()'"„“/–-]+/)
    .filter(Boolean);

  let enHits = 0;
  let deHits = 0;

  for (const t of tokens) {
    if (ENGLISH_CONTEXT_WORDS.has(t)) enHits += 1;
    if (GERMAN_CONTEXT_WORDS.has(t) || deMap.has(t) || /[äöüß]/.test(t)) deHits += 1;
  }

  return { enHits, deHits };
}

function inferContextLang(contextSentence: string, explicitLangHint?: "de" | "en" | null): "de" | "en" {
  if (explicitLangHint === "de") return "de";
  if (explicitLangHint === "en") return "en";

  const { enHits, deHits } = inferContextMetrics(contextSentence);
  if (deHits > enHits) return "de";
  return "en";
}

function tryGermanCompoundNumber(word: string): InternalEntry | null {
  const lower = word.toLowerCase();
  const units: Record<string, number> = {
    ein: 1, eins: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9,
  };
  const tens: Record<string, number> = {
    zwanzig: 20, dreißig: 30, vierzig: 40, fünfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90,
  };

  for (const [uWord, uVal] of Object.entries(units)) {
    for (const [tWord, tVal] of Object.entries(tens)) {
      if (lower === `${uWord}und${tWord}`) {
        const value = tVal + uVal;
        return {
          word,
          englishMeaning: `number ${value} (${uWord} + und + ${tWord})`,
          posOrGender: "Cardinal Number",
        };
      }
      if (lower === `${uWord}und${tWord}ste`) {
        const value = tVal + uVal;
        return {
          word,
          englishMeaning: `${value}th (ordinal number)`,
          posOrGender: "Ordinal Number",
        };
      }
    }
  }
  return null;
}

function tryGermanMorphology(word: string): InternalEntry | null {
  const lower = word.toLowerCase();

  // Plural -n/-en/-e/-s stripping
  for (const suffix of ["en", "e", "n", "s"]) {
    if (lower.length > suffix.length + 2 && lower.endsWith(suffix)) {
      const stem = lower.slice(0, -suffix.length);
      const hit = deMap.get(stem);
      if (hit) {
        return {
          word,
          englishMeaning: `${hit.englishMeaning} (inflected / plural of "${hit.word}")`,
          posOrGender: hit.posOrGender,
          ipa: hit.ipa,
        };
      }
    }
  }

  // Regular present-tense verb conjugation match (-e, -st, -t, -en -> stem + en / stem + n)
  for (const [ending, infEnd] of [
    ["est", "en"],
    ["st", "en"],
    ["et", "en"],
    ["te", "en"],
    ["t", "en"],
    ["e", "en"],
    ["n", "n"],
  ] as const) {
    if (lower.length > ending.length + 2 && lower.endsWith(ending)) {
      const candidateInf = lower.slice(0, -ending.length) + infEnd;
      const hit = deMap.get(candidateInf);
      if (hit && hit.posOrGender.toLowerCase().includes("verb")) {
        return {
          word,
          englishMeaning: `${hit.englishMeaning} (form of "${hit.word}")`,
          posOrGender: "Verb Form",
        };
      }
    }
  }

  return null;
}

const SINGLE_CHAR_SKIP = new Set(["m", "f", "n", "a", "i", "s", "x"]);

export function isGermanWordCandidate(
  rawWord: string,
  contextSentence = "",
  explicitLangHint: "de" | "en" | null = null
): boolean {
  const word = cleanWordToken(rawWord);
  if (!word || word.length > 60) return false;
  if (explicitLangHint === "en") return false;

  const lower = word.toLowerCase();

  // Ignore bare punctuation/gender markers like (M), (F), (N) unless tagged as German alphabet letters
  if (word.length === 1 && SINGLE_CHAR_SKIP.has(lower) && explicitLangHint !== "de") {
    return false;
  }

  // Numeric tokens: only show German number lookup inside German-tagged text
  if (/^\d+([.,:]\d+)?$/.test(word)) {
    return explicitLangHint === "de";
  }

  if (/[äöüßÄÖÜ]/.test(word)) {
    return true;
  }

  if (explicitLangHint === "de") {
    // Reject obvious English abbreviations/words inside mixed parenthetical badges
    if (ENGLISH_CONTEXT_WORDS.has(lower) && !deMap.has(lower)) {
      return false;
    }
    return true;
  }

  // Untagged text: allow German articles/particles even inside English study tips ("Notice how der Kaffee...")
  if (ALWAYS_GERMAN_PRIORITY.has(lower)) {
    return true;
  }

  const { enHits, deHits } = inferContextMetrics(contextSentence);
  const morphOrCompound = Boolean(tryGermanCompoundNumber(word) || tryGermanMorphology(word));
  const inDe = Boolean(deMap.get(word) || deMap.get(lower) || morphOrCompound);
  const inEn = Boolean(enMap.get(lower) || ENGLISH_CONTEXT_WORDS.has(lower));

  if (!inDe) {
    return false;
  }

  if (inEn) {
    return deHits > enHits;
  }

  return true;
}

export function lookupGermanWordOnly(
  rawWord: string,
  contextSentence = "",
  explicitLangHint: "de" | "en" | null = null
): WordGlossResult | null {
  const word = cleanWordToken(rawWord);
  if (!word || word.length > 60) return null;
  if (!isGermanWordCandidate(word, contextSentence, explicitLangHint)) {
    return null;
  }

  if (/^\d+([.,:]\d+)?$/.test(word)) {
    const num = Number(word.replace(":", ""));
    const numCard = GERMAN_NUMBERS_CARDS.find((c) => c.n === num);
    if (numCard) {
      return {
        word,
        lang: "de",
        englishMeaning: `Number ${num} (German: "${numCard.de}")`,
        posOrGender: "Number",
        speakText: numCard.de.replace(/\(ein\)/g, "ein"),
        speakLang: "de",
        source: "local",
      };
    }
    return {
      word,
      lang: "de",
      englishMeaning: `Number ${word}`,
      posOrGender: "Number",
      speakText: word,
      speakLang: "de",
      source: "local",
    };
  }

  const lower = word.toLowerCase();
  const hit =
    deMap.get(word) ??
    deMap.get(lower) ??
    tryGermanCompoundNumber(word) ??
    tryGermanMorphology(word);

  if (!hit) return null;

  return {
    word,
    lang: "de",
    englishMeaning: hit.englishMeaning,
    posOrGender: hit.posOrGender,
    ipa: hit.ipa,
    speakText: word,
    speakLang: "de",
    source: "local",
  };
}

export function lookupWordLocal(
  rawWord: string,
  contextSentence = "",
  explicitLangHint: "de" | "en" | null = null
): WordGlossResult | null {
  return lookupGermanWordOnly(rawWord, contextSentence, explicitLangHint);
}

export function inferLikelyLanguage(word: string, contextSentence = ""): "de" | "en" {
  if (/[äöüßÄÖÜ]/.test(word)) return "de";
  return inferContextLang(contextSentence);
}
