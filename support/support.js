// The Turnstile site key is public. Its secret lives exclusively in the Worker.
const endpoint = 'https://tideveil-support.marcusnightingale-1.workers.dev/support';
const sitekey = '0x4AAAAAAHGefPwNw9W8jGNS';
const form = document.querySelector('#support');
const button = form.querySelector('button');
const sendLabel = button.textContent;
const status = document.querySelector('#status');
const fallback = document.querySelector('#fallback');
let token = '', busy = false, widget;
function report(text, error = false) {
  status.textContent = text;
  status.classList.toggle('error', error);
}
function sync() {
  button.disabled = busy || !token;
  button.textContent = busy ? 'Sending…' : sendLabel;
}
function failCheck() {
  token = '';
  sync();
  fallback.hidden = false;
  report('The security check could not load. Please try again or use email.', true);
}
if (endpoint && sitekey) {
  const script = document.createElement('script');
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
  script.onerror = failCheck;
  script.onload = () => {
    try {
      widget = window.turnstile.render('#check', {
        sitekey, action:'tideveil_support', theme:'dark', size:'flexible',
        callback(value) { token = value; sync(); fallback.hidden = true; },
        'expired-callback'() { token = ''; sync(); },
        'error-callback': failCheck,
        'timeout-callback': failCheck
      });
    } catch { failCheck(); }
  };
  form.hidden = false;
  fallback.hidden = true;
  document.head.append(script);
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || !token) return;
  const fields = Object.fromEntries(new FormData(form));
  if (!fields.message.trim()) {
    report('Please enter a message.', true);
    form.elements.message.focus();
    return;
  }
  busy = true;
  sync();
  report('');
  try {
    const response = await fetch(endpoint, {
      method:'POST', headers:{'Content-Type':'application/json'}, credentials:'omit',
      body:JSON.stringify({...fields,token}),signal:AbortSignal.timeout(25000)
    });
    const data = await response.json();
    if (!response.ok) {
      report(data.message || 'Unable to send. Please try again or use email.', true);
      fallback.hidden = false;
      return;
    }
    form.reset();
    form.hidden = true;
    fallback.hidden = true;
    report('Message sent. Thank you for contacting Tideveil support.');
  } catch {
    report('We couldn’t confirm delivery. Your message is still here. Please try again or use email.', true);
    fallback.hidden = false;
  } finally {
    busy = false;
    token = '';
    sync();
    if (!form.hidden && widget !== undefined) window.turnstile.reset(widget);
  }
});
