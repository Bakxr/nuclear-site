import { useMemo } from "react";
import { pickFront } from "../front/pickFront.js";
import { weekChange } from "../front/marketsData.js";
import { useFrontSignals } from "../front/useFrontSignals.js";
import NewsletterCapture from "./NewsletterCapture.jsx";
import SignupReceipt from "./SignupReceipt.jsx";

const STORIES = 4;
const MOVERS = 3;

// A look at the Sunday email, filled with this week's real stories and prices,
// next to the form. Any part without live data is left out; with no live
// stories there is nothing honest to preview, so only the form shows.
export default function BriefingPreview({ news, stocks, newsletter }) {
  const { uranium } = useFrontSignals();
  const stories = useMemo(() => {
    const { lead, secondary } = pickFront(news, { secondaryCount: STORIES - 1 });
    return lead ? [lead, ...secondary] : [];
  }, [news]);
  const movers = useMemo(
    () => (stocks || [])
      .map((stock) => ({ ticker: stock.ticker, name: stock.name, week: weekChange(stock) }))
      .filter((stock) => Number.isFinite(stock.week))
      .sort((a, b) => Math.abs(b.week) - Math.abs(a.week))
      .slice(0, MOVERS),
    [stocks],
  );

  return (
    <section className="np-wrap np-brief" aria-labelledby="np-brief-title">
      <div className="np-brief-grid">
        <div className="np-brief-pitch">
          <h2 id="np-brief-title">Get this in your inbox on Sunday</h2>
          <p>One free email a week. Five minutes and you&apos;re caught up on reactors, uranium and the companies behind them.</p>
          {newsletter.justSubscribed ? <SignupReceipt newsletter={newsletter} /> : newsletter.isSubscribed ? (
            <div className="np-receipt">
              <strong>You signed up on this device.</strong>
              <span>Never got the confirmation email?</span>
              <button type="button" className="np-text-link" onClick={newsletter.startOver}>Sign up again</button>
            </div>
          ) : (
            <NewsletterCapture
              surface="preview"
              form={newsletter.forms.preview}
              onEmailChange={newsletter.handleEmailChange}
              onWebsiteChange={newsletter.handleWebsiteChange}
              onSubmit={newsletter.handleSubscribe}
              placeholder="Your email"
              buttonLabel="Sign up"
              note="Free. Unsubscribe with one click."
            />
          )}
        </div>
        {stories.length ? (
          <div className="np-brief-sheet" role="group" aria-label="Preview of the Sunday email">
            <div className="np-brief-head">
              <b>Nuclear Pulse</b>
              <span>From the latest news and prices</span>
            </div>
            <ol className="np-brief-stories">
              {stories.map((story) => (
                <li key={story.url}>
                  <a href={story.url} target="_blank" rel="noopener noreferrer">{story.title}</a>
                  <span>{story.source}</span>
                </li>
              ))}
            </ol>
            {uranium || movers.length ? (
              <dl className="np-brief-figures">
                {uranium ? (
                  <div>
                    <dt>Uranium, per lb</dt>
                    <dd className="np-num">${uranium.pricePerLb.toFixed(2)}</dd>
                  </div>
                ) : null}
                {movers.map((stock) => (
                  <div key={stock.ticker}>
                    <dt>{stock.name}, past week</dt>
                    <dd className={`np-num ${stock.week >= 0 ? "np-up" : "np-down"}`}>{stock.week >= 0 ? "+" : "−"}{Math.abs(stock.week).toFixed(1)}%</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
