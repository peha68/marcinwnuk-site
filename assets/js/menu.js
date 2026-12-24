/* Menu na telefonie: zbiera odnośniki z nagłówka pod przyciskiem „Menu”. Bez skryptu nagłówek wygląda jak dawniej. */
(() => {
  const top = document.querySelector('.top'), nav = top && top.querySelector('.top-n');
  if (!nav) return;
  const links = [...nav.querySelectorAll('a:not(.lang):not(.top-cta)')];
  if (!links.length) return;
  const box = document.createElement('div');
  box.className = 'top-m'; box.id = 'menu';
  nav.prepend(box); box.append(...links);
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'top-b'; b.textContent = 'Menu';
  b.setAttribute('aria-controls', 'menu'); b.setAttribute('aria-expanded', 'false');
  nav.prepend(b);
  const set = on => { top.classList.toggle('is-open', on); b.setAttribute('aria-expanded', on); };
  b.addEventListener('click', () => set(!top.classList.contains('is-open')));
  box.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('click', e => { if (!top.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && top.classList.contains('is-open')) { set(false); b.focus(); }
  });
  nav.addEventListener('focusout', e => { if (e.relatedTarget && !nav.contains(e.relatedTarget)) set(false); });
})();
