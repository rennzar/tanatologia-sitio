(() => {
  const config = window.SUPABASE_CONFIG;
  const statusBox = document.querySelector("#portal-status");
  const loginPanel = document.querySelector("#login-panel");
  const patientPanel = document.querySelector("#patient-panel");
  const loginForm = document.querySelector("#login-form");
  const bookingForm = document.querySelector("#booking-form");

  function showStatus(message, type = "error") {
    statusBox.textContent = message;
    statusBox.dataset.type = type;
    statusBox.hidden = false;
  }

  function clearStatus() {
    statusBox.textContent = "";
    statusBox.hidden = true;
    delete statusBox.dataset.type;
  }

  function formatDate(value) {
    return new Intl.DateTimeFormat("es-MX", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: window.BUSINESS_TIME_ZONE || "America/Mexico_City"
    }).format(new Date(value));
  }

  if (!window.supabase) {
    loginPanel.hidden = true;
    showStatus("No se pudo cargar el servicio de acceso. Revisa tu conexión a internet e inténtalo de nuevo.", "error");
    return;
  }

  if (!config || !config.url || config.url.includes("TU-PROYECTO") ||
      !config.publishableKey || config.publishableKey.includes("PEGA_AQUI")) {
    loginPanel.hidden = true;
    showStatus("El acceso de pacientes aún no está configurado. El consultorio debe conectar su proyecto de Supabase siguiendo las instrucciones del README.", "error");
    return;
  }

  let client;
  try {
    client = window.supabase.createClient(config.url, config.publishableKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
  } catch (_error) {
    loginPanel.hidden = true;
    showStatus("La configuración de acceso no es válida. El consultorio debe revisar el Project URL y la publishable key de Supabase.", "error");
    return;
  }
  const professionalSelect = document.querySelector("#booking-professional");
  const slotSelect = document.querySelector("#booking-slot");
  const bookingButton = bookingForm.querySelector('button[type="submit"]');
  const appointmentList = document.querySelector("#appointment-list");
  const professionals = window.EQUIPO.map(person => person.nombre);
  let availableSlots = [];
  let slotsRefreshTimer = null;

  professionals.forEach(name => {
    const option = document.createElement("option");
    option.value = name;
    option.textContent = name;
    professionalSelect.appendChild(option);
  });

  function displaySession(user) {
    clearStatus();
    loginPanel.hidden = Boolean(user);
    patientPanel.hidden = !user;
    if (user) {
      document.querySelector("#patient-email").textContent = user.email || "Paciente";
      loadAppointments();
      loadSlots();
      if (!slotsRefreshTimer) slotsRefreshTimer = window.setInterval(loadSlots, 30000);
    } else if (slotsRefreshTimer) {
      window.clearInterval(slotsRefreshTimer);
      slotsRefreshTimer = null;
    }
  }

  async function loadAppointments() {
    try {
      appointmentList.replaceChildren();
      const loading = document.createElement("li");
      loading.textContent = "Cargando citas…";
      appointmentList.appendChild(loading);

      const { data, error } = await client
        .from("appointments")
        .select("id, appointment_slots!inner(professional, starts_at, ends_at, is_demo)")
        .order("created_at", { ascending: false });

      if (error) throw error;

      appointmentList.replaceChildren();
      if (!data.length) {
        const empty = document.createElement("li");
        empty.textContent = "Aún no tienes citas reservadas.";
        appointmentList.appendChild(empty);
        return;
      }

      data.forEach(appointment => {
        const item = document.createElement("li");
        const slot = appointment.appointment_slots;
        const demoLabel = slot.is_demo ? " · DEMO (ficticia)" : "";
        item.textContent = `${slot.professional} · ${formatDate(slot.starts_at)}${demoLabel}`;
        appointmentList.appendChild(item);
      });
    } catch (_error) {
      appointmentList.replaceChildren();
      showStatus("No pudimos cargar tus citas por un problema de conexión. Intenta actualizar la página.", "error");
    }
  }

  function renderSlots() {
    const professional = professionalSelect.value;
    const matchingSlots = availableSlots.filter(slot => slot.professional === professional);
    slotSelect.replaceChildren();
    const prompt = document.createElement("option");
    prompt.value = "";
    prompt.textContent = professional
      ? matchingSlots.length ? "Selecciona un horario" : "No hay horarios disponibles por ahora"
      : "Primero selecciona una profesional";
    slotSelect.appendChild(prompt);
    matchingSlots.forEach(slot => {
      const option = document.createElement("option");
      option.value = slot.slot_id;
      option.textContent = `${formatDate(slot.starts_at)}${slot.is_demo ? " · DEMO (ficticio)" : ""}`;
      slotSelect.appendChild(option);
    });
    slotSelect.disabled = matchingSlots.length === 0;
    bookingButton.disabled = matchingSlots.length === 0;
  }

  async function loadSlots() {
    try {
      const { data, error } = await client.rpc("get_available_appointment_slots");
      if (error) throw error;
      availableSlots = data || [];
    } catch (_error) {
      showStatus("No pudimos consultar los horarios. Verifica la conexión con el consultorio o inténtalo más tarde.", "error");
      availableSlots = [];
    }
    renderSlots();
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();
    clearStatus();
    const button = loginForm.querySelector('button[type="submit"]');
    button.disabled = true;
    button.textContent = "Entrando…";
    try {
      const { data, error } = await client.auth.signInWithPassword({
        email: loginForm.elements.email.value.trim(),
        password: loginForm.elements.password.value
      });
      if (error) throw error;
      loginForm.reset();
      displaySession(data.user);
    } catch (_error) {
      showStatus("No pudimos iniciar sesión. Revisa tus datos o contacta al consultorio.", "error");
    } finally {
      button.disabled = false;
      button.textContent = "Entrar";
    }
  });

  document.querySelector("#logout-button").addEventListener("click", async () => {
    clearStatus();
    try {
      const { error } = await client.auth.signOut();
      if (error) throw error;
      displaySession(null);
    } catch (_error) {
      showStatus("No fue posible cerrar la sesión. Inténtalo de nuevo.", "error");
    }
  });

  professionalSelect.addEventListener("change", renderSlots);
  document.querySelector("#refresh-slots").addEventListener("click", loadSlots);

  bookingForm.addEventListener("submit", async event => {
    event.preventDefault();
    clearStatus();
    if (!slotSelect.value) {
      showStatus("Selecciona un horario disponible antes de continuar.", "error");
      return;
    }

    bookingButton.disabled = true;
    bookingButton.textContent = "Reservando…";
    try {
      const { error } = await client.rpc("book_appointment", { p_slot_id: slotSelect.value });
      if (error) {
        const conflict = error.message.includes("already booked") || error.message.includes("reservado");
        showStatus(conflict
          ? "Ese horario acaba de ocuparse. Actualiza la lista y elige otro."
          : "No pudimos reservar la cita. Actualiza los horarios e inténtalo de nuevo.", "error");
        await loadSlots();
        return;
      }

      showStatus("Tu cita quedó reservada. Puedes verla en «Mis citas».", "success");
      await Promise.all([loadAppointments(), loadSlots()]);
    } catch (_error) {
      showStatus("No pudimos completar la reserva por un problema de conexión. Actualiza los horarios e inténtalo de nuevo.", "error");
      await loadSlots();
    } finally {
      bookingButton.textContent = "Confirmar cita";
    }

    bookingButton.disabled = !availableSlots.some(slot => slot.professional === professionalSelect.value);
  });

  client.auth.getSession().then(({ data, error }) => {
    if (error) {
      showStatus("No pudimos comprobar tu sesión. Recarga la página para volver a intentar.", "error");
      return;
    }
    displaySession(data.session ? data.session.user : null);
  }).catch(() => {
    showStatus("No pudimos comprobar tu sesión por un problema de conexión. Recarga la página para volver a intentar.", "error");
  });

  client.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT") {
      window.setTimeout(() => displaySession(null), 0);
    }
  });
})();
