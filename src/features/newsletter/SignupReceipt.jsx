// What to do next after signing up, with a way back from a mistyped address.
export default function SignupReceipt({ newsletter }) {
  return (
    <div className="np-receipt" role="status">
      <strong>One more step: confirm your email.</strong>
      <span>
        We sent a link to {newsletter.pendingEmail || "your inbox"}. Click it and your first briefing arrives on Sunday. If it isn&apos;t there in a minute, check spam.
      </span>
      <button type="button" className="np-text-link" onClick={newsletter.startOver}>Use a different email</button>
    </div>
  );
}
