// Freelancing Lab XP. It goes into the same XP, streak, daily goal and weekly league as
// lessons and the Marketing Lab. Each milestone pays once (the database enforces this with a
// unique (user, kind, ref) key), so repeating an action can't farm XP.
export type FlXpKind = "profile_complete" | "gig_published" | "proposal_submitted" | "proposal_quality";

export const FL_XP = {
  profileComplete: 30, // profile at 80% or more, once
  profileThreshold: 80,
  gigPublished: 25, // per gig, for up to 3 gigs
  gigsWithXp: 3,
  proposal: 10, // first proposal per job
  proposalGood: 5, // + if the proposal scored 50 or more
  proposalStrong: 10, // + instead if it scored 70 or more
} as const;

export function proposalXp(score: number): { base: number; bonus: number } {
  return { base: FL_XP.proposal, bonus: score >= 70 ? FL_XP.proposalStrong : score >= 50 ? FL_XP.proposalGood : 0 };
}
