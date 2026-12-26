import NewsletterCapture from "./NewsletterCapture.jsx";
import SignupReceipt from "./SignupReceipt.jsx";

// The one-line offer under the site nav: what the Sunday email is, and a form.
// Shown until someone signs up on this device; right after they do, it turns
// into the "check your inbox" note so the next step is where they are looking.
// `surface` names the form in useNewsletter and in the sign-up records.
export default function SignupBand({
  newsletter,
  surface = "hero",
  title = "The week in nuclear, every Sunday",
  text = "A free five-minute email: top stories, the uranium price and the biggest stock moves.",
}) {
  if (newsletter.isSubscribed && !newsletter.justSubscribed) return null;

  return (
    <section className="np-band" aria-label="Newsletter">
      <div className="np-wrap np-band-inner">
        {newsletter.justSubscribed ? <SignupReceipt newsletter={newsletter} /> : (
          <>
            <div className="np-band-copy">
              <strong>{title}</strong>
              <span>{text}</span>
            </div>
            <NewsletterCapture
              surface={surface}
              form={newsletter.forms[surface]}
              onEmailChange={newsletter.handleEmailChange}
              onWebsiteChange={newsletter.handleWebsiteChange}
              onSubmit={newsletter.handleSubscribe}
              placeholder="Your email"
              buttonLabel="Sign up"
            />
          </>
        )}
      </div>
    </section>
  );
}
