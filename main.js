const NEGOCIO = {
  nombre: "Acompañamiento Tanatológico",
  direccion: "Via de los claveles #1104 colinas del Carmen",
  horario: "De lunes a viernes de 9:00 a 14:00 y de 16:00 a 19:00. Sábado de 9:00 a 14:00.",
  responsable: "Acompañamiento Tanatológico",
  mapaUrl: "https://www.google.com/maps?q=Via%20de%20los%20claveles%201104%20colinas%20del%20Carmen&output=embed"
};

const EQUIPO = [
  { nombre: "Andrea Piña", enfoque: "Cognitivo-conductual", poblacion: "Niños, adolescentes y adultos", telefono: "5214778159248" },
  { nombre: "Nallely González", enfoque: "Psicoanálisis", poblacion: "Adolescentes y adultos", telefono: "5214793405294" },
  { nombre: "Montserrat Mares", enfoque: "Cognitivo-humanista y tanatología", poblacion: "Adultos y adultos mayores", telefono: "5214772606860" },
  { nombre: "Diana Torres", enfoque: "Atención general", poblacion: "Niños, adolescentes y adultos", telefono: "5214775240855" }
];
window.EQUIPO = EQUIPO;

const navItems = [["index.html","Inicio"],["servicios.html","Servicios"],["equipo.html","Equipo"],["contacto.html","Contacto"],["pacientes.html","Pacientes"],["privacidad.html","Privacidad"]];

function currentPage() {
  return window.location.pathname.split("/").pop() || "index.html";
}

function renderSiteChrome() {
  const headerSlot = document.querySelector("[data-site-header]");
  if (headerSlot) {
    const current = currentPage();
    headerSlot.innerHTML = `
      <header class="site-header">
        <div class="header-inner">
          <a class="brand" href="index.html" aria-label="${NEGOCIO.nombre}, inicio">
            <img src="logo-icon.png" alt="" width="44" height="44">
            <span>Acompañamiento <strong>Tanatológico</strong></span>
          </a>
          <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="main-nav">
            <span class="menu-line"></span><span class="menu-line"></span><span class="sr-only">Abrir menú</span>
          </button>
          <nav id="main-nav" class="main-nav" aria-label="Navegación principal">
            ${navItems.map(([href,label]) => `<a href="${href}" ${current === href ? 'aria-current="page"' : ""}>${label}</a>`).join("")}
          </nav>
        </div>
      </header>`;
    const toggle = headerSlot.querySelector(".menu-toggle");
    const nav = headerSlot.querySelector(".main-nav");
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("is-open", !open);
    });
  }

  const footerSlot = document.querySelector("[data-site-footer]");
  if (footerSlot) {
    footerSlot.innerHTML = `
      <footer class="site-footer">
        <div class="footer-inner">
          <div><p class="footer-name">${NEGOCIO.nombre}</p><p>${NEGOCIO.direccion}</p></div>
          <div><p>${NEGOCIO.horario}</p></div>
          <div class="footer-links"><a href="contacto.html">Contacto</a><a href="privacidad.html">Aviso de privacidad</a></div>
        </div>
      </footer>`;
  }
}

function renderTeam(containerSelector) {
  document.querySelectorAll(containerSelector).forEach(container => {
    container.innerHTML = EQUIPO.map(person => `
      <article class="team-card">
        <div class="team-card-top"><h3>${person.nombre}</h3><p class="team-focus">${person.enfoque}</p></div>
        <p><span>Población</span>${person.poblacion}</p>
        <a class="text-link" href="https://wa.me/${person.telefono}" target="_blank" rel="noopener noreferrer">Escribir por WhatsApp <span aria-hidden="true">↗</span></a>
      </article>`).join("");
  });
}

function populatePrivacyData() {
  document.querySelectorAll("[data-negocio='responsable']").forEach(el => el.textContent = NEGOCIO.responsable);
  document.querySelectorAll("[data-negocio='direccion']").forEach(el => el.textContent = NEGOCIO.direccion);
}

function setupContactForm() {
  const form = document.querySelector("#contact-form");
  if (!form) return;
  const professionalSelect = document.querySelector("#professional");
  EQUIPO.forEach(person => {
    const option = document.createElement("option");
    option.value = person.nombre;
    option.dataset.phone = person.telefono;
    option.textContent = person.nombre;
    professionalSelect.appendChild(option);
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const fields = [
      ["name","Escribe tu nombre."],["contact","Escribe un teléfono o correo."],
      ["professional","Selecciona con quién quieres hablar."],
      ["reason","Selecciona el motivo de tu solicitud."],
      ["message","Cuéntanos brevemente cómo podemos ayudarte."]
    ];
    let valid = true;
    fields.forEach(([id,message]) => {
      const field = form.elements[id];
      const error = document.querySelector(`[data-error-for="${id}"]`);
      if (!field.value.trim()) {
        field.setAttribute("aria-invalid","true");
        if (error) error.textContent = message;
        valid = false;
      } else {
        field.removeAttribute("aria-invalid");
        if (error) error.textContent = "";
      }
    });
    const consent = form.elements.consent;
    const consentError = document.querySelector('[data-error-for="consent"]');
    if (!consent.checked) {
      consent.setAttribute("aria-invalid","true");
      consentError.textContent = "Debes aceptar el tratamiento de tus datos.";
      valid = false;
    } else {
      consent.removeAttribute("aria-invalid");
      consentError.textContent = "";
    }
    if (!valid) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    const selected = professionalSelect.options[professionalSelect.selectedIndex];
    const text = [
      "Hola, quiero solicitar acompañamiento.",
      `Nombre: ${form.elements.name.value.trim()}`,
      `Contacto: ${form.elements.contact.value.trim()}`,
      `Profesional: ${selected.value}`,
      `Motivo: ${form.elements.reason.value}`,
      `Mensaje: ${form.elements.message.value.trim()}`
    ].join("\n");
    window.open(`https://wa.me/${selected.dataset.phone}?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  });
}

document.addEventListener("DOMContentLoaded", () => {
  renderSiteChrome();
  renderTeam("[data-team-grid]");
  populatePrivacyData();
  setupContactForm();
  const map = document.querySelector("[data-map]");
  if (map) map.src = NEGOCIO.mapaUrl;
});