"use client";

import type HCaptcha from "@hcaptcha/react-hcaptcha";
import { type ComponentProps, lazy, type Ref, Suspense, useEffect } from "react";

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
