# Acompañamiento Tanatológico

Sitio estático multipágina construido con HTML, CSS y JavaScript, sin proceso de compilación.

## Ver el sitio

Desde esta carpeta, ejecuta:

```powershell
python -m http.server 8000
```

Después abre `http://localhost:8000`.

## Editar datos

Los datos generales del negocio y los profesionales se editan únicamente al inicio de `main.js`, dentro de los objetos `NEGOCIO` y `EQUIPO`.

Antes de publicar, revisa `NEGOCIO.mapaUrl` si se requiere una ubicación exacta distinta a la consulta general.

## Portal de pacientes y agenda

El portal `pacientes.html` usa Supabase Auth y PostgreSQL. No almacena contraseñas en el sitio y no permite registro público. El paciente inicia sesión con su correo y contraseña; el consultorio debe crear cada cuenta desde Supabase **Authentication → Users → Add user**. Comparte las credenciales por un canal privado, nunca en el repositorio ni en este sitio.

Antes de habilitar el portal:

1. Crea un proyecto en Supabase.
2. En **SQL Editor**, ejecuta el contenido de `supabase-schema.sql`. Las políticas RLS dejan que cada paciente consulte solo sus citas. La reserva se realiza con una función atómica para impedir que dos pacientes ocupen el mismo horario.
3. Para una demostración únicamente, ejecuta también `supabase-demo-seed.sql`. Genera horarios ficticios de una hora para las cuatro profesionales durante 14 días, de acuerdo con el horario general del negocio. La duración y la disponibilidad individual no están confirmadas. El portal marca cada horario ficticio con la etiqueta “DEMO (ficticio)”. No uses este archivo en producción ni presentes esa disponibilidad como confirmada por la clínica.
4. En **Project Settings → API**, copia el Project URL y la publishable/anon key en `supabase-config.js`. Esos valores son públicos en el navegador; nunca pongas ahí la `service_role` key.
5. En **Authentication → URL Configuration**, añade el dominio publicado del sitio a las URLs permitidas.
6. Crea usuarios en **Authentication → Users → Add user**. El portal usa correo como nombre de usuario y contraseña; no hay autorregistro ni recuperación automática.
7. Para producción, no cargues el seed de demostración: inserta solamente horarios confirmados por la clínica.

   ```sql
   insert into public.appointment_slots (professional, starts_at, ends_at)
   values (
     'Andrea Piña',
     ((date_trunc('day', now() at time zone 'America/Mexico_City') + interval '1 day' + time '09:00') at time zone 'America/Mexico_City'),
     ((date_trunc('day', now() at time zone 'America/Mexico_City') + interval '1 day' + time '10:00') at time zone 'America/Mexico_City')
   );
   ```

   Solo los horarios cargados aparecerán para reservar. Cambia `BUSINESS_TIME_ZONE` en `supabase-config.js` si el consultorio opera en otra zona horaria.

El portal consulta citas en Supabase y reserva solo horarios futuros. La disponibilidad se actualiza al iniciar sesión, tras cada reserva, al pulsar «Actualizar horarios» y automáticamente cada 30 segundos. La reserva en base de datos es atómica, por lo que un horario ocupado entre actualizaciones no puede reservarse dos veces. El sitio no recopila motivos clínicos; la persona acepta expresamente el tratamiento antes de reservar. Si no hay proyecto/clave configurados, el acceso queda bloqueado y muestra un aviso en vez de simular un inicio de sesión.

El sitio marcará estos datos pendientes con corchetes.