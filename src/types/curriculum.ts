export type CefrLevel = "A1.1" | "A1.2" | "A2.1";

export type GrammaticalGender = "m" | "f" | "n" | "pl" | "none";

export type WordRole =
  | "subject"
  | "verb"
  | "article"
  | "noun"
  | "time"
  | "place"
  | "object"
  | "negation"
  | "question"
  | "particle";

export interface PhraseToken {
  text: string;
  gloss: string;
  role: WordRole;
  gender?: GrammaticalGender;
  ipa?: string;
}

export interface PhraseItem {
  id: string;
  unitId: string;
  de: string;
  en: string;
  ipa: string;
  syllables: string;
  phoneticFocus: string;
  phoneticTip: string;
  grammarNote: string;
  tokens: PhraseToken[];
}

export interface GrammarPoint {
  id: string;
  title: string;
  summary: string;
  examples: Array<{
    de: string;
    en: string;
    highlight: string;
  }>;
}

export interface LessonExercise {
  id: string;
  type: "article_choice" | "fill_blank" | "word_order";
  prompt: string;
  promptDe?: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface UnitModule {
  id: string;
  level: CefrLevel;
  number: string;
  titleDe: string;
  titleEn: string;
  subtitle: string;
  estimatedMinutes: number;
  grammarFocus: string;
  phoneticFocus: string;
  coverImage?: string;
  grammarPoints: GrammarPoint[];
  phrases: PhraseItem[];
  exercises: LessonExercise[];
}

export interface LexiconEntry {
  id: string;
  unitId: string;
  word: string;
  article: "der" | "die" | "das" | null;
  accusativeArticle?: "den" | "die" | "das" | null;
  indefiniteArticle?: "ein" | "eine" | null;
  accusativeIndefinite?: "ein" | "eine" | "einen" | null;
  plural: string;
  gender: GrammaticalGender;
  genderRule: string;
  en: string;
  ipa: string;
  category:
    | "Objects"
    | "Food & Café"
    | "People & Places"
    | "Family & People"
    | "Packaging & Quantities"
    | "Colors & Adjectives"
    | "Actions & Phrases";
  exampleDe: string;
  exampleEn: string;
}

export interface VerbConjugationEntry {
  infinitive: string;
  meaning: string;
  group: "regular" | "stem_changing" | "separable" | "modal" | "irregular";
  separablePrefix?: string;
  note: string;
  forms: {
    ich: string;
    du: string;
    erSieEs: string;
    wir: string;
    ihr: string;
    sieSie: string;
  };
  exampleDe: string;
  exampleEn: string;
}

export interface ClockTimeItem {
  id: string;
  digital: string;
  hourAngle: number;
  minuteAngle: number;
  germanFormal: string;
  germanColloquial: string;
  english: string;
}

export interface PrepositionGroup {
  id: "accusative" | "dative" | "two_way";
  title: string;
  rule: string;
  items: Array<{
    de: string;
    en: string;
    exampleDe: string;
  }>;
}

export interface SentencePattern {
  id: string;
  title: string;
  mode: "statement_svo" | "statement_inverted" | "yes_no_v1" | "w_question";
  modeLabel: string;
  ruleSummary: string;
  slots: Array<{
    position: string;
    label: string;
    role: WordRole;
    text: string;
    gloss: string;
    gender?: GrammaticalGender;
  }>;
}

export interface PhonemeDrill {
  id: string;
  symbol: string;
  ipa: string;
  title: string;
  mouthGuide: string;
  contrastNote: string;
  sampleWords: Array<{
    de: string;
    ipa: string;
    en: string;
  }>;
}

export interface SpeechEvaluationResult {
  overallScore: number;
  transcribedText: string;
  claritySummary: string;
  wordFeedback: Array<{
    word: string;
    status: "accurate" | "close" | "needs_work";
    note: string;
  }>;
  phonemeInsights: Array<{
    sound: string;
    tip: string;
  }>;
  nextStep: string;
}

export interface GrammarCheckResult {
  isValid: boolean;
  correctedSentence: string;
  englishTranslation: string;
  ruleTag: string;
  explanation: string;
  breakdown: Array<{
    token: string;
    role: string;
    note: string;
  }>;
}

export type AudioEngineId = "local_piper" | "gemini" | "browser";

export interface LearnerProgress {
  activeLevel: CefrLevel;
  completedUnitIds: string[];
  completedExerciseIds: string[];
  masteredWordIds: string[];
  pronunciationScores: Record<string, { bestScore: number; attempts: number; lastPracticedAt: string }>;
  audioEngine: AudioEngineId;
  playbackSpeed: "normal" | "slow";
  voiceName: "Kore" | "Charon" | "Puck" | "Fenrir" | "Zephyr";
  wordLookupEnabled: boolean;
  wordLookupAutoSpeak: boolean;
  streakDays: number;
  lastActiveDate: string;
}

export type StudioView =
  | "curriculum"
  | "grammar"
  | "alphabet"
  | "pronunciation"
  | "vocabulary"
  | "exam";

export interface StickyNoteRecord {
  id: string;
  view: StudioView;
  subContext?: string;
  anchorId: string;
  anchorLabel: string;
  yRatio: number;
  normalizedSlot: number;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}
