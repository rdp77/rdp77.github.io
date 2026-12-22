# View resume on /resume

## Intent

Visitors read the resume without leaving this site. "Download resume" becomes "View resume".
Ravi updates the resume by uploading a new file to Drive and repointing the shortlink on
`link.wreative.com`. That must never need a change or deploy here.

## Goals

- `/resume` shows the designed version, `/resume/ats` the ATS version, both embedded from Drive.
- The embed follows the shortlink, within minutes of a change on a visited page.
- If the embed cannot be resolved, the page still offers a working link to the resume.

## Non-goals

- Own PDF renderer, PDF stored in `public/`, popup viewer.

## Constraints

- The shortlinks and Drive `/view` refuse framing. Drive `/file/d/<id>/preview` sent no framing
  ban when checked on 2026-12-22, and both files render in Chromium.
- New Drive files must be shared as "Anyone with the link", or visitors see Google's access page.

## Approaches

1. **Resolve the shortlink on the server (chosen).** Fits Ravi's update flow. Costs one small
   cached fetch.
2. Hardcode Drive file IDs in `lib/profile.ts`. Less code, but breaks on every new upload.
3. Popup viewer. Keeps visitors on the current page, but gives less reading room and no shareable URL.

## Design

- `lib/data/resume.ts`: request the shortlink without following redirects, read `Location`, accept
  only a `https://drive.google.com/file/d/<id>/` URL, return the `/preview` URL. Uses `"use cache"`
  with `cacheLife("minutes")`; on failure it reports the error and returns null, retried soon after.
- `/resume` and `/resume/ats`: heading, links to switch version (`aria-current` on the active one),
  "Open in new tab" using the shortlink, then the iframe with a descriptive `title`.
- The iframe runs edge to edge and fills the screen below the nav and a compact toolbar. Mobile
  shows "Open in new tab" as a full-width button above it. Touch targets at least 44px.
- The custom cursor hides over any iframe (Drive, hCaptcha), which draws its own native cursor.
- Loading text sits behind the iframe. On resolve failure, a message and the shortlink button
  replace the iframe.
- `ResumeMenu`: keeps both options, now same-tab internal links. Hero and About triggers both read
  "View resume"; About swaps the download icon for an eye.
- Add both routes to the sitemap. Check `/privacy` and mention the Google Drive embed if missing.

## Testing

- Unit: valid Drive redirect, non-Drive redirect, missing `Location`, failed request.
- Browser: both versions at desktop and mobile widths, keyboard access, and the failure state.

## Left to the builder

- Exact spacing and copy, following existing primitives.
