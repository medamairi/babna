import { describe, expect, it } from "vitest";
import { signUpWithPassword, type SignUpInput } from "@/lib/actions/auth";

const valid: SignUpInput = {
  firstName: "Amira",
  lastName: "Ben Salah",
  email: " Amira@Example.TN ",
  phone: "+216 20 123 456",
  password: "jasmin2027",
  acceptPrivacy: true,
  locale: "fr",
};

describe("signUpWithPassword validation", () => {
  it.each([
    ["firstName", { firstName: " " }],
    ["lastName", { lastName: "" }],
    ["email", { email: "amira@" }],
    ["phone", { phone: "12 34" }],
    ["phone", { phone: "+216 20 abc 456" }],
    ["password", { password: "court" }],
    ["acceptPrivacy", { acceptPrivacy: false as true }],
    ["website", { website: "spam.example" }],
  ])("refuses a bad %s", async (field, patch) => {
    expect(await signUpWithPassword({ ...valid, ...patch })).toEqual({ ok: false, error: "invalid", message: field });
  });

  it("accepts a complete form (stops at the missing Supabase setup in tests)", async () => {
    expect(await signUpWithPassword({ ...valid, phone: "20.123.456" })).toMatchObject({
      ok: false,
      error: "not_configured",
    });
  });
});
