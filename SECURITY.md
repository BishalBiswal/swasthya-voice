# Security policy

Swasthya Voice is an early prototype and is not approved for real patient data or clinical use. It has no user accounts, clinician authentication, server-side patient database, or role-based access control.

## Reporting a vulnerability

Please do not report vulnerabilities containing patient information or exploit details in a public issue. If GitHub private vulnerability reporting is enabled for this repository, use **Report a vulnerability** in the repository's Security tab. Otherwise, contact the repository owner privately before sharing details.

## Data and secrets

- Never commit `.env`, API keys, recordings, exports, or real patient records.
- Browser records are encrypted in IndexedDB on the device that created them; this is not a substitute for an audited clinical data-protection system.
- Voice clips are sent to Sarvam only after the user checks the consent box. Review Sarvam's current privacy and retention terms before using sensitive information.
- Do not deploy this prototype for real patients or rely on its transcripts/translations for clinical decisions.
