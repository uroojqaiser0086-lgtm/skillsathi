// The whole "launch simulation" step, used by the server route (and by the browser in
// demo mode, where there is no server database). Never touches a real ad account.
import { getBusiness, getChallenge, type Bi, type FbCampaignConfig, type LabBusiness, type LabChallenge } from "@content/lab";
import { analyse, type Analysis } from "./analyse";
import { hasErrors, sanitizeConfig, validateConfig, type Issue } from "./fbConfig";
import { checkGoals, runXp, simulate, type GoalCheck, type SimResult } from "./simulate";

export type PreparedRun =
  | {
      ok: true;
      challenge: LabChallenge;
      business: LabBusiness;
      config: FbCampaignConfig;
      result: SimResult;
      analysis: Analysis;
      goals: GoalCheck[];
      goalMet: boolean;
      xp: number;
    }
  | { ok: false; code: "bad_request" | "invalid_campaign"; message: Bi; issues?: Issue[] };

export function prepareRun(challengeSlug: unknown, businessSlug: unknown, rawConfig: unknown, today: string): PreparedRun {
  const challenge = typeof challengeSlug === "string" ? getChallenge(challengeSlug) : undefined;
  if (!challenge) return { ok: false, code: "bad_request", message: { en: "Unknown challenge.", ur: "Na-maloom challenge." } };
  const slug = challenge.businessSlug ?? (typeof businessSlug === "string" ? businessSlug : "");
  const business = getBusiness(slug);
  if (!business) return { ok: false, code: "bad_request", message: { en: "Unknown business.", ur: "Na-maloom business." } };

  const config = sanitizeConfig(rawConfig, business, today);
  const issues = validateConfig(config, business, challenge);
  if (hasErrors(issues))
    return {
      ok: false,
      code: "invalid_campaign",
      message: { en: "Fix the errors before launching.", ur: "Launch se pehle ghaltiyan theek karein." },
      issues: issues.filter((i) => i.severity === "error"),
    };

  const result = simulate(config, business);
  const { goals, allMet } = checkGoals(result, challenge);
  return {
    ok: true,
    challenge,
    business,
    config,
    result,
    analysis: analyse(config, business, result),
    goals,
    goalMet: allMet,
    xp: runXp(challenge, allMet),
  };
}
