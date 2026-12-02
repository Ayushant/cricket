# Live coach and Hindi voice verification

Verified the signed-in production app after the v2 merge.

## Issues corrected

- A live follow-up returned an API error because the answer remained over the requested word limit after regeneration. The formatting retry now rewrites only the answer with a focused instruction, retaining its existing Action Card.
- A short follow-up omitted the word “yorker”, so the backend lost the applicable coaching guide and the response guessed a release-point adjustment. The guide now carries through relevant landing/pace follow-ups and yields to a new batting topic.
- Hindi speech now uses a fixed generation seed. Successful speech calls log the provider, model, voice ID, language and audio size without logging the player's words.

## Evidence

- Three consecutive signed-in coaching turns returned answers, advanced the reply allowance and generated audio successfully.
- All three production speech logs identified OpenRouter, `elevenlabs/eleven-v3-conversational`, voice `liam`, language `hi`.
- Browser playback was observed on successive turns. Cached Replay Voice also entered Speaking normally.
- An automated listening assessment of two generated clips identified the same speaker and conversational Hindi. This is an automated assessment, not a guarantee of perceived naturalness on every phrase.
- The final contextual-guide change was additionally checked against the follow-up that previously produced speculative release advice.
- Production build and all 42 automated tests passed, including formatting repair, stable voice parameters, contextual follow-ups, authentication, quotas and the merged UI.

The live test used sample practice messages in the existing signed-in coaching session.
