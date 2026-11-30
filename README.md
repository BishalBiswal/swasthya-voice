# Swasthya Voice

A mobile-friendly voice-first patient-history prototype. It captures short voice turns in the browser, sends them to Sarvam for Indic speech recognition and English translation, and saves confirmed visit records encrypted in this browser on this device. Audio is not stored by this app server. There is no account, cloud patient database, backup, or record sync.

## Start with Docker Compose

1. Install and start Docker Desktop.
2. (Optional) Copy `.env.example` to `.env` and add a Sarvam API key from the Sarvam dashboard. The app starts without `.env` or a key; the voice status will show **Sarvam key not set**.
3. From this directory run:

   ```powershell
   docker compose up
   ```

4. Open <http://localhost:3000> and allow microphone access.

With no key, the home screen and local records UI still work. Add the key and restart Compose to enable transcription and translation. For local development without Docker, run `npm ci` and then `npm run dev`; this starts both the API server and Vite together. Run `npm run lint` and `npm run build` to check changes.

## Voice flow

- Select the consent checkbox before recording. Tap **Tap to speak**, speak for up to 25 seconds, then tap to stop.
- The server sends the audio to Sarvam Saaras v4 and gets the original-language transcript. It then asks Sarvam Mayura to translate it into English. The source transcript is retained. If translation fails, the original remains and the UI tells the clinician to review it.
- Audio is transmitted to Sarvam only after explicit consent. Do not use real patient data in this prototype until your clinic has approved the provider and its privacy terms.
- Speech playback uses installed browser/device voices.
- After saving a visit, the app opens the live conversation translator. Patient and doctor take turns speaking; each turn is transcribed, translated into the other person's selected language, and can be played aloud. This is turn-by-turn (not simultaneous streaming) and turns are saved with the linked visit.
- The **Doctor demo** view needs no sign-up. It searches local visits and shows current ailments, patient-reported history, conversation turns, and doctor-confirmed notes separately. If there are no visits yet, choose **Load demo patient** for a sample record. The local prototype has no login or role-based access control.

## Configuration

`.env.example` lists every app environment variable. Compose uses safe defaults if `.env` is missing. Never commit `.env` or expose `SARVAM_API_KEY` in frontend code.

## Free hosting

For a no-cost public demo, push the project to GitHub and create a Docker **Web Service** on a host that supports Docker deployments. Add `SARVAM_API_KEY` as a server-side environment secret; never add it to repository files or frontend variables. Render currently offers free web services that sleep after 15 minutes without inbound traffic, take about a minute to wake, and use ephemeral filesystems. Patient records are stored in each visitor's browser, so visitors do not share records. Free hosting is for prototypes, not production or real patient information. Confirm current provider limits before deploying.

This is a prototype, not a validated clinical translation or medical system. Review transcripts and translations with the patient before clinical decisions.
