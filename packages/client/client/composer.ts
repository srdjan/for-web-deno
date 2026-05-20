// Composer island. Adds keyboard ergonomics and draft persistence to the
// HTMX-wired <form class="composer"> in every channel view. Kept dependency
// free so it ships in the base island bundle.

const DRAFT_PREFIX = "stoat-draft:";

function draftKeyFor(form: HTMLFormElement): string {
  return DRAFT_PREFIX + (form.getAttribute("hx-post") ?? "");
}

function setup(form: HTMLFormElement): void {
  // HTMX swaps that preserve the form node would otherwise re-bind listeners
  // each time, accumulating duplicates across navigations.
  if (form.dataset.composerBound === "1") return;
  form.dataset.composerBound = "1";

  const textarea = form.querySelector<HTMLTextAreaElement>(
    'textarea[name="content"]',
  );
  if (!textarea) return;

  const draftKey = draftKeyFor(form);
  const stored = sessionStorage.getItem(draftKey);
  if (stored) textarea.value = stored;

  textarea.addEventListener("input", () => {
    if (textarea.value) sessionStorage.setItem(draftKey, textarea.value);
    else sessionStorage.removeItem(draftKey);
    autoresize(textarea);
  });

  textarea.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  autoresize(textarea);
}

function clearComposer(form: HTMLFormElement): void {
  const textarea = form.querySelector<HTMLTextAreaElement>(
    'textarea[name="content"]',
  );
  if (!textarea) return;

  sessionStorage.removeItem(draftKeyFor(form));
  textarea.value = "";
  autoresize(textarea);
}

function autoresize(textarea: HTMLTextAreaElement): void {
  textarea.style.height = "auto";
  textarea.style.height = `${Math.min(textarea.scrollHeight, 200)}px`;
}

function init(): void {
  for (
    const form of document.querySelectorAll<HTMLFormElement>("form.composer")
  ) {
    setup(form);
  }
}

document.addEventListener("DOMContentLoaded", init);
if (document.readyState !== "loading") init();

// Re-bind after HTMX swaps replace the composer DOM nodes.
document.addEventListener("htmx:afterSwap", init);

document.addEventListener("htmx-after-request", (event) => {
  const detail = (event as CustomEvent<{
    ctx?: {
      response?: { status?: number };
      sourceElement?: Element;
    };
  }>).detail;
  const source = detail?.ctx?.sourceElement;
  const status = detail?.ctx?.response?.status;
  if (
    status !== undefined && status < 400 &&
    source instanceof HTMLFormElement &&
    source.matches("form.composer")
  ) {
    clearComposer(source);
  }
});
