"use client";

import type HCaptcha from "@hcaptcha/react-hcaptcha";
import {
  type ComponentProps,
  lazy,
  type Ref,
  type RefObject,
  Suspense,
  useEffect,
  useState,
} from "react";

type Props = ComponentProps<typeof HCaptcha> & { ref?: Ref<HCaptcha> };

// Stands in when the chunk can't be downloaded: report it instead of crashing the page.
function Unavailable({ onError }: Pick<Props, "onError">) {
  // biome-ignore lint/correctness/useExhaustiveDependencies: report once
  useEffect(() => onError?.("script-error"), []);
  return null;
}

// Kept out of the page bundle; downloaded when first rendered.
const LazyHCaptcha = lazy(() =>
  import("@hcaptcha/react-hcaptcha").catch(() => ({
    default: Unavailable as unknown as typeof HCaptcha,
  })),
);

export function Captcha(props: Props) {
  return (
    <Suspense fallback={null}>
      <LazyHCaptcha {...props} />
    </Suspense>
  );
}

const INTERACTIONS = ["pointerdown", "pointermove", "touchstart", "keydown", "scroll"] as const;

// hCaptcha is about 1.6 MB, so wait until the form is on screen and the visitor has interacted with
// the site. Clicking a link to get here counts, so after in-site navigation it loads right away.
export function useCaptchaOn(form: RefObject<HTMLElement | null>) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (on || !form.current) return;
    let inView = false;
    let active = navigator.userActivation?.hasBeenActive ?? false;
    const check = () => {
      if (inView && active) setOn(true);
    };
    const interact = () => {
      active = true;
      check();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        check();
      },
      { rootMargin: "200px" },
    );
    io.observe(form.current);
    for (const type of INTERACTIONS)
      window.addEventListener(type, interact, { passive: true, once: true });
    return () => {
      io.disconnect();
      for (const type of INTERACTIONS) window.removeEventListener(type, interact);
    };
  }, [on, form]);
  return [on, () => setOn(true)] as const;
}
