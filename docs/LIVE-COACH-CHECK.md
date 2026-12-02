# Live coach and Hindi voice verification

Verified the signed-in production app after the v2 merge. The first check below is historical; the subsequent Hindi voice correction replaces Liam.

## Initial post-merge check

### Issues corrected

- A live follow-up returned an API error because the answer remained over the requested word limit after regeneration. The formatting retry now rewrites only the answer with a focused instruction, retaining its existing Action Card.
- A short follow-up omitted the word “yorker”, so the backend lost the applicable coaching guide and the response guessed a release-point adjustment. The guide now carries through relevant landing/pace follow-ups and yields to a new batting topic.
- Hindi speech now uses a fixed generation seed. Successful speech calls log the provider, model, voice ID, language and audio size without logging the player's words.

### Evidence

- Three consecutive signed-in coaching turns returned answers, advanced the reply allowance and generated audio successfully.
- All three production speech logs identified OpenRouter, `elevenlabs/eleven-v3-conversational`, voice `liam`, language `hi`.
- Browser playback was observed on successive turns. Cached Replay Voice also entered Speaking normally.
- An automated listening assessment of two generated clips identified the same speaker and conversational Hindi. This is an automated assessment, not a guarantee of perceived naturalness on every phrase.
- The final contextual-guide change was additionally checked against the follow-up that previously produced speculative release advice.
- Production build and all 42 automated tests passed, including formatting repair, stable voice parameters, contextual follow-ups, authentication, quotas and the merged UI.

The live test used sample practice messages in the existing signed-in coaching session.


## Hindi voice correction after listening feedback

The player reported a heavy tone and “arm” sounding like “annd”. The current Hindi voice is now Gemini 3.8 Flash TTS, fixed voice `Puck`, using the existing direct Gemini credential. OpenRouter's Gemini speech route rejected requests with a budget error despite an available balance, while direct Gemini returned playable WAV audio. Coaching text generation remains on its existing route.

Every Hindi request receives the same lightweight Indian Hindi/Hinglish delivery instructions, including pronunciation cues for arm, bat, ball, chhe, gend, yorker, crease and wrist. The Roman text sent for speech remains identical to the displayed answer. No model or voice substitution is attempted after a speech failure. Successful speech logs identify the selected model and speaker without recording the player's text.

Three consecutive requests using the final configuration returned valid WAV audio. A critical automated listening check identified the same speaker, heard “arm” as “aarm”, and found no heavy/robotic tone or mispronounced words in those samples. It noted slight background noise in the second sample. This does not guarantee perfect pronunciation for every possible reply or replace the player's own listening feedback.

All 44 tests and the production build passed. Regression coverage checks the fixed Hindi route when both credentials are present, unchanged spoken text, consistent pronunciation instructions, WAV content type, and no voice substitution after a provider failure.
