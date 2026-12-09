const hero = document.querySelector('.hero');
const track = document.querySelector('.hero-track');
const copy = document.querySelector('.hero-copy');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const mobile = matchMedia('(max-width: 740px)');
const form = document.querySelector('#contact-form');
const status = document.querySelector('#status');
const role = form.elements.role;
const submitButton = document.querySelector('#submit-label');
const whatsappLink = document.querySelector('#whatsapp-link');
let activeMode = 'requirement';
function updateDetailsLabel() {
  const label = document.querySelector('#details-label');
  if (activeMode === 'meeting') {
    label.textContent = 'What would you like to discuss?';
  } else {
    label.textContent = role.value === 'Landowner' ? 'Tell us about your land' : 'Tell us about your requirement';
  }
}
role.addEventListener('change', updateDetailsLabel);
function showMode(mode) {
  activeMode = mode;
  for (const [id, visible] of [['requirement-fields',mode === 'requirement'],['meeting-fields',mode === 'meeting']]) {
    const group = document.getElementById(id);
    group.hidden = !visible;
    group.querySelectorAll('input').forEach(input => { input.disabled = !visible; });
  }
  document.querySelectorAll('button[data-mode]').forEach(button => {
    const selected = button.dataset.mode === mode;
    button.classList.toggle('outline', !selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  updateDetailsLabel();
  submitButton.textContent = mode === 'meeting' ? 'Open meeting request in WhatsApp' : 'Open enquiry in WhatsApp';
  status.textContent = '';
}
document.querySelectorAll('[data-mode]').forEach(control => {
  control.addEventListener('click', () => {
    if (control.hasAttribute('data-role')) role.value = control.dataset.role;
    showMode(control.dataset.mode);
  });
});
form.addEventListener('submit', event => {
  event.preventDefault();
  const meeting = activeMode === 'meeting';
  const fields = new FormData(form);
  const labels = [
    ['name', 'Name'], ['email', 'Reply email'], ['role', 'Role'],
    ['location', 'Location'], ['acreage', 'Acreage'], ['availability', 'Preferred day or time'],
    ['details', meeting ? 'Discussion topic' : 'Details']
  ];
  const lines = labels.flatMap(([key, label]) => {
    const value = fields.get(key)?.trim();
    return value ? [label + ': ' + value] : [];
  });
  const topic = meeting ? 'Meeting request' : 'Land enquiry';
  const message = ['Hello ISOW Properties,', '', topic, '', ...lines].join(String.fromCharCode(10));
  const chat = new URL(whatsappLink.href);
  chat.searchParams.set('text', message);
  status.textContent = 'Tap Send in WhatsApp to share your request with ISOW.';
  window.location.href = chat.href;
});
submitButton.disabled = false;

document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    const heading = target.querySelector('h1, h2') ?? target;
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    if (target.id === 'top') {
      window.scrollTo({top:0, behavior:reduced.matches ? 'instant' : 'smooth'});
    } else {
      target.scrollIntoView({block:'start', behavior:reduced.matches ? 'instant' : 'smooth'});
    }
  });
});


const motionElements = [...document.querySelectorAll([
  '.section .overline', '.section h2', '#services .split > p',
  '.services article', '.audience-grid article', '.process li',
  '.about-copy > p:not(.overline)', '.about > img',
  '.coverage-city h3', '.location-list li', '.coverage-caption',
  '.contact > div:first-child > p', 'footer > strong'
].join(','))];
const locationLists = [...document.querySelectorAll('.location-list')];
const offsets = new WeakMap();
const clamp = value => Math.min(1, Math.max(0, value));
const ease = value => value * value * (3 - 2 * value);
let pageFrame = 0;
let position = scrollY;
let lastFrame = 0;

function drawPageMotion(time) {
  pageFrame = 0;
  const height = innerHeight;
  const actual = scrollY;
  const hasMotion = !reduced.matches;
  const elapsed = lastFrame ? Math.min(50, time - lastFrame) : 16;
  lastFrame = time;
  position += (actual - position) * (hasMotion ? 1 - Math.exp(-elapsed / 80) : 1);
  const moving = Math.abs(actual - position) > .35;
  if (!moving) position = actual;
  const correction = actual - position;
  const heroRange = Math.max(1, track.offsetHeight - hero.offsetHeight);
  const heroProgress = hasMotion ? clamp((-(track.getBoundingClientRect().top + correction) / heroRange - .035) / .82) : 0;
  const reveal = ease(heroProgress);
  const mobileEdge = Math.min(90, Math.max(55, (copy.offsetHeight + 12) / hero.offsetHeight * 100));
  const fade = ease(clamp((reveal - .025) / (mobile.matches ? .23 : .37)));
  const geometry = motionElements.map(element => {
    const bounds = element.getBoundingClientRect();
    const renderedOffset = hasMotion ? offsets.get(element) ?? 0 : 0;
    const center = bounds.top - renderedOffset + bounds.height / 2 + correction;
    const progress = ease(clamp((height - center) / height));
    const distance = element.matches('img') ? 26 : element.matches('h2') ? 20 : 12;
    return {element, progress, offset:hasMotion ? (1 - progress * 2) * distance : 0};
  });
  const coverage = locationLists.map(list => {
    const bounds = list.getBoundingClientRect();
    return {list, progress:clamp((height * .78 - bounds.top - correction) / Math.max(1, bounds.height))};
  });
  const scrollRange = document.documentElement.scrollHeight - height;
  hero.style.setProperty('--image-edge', (46 * (1 - reveal)) + '%');
  hero.style.setProperty('--mobile-edge', (mobileEdge * (1 - reveal)) + '%');
  hero.style.setProperty('--hero-drift', (reveal * 15) + 'px');
  hero.style.setProperty('--hero-copy-opacity', 1 - fade);
  hero.classList.toggle('is-covering', fade >= .995 && !copy.contains(document.activeElement));
  document.documentElement.style.setProperty('--reading-progress', hasMotion ? clamp(position / Math.max(1, scrollRange)) : 0);
  geometry.forEach(({element, progress, offset}) => {
    offsets.set(element, offset);
    element.classList.add('scroll-motion');
    element.style.setProperty('--scroll-offset', offset + 'px');
    element.style.setProperty('--thumbnail-reveal', (hasMotion ? 55 * (1 - ease(clamp(progress / .22))) : 0) + '%');
  });
  coverage.forEach(({list, progress}) => {
    list.style.setProperty('--coverage-progress', hasMotion ? progress : 1);
  });
  if (moving) queuePageMotion();
  else lastFrame = 0;
}
function queuePageMotion() {
  if (!pageFrame) pageFrame = requestAnimationFrame(drawPageMotion);
}
addEventListener('scroll', queuePageMotion, {passive:true});
addEventListener('resize', queuePageMotion);
addEventListener('load', queuePageMotion);
reduced.addEventListener('change', queuePageMotion);
hero.addEventListener('focusin', queuePageMotion);
hero.addEventListener('focusout', queuePageMotion);
queuePageMotion();
