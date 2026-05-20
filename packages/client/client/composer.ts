// Composer island. Adds keyboard ergonomics and draft persistence to the
// HTMX-wired <form class="composer"> in every channel view. Kept dependency
// free so it ships in the base island bundle.

const DRAFT_PREFIX = "stoat-draft:";

function setup(form: HTMLFormElement): void {
  // HTMX swaps that preserve the form node would otherwise re-bind listeners
  // each time, accumulating duplicates across navigations.
  if (form.dataset.composerBound === "1") return;
  form.dataset.composerBound = "1";

  const textarea = form.querySelector<HTMLTextAreaElement>(
    'textarea[name="content"]',
  );
  if (!textarea) return;

  const draftKey = DRAFT_PREFIX + (form.getAttribute("hx-post") ?? "");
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

  form.addEventListener("htmx:afterRequest", (event) => {
    const detail = (event as CustomEvent<{ successful?: boolean }>).detail;
    if (detail && detail.successful) {
      sessionStorage.removeItem(draftKey);
      textarea.value = "";
      autoresize(textarea);
    }
  });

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
