/* Google Analytics with consent: nothing is stored on the device until the visitor says yes. */
window.dataLayer = window.dataLayer || [];
function gtag() { window.dataLayer.push(arguments); }
(function () {
  var yes = false;
  try { var c = JSON.parse(localStorage.getItem('md-cookies') || 'null'); yes = !!c && c.stats === true && Date.now() - c.at < 365 * 864e5; } catch (e) { /* no choice saved */ }
  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: yes ? 'granted' : 'denied' });
  gtag('js', new Date());
  gtag('config', document.currentScript.dataset.id);
})();
