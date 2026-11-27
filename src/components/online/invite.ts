/** Drops ?room= from the address bar, so leaving an online game returns to the game's setup screen. */
export function clearInvite() {
  const url = new URL(window.location.href);
  if (!url.searchParams.has("room")) return;
  url.searchParams.delete("room");
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new PopStateEvent("popstate"));
}
