// Mobile menu
const menu = document.querySelector('.menu');
const nav = document.getElementById('nav');
const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); menu.textContent = open ? 'Close' : 'Menu'; };
menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

// Quote form: sends in the background. Without JavaScript it still posts normally.
const form = document.querySelector('form[data-quote]');
if (form) {
  const garment = form.elements.product;
  const wanted = location.hash.slice(1);
  const match = [...garment.options].find((o) => o.dataset.for === wanted);
  if (match) { garment.value = match.value; form.scrollIntoView(); }
  form.elements.page.value = document.referrer.startsWith(location.origin) ? new URL(document.referrer).pathname : location.pathname;

  const status = form.querySelector('.status');
  const button = form.querySelector('button');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      status.textContent = 'Sent. Thank you. We’ll reply to the email address you gave.';
    } catch {
      status.textContent = 'That didn’t send. Please try again, or email hello@clothingbangladesh.com.';
    }
    button.disabled = false;
  });
}
