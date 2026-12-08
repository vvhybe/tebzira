// The web edition's one script. Opened from a QR code in the PDF, the page plays the clip the code
// points to, unless the phone asks for reduced motion: then the clip waits for a tap on play.
addEventListener('DOMContentLoaded', () => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const clip = location.hash && document.getElementById(location.hash.slice(1));
  const video = clip && clip.querySelector('video');
  if (video) video.play().catch(() => {});
});
