const header = document.querySelector('.header');
const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#primary-nav');
const hero = document.querySelector('.hero');
const heroArt = document.querySelector('.hero-art');
const motion = matchMedia('(prefers-reduced-motion: no-preference)');
const desktop = matchMedia('(min-width: 821px)');

function setMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}

header.classList.add('menu-enabled');
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (link && nav.classList.contains('open')) {
    setMenu(false);
    const target = document.querySelector(link.hash);
    target.tabIndex = -1;
    target.focus({preventScroll: true});
  }
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    setMenu(false);
    menu.focus();
  }
});
desktop.addEventListener('change', () => setMenu(false));

let pendingScroll = false;
function updateLighting() {
  pendingScroll = false;
  header.classList.toggle('scrolled', scrollY > 24);
  if (desktop.matches && motion.matches && scrollY <= hero.offsetHeight) {
    heroArt.style.setProperty('--parallax', Math.min(20, scrollY * .035) + 'px');
  }
}
window.addEventListener('scroll', () => {
  if (!pendingScroll) {
    pendingScroll = true;
    requestAnimationFrame(updateLighting);
  }
}, {passive: true});
updateLighting();

if (motion.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('revealed');
        reveal.unobserve(entry.target);
      }
    }
  }, {threshold: .10});
  document.querySelectorAll('.reveal').forEach(element => reveal.observe(element));
}

const money = amount => new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
const car = document.querySelector('#car');
const options = document.querySelector('#options');
const currentCar = document.querySelector('#current-car');
const selection = document.querySelector('#selection');
const total = document.querySelector('#total');
const quoteNote = document.querySelector('#quote-note');
const transfer = document.querySelector('#transfer');
const reset = document.querySelector('#reset');

const services = Array.from(document.querySelectorAll('[data-service]'), card => {
  const name = card.querySelector('h3').textContent;
  const price = card.dataset.price ? Number(card.dataset.price) : null;
  const button = card.querySelector('button');
  const label = document.createElement('label');
  label.className = 'option';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.checked = card.dataset.service === 'wash';
  const title = document.createElement('span');
  title.textContent = name;
  const cost = document.createElement('small');
  label.append(input, title, cost);
  options.append(label);
  button.disabled = false;
  button.addEventListener('click', () => {
    input.checked = !input.checked;
    renderEstimate();
  });
  return {name, price, button, input, cost};
});

function getEstimate() {
  const selected = services.filter(service => service.input.checked);
  const multiplier = Number(car.value);
  const base = selected.reduce((sum, service) => sum + (service.price ?? 0), 0);
  return {
    selected, multiplier,
    className: car.selectedOptions[0].textContent,
    hasQuote: selected.some(service => service.price === null),
    totalText: selected.length && base === 0 ? 'После осмотра' : money(Math.round(base * multiplier))
  };
}

function renderEstimate() {
  const estimate = getEstimate();
  currentCar.textContent = estimate.className;
  for (const {price, button, input, cost} of services) {
    button.setAttribute('aria-pressed', String(input.checked));
    button.firstElementChild.textContent = input.checked ? '✓' : '+';
    cost.textContent = price === null ? 'После осмотра' : money(Math.round(price * estimate.multiplier));
  }
  const lines = estimate.selected.map(service => service.name + (service.price === null ? ' · после осмотра' : ''));
  selection.replaceChildren(...(lines.length ? lines : ['Добавьте услуги из списка.']).map(text => {
    const item = document.createElement('li');
    item.textContent = text;
    return item;
  }));
  total.textContent = estimate.totalText;
  quoteNote.hidden = !estimate.hasQuote || estimate.totalText === 'После осмотра';
  transfer.disabled = !lines.length;
  reset.disabled = !lines.length && car.selectedIndex === 1;
}

options.addEventListener('change', renderEstimate);
car.addEventListener('change', renderEstimate);
reset.addEventListener('click', () => {
  services.forEach(({input}) => { input.checked = false; });
  car.selectedIndex = 1;
  renderEstimate();
  car.focus({preventScroll: true});
});
renderEstimate();

const form = document.querySelector('#form');
const request = document.querySelector('#request');
const formEstimate = document.querySelector('#form-estimate');
const status = document.querySelector('#status');
const fields = [form.elements.name, form.elements.phone, form.elements.model, request];

transfer.addEventListener('click', () => {
  const estimate = getEstimate();
  request.value = estimate.selected.map(service => service.name).join(', ');
  request.setCustomValidity('');
  formEstimate.textContent = estimate.className + ' · ' + estimate.totalText;
  if (estimate.hasQuote && estimate.totalText !== 'После осмотра') {
    formEstimate.textContent += ' + услуги с ценой после осмотра';
  }
  formEstimate.hidden = false;
  status.hidden = true;
  location.hash = 'booking';
  form.elements.name.focus({preventScroll: true});
});

form.addEventListener('input', event => {
  event.target.setCustomValidity('');
  status.hidden = true;
  if (event.target === request) {
    formEstimate.hidden = true;
    formEstimate.textContent = '';
  }
});
form.addEventListener('submit', event => {
  event.preventDefault();
  for (const field of fields) {
    field.value = field.value.trim();
    if (!field.value) field.setCustomValidity('Заполните это поле.');
  }
  const phone = form.elements.phone;
  const digits = phone.value.replace(/\D/g, '');
  if (phone.value && (!/^\+?[\d\s()\-]+$/.test(phone.value) || digits.length < 7 || digits.length > 15)) {
    phone.setCustomValidity('Введите тестовый телефон из 7–15 цифр.');
  }
  if (!form.reportValidity()) return;
  form.reset();
  formEstimate.hidden = true;
  formEstimate.textContent = '';
  status.textContent = 'Демонстрационная заявка проверена. Данные не отправлены и не сохранены.';
  status.hidden = false;
});
form.querySelector('button[type=submit]').disabled = false;

const lightbox = document.querySelector('#lightbox');
const zoomImage = lightbox.querySelector('img');
const imageTitle = document.querySelector('#image-title');
let galleryTrigger;
document.querySelectorAll('.gallery-item').forEach(link => {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !lightbox.showModal) return;
    event.preventDefault();
    galleryTrigger = link;
    zoomImage.src = link.href;
    zoomImage.alt = link.querySelector('img').alt;
    imageTitle.textContent = link.querySelector('.gallery-caption').textContent.trim();
    lightbox.showModal();
  });
});
lightbox.querySelector('button').addEventListener('click', () => lightbox.close());
lightbox.addEventListener('click', event => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener('close', () => galleryTrigger.focus({preventScroll: true}));
