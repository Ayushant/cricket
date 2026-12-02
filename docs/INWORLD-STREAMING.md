# Inworld streaming coach voice

## Implementation

- Server-only credentials: `INWORLD_API_KEY?.trim()` and `INWORLD_VOICE_ID?.trim()` (default `comfy-poppy-7588__ak`). The API key is used unchanged after `Basic ` and is never sent to the browser or logged.
- Fixed model `inworld-tts-2-flash`, cloned voice, MP3, speaking rate 1, `CREATIVE`, `AUTO`, and the requested snake_case payload.
- Upstream `POST https://api.inworld.ai/tts/v1/voice:stream`. Each complete NDJSON message is parsed and its Base64 audio decoded independently. Handles split lines, multiple messages per read, final messages without a newline, metadata-only messages and errors after HTTP 200.
- Existing authentication and daily speech allowances protect the endpoint. Quota is consumed after the first valid audio chunk, before delivering audio. Failed synthesis does not switch voices.
- `/api/tts` is the active Vercel Node route for this repository; `/api/speak` also selects Inworld when configured. `app/api/tts/route.ts` is a Next.js adapter using the same server implementation.
- MP3 chunks reach the browser before synthesis completes. MSE-capable browsers play incrementally; browsers without MSE MP3 support play the completed clip with the identical voice. Replay uses the completed cached clip. Stop/navigation abort the fetch and playback.

## Verification

Five consecutive local requests returned HTTP 200, model `inworld-tts-2-flash`, voice `comfy-poppy-7588__ak`. First audio arrived in approximately 434, 1161, 345, 357 and 335 ms respectively. These are local observations, not production latency guarantees.

Automated listening found natural delivery and clear arm/chhe pronunciation, but flagged possible speaker variation across clips. Fixed request parameters alone do not prove perfectly consistent perceived speaker identity. `CREATIVE` and `AUTO` remain as requested.

Regression coverage includes request authentication/payload, stream framing, mid-stream errors, early byte delivery, actual Node HTTP streaming, authentication before synthesis, replay bytes and playback beginning before the complete HTTP response. The Next.js route adapter imports successfully. The production bundle was checked for the supplied secret.

## Production status

The user explicitly approved storing the supplied key as a sensitive production secret in Vercel project `cricbuddy` (`cricbuddy-xi.vercel.app`). `INWORLD_API_KEY` and the fixed `INWORLD_VOICE_ID` are configured for Production. The earlier automatic-review rejection is resolved by that explicit approval. Live verification follows deployment.
