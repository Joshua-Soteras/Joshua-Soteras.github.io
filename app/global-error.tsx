'use client';

/**
 * Last resort: shown if the root layout itself fails, so it carries its own <html> and plain inline styles
 * (the site's stylesheet and fonts may be exactly what failed).
 */
export default function GlobalError() {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
          padding: 24,
          textAlign: 'center',
          background: '#0d171c',
          color: '#dce6ee',
          fontFamily: 'Georgia, serif',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 28, letterSpacing: '0.2em', fontWeight: 400 }}>THE CRYSTAL FLICKERED</h1>
        <p style={{ margin: 0, maxWidth: 340, fontSize: 14, opacity: 0.7, fontFamily: 'system-ui, sans-serif' }}>
          The page did not load. A reload usually sets it right.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          style={{
            padding: '12px 20px',
            background: 'transparent',
            color: '#dce6ee',
            border: '1px solid rgba(220,230,238,0.5)',
            letterSpacing: '0.2em',
            fontSize: 14,
            cursor: 'pointer',
          }}
        >
          RELOAD
        </button>
      </body>
    </html>
  );
}
