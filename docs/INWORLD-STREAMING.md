# Inworld streaming coach voice

## Implementation

- Server-only credentials: `INWORLD_API_KEY?.trim()` and `INWORLD_VOICE_ID?.trim()` (default `Aarav`). The API key is used unchanged after `Basic ` and is never sent to the browser or logged.
- Fixed model `inworld-tts-2`, cloned voice, MP3, speaking rate 1, `STABLE` delivery and explicit `hi-IN` or `en-IN`, using snake_case fields. Flash was replaced because the provider documents that it ignores delivery stability and steering controls.
- Upstream `POST https://api.inworld.ai/tts/v1/voice:stream`. Each complete NDJSON message is parsed and its Base64 audio decoded independently. Handles split lines, multiple messages per read, final messages without a newline, metadata-only messages and errors after HTTP 200.
- Existing authentication and daily speech allowances protect the endpoint. Quota is consumed after the first valid audio chunk, before delivering audio. Failed synthesis does not switch voices.
- `/api/tts` is the active Vercel Node route for this repository; `/api/speak` also selects Inworld when configured. `app/api/tts/route.ts` is a Next.js adapter using the same server implementation.
- MP3 chunks reach the browser before synthesis completes. MSE-capable browsers play incrementally; browsers without MSE MP3 support play the completed clip with the identical voice. Replay uses the completed cached clip. Stop/navigation abort the fetch and playback.

## Verification

Five consecutive local requests returned HTTP 200, model `inworld-tts-2-flash`, voice `comfy-poppy-7588__ak`. First audio arrived in approximately 434, 1161, 345, 357 and 335 ms respectively. These are local observations, not production latency guarantees.

Automated listening found natural delivery and clear arm/chhe pronunciation, but flagged possible speaker variation across clips. Fixed request parameters alone do not prove perfectly consistent perceived speaker identity. That finding triggered the stable-delivery correction below.

Regression coverage includes request authentication/payload, stream framing, mid-stream errors, early byte delivery, actual Node HTTP streaming, authentication before synthesis, replay bytes and playback beginning before the complete HTTP response. The Next.js route adapter imports successfully. The production bundle was checked for the supplied secret.

## Production status

The user explicitly approved storing the supplied key as a sensitive production secret in Vercel project `cricbuddy` (`cricbuddy-xi.vercel.app`). `INWORLD_API_KEY` and the fixed `INWORLD_VOICE_ID` are configured for Production. The earlier automatic-review rejection is resolved by that explicit approval. Live verification follows deployment.


## Stable Hindi delivery correction

The user requested a fix for perceived voice variation. The cloned voice and HTTP streaming remain fixed, while the model is now `inworld-tts-2`, which supports `STABLE` delivery and steering (Flash ignores both). The server pins Hindi to `hi-IN`, adds one identical warm conversational delivery instruction on every turn and enables denoising. It does not run per-turn reasoning that could invent different delivery instructions.

Only in TTS input, standalone Roman `arm` and `chhe` become `आर्म` and `छह` to remove pronunciation ambiguity. The displayed Roman Hinglish answer is unchanged. User-supplied bracketed tags are removed before the fixed server-owned instruction is added. `underarm` and unrelated words are unchanged.

The five local stable Hindi streams succeeded. First audio arrived in approximately 506, 427, 401, 404 and 416 ms; complete synthesis took roughly 2.25–2.73 seconds. Server logs and the `X-Voice-Version` header identify this configuration as `stable-hi-v1`.

A critical automated listening check of the five stable samples identified the same speaker with ordinary conversational emphasis changes, good naturalness, clear Hindi six and no spoken stage directions. A targeted minimal comparison heard English “arm”, not “and” or two-syllable “aaraam”, in the selected Hindi spelling. These are sample-based automated assessments, not guarantees for every possible sentence. All 56 tests passed.

The active cloned voice was subsequently changed to `comfy-poppy-7588__ayuu` at the user’s request, retaining `inworld-tts-2`, `STABLE`, and the Hindi pronunciation settings.

The active voice was changed to `Manoj` at the user’s request, retaining the stable delivery and Hindi pronunciation configuration.

Manoj Hindi speech also maps standalone `bat` to `बैट` to prevent the reported “butt” pronunciation. Related words such as `batting` are left intact, and displayed text remains Roman Hinglish. Voice version: `stable-hi-manoj-v2`.

The active voice was changed to `Aarav` at the user’s request, retaining stable delivery and the arm/chhe/bat pronunciation cues.
