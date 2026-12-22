"use client";

import { useRef, useState } from "react";
import type HCaptcha from "@hcaptcha/react-hcaptcha";
import { Captcha } from "@/components/captcha";
import { Section, btnPrimary, field } from "@/components/ui/primitives";
import { ContactAside } from "@/components/contact-aside";
import { loadValidation, submitContact, validateContact, type ContactErrors } from "@/lib/contact";

type State = "idle" | "loading" | "success" | "error";

// Web3Forms' shared hCaptcha site key (public). Web3Forms verifies the token with its own secret.
const WEB3FORMS_HCAPTCHA_SITE_KEY = "50b2fe65-b00b-4b9e-ad62-3ba471098be2";

function FieldError({ id, message }: { id?: string; message?: string }) {
  return message ? (
    <p id={id} className="mt-1 text-xs text-bad-fg">
      {message}
    </p>
  ) : null;
}

const AUTOCOMPLETE = { name: "name", email: "email", subject: "off" } as const;

function TextField({ name, error }: { name: keyof typeof AUTOCOMPLETE; error?: string }) {
  return (
    <div>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium capitalize">
        {name}
      </label>
      <input
        id={name}
        name={name}
        type={name === "email" ? "email" : "text"}
        className={field}
        maxLength={name === "email" ? 254 : 100}
        aria-invalid={!!error}
        aria-describedby={error ? `${name}-err` : undefined}
        autoComplete={AUTOCOMPLETE[name]}
      />
      <FieldError id={`${name}-err`} message={error} />
    </div>
  );
}

export function Contact() {
  // hCaptcha is about 1.6 MB: load it when the visitor starts on the form, not on page load.
  const [captchaOn, setCaptchaOn] = useState(false);
  const [captchaFailed, setCaptchaFailed] = useState(false);
  const [state, setState] = useState<State>("idle");
  const [errors, setErrors] = useState<ContactErrors>({});
  const captcha = useRef<HCaptcha>(null);
  const [failMsg, setFailMsg] = useState("");
  const accessKey = process.env.NEXT_PUBLIC_WEB3FORMS_KEY;
  const siteKey = WEB3FORMS_HCAPTCHA_SITE_KEY;

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCaptchaOn(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    setFailMsg("");
    // Set before the first await, so a second Enter can't send the form twice.
    setState("loading");
    try {
      const next = await validateContact((k) => String(fd.get(k) ?? "").trim(), !!siteKey);
      setErrors(next);
      if (Object.keys(next).length) {
        setState("idle");
        return;
      }
      if (!accessKey) {
        setState("error");
        return;
      }
      await submitContact(fd, accessKey);
      form.reset();
      captcha.current?.resetCaptcha();
      setState("success");
    } catch (err) {
      setFailMsg(err instanceof Error ? err.message : "");
      captcha.current?.resetCaptcha();
      setState("error");
    }
  }

  return (
    <Section h1 id="contact" eyebrow="Contact" title="Let's talk">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_380px]">
        <form
          onSubmit={onSubmit}
          onFocus={() => {
            setCaptchaOn(true);
            loadValidation().catch(() => {});
          }}
          noValidate
          className="grid max-w-2xl min-w-0 content-start gap-5"
          aria-busy={state === "loading"}
        >
          {(["name", "email", "subject"] as const).map((k) => (
            <TextField key={k} name={k} error={errors[k]} />
          ))}
          <div>
            <label htmlFor="message" className="mb-1.5 block text-sm font-medium">
              Message
            </label>
            <textarea
              id="message"
              name="message"
              rows={5}
              maxLength={5000}
              className={field}
              aria-invalid={!!errors.message}
              aria-describedby={errors.message ? "message-err" : undefined}
            />
            <FieldError id="message-err" message={errors.message} />
          </div>
          {siteKey && (
            // 78px is the height of the hCaptcha checkbox; reserved so the button doesn't move.
            <div className="min-h-[78px]">
              {captchaOn && (
                <Captcha
                  ref={captcha}
                  sitekey={siteKey}
                  theme="dark"
                  onLoad={() => setCaptchaFailed(false)}
                  onError={() => setCaptchaFailed(true)}
                />
              )}
              {captchaFailed && (
                <FieldError message="Verification failed to load. Disable your ad blocker or open in another browser." />
              )}
              {errors.captcha && <FieldError message={errors.captcha} />}
            </div>
          )}
          <div className="flex items-center gap-4">
            <button
              type="submit"
              disabled={state === "loading"}
              className={`${btnPrimary} disabled:opacity-60`}
            >
              {state === "loading" ? "Sending…" : "Send message"}
            </button>
            <p role="status" aria-live="polite" className="text-sm">
              {state === "success" && (
                <span className="text-ok-fg">Thanks, your message was sent.</span>
              )}
              {state === "error" && (
                <span className="text-bad-fg">
                  {accessKey
                    ? failMsg || "Something went wrong. Please try again."
                    : "Form not configured (missing NEXT_PUBLIC_WEB3FORMS_KEY)."}
                </span>
              )}
            </p>
          </div>
        </form>
        <ContactAside />
      </div>
    </Section>
  );
}
