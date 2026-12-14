// Fades sections in as they scroll into view. Plain script, no module needed.
(() => {
  const items = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (e.isIntersecting) {
        e.target.classList.add("is-in");
        io.unobserve(e.target); // animate once
      }
    }
  }, { threshold: 0.15 });
  items.forEach((el) => io.observe(el));
})();
