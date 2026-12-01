# VoiceMail

VoiceMail is a voice-first email assistant MVP built with React, Vite, and plain CSS. It uses a local mock inbox and a lightweight command parser, so there are no API keys, paid services, or backend requirements.

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. For a production build, run `npm run build`; use `npm run preview` to preview that build.

## Run tests

Run the sender matching and email search regression tests with:

```bash
npm test
```

## What works

- Mock inbox with eight realistic messages, unread and starred filters, categories, inbox search, and an email reader.
- Assistant chat with text commands, processing feedback, and browser text-to-speech responses.
- Browser speech recognition using the Web Speech API where available. Microphone access generally requires localhost or HTTPS and browser permission. If speech recognition is unsupported or blocked, type a command instead.
- Unread email summaries, latest email reading, natural language search, new email drafts, and replies based on the open email.
- Editable recipients, subject, and message body. A second confirmation is required to simulate sending. No email is ever sent.
- Helpful errors for empty input, unclear commands, and unavailable or denied microphone access.

## Example commands

- “Read my latest emails.”
- “Summarize my unread emails.”
- “Find my interview invitation.”
- “Find emails from my professor.”
- “Draft an email requesting an extension.”
- “Reply saying I am available on Friday.”

All inbox content and sending behavior are local demo data. Speech recognition availability varies by browser; text input always works.
