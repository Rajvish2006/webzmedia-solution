(function () {
  var currentScript = document.currentScript;
  if (!currentScript) return;
  var gaId = currentScript.getAttribute('data-ga-id') || '';
  if (!/^G-[A-Z0-9]+$/i.test(gaId)) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', gaId);
})();
