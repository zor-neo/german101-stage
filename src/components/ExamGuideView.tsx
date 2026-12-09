import { useEffect, useState } from "react";
import {
  Headphones,
  BookOpen,
  PenLine,
  MessageSquare,
  Volume2,
  Mic,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Check,
  GraduationCap,
  UserCheck,
} from "lucide-react";
import type { ExamSkillId } from "../data/a1_1_exam";
import {
  EXAM_COACH_AVATAR,
  EXAM_ORIENTATION_SCENE,
  EXAM_PARTNER_AVATAR,
  EXAM_SECTIONS,
  EXAM_TIPS_AND_TRICKS,
  PREP_ROADMAP,
  READINESS_CHECKLIST,
  SPEAKING_PART_WALKTHROUGH,
} from "../data/a1_1_exam";

interface ExamGuideViewProps {
  onSpeak: (text: string, speed?: "normal" | "slow") => void;
  onPracticeText: (phrase: string) => void;
  onNavigate: (view: "curriculum" | "grammar" | "alphabet" | "pronunciation" | "vocabulary") => void;
}

const CHECKLIST_STORAGE_KEY = "sprachwerk_a1_exam_checklist_v1";

function getSkillIcon(id: ExamSkillId) {
  switch (id) {
    case "hoeren":
      return Headphones;
    case "lesen":
      return BookOpen;
    case "schreiben":
      return PenLine;
    case "sprechen":
      return MessageSquare;
  }
}

