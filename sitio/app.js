{
  const todos = (s) => document.querySelectorAll(s);

  // El cursor pasa de una pantalla a otra, y el texto se escribe donde está.
  const mesa = document.getElementById("mesa"), cursor = document.getElementById("cursor"), texto = document.getElementById("texto");
  const pantallas = [...todos(".pantalla")];
  let activa = null, tocado = false;
  const escribir = () => { if (activa) activa.querySelector("p").textContent = texto.value || texto.placeholder; };
  const mover = (x, y) => {
    const m = mesa.getBoundingClientRect();
    const px = m.left + Math.max(0, Math.min(x, m.width - 8)), p = pantallas.find((e) => px < e.getBoundingClientRect().right) || pantallas.at(-1);
    const r = p.getBoundingClientRect();
    y = Math.max(r.top - m.top + 10, Math.min(y, m.height - 26));
    cursor.style.transform = `translate(${px - m.left}px,${y}px)`;
    if (p === activa) return;
    activa = p;
    for (const e of pantallas) { e.classList.toggle("aqui", e === p); if (e !== p) e.querySelector("p").textContent = ""; }
    escribir();
  };
  const seguir = (e) => { const m = mesa.getBoundingClientRect(); tocado = true; mover(e.clientX - m.left, e.clientY - m.top); };
  mesa.addEventListener("pointermove", seguir);
  mesa.addEventListener("pointerdown", seguir);
  texto.addEventListener("input", () => { tocado = true; escribir(); });
  addEventListener("resize", () => mover(mesa.clientWidth * .3, mesa.clientHeight * .6));
  mover(mesa.clientWidth * .3, mesa.clientHeight * .6);
  // Un paseo de muestra hasta que alguien toca la mesa.
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const paso = (t) => {
      if (tocado) return;
      const f = (1 - Math.cos(t / 2200)) / 2;
      mover(mesa.clientWidth * (.24 + f * .7), mesa.clientHeight * (.62 + Math.sin(t / 900) * .12));
      requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  // Destaca la descarga del sistema desde el que se visita.
  const ua = navigator.userAgent;
  const so = /android/i.test(ua) ? "android" : /iphone|ipad/i.test(ua) || (/mac/i.test(ua) && navigator.maxTouchPoints > 1) ? ""
    : /windows/i.test(ua) ? "windows" : /mac/i.test(ua) ? "mac" : "";
  if (so) for (const e of todos(`[data-so="${so}"]`)) e.classList.add("mio");

  // Los enlaces ya apuntan al último release; esto solo añade la versión y el tamaño.
  fetch("https://api.github.com/repos/JansenDev/unimando-web/releases/latest")
    .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
    .then((r) => {
      const fecha = new Date(r.published_at).toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" });
      document.getElementById("version").textContent = `Versión ${r.tag_name.replace(/^v/, "")}, del ${fecha}. Gratis, sin cuentas y sin anuncios.`;
      for (const s of todos("[data-peso]")) {
        const a = r.assets.find((x) => x.name === s.dataset.peso);
        if (a) s.textContent += `, ${(a.size / 1048576).toLocaleString("es", { maximumFractionDigits: 1 })} MB`;
      }
    })
    .catch(() => {});
}
