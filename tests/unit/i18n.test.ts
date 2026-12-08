// Verdict wording (roadmap N6): only the Roman Urdu "incorrect" label changes.
import { describe, expect, it } from "vitest";
import { translate } from "@/lib/i18n";

describe("verdict labels", () => {
  it('shows "Jawab durust nahi!" for an incorrect answer in Roman Urdu', () => {
    expect(translate("incorrect", "ur")).toBe("Jawab durust nahi!");
  });

  it("keeps English and the other three verdicts unchanged", () => {
    expect(translate("incorrect", "en")).toBe("Not quite");
    expect([translate("correct", "en"), translate("correct", "ur")]).toEqual(["Correct", "Sahi"]);
    expect([translate("partly", "en"), translate("partly", "ur")]).toEqual(["Partly correct", "Kuch sahi"]);
    expect([translate("unsure", "en"), translate("unsure", "ur")]).toEqual(["Need a bit more", "Thori aur wazahat chahiye"]);
  });
});
