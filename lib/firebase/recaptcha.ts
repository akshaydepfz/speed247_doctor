import {
  RecaptchaVerifier,
  type Auth,
} from "firebase/auth";

const CONTAINER_ID = "firebase-recaptcha-container";

let verifier: RecaptchaVerifier | null = null;
let createVerifierPromise: Promise<RecaptchaVerifier> | null = null;

export function getRecaptchaContainerId(): string {
  return CONTAINER_ID;
}

function removeRecaptchaContainer(): void {
  if (typeof document === "undefined") return;
  document.getElementById(CONTAINER_ID)?.remove();
}

/** Ensures an empty reCAPTCHA mount node exists in the document. */
export function ensureRecaptchaContainer(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(CONTAINER_ID)) return;
  const element = document.createElement("div");
  element.id = CONTAINER_ID;
  element.setAttribute("aria-hidden", "true");
  element.className = "sr-only";
  document.body.appendChild(element);
}

export function isRecaptchaLifecycleError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";
  return /already been rendered|recaptcha has expired/i.test(message);
}

async function createRecaptchaVerifier(auth: Auth): Promise<RecaptchaVerifier> {
  removeRecaptchaContainer();
  ensureRecaptchaContainer();

  const instance = new RecaptchaVerifier(auth, CONTAINER_ID, {
    size: "invisible",
    callback: () => {
      /* invisible reCAPTCHA solved */
    },
    "expired-callback": () => {
      void clearRecaptchaVerifier();
    },
  });

  await instance.render();
  verifier = instance;
  return instance;
}

/**
 * Returns a single shared RecaptchaVerifier for the app session.
 * Concurrent callers await the same in-flight initialization.
 */
export async function getOrCreateRecaptchaVerifier(
  auth: Auth,
): Promise<RecaptchaVerifier> {
  if (verifier) return verifier;
  if (createVerifierPromise) return createVerifierPromise;

  createVerifierPromise = createRecaptchaVerifier(auth).finally(() => {
    createVerifierPromise = null;
  });

  return createVerifierPromise;
}

/** Destroys the verifier and removes the DOM container so a new widget can mount. */
export async function clearRecaptchaVerifier(): Promise<void> {
  if (createVerifierPromise) {
    try {
      await createVerifierPromise;
    } catch {
      /* initialization failed; still tear down partial state */
    }
    createVerifierPromise = null;
  }

  if (verifier) {
    try {
      verifier.clear();
    } catch {
      /* already cleared */
    }
    verifier = null;
  }

  removeRecaptchaContainer();
}

/** Full reset: destroy any existing widget and create a fresh verifier. */
export async function resetRecaptchaVerifier(auth: Auth): Promise<RecaptchaVerifier> {
  await clearRecaptchaVerifier();
  return getOrCreateRecaptchaVerifier(auth);
}