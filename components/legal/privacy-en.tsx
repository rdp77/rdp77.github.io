import { Section } from "@/components/ui/primitives";
import { profile, siteUrl } from "@/lib/profile";

export function PrivacyEn() {
  return (
    <Section id="privacy" title="Privacy Policy" h1>
      <div className="space-y-4 text-muted [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-fg">
        <p>Last updated: 23 December 2026.</p>
        <p>
          This policy covers {siteUrl}, a personal portfolio run by Moh Ravi Dwi Putra (the
          &quot;site&quot;).
        </p>
        <h2>Data collected</h2>
        <p>
          The site has no accounts. If you use the contact form, the name, email and message you
          submit are sent to me by email through Web3Forms and are used only to reply to you. The
          form is protected by hCaptcha, which may process your IP address and browser data and set
          cookies under its own policy.
        </p>
        <p>
          Anonymous page-view statistics are collected by Vercel Analytics. Errors are reported to
          Sentry, which may receive technical data such as your IP address, browser and the page
          where the error happened. I do not use either to identify visitors.
        </p>
        <h2>IP lookup</h2>
        <p>
          The "Your connection" widget on the home page shows your own public IP address, ISP and
          approximate location. Your IP is requested from ipify by your browser and sent by the
          server to ipwho.is to find the ISP and location. The result is shown only to you; I do not
          store or log it. To protect the free lookup quota, a hashed counter of your IP is kept for
          60 seconds. Both services apply their own privacy policies.
        </p>
        <h2>Content ideas</h2>
        <p>
          Content ideas you submit on the Creators page (the text and an optional name) are stored
          so I can review them. Approved ideas, including the name you gave, are shown publicly
          until I delete them; ideas I have covered stay listed as covered. Do not put personal
          information in an idea. When you send an idea, your browser also emails it to me through
          Web3Forms, which applies its own privacy policy.
        </p>
        <p>
          To count one vote per browser, the vote button sets a cookie (<code>iv</code>) holding a
          random ID; it is used only for idea votes and expires after a year. Votes are stored
          against a keyed hash of that ID, and to limit spam each idea accepts at most five voters
          per network, counted against a keyed hash of your IP address. Rate-limit counters use the
          same IP hash. Neither the ID nor your IP is stored as is. Your own votes are also
          remembered in your browser&apos;s local storage so the buttons show what you picked;
          clearing site data removes both.
        </p>
        <h2>AI chat</h2>
        <p>
          Questions you type into the chat or terminal assistant are sent to an AI gateway I run
          (OmniRoute, at ai.wreative.id), which passes them to an AI model provider. If the gateway
          is unavailable, they are sent to Groq instead. Do not enter personal or sensitive
          information. I do not keep a history of your messages. To save resources, answers are
          reused for up to 10 minutes. A hosted database keeps them for that time under a hash of
          the question. Server memory also holds the question and answer, and a copy can remain
          there until newer ones replace it or the server restarts. To limit abuse, your IP address
          is used as a counter key for 60 seconds in the same database, or in server memory until it
          is cleared if the database is unavailable. Answers may be inaccurate.
        </p>
        <h2>TikTok and Instagram data</h2>
        <p>
          The Creators page uses the TikTok Display API and the Instagram API to show public content
          and statistics of my own accounts (profile picture, post or video list, thumbnails,
          captions, links, follower and view counts) with my authorization. No data of visitors or
          other users of these platforms is collected. The data is cached temporarily on the server
          for display only and is not sold, shared or used for advertising.
        </p>
        <h2>Resume</h2>
        <p>
          The Resume pages embed a PDF from Google Drive. When you open one, your browser connects
          to Google, which may receive your IP address and browser data and set cookies under its
          own policy.
        </p>
        <h2>Third parties</h2>
        <p>
          The site may load content or data from Google Drive, YouTube, GitHub, Spotify, WakaTime,
          Etherscan, ipify, ipwho.is, Discord (Lanyard), Groq, TikTok, Instagram (Meta), hCaptcha
          and similar services. Their own privacy policies apply to that content.
        </p>
        <h2>Your rights</h2>
        <p>
          To ask about or delete any message you sent me,{" "}
          {profile.email ? `contact ${profile.email}.` : "use the contact form."}
        </p>
        <h2>Changes</h2>
        <p>This policy may be updated; the date above shows the latest revision.</p>
      </div>
    </Section>
  );
}
