import type { GrammaticalGender, WordRole } from "../types/curriculum";

export function getGenderLabel(gender?: GrammaticalGender): string {
  switch (gender) {
    case "m":
      return "M · der";
    case "f":
      return "F · die";
    case "n":
      return "N · das";
    case "pl":
      return "PL · die";
    default:
      return "";
  }
}

export function getGenderShortTag(gender?: GrammaticalGender): string {
  switch (gender) {
    case "m":
      return "M";
    case "f":
      return "F";
    case "n":
      return "N";
    case "pl":
      return "PL";
    default:
      return "";
  }
}

export function getGenderStyleClasses(gender?: GrammaticalGender): string {
  switch (gender) {
    case "m":
      return "text-[#0369A1] bg-[#0284C7]/10 border-[#0284C7]/30";
    case "f":
      return "text-[#B91C1C] bg-[#DC2626]/10 border-[#DC2626]/30";
    case "n":
      return "text-[#047857] bg-[#059669]/10 border-[#059669]/30";
    case "pl":
      return "text-[#B45309] bg-[#D97706]/10 border-[#D97706]/30";
    default:
      return "text-[#334155] bg-[#F1F5F9] border-[#E2E8F0]";
  }
}

export function getGenderAccentText(gender?: GrammaticalGender): string {
  switch (gender) {
    case "m":
      return "text-[#0284C7]";
    case "f":
      return "text-[#DC2626]";
    case "n":
      return "text-[#059669]";
    case "pl":
      return "text-[#D97706]";
    default:
      return "text-[#0F172A]";
  }
}

export function getRoleLabel(role: WordRole): string {
  switch (role) {
    case "subject":
      return "Subject";
    case "verb":
      return "Verb";
    case "article":
      return "Article";
    case "noun":
      return "Noun";
    case "time":
      return "Time";
    case "place":
      return "Place";
    case "object":
      return "Object";
    case "negation":
      return "Negation";
    case "question":
      return "Question";
    case "particle":
      return "Modifier";
  }
}
