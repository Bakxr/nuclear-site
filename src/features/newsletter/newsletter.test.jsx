import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import BriefingPreview from "./BriefingPreview.jsx";
import SignupBand from "./SignupBand.jsx";
import { useNewsletter } from "./useNewsletter.js";

vi.mock("../front/useFrontSignals.js", () => ({
  useFrontSignals: () => ({ uranium: { pricePerLb: 89.75 }, fleet: null }),
}));

const story = { title: "Reactor starts up", url: "https://x/1", source: "WNN", tag: "Industry", engagementScore: 10, pubDate: new Date() };
const stock = { ticker: "SMR", name: "NuScale", price: 110, history: [100, 101, 102, 103, 104].map((price) => ({ price })) };

function Page({ news = [story], stocks = [stock] }) {
  const newsletter = useNewsletter();
  return <><SignupBand newsletter={newsletter} /><BriefingPreview news={news} stocks={stocks} newsletter={newsletter} /></>;
}
const band = () => within(screen.getByRole("region", { name: "Newsletter" }));

describe("newsletter sign-up", () => {
  afterEach(cleanup);

  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    globalThis.fetch = vi.fn(async () => ({ ok: true, json: async () => ({ success: true }) }));
  });

  it("submits with Enter, then says which inbox to check", async () => {
    render(<Page />);
    await userEvent.type(band().getByLabelText("Email address"), "reader@example.com{Enter}");
    expect(await band().findByText(/We sent a link to reader@example\.com/)).toBeInTheDocument();
    expect(globalThis.fetch).toHaveBeenCalledTimes(1);
  });

  it("lets a reader fix a mistyped address", async () => {
    render(<Page />);
    await userEvent.type(band().getByLabelText("Email address"), "typo@example.com{Enter}");
    await userEvent.click(await band().findByRole("button", { name: "Use a different email" }));
    expect(band().getByLabelText("Email address")).toHaveValue("");
  });

  it("explains a bad address without calling the server", async () => {
    render(<Page />);
    await userEvent.type(band().getByLabelText("Email address"), "nope{Enter}");
    expect(await band().findByRole("alert")).toHaveTextContent("valid email");
    expect(globalThis.fetch).not.toHaveBeenCalled();
  });

  it("doesn't tell a returning subscriber to check their inbox again", async () => {
    window.localStorage.setItem("np-newsletter-subscribed", "1");
    render(<Page />);
    expect(screen.queryByRole("region", { name: "Newsletter" })).toBeNull();
    expect(screen.queryByText(/We sent a link/)).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: "Sign up again" }));
    await waitFor(() => expect(band().getByLabelText("Email address")).toBeInTheDocument());
  });

  it("signs up from Learn under its own name", async () => {
    window.npAttribution = (surface) => ({ surface });
    function Learn() { return <SignupBand newsletter={useNewsletter()} surface="learn" title="Now follow it" />; }
    render(<Learn />);
    expect(band().getByText("Now follow it")).toBeInTheDocument();
    await userEvent.type(band().getByLabelText("Email address"), "reader@example.com{Enter}");
    await band().findByText(/We sent a link/);
    expect(JSON.parse(globalThis.fetch.mock.calls[0][1].body).attribution).toEqual({ surface: "learn" });
    delete window.npAttribution;
  });

  it("previews the email with live stories and prices, and nothing without them", () => {
    const { unmount } = render(<Page />);
    const preview = within(screen.getByRole("group", { name: "Preview of the Sunday email" }));
    expect(preview.getByText("Reactor starts up")).toBeInTheDocument();
    expect(preview.getByText("$89.75")).toBeInTheDocument();
    expect(preview.getByText("+10.0%")).toBeInTheDocument();
    unmount();
    render(<Page news={[{ ...story, _isFallback: true }]} />);
    expect(screen.queryByRole("group", { name: "Preview of the Sunday email" })).toBeNull();
  });
});
