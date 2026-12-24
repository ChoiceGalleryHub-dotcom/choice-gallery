(() => {
  const theme = document.getElementById("themeToggle");
  const menuButton = document.getElementById("menuButton");
  const menu = document.getElementById("mobileMenu");
  try {
    if (localStorage.getItem("choice-gallery-theme") === "dark") {
      document.body.classList.add("dark");
      theme.textContent = "☀️";
    }
  } catch (_) {}
  theme.addEventListener("click", () => {
    const dark = document.body.classList.toggle("dark");
    theme.textContent = dark ? "☀️" : "🌙";
    try { localStorage.setItem("choice-gallery-theme", dark ? "dark" : "light"); } catch (_) {}
  });
  function closeMenu() {
    menu.classList.remove("open");
    menuButton.textContent = "☰";
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open menu");
  }
  menuButton.addEventListener("click", () => {
    if (menu.classList.contains("open")) return closeMenu();
    menu.classList.add("open");
    menuButton.textContent = "✕";
    menuButton.setAttribute("aria-expanded", "true");
    menuButton.setAttribute("aria-label", "Close menu");
  });
  menu.querySelectorAll("a").forEach(link => link.addEventListener("click", closeMenu));
  document.addEventListener("keydown", event => { if (event.key === "Escape") closeMenu(); });
  document.querySelectorAll("#currentYear").forEach(el => { el.textContent = new Date().getFullYear(); });
  const hero = document.getElementById("perfumeHero");
  const buttons = document.querySelectorAll(".perfume-thumbs button");
  buttons.forEach(button => button.addEventListener("click", () => {
    hero.src = "assets/perfumes/" + button.dataset.image;
    hero.alt = button.dataset.alt;
    buttons.forEach(item => item.setAttribute("aria-pressed", String(item === button)));
  }));
})();
