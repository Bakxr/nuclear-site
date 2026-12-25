// Email capture used on every newsletter surface (band, preview, popup).
// State lives in useNewsletter; this is presentation only.
export default function NewsletterCapture({
  surface,
  form,
  onEmailChange,
  onWebsiteChange,
  onSubmit,
  buttonLabel = "Sign up",
  placeholder = "Your email",
  note,
}) {
  const busy = form.status === "loading";
  const failed = form.status === "error";
  const errorId = `np-signup-error-${surface}`;

  return (
    // noValidate: useNewsletter checks the address and words the error.
    <form className="np-capture" noValidate onSubmit={(e) => { e.preventDefault(); if (!busy) onSubmit(surface); }}>
      <input
        className="np-capture-trap"
        aria-hidden="true"
        tabIndex={-1}
        autoComplete="off"
        value={form.website}
        onChange={(e) => onWebsiteChange(surface, e.target.value)}
      />
      <div className="np-capture-row">
        <input
          type="email"
          name="email"
          autoComplete="email"
          autoCapitalize="none"
          enterKeyHint="go"
          aria-label="Email address"
          aria-invalid={failed || undefined}
          aria-describedby={failed ? errorId : undefined}
          placeholder={placeholder}
          value={form.email}
          onChange={(e) => onEmailChange(surface, e.target.value)}
          disabled={busy}
        />
        <button type="submit" disabled={busy}>{busy ? "Signing up…" : buttonLabel}</button>
      </div>
      {failed ? <p id={errorId} className="np-capture-error" role="alert">{form.error}</p> : null}
      {note ? <p className="np-capture-note">{note}</p> : null}
    </form>
  );
}
