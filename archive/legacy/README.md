# Archived Legacy Files

These standalone Node/CommonJS and HTML prototypes were superseded by the Next.js App Router implementation under `app/`, `components/`, and `lib/truth-engine/`.

- **`index.js`, `proof-of-reality.js`, `spamShield.js`, `ai-integration.js`**: Ported to typed modules in `lib/truth-engine/` and exposed through Next.js Route Handlers under `app/api/`.
- **`index.html`**: Standalone Leaflet co-pilot prototype. Do not deploy directly as-is (`msg.innerHTML` on line 98 is an unescaped DOM XSS sink).
- **`stream-interceptor.js`**: Previously had a trailing newline in its filename and made an unauthenticated client-side call to the Gemini v1beta API. Keep any future AI provider calls strictly server-side.
