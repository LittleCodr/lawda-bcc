/** Runs `task` once the page has loaded and the browser has a free moment. */
export function whenIdle(task: () => void) {
  const queue = () => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(task, { timeout: 2000 });
    else setTimeout(task, 600);
  };
  if (document.readyState === "complete") queue();
  else window.addEventListener("load", queue, { once: true });
}
