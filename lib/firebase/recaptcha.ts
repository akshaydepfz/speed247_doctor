import {
  RecaptchaVerifier,
  type Auth,
} from "firebase/auth";

const CONTAINER_ID = "firebase-recaptcha-container";

let verifier: RecaptchaVerifier | null = null;

export function getRecaptchaContainerId(): string {
  return CONTAINER_ID;
}

export function ensureRecaptchaContainer(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(CONTAINER_ID)) return;
  const element = document.createElement("div");
  element.id = CONTAINER_ID;
  element.setAttribute("aria-hidden", "true");
  element.className = "sr-only";
  document.body.appendChild(element);
}

export function getOrCreateRecaptchaVerifier(auth: Auth): RecaptchaVerifier {
  ensureRecaptchaContainer();
  if (verifier) return verifier;

  verifier = new RecaptchaVerifier(auth, CONTAINER_ID, {
    size: "invisible",
    callback: () => {
      /* invisible reCAPTCHA solved */
    },
  });

  return verifier;
}

export async function clearRecaptchaVerifier(): Promise<void> {
  if (!verifier) return;
  try {
    verifier.clear();
  } catch {
    /* already cleared */
  }
  verifier = null;
}