# MODEMESH architecture

MODEMESH is SANGAM's routing layer. It connects the way a message was made (input) with the way the **person receiving it** wants to receive it (output). It lives in `assets/modemesh.js` (`window.SangamMesh`) and is used by every sending and receiving path in the app: Connect & chat, Speak and caption, Read from a photo, the Phrase board, Text messages, the Sign Language Camera, emergency alerts, clarification requests, translation and the face-to-face Two-way conversation.

It is not a screen. The only visible part is the optional "How MODEMESH routed each message" list in **Two-way conversation**, which reads `SangamMesh.log()`.

## The seven steps

| Step | What happens | Where |
|---|---|---|
| 1. Input | An input adapter hands over text plus its origin: `typed`, `voice` (speech to text), `phrase` (phrase board), `ocr` (photo), `sign` (sign recognition, with `via: personal \| model`), `emergency`, `translated`. Clarification chips are `kind: "clarify"`. | `SangamMesh.inputs` |
| 2. Normalise | One envelope `{ v:1, kind, source, text, reviewed, via?, orig?, lang?, clarifyType?, fromName?, ts }`. Text is trimmed, runs of spaces collapse, line breaks are kept, more than two blank lines become two. Nothing is rewritten, so meaning is preserved. Over 1,000 characters is **refused**, not cut. Recognised input (`voice`, `ocr`, `sign`) must carry `reviewed: true`: every SANGAM screen only sends it from an editable review box after the person presses Send. Unknown sources become `typed`. `kind: "emergency"` always has `source: "emergency"`. | `SangamMesh.normalize()`; called by `SangamMesh.send()` and by `ChatSession.submit()` for anything that did not come through `send()` |
| 3. Recipient | Across devices: everyone else in the live chat session (the server relays the envelope's fields). On one device: the other person in Two-way conversation. | `connect.js`, `converse.js` |
| 4. Preferences | The **recipient's** delivery preferences: `outm` (captions, audio, haptic, braille, visual), `autoRead`, `rate`, `lang`, `voice`, `hapOn`, `hapOff`, `hapScale`, `hapPreset`, `hapCustom`, `brDevice`, `brSend`. Never the sender's. | `SangamProfiles.delivery(id)` (named profiles) or the active Access profile |
| 5. Resolve | `plan(prefs, envelope)` is a pure function: which chosen outputs this device can do now. `audio` needs a speech engine; `haptic` needs `navigator.vibrate` and vibration switched on (switched off = "off", not a failure); Braille is limited if the person relies on a display and none received it. | `SangamMesh.plan()` |
| 6. Deliver | Each output adapter presents the message. Text on screen is always delivered. If a chosen output is unavailable, a **silent** on-screen fallback is added: captions for speech or Braille, a visual alert for vibration. A fallback never turns on sound or vibration the person did not choose, and outputs the person did not choose are never activated. One adapter failing does not stop the others. | `SangamMesh.route()` |
| 7. Report | `{ used, unavailable, off, fallback, channels, limited }`. In a chat, only `{ channels, limited }` goes back to the server in a `presented` frame, and only "limited" (no channel names) reaches the sender, so nobody learns how another person receives messages. | `SangamMesh.receive()`; `server.js` `presented` handler |

## Why preferences never travel

A person's way of receiving can reveal a disability. MODEMESH therefore resolves preferences **on the recipient's own device**: the server relays only the envelope (text, kind, source, and for signing `via`), and each device routes it with its own profile. The sender learns "Delivered" (the device confirmed receipt) and, when it applies, "may not have reached them in the way they prefer". This is the same privacy rule the chat had before MODEMESH; MODEMESH makes it one code path.

The face-to-face mode is the exception by nature: both people share one screen and can see both columns.

## Output adapters

| id | Delivers | Available when | Report channels |
|---|---|---|---|
| `text` | The message on screen (chat bubble or conversation column) | Always | `screen` |
| `captions` | Large caption line of the newest message | Always | `captions` |
| `audio` | A "Read aloud" button on the message; speaks automatically only if the person chose to (`autoRead`), using the **recipient's** rate, language and voice. Emergency text is spoken by the emergency workflow instead. | Speech engine present | `speech`, `speech-offered` |
| `haptic` | A meaningful vibration (Yes, No, Help, Received, Information...), or nothing if the person switched that pattern off | `navigator.vibrate` exists and vibration is on | `haptic`, `haptic-off` |
| `braille` | Uncontracted Braille preview, recent list, and any connected display adapter (`SangamBraille`) | Always (preview); display only if registered and connected | `braille-preview`, `braille-display` |
| `visual` | A visible banner "New message from ..." (flashes unless reduced motion is on) | Always | `visual-alert` |

Add or replace an adapter with `SangamMesh.registerOutput({ id, label, available(prefs, env), deliver(env, ctx, prefs) })`. `available` returns `true`, `"off"` (the person switched it off) or any other value (unavailable). `deliver` returns `{ channels, ok }` or a Promise of it. A new channel name must also be added to the server's `presented` whitelist in `server/server.js`.

## Interfaces

```js
SangamMesh.normalize({ text, source, kind, reviewed, via, orig, lang, clarifyType, fromName })
  // -> { ok: true, envelope } | { ok: false, error: "empty" | "too_long" | "not_reviewed", message }
SangamMesh.plan(prefs, envelope)              // -> { use, unavailable, off, fallback, limited }
SangamMesh.route(envelope, { name, prefs }, ctx) // -> Promise<{ used, unavailable, off, fallback, channels, limited }>
SangamMesh.receive(chatMessage, ctx)          // chat entry point: this device's profile
SangamMesh.send(raw)                          // normalise + hand to the live chat; client id or null
SangamMesh.lastError()                        // why the last send() was refused
SangamMesh.log()                              // last 30 routing decisions, memory only
SangamProfiles.delivery(profileId)            // delivery preferences of a named profile (clean interface for MODEMESH)
```

`ctx` (all optional): `li` (message element), `caption` (caption element), `readAloud` (override `autoRead`), `local` (another person's settings on this device), `screen(env)`, `visual(env)`, `braille(detail)`.

## Two-way adaptive communication

The same routing serves both directions and any combination of methods. Example (tested in `test-modemesh.js` and in the browser):

* Asha: sends by voice (speech to text, reviewed), receives as captions.
* Bala: sends with the phrase board, receives as speech (her own voice, rate 0.8, Hindi) and captions.
* Asha's message reaches Bala as captions plus speech in Bala's voice settings. Bala's "Yes" reaches Asha as captions only; she is never spoken to, because she did not choose speech.
* If Bala switches speech off mid-conversation, the next message arrives without speech.

Nothing in the code is specific to this example: inputs and outputs are independent per person.

## Turn management

Turns are part of the conversation layer, not of MODEMESH, but they use the same notifications: when the turn becomes yours you get words on screen and a screen-reader announcement always, plus the "Your turn" vibration and a short sound only if you chose them. See `docs/API_DOCUMENTATION.md` (Upgrade section) for the `turn` frames.

## What is and is not verified

* Routing decisions (`normalize`, `plan`, `route`, fallbacks, failing adapters, recipient-specific voice settings, mid-session changes): `test-modemesh.js`, 35 checks, real module, stand-in speech engine and vibration motor.
* In a real Chromium page: two-device chat (two tabs) delivered with the recipient's captions; Two-way conversation in both directions with a recording stand-in for speech. Real speakers, vibration motors, Braille displays and microphones were **not** used.
