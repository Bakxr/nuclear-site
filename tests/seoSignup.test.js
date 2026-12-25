import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { signupForm } from "../api/_lib/searchPages/layout.js";

// public/seo/live.js is a plain script, so run it the way a page does.
const script = readFileSync("public/seo/live.js", "utf8");
const load = () => {
  document.body.innerHTML = `<section data-signup-block>${signupForm("seo-x-top", "a")}</section><section>${signupForm("seo-x", "b")}</section>`;
  new Function(script)();
  return { top: document.querySelector("[data-signup-block]"), forms: [...document.querySelectorAll("form")] };
};
const send = (form, text) => userEvent.type(form.querySelector("input[type=email]"), `${text}{Enter}`);

describe("search page sign-up", () => {
  beforeEach(() => {
    window.localStorage.clear();
    globalThis.fetch = vi.fn(async () => ({ ok: true, json: async () => ({}) }));
  });

  it("says which inbox to check, settles the other form, and allows another address", async () => {
    const { top, forms } = load();
    await send(forms[0], "reader@example.com");
    await vi.waitFor(() => expect(forms[0].textContent).toContain("we sent a link to reader@example.com"));
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
    expect(top.hidden).toBe(false);
    expect(forms[1].textContent).toContain("You signed up on this device");
    await userEvent.click(forms[0].querySelector("button.link"));
    expect(forms.map((f) => f.querySelector(".signup-row").hidden)).toEqual([false, false]);
    expect(window.localStorage.getItem("np-newsletter-subscribed")).toBeNull();
  });

  it("keeps the form after a bad address or a failed request", async () => {
    const { forms } = load();
    await send(forms[1], "nope");
    expect(forms[1].textContent).toContain("valid email");
    expect(globalThis.fetch).not.toHaveBeenCalled();
    globalThis.fetch.mockRejectedValueOnce(new TypeError("Failed to fetch"));
    await send(forms[1], "@example.com");
    await vi.waitFor(() => expect(forms[1].textContent).toContain("Could not connect"));
    expect(forms[1].querySelector("button[type=submit]").disabled).toBe(false);
  });

  it("doesn't ask a subscriber at the top of the page again", () => {
    window.localStorage.setItem("np-newsletter-subscribed", "1");
    const { top, forms } = load();
    expect(top.hidden).toBe(true);
    expect(forms[1].textContent).toContain("Sign up again");
  });
});
