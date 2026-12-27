"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="container-page py-12">
      <div className="card mx-auto max-w-md space-y-3 p-6 text-center">
        <h1 className="text-xl font-semibold">Something went wrong on our side</h1>
        <p className="text-sm text-muted">Your review draft is safe on this device. Please try again in a moment.</p>
        {error.digest && <p className="font-mono text-xs text-muted">Ref: {error.digest}</p>}
        <button className="btn-primary" onClick={reset}>Try again</button>
      </div>
    </div>
  );
}
