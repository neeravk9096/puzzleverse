// Global puzzle ad trigger.
// Usage from any script (console, custom code, or injected ad script):
//   showPuzzleAd();
// Opens the same styled overlay React renders (gold "Sponsored Ad" badge,
// 5s countdown skip, ad content container).
window.showPuzzleAd = function () {
  window.dispatchEvent(new CustomEvent('pv:show-ad'));
};