export function ExamGuideView({
  onSpeak,
  onPracticeText,
  onNavigate,
}: ExamGuideViewProps) {
  const [selectedSkill, setSelectedSkill] = useState<ExamSkillId>("hoeren");
  const [speakingPartId, setSpeakingPartId] = useState<"part1" | "part2" | "part3">("part1");
  const [checkedIds, setCheckedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(CHECKLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore storage read failure
    }
    return [];
  });

  const [coachImgErr, setCoachImgErr] = useState(false);
  const [partnerImgErr, setPartnerImgErr] = useState(false);
  const [sceneImgErr, setSceneImgErr] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CHECKLIST_STORAGE_KEY, JSON.stringify(checkedIds));
    } catch {
      // Ignore storage write failure
    }
  }, [checkedIds]);

  const toggleCheckItem = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const activeSection =
    EXAM_SECTIONS.find((s) => s.id === selectedSkill) ?? EXAM_SECTIONS[0];
  const activeSpeaking =
    SPEAKING_PART_WALKTHROUGH.find((p) => p.id === speakingPartId) ??
    SPEAKING_PART_WALKTHROUGH[0];

  const readyPercent = Math.round((checkedIds.length / READINESS_CHECKLIST.length) * 100);

  return (
    <div className="space-y-10" data-view-root="exam">
      {/* Hero Split with Coach Avatar & Exam Orientation Scene */}
      <section
        data-note-anchor="exam-hero"
        data-anchor-label="Exam Overview & Coach Briefing"
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
              <span>Goethe A1 / Start Deutsch 1 Orientation</span>
              <span aria-hidden="true">·</span>
              <span>4 Core Parts</span>
              <span aria-hidden="true">·</span>
              <span>Pass at 60 / 100 Points</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#0F172A] leading-[1.15] text-balance max-w-2xl">
              Your clear, simple guide to passing the German A1.1 exam.
            </h1>

            {/* Friendly Coach Avatar Card */}
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 flex items-start gap-4">
              {!coachImgErr ? (
                <img
                  src={EXAM_COACH_AVATAR}
                  alt="Coach Clara, German A1.1 exam orientation guide"
                  referrerPolicy="no-referrer"
                  onError={() => setCoachImgErr(true)}
                  className="w-14 h-14 rounded-full object-cover border border-[#CBD5E1] shrink-0"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
                  <GraduationCap className="w-6 h-6 text-[#1D4ED8]" aria-hidden="true" />
                </div>
              )}
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0F172A]">
                  Coach Clara · A1.1 Exam Briefing
                </p>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">
                  &ldquo;The A1 exam does not expect advanced grammar or long speeches. Examiners look for simple, polite everyday communication: spelling your name, reading signs, writing a 30-word note, and asking short questions.&rdquo;
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("speaking-walkthrough");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg bg-[#0F172A] text-white text-xs sm:text-sm font-medium hover:bg-[#1E293B] transition-colors text-center leading-tight cursor-pointer"
            >
              <span>Practice Speaking Steps</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => {
                const el = document.getElementById("exam-readiness-checklist");
                el?.scrollIntoView({ behavior: "smooth" });
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 min-h-[42px] rounded-lg border border-[#E2E8F0] bg-white text-[#0F172A] text-xs sm:text-sm font-medium hover:bg-[#F8FAFC] transition-colors text-center leading-tight cursor-pointer"
            >
              <span>Preparation Checklist ({checkedIds.length}/{READINESS_CHECKLIST.length})</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl overflow-hidden min-h-[260px]">
          {!sceneImgErr ? (
            <img
              src={EXAM_ORIENTATION_SCENE}
              alt="Clean study desk with A1.1 German exam worksheets, pen, headphones, and espresso"
              referrerPolicy="no-referrer"
              onError={() => setSceneImgErr(true)}
              className="w-full h-full lg:h-full object-cover"
            />
          ) : (
            <div className="w-full h-full min-h-[260px] bg-[#F1F5F9] flex flex-col items-center justify-center p-6 text-center gap-2">
              <GraduationCap className="w-8 h-8 text-[#1D4ED8]" aria-hidden="true" />
              <p className="text-sm font-medium text-[#0F172A]">A1.1 Exam Orientation</p>
              <p className="text-xs text-[#475569]">65 min Written · 15 min Speaking</p>
            </div>
          )}
        </div>
      </section>

      {/* 4-Column Format Overview Strip (Clickable Section Cards with Graphic Icons) */}
      <section aria-label="A1.1 Exam Format Breakdown" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {EXAM_SECTIONS.map((sec) => {
          const Icon = getSkillIcon(sec.id);
          const isSelected = sec.id === selectedSkill;
          return (
            <button
              key={sec.id}
              type="button"
              onClick={() => setSelectedSkill(sec.id)}
              className={`text-left rounded-xl p-5 border transition-colors cursor-pointer flex flex-col justify-between gap-3 ${
                isSelected
                  ? "bg-[#0F172A] text-white border-[#0F172A]"
                  : "bg-white text-[#0F172A] border-[#E2E8F0] hover:border-[#94A3B8]"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    isSelected ? "bg-white/10 text-white" : "bg-[#EFF6FF] text-[#1D4ED8]"
                  }`}
                >
                  <Icon className="w-4.5 h-4.5" aria-hidden="true" />
                </div>
                <span className={`text-xs font-mono tabular-nums ${isSelected ? "text-[#CBD5E1]" : "text-[#475569]"}`}>
                  {sec.duration} · {sec.weight}
                </span>
              </div>

              <div>
                <h2 className="text-base font-semibold">
                  {sec.titleDe} ({sec.titleEn})
                </h2>
                <p className={`text-xs mt-1 leading-relaxed ${isSelected ? "text-[#CBD5E1]" : "text-[#475569]"}`}>
                  {sec.simpleGoal}
                </p>
              </div>
            </button>
          );
        })}
      </section>

      {/* Section 1: Selected Exam Part Explained Simply */}
      <section
        data-note-anchor="exam-breakdown"
        data-anchor-label="Exam Format Breakdown"
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#475569]">
              <span>Exam Breakdown</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{activeSection.duration}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{activeSection.points}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#0F172A]">
              {activeSection.titleDe} — {activeSection.titleEn} Explained Simply
            </h2>
          </div>

          <div
            className="grid grid-cols-2 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full lg:w-auto shrink-0"
            role="tablist"
            aria-label="Exam Parts"
          >
            {EXAM_SECTIONS.map((sec) => (
              <button
                key={sec.id}
                type="button"
                role="tab"
                aria-selected={sec.id === selectedSkill}
                onClick={() => setSelectedSkill(sec.id)}
                className={`px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center leading-tight cursor-pointer ${
                  sec.id === selectedSkill
                    ? "bg-white text-[#0F172A] shadow-sm"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {sec.titleDe}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Sub-Parts */}
          <div className="lg:col-span-7 space-y-3">
            {activeSection.parts.map((part) => (
              <div
                key={part.partLabel}
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-1.5"
              >
                <p className="text-xs font-semibold text-[#1D4ED8]">{part.partLabel}</p>
                <p className="text-sm font-medium text-[#0F172A]">{part.whatYouSee}</p>
                <p className="text-xs text-[#475569] leading-relaxed">{part.taskType}</p>
              </div>
            ))}
          </div>

          {/* Live Sample & Section Tips */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-[#F0F9FF] border border-[#BAE6FD] rounded-xl p-5 space-y-3">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#0369A1]">{activeSection.sampleTitle}</p>
                <p className="text-xs text-[#334155]">{activeSection.sampleContextEn}</p>
              </div>

              <button
                type="button"
                onClick={() => onSpeak(activeSection.sampleDe)}
                className="w-full text-left bg-white border border-[#CBD5E1] hover:border-[#1D4ED8] rounded-lg p-3.5 flex items-start justify-between gap-3 transition-colors cursor-pointer"
              >
                <span className="text-sm font-semibold text-[#0F172A] leading-snug" data-lang="de">
                  &ldquo;{activeSection.sampleDe}&rdquo;
                </span>
                <Volume2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              </button>

              <p className="text-xs text-[#0F172A] leading-relaxed">
                {activeSection.sampleAnswerNote}
              </p>
            </div>

            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 space-y-2.5">
              <p className="text-xs font-semibold text-[#0F172A]">Quick Section Tips</p>
              <ul className="space-y-2 text-xs text-[#475569] leading-relaxed">
                {activeSection.tips.map((tip, idx) => (
                  <li key={idx}>• {tip}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Interactive Speaking Exam Coach & Partner Walkthrough */}
      <section
        id="speaking-walkthrough"
        data-note-anchor="exam-speaking-walkthrough"
        data-anchor-label="Speaking Exam Simulator"
        className="bg-white border border-[#E2E8F0] rounded-xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <p className="text-xs text-[#475569]">15-Minute Group Format · Interactive Dialogues</p>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#0F172A]">
              Speaking Exam (Sprechen) Step-by-Step Simulator
            </h2>
          </div>

          <div
            className="grid grid-cols-3 sm:inline-flex items-stretch gap-1 p-1 bg-[#F1F5F9] rounded-lg w-full lg:w-auto shrink-0"
            role="tablist"
            aria-label="Speaking Parts"
          >
            {SPEAKING_PART_WALKTHROUGH.map((step) => (
              <button
                key={step.id}
                type="button"
                role="tab"
                aria-selected={step.id === speakingPartId}
                onClick={() => setSpeakingPartId(step.id)}
                className={`px-2.5 sm:px-3 py-2 sm:py-1.5 text-xs font-medium rounded-md transition-colors flex items-center justify-center text-center leading-tight cursor-pointer ${
                  step.id === speakingPartId
                    ? "bg-white text-[#0F172A] shadow-sm"
                    : "text-[#475569] hover:text-[#0F172A]"
                }`}
              >
                {step.stepLabel}
              </button>
            ))}
          </div>
        </div>

        {/* Examiner Prompt with Coach Avatar */}
        <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4 max-w-2xl min-w-0">
            {!coachImgErr ? (
              <img
                src={EXAM_COACH_AVATAR}
                alt="Examiner Coach Clara"
                referrerPolicy="no-referrer"
                onError={() => setCoachImgErr(true)}
                className="w-12 h-12 rounded-full object-cover border border-[#CBD5E1] shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center shrink-0">
                <GraduationCap className="w-5 h-5 text-[#1D4ED8]" aria-hidden="true" />
              </div>
            )}
            <div className="space-y-1 min-w-0">
              <p className="text-xs font-semibold text-[#1D4ED8]">
                {activeSpeaking.stepLabel} · {activeSpeaking.title}
              </p>
              <p className="text-sm font-semibold text-[#0F172A] break-words">
                Examiner says: <span data-lang="de">&ldquo;{activeSpeaking.examinerPromptDe}&rdquo;</span>
              </p>
              <p className="text-xs text-[#475569]">{activeSpeaking.simpleSummary}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onSpeak(activeSpeaking.examinerPromptDe)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 rounded-lg border border-[#E2E8F0] bg-white text-xs font-medium text-[#0F172A] hover:bg-[#F1F5F9] text-center leading-tight shrink-0 cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
            <span>Hear Examiner</span>
          </button>
        </div>

        {/* Partner Dialogue Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {activeSpeaking.cards.map((card) => (
            <div
              key={card.keyword}
              className="border border-[#E2E8F0] rounded-xl p-5 flex flex-col justify-between gap-4 bg-[#F8FAFC]"
            >
              <div className="space-y-3">
                <p className="text-xs font-mono font-semibold text-[#1D4ED8]">{card.keyword}</p>

                {/* Question */}
                <button
                  type="button"
                  onClick={() => onSpeak(card.questionDe)}
                  className="w-full text-left bg-white border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg p-3 space-y-1 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#64748B]">
                    <span>Question / Prompt</span>
                    <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A]" data-lang="de">{card.questionDe}</p>
                  <p className="text-[11px] text-[#64748B]">{card.questionEn}</p>
                </button>

                {/* Partner Response with Partner Avatar */}
                <button
                  type="button"
                  onClick={() => onSpeak(card.replyDe)}
                  className="w-full text-left bg-white border border-[#E2E8F0] hover:border-[#059669] rounded-lg p-3 space-y-1.5 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {!partnerImgErr ? (
                        <img
                          src={EXAM_PARTNER_AVATAR}
                          alt="Speaking Partner Jonas"
                          referrerPolicy="no-referrer"
                          onError={() => setPartnerImgErr(true)}
                          className="w-5 h-5 rounded-full object-cover border border-[#CBD5E1]"
                        />
                      ) : (
                        <UserCheck className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                      )}
                      <span className="text-[11px] font-medium text-[#047857]">Model Answer</span>
                    </div>
                    <Volume2 className="w-3.5 h-3.5 text-[#047857]" aria-hidden="true" />
                  </div>
                  <p className="text-sm font-semibold text-[#0F172A]" data-lang="de">{card.replyDe}</p>
                  <p className="text-[11px] text-[#64748B]">{card.replyEn}</p>
                </button>
              </div>

              <button
                type="button"
                onClick={() => onPracticeText(card.replyDe)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2.5 min-h-[40px] rounded-lg bg-[#1D4ED8] text-white text-xs font-medium hover:bg-[#1E40AF] transition-colors text-center leading-tight cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Test This Answer in Mic</span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: High-Impact Tips & Traps (Do This vs Avoid This) */}
      <section
        data-note-anchor="exam-tips"
        data-anchor-label="Exam Tips & Common Traps"
        className="space-y-4"
      >
        <div>
          <h2 className="text-xl font-semibold text-[#0F172A]">Essential Exam Tips & Common Traps</h2>
          <p className="text-xs text-[#475569] mt-1">
            Practical exam-day habits that protect easy points in every room.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {EXAM_TIPS_AND_TRICKS.map((tip) => (
            <div key={tip.id} className="bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4">
              <p className="text-xs font-mono font-semibold text-[#1D4ED8]">{tip.topic}</p>

              <div className="space-y-3">
                <div className="bg-[#ECFDF5] border border-[#A7F3D0] rounded-lg p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#047857]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Do This: {tip.doTitle}</span>
                  </div>
                  <p className="text-xs text-[#065F46] leading-relaxed">{tip.doDetail}</p>
                </div>

                <div className="bg-[#FEF2F2] border border-[#FECACA] rounded-lg p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Avoid This: {tip.avoidTitle}</span>
                  </div>
                  <p className="text-xs text-[#991B1B] leading-relaxed">{tip.avoidDetail}</p>
                </div>
              </div>

              {tip.sampleDe && (
                <button
                  type="button"
                  onClick={() => onSpeak(tip.sampleDe!)}
                  className="w-full flex items-center justify-between gap-3 bg-[#F8FAFC] border border-[#E2E8F0] hover:border-[#1D4ED8] rounded-lg px-3.5 py-2.5 text-left transition-colors cursor-pointer"
                >
                  <span className="text-xs font-semibold text-[#0F172A]" data-lang="de">&ldquo;{tip.sampleDe}&rdquo;</span>
                  <Volume2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Section 4: 4-Stage Preparation Roadmap & Interactive Readiness Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          data-note-anchor="exam-roadmap"
          data-anchor-label="4-Step Preparation Guide"
          className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-4"
        >
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A]">4-Step Preparation Guide</h2>
            <p className="text-xs text-[#475569] mt-0.5">
              Follow these four stages using the modules inside SprachWerk.
            </p>
          </div>

          <div className="space-y-3">
            {PREP_ROADMAP.map((step) => (
              <div
                key={step.stage}
                className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono font-semibold text-[#1D4ED8]">{step.stage}</span>
                  <button
                    type="button"
                    onClick={() => onNavigate(step.targetView)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#0F172A] hover:text-[#1D4ED8] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{step.actionLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
                <h3 className="text-sm font-semibold text-[#0F172A]">{step.title}</h3>
                <p className="text-xs text-[#475569] leading-relaxed">{step.focus}</p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="exam-readiness-checklist"
          data-note-anchor="exam-checklist"
          data-anchor-label="Exam Readiness Checklist"
          className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-[#0F172A]">A1.1 Exam Readiness Checklist</h2>
              <p className="text-xs text-[#475569] mt-0.5">
                Tick off each skill as you feel comfortable—saved automatically in this browser.
              </p>
            </div>

            <div className="text-right">
              <p className="text-lg font-semibold font-mono tabular-nums text-[#0F172A]">
                {checkedIds.length} / {READINESS_CHECKLIST.length} Ready ({readyPercent}%)
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 bg-[#F1F5F9] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#059669] transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${Math.max(0.02, checkedIds.length / READINESS_CHECKLIST.length)})` }}
            />
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {READINESS_CHECKLIST.map((item) => {
              const checked = checkedIds.includes(item.id);
              return (
                <div key={item.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => toggleCheckItem(item.id)}
                    className="flex items-start gap-3 text-left cursor-pointer flex-1 min-w-0"
                  >
                    <span
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                        checked
                          ? "bg-[#059669] border-[#059669] text-white"
                          : "bg-white border-[#CBD5E1] text-transparent"
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium ${
                          checked ? "text-[#047857] line-through" : "text-[#0F172A]"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-xs text-[#64748B] mt-0.5">{item.detail}</p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate(item.targetView)}
                    className="w-full sm:w-[152px] inline-flex items-center justify-center px-3 py-2 sm:py-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#1D4ED8] text-xs sm:text-[11px] font-medium text-[#0F172A] text-center leading-tight shrink-0 cursor-pointer"
                  >
                    {item.targetLabel}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
