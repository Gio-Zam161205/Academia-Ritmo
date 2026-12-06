/* ==========================================================================
   ACADEMIA RITMO - LÓGICA COMPLETA DE RECEPCIÓN Y CONTROL DE AFOROS (CU-02)
   ========================================================================== */

let listaInscripcionesLiberarCache = [];
let listaTalleresCache = [];
let idInscripcionPendienteBaja = null;

document.addEventListener('DOMContentLoaded', () => {
  initNavegacionPestanas();
  initCU02();
  cargarUsuarioSesion();
  crearModalConfirmacionHTML();
  initBgCanvas();
});

// Función auxiliar global para prevenir inyección HTML (XSS)
function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 1. MANEJO GLOBAL DE PESTAÑAS (TABS)
function initNavegacionPestanas() {
  const botonesTab = document.querySelectorAll('.btn-tab');
  const contenidosTab = document.querySelectorAll('.tab-content');

  botonesTab.forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId =
        btn.getAttribute('data-tab') ||
        (btn.getAttribute('onclick') ? btn.getAttribute('onclick').match(/'([^']+)'/)?.[1] : null);

      botonesTab.forEach((b) => b.classList.remove('active'));
      contenidosTab.forEach((c) => c.classList.remove('active-tab'));

      btn.classList.add('active');

      if (targetId) {
        const targetContent = document.getElementById(targetId);
        if (targetContent) {
          targetContent.classList.add('active-tab');
        }
      }
    });
  });
}

// Respaldo para llamadas inline 'onclick="abrirTab(...)"'
function abrirTab(idTab, btn) {
  document.querySelectorAll('.tab-content').forEach((tab) => tab.classList.remove('active-tab'));
  document.querySelectorAll('.btn-tab').forEach((b) => b.classList.remove('active'));

  const target = document.getElementById(idTab);
  if (target) target.classList.add('active-tab');
  if (btn) btn.classList.add('active');
}

// 2. CREACIÓN DEL MODAL PERSONALIZADO NEÓN CON ANIMACIÓN DE ÉXITO (PALOMITA VERDE)
function crearModalConfirmacionHTML() {
  if (document.getElementById('modal-confirm-baja')) return;

  const modalOverlay = document.createElement('div');
  modalOverlay.id = 'modal-confirm-baja';
  modalOverlay.style.cssText = `
    position: fixed;
    top: 0; left: 0; width: 100vw; height: 100vh;
    background: rgba(8, 7, 18, 0.85);
    backdrop-filter: blur(12px);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    animation: fadeIn 0.2s ease;
  `;

  modalOverlay.innerHTML = `
    <div style="
      background: #120f24;
      border: 1px solid rgba(239, 68, 68, 0.35);
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.8), 0 0 25px rgba(239, 68, 68, 0.2);
      border-radius: 18px;
      padding: 28px;
      max-width: 440px;
      width: 90%;
      color: #f8fafc;
      font-family: 'Plus Jakarta Sans', sans-serif;
      position: relative;
    ">
      <!-- FORMULARIO DE CONFIRMACIÓN -->
      <div id="modal-content-body">
        <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 16px;">
          <div style="
            background: rgba(239, 68, 68, 0.15);
            border: 1px solid rgba(239, 68, 68, 0.3);
            width: 44px; height: 44px;
            border-radius: 12px;
            display: flex; align-items: center; justify-content: center;
            font-size: 20px;
          ">⚠️</div>
          <div>
            <h3 style="margin: 0; font-size: 18px; font-weight: 800; color: #ffffff;">Confirmación de Baja</h3>
            <span style="font-size: 12px; font-weight: 600; color: #ef4444;">Acción irreversible</span>
          </div>
        </div>

        <p style="font-size: 13.5px; color: #cbd5e1; margin-bottom: 10px; line-height: 1.5;">
          ¿Estás seguro de cancelar la inscripción del alumno:
        </p>

        <div id="modal-alumno-nombre" style="
          font-weight: 700;
          font-size: 15px;
          color: #c084fc;
          background: rgba(168, 85, 247, 0.12);
          padding: 12px 16px;
          border-radius: 10px;
          border: 1px solid rgba(168, 85, 247, 0.3);
          margin-bottom: 16px;
          word-break: break-word;
        ">--</div>

        <p style="font-size: 12px; color: #94a3b8; margin-bottom: 24px; line-height: 1.4;">
          Esta acción cambiará el estado a <strong>CANCELADO</strong> y liberará el cupo en la sala inmediatamente.
        </p>

        <div style="display: flex; justify-content: flex-end; gap: 12px;">
          <button type="button" id="btn-modal-cancelar" style="
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.15);
            color: #cbd5e1;
            padding: 11px 20px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: 600;
            font-size: 13px;
            transition: all 0.2s ease;
          ">Cancelar</button>
          
          <button type="button" id="btn-modal-confirmar" style="
            background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
            border: none;
            color: #fff;
            padding: 11px 22px;
            border-radius: 10px;
            cursor: pointer;
            font-weight: 700;
            font-size: 13.5px;
            box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
            display: flex; align-items: center; gap: 8px;
            transition: all 0.2s ease;
          ">
            <span id="txt-btn-modal-confirmar">Confirmar Baja ➔</span>
          </button>
        </div>
      </div>

      <!-- ANIMACIÓN DE ÉXITO (PALOMITA VERDE) -->
      <div id="modal-success-state" style="display: none; text-align: center; padding: 15px 10px;">
        <div style="
          width: 68px; height: 68px;
          background: rgba(34, 197, 94, 0.15);
          border: 2px solid #22c55e;
          border-radius: 50%;
          display: flex; align-items: center; justify-content: center;
          margin: 0 auto 14px auto;
          box-shadow: 0 0 25px rgba(34, 197, 94, 0.4);
          animation: popSuccess 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        ">
          <span style="font-size: 34px; color: #22c55e; font-weight: 900; line-height: 1;">✓</span>
        </div>
        <h4 style="margin: 0 0 4px 0; font-size: 17px; font-weight: 800; color: #ffffff;">¡Baja Procesada!</h4>
        <p style="font-size: 12.5px; color: #86efac; margin: 0;">Inscripción cancelada y cupo liberado.</p>
      </div>
    </div>
  `;

  if (!document.getElementById('modal-baja-animations')) {
    const style = document.createElement('style');
    style.id = 'modal-baja-animations';
    style.textContent = `
      @keyframes popSuccess {
        0% { transform: scale(0) rotate(-45deg); opacity: 0; }
        75% { transform: scale(1.15) rotate(5deg); opacity: 1; }
        100% { transform: scale(1) rotate(0deg); }
      }
    `;
    document.head.appendChild(style);
  }

  document.body.appendChild(modalOverlay);

  const btnCancelar = document.getElementById('btn-modal-cancelar');
  if (btnCancelar) {
    btnCancelar.addEventListener('click', cerrarModal);
  }

  modalOverlay.addEventListener('click', (e) => {
    if (e.target === modalOverlay) cerrarModal();
  });
}

function cerrarModal() {
  const modalOverlay = document.getElementById('modal-confirm-baja');
  if (modalOverlay) {
    modalOverlay.style.display = 'none';
    const body = document.getElementById('modal-content-body');
    const success = document.getElementById('modal-success-state');
    if (body) body.style.display = 'block';
    if (success) success.style.display = 'none';
  }
  idInscripcionPendienteBaja = null;
}

// 3. RECUPERAR DATOS DE SESIÓN DEL USUARIO LOGUEADO
async function cargarUsuarioSesion() {
  const avatarElem = document.getElementById('nav-user-avatar');
  const nameElem = document.getElementById('nav-user-name');
  const roleElem = document.getElementById('nav-user-role');

  if (!nameElem) return;

  try {
    const res = await fetch('php/obtener_usuario_sesion.php');
    if (res.status === 401) {
      window.location.href = 'log.html';
      return;
    }

    if (!res.ok) {
      throw new Error(`Error HTTP ${res.status} al obtener sesión.`);
    }

    const data = await res.json();
    if (data.status === 'success') {
      if (avatarElem) avatarElem.textContent = data.iniciales || 'RC';
      if (nameElem) nameElem.textContent = data.nombre || 'Recepción';
      if (roleElem) roleElem.textContent = data.rol || 'Recepcionista';
    }
  } catch (e) {
    console.error('Error al recuperar datos del usuario:', e);
  }
}

// 4. MÓDULO PRINCIPAL DE RECEPCIÓN (CU-02)
function initCU02() {
  const tallerSelect = document.getElementById('cu02-taller-select');
  const selectLiberar = document.getElementById('select-liberar');
  const selectPendientes = document.getElementById('select-alumnos-pendientes');
  const instructorSelect = document.getElementById('nuevo-instructor-select');
  const alertSobrecupo = document.getElementById('cu02-alert-sobrecupo');
  const inputFiltroLiberar = document.getElementById('input-filtro-liberar');
  const inputFechaAsistencia = document.getElementById('filtro-fecha-asistencia');
  const btnRefrescarAsistencias = document.getElementById('btn-refrescar-asistencias');

  const btnInscribir = document.getElementById('cu02-btn-inscribir');
  const btnPagoAdeudo = document.getElementById('btn-registrar-pago-adeudo');
  const btnCrearGrupo = document.getElementById('btn-crear-grupo');
  const btnLiberarCupo = document.getElementById('btn-liberar-cupo');
  const toast = document.getElementById('cu02-toast');

  let isSubmittingInscripcion = false;
  let isSubmittingAdeudo = false;
  let isSubmittingGrupo = false;
  let isSubmittingBaja = false;

  if (inputFechaAsistencia && !inputFechaAsistencia.value) {
    const hoy = new Date();
    const yyyy = hoy.getFullYear();
    const mm = String(hoy.getMonth() + 1).padStart(2, '0');
    const dd = String(hoy.getDate()).padStart(2, '0');
    inputFechaAsistencia.value = `${yyyy}-${mm}-${dd}`;
  }

  function mostrarToast(msg) {
    if (!toast) return;
    toast.textContent = '✓ ' + msg;
    toast.classList.add('active');
    setTimeout(() => toast.classList.remove('active'), 3500);
  }

  // A. CARGA CENTRALIZADA Y ACTUALIZACIÓN EN TIEMPO REAL
  async function cargarAforosCentrales() {
    try {
      // 1. Obtener Aforos
      const resAforos = await fetch('php/obtener_aforos.php');
      if (resAforos.status === 401) {
        window.location.href = 'log.html';
        return;
      }
      if (resAforos.ok) {
        const dataAforos = await resAforos.json();
        if (dataAforos.status === 'success') {
          listaTalleresCache = Array.isArray(dataAforos.data) ? dataAforos.data : [];
          renderizarTablaAulas(listaTalleresCache);
          renderizarOpcionesSelect(listaTalleresCache);
        }
      }

      // 2. Obtener Instructores y Grupos
      const resGrupos = await fetch('php/obtener_y_crear_grupos.php');
      if (resGrupos.ok) {
        const dataGrupos = await resGrupos.json();
        if (dataGrupos.status === 'success' && Array.isArray(dataGrupos.instructores)) {
          renderizarInstructoresSelect(dataGrupos.instructores);
        }
      }

      // 3. Obtener Inscripciones Activas para Liberar Cupo
      await cargarInscripcionesParaLiberar();

      // 4. Obtener Alumnos Pendientes de Pago
      await cargarAlumnosPendientes();

      // 5. Obtener Asistencias Sincronizadas (Corrección DEF-01)
      await cargarAsistenciasRecepcion();
    } catch (e) {
      console.error('Error al conectar con la base de datos:', e);
    }
  }

  // B. RENDERIZAR TABLA DE AFOROS EN VIVO
  function renderizarTablaAulas(grupos) {
    const tbody = document.querySelector('#tab-aulas .desk-table tbody');
    if (!tbody) return;

    tbody.innerHTML = '';
    if (!grupos || grupos.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="5" style="text-align:center; padding: 1.5rem;">No hay talleres registrados.</td></tr>';
      return;
    }

    grupos.forEach((grupo) => {
      const ocu = parseInt(grupo.ocupacion_actual || 0, 10);
      const max = Math.max(parseInt(grupo.cupo_maximo || 1, 10), 1);
      const lib = parseInt(grupo.cupo_disponible || 0, 10);
      const pct = Math.min(Math.round((ocu / max) * 100), 100);
      const lleno = lib <= 0;
      const instructor = escapeHtml(grupo.nombre_instructor || 'Sin Asignar');
      const salon = escapeHtml(grupo.salon || 'Sala A');
      const horario = escapeHtml(grupo.horario || '18:00 - 19:30');
      const nombreClase = escapeHtml(grupo.nombre_clase || 'Taller');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>
          <strong class="class-name">${nombreClase}</strong><br>
          <small class="class-sub">🏛️ ${salon} · ⏰ ${horario} · Prof. ${instructor}</small>
        </td>
        <td>${max}</td>
        <td>
          <div class="progress-info"><span>${ocu} / ${max} (${pct}%)</span></div>
          <div class="progress-track"><div class="progress-bar ${lleno ? 'progress-bar-red' : 'progress-bar-indigo'}" style="width: ${pct}%;"></div></div>
        </td>
        <td><strong class="seats-free ${lleno ? 'danger' : 'primary'}">${lib}</strong></td>
        <td><span class="pill ${lleno ? 'pill-lleno' : 'pill-solvente'}">${lleno ? 'Lleno' : 'Disponible'}</span></td>
      `;
      tbody.appendChild(tr);
    });
  }

  // C. RENDERIZAR SELECTORES DINÁMICOS
  function renderizarInstructoresSelect(instructores) {
    if (!instructorSelect) return;
    const prevValue = instructorSelect.value;
    instructorSelect.innerHTML = '';

    if (!instructores || instructores.length === 0) {
      instructorSelect.innerHTML = '<option value="">No hay instructores registrados en la BD</option>';
      return;
    }

    instructores.forEach((inst) => {
      const opt = document.createElement('option');
      opt.value = inst.id_instructor;
      opt.textContent = `${inst.nombre_completo} (${inst.especialidad})`;
      if (String(inst.id_instructor) === String(prevValue)) {
        opt.selected = true;
      }
      instructorSelect.appendChild(opt);
    });
  }

  function renderizarOpcionesSelect(grupos) {
    if (!tallerSelect) return;
    const prevValue = tallerSelect.value;
    tallerSelect.innerHTML = '';

    if (!grupos || grupos.length === 0) {
      tallerSelect.innerHTML = '<option value="">No hay talleres disponibles</option>';
      evaluarCupo();
      actualizarMontoCuota();
      return;
    }

    grupos.forEach((g) => {
      const lib = parseInt(g.cupo_disponible || 0, 10);
      const costo = parseFloat(g.costo_cuota || 0);
      const opt = document.createElement('option');
      opt.value = g.id_grupo;
      opt.dataset.cupo = lib;
      opt.dataset.costo = costo;
      opt.textContent = `${g.nombre_clase} (${lib} cupos libres) - $${costo.toFixed(2)}`;
      if (String(g.id_grupo) === String(prevValue)) {
        opt.selected = true;
      }
      tallerSelect.appendChild(opt);
    });

    evaluarCupo();
    actualizarMontoCuota();
  }

  // Cargar lista para Liberar Cupo
  async function cargarInscripcionesParaLiberar() {
    try {
      const resInsc = await fetch('php/liberar_cupo.php?accion=listar');
      if (resInsc.ok) {
        const dataInsc = await resInsc.json();
        if (dataInsc.status === 'success') {
          listaInscripcionesLiberarCache = Array.isArray(dataInsc.data) ? dataInsc.data : [];
          renderizarListaLiberar(listaInscripcionesLiberarCache);
        }
      }
    } catch (e) {
      console.error('Error al obtener lista para liberar:', e);
    }
  }

  function renderizarListaLiberar(inscripciones) {
    if (!selectLiberar) return;
    selectLiberar.innerHTML = '';

    if (!inscripciones || inscripciones.length === 0) {
      selectLiberar.innerHTML =
        '<option value="" disabled selected>No hay inscripciones activas para liberar</option>';
      return;
    }

    selectLiberar.innerHTML = '<option value="" disabled selected>Selecciona al alumno a dar de baja...</option>';
    inscripciones.forEach((i) => {
      const alumnoNombre = i.alumno || i.alumno_nombre || 'Alumno Registrado';
      const opt = document.createElement('option');
      opt.value = i.id_inscripcion;
      opt.textContent = `${alumnoNombre} (${i.nombre_clase})`;
      selectLiberar.appendChild(opt);
    });
  }

  // Filtro de búsqueda rápida en tiempo real para Liberar Cupo
  if (inputFiltroLiberar) {
    inputFiltroLiberar.addEventListener('input', (e) => {
      const texto = e.target.value.toLowerCase().trim();

      const filtrados = listaInscripcionesLiberarCache.filter((item) => {
        const alumno = (item.alumno || item.alumno_nombre || '').toLowerCase();
        const clase = (item.nombre_clase || '').toLowerCase();
        return alumno.includes(texto) || clase.includes(texto);
      });

      renderizarListaLiberar(filtrados);
    });
  }

  // D. GESTIÓN DE ALUMNOS PENDIENTES (COBRAR ADEUDOS)
  async function cargarAlumnosPendientes() {
    if (!selectPendientes) return;
    try {
      const res = await fetch('php/obtener_pendientes.php');
      if (!res.ok) return;

      const result = await res.json();
      selectPendientes.innerHTML = '';

      if (result.status === 'success' && Array.isArray(result.data) && result.data.length > 0) {
        selectPendientes.innerHTML = '<option value="" disabled selected>Selecciona un alumno pendiente...</option>';
        result.data.forEach((p) => {
          const opt = document.createElement('option');
          opt.value = p.id_alumno;
          opt.dataset.grupo = p.id_grupo;
          opt.dataset.monto = p.adeudo_pendiente;
          opt.dataset.clase = p.nombre_clase;
          opt.textContent = `${p.alumno_nombre} - Adeuda: $${parseFloat(p.adeudo_pendiente).toFixed(2)} (${p.nombre_clase})`;
          selectPendientes.appendChild(opt);
        });
      } else {
        selectPendientes.innerHTML = '<option value="" disabled selected>No hay alumnos pendientes de pago 👍</option>';
        const infoBox = document.getElementById('info-adeudo-box');
        if (infoBox) infoBox.style.display = 'none';
      }
    } catch (e) {
      console.error('Error al cargar pendientes:', e);
    }
  }

  if (selectPendientes) {
    selectPendientes.addEventListener('change', () => {
      const opt = selectPendientes.options[selectPendientes.selectedIndex];
      if (opt && opt.dataset.monto) {
        const montoElem = document.getElementById('monto-adeudo-display');
        const conceptoElem = document.getElementById('concepto-adeudo-display');
        const infoBox = document.getElementById('info-adeudo-box');

        if (montoElem) montoElem.textContent = parseFloat(opt.dataset.monto).toFixed(2);
        if (conceptoElem) conceptoElem.textContent = 'Cuota de ' + opt.dataset.clase;
        if (infoBox) infoBox.style.display = 'block';
      }
    });
  }

  // D2. CONSULTA DE ASISTENCIAS EN TIEMPO REAL (CORRECCIÓN DEF-01)
  async function cargarAsistenciasRecepcion() {
    const tbodyAsis = document.getElementById('tbody-asistencias-recepcion');
    if (!tbodyAsis) return;

    const fechaQuery = inputFechaAsistencia?.value || '';
    const url = fechaQuery
      ? `php/obtener_asistencias.php?fecha=${encodeURIComponent(fechaQuery)}`
      : 'php/obtener_asistencias.php';

    try {
      const res = await fetch(url);
      if (!res.ok) return;

      const result = await res.json();
      tbodyAsis.innerHTML = '';

      if (result.status === 'success' && Array.isArray(result.data) && result.data.length > 0) {
        result.data.forEach((reg) => {
          const presente = parseInt(reg.estado_asistencia, 10) === 1;
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td>
              <strong class="class-name">${escapeHtml(reg.nombre_clase)}</strong><br>
              <small class="class-sub">🏛️ ${escapeHtml(reg.salon)} · ⏰ ${escapeHtml(reg.horario)}</small>
            </td>
            <td><strong>${escapeHtml(reg.nombre_alumno)}</strong></td>
            <td>${escapeHtml(reg.nombre_instructor || 'Asignado')}</td>
            <td>${escapeHtml(reg.fecha)}</td>
            <td><span class="pill ${presente ? 'pill-solvente' : 'pill-lleno'}">${presente ? '✓ Presente' : '✕ Falta'}</span></td>
          `;
          tbodyAsis.appendChild(tr);
        });
      } else {
        tbodyAsis.innerHTML =
          '<tr><td colspan="5" style="text-align:center; padding: 1.5rem; color: #94a3b8;">No hay pases de lista sincronizados para la fecha seleccionada.</td></tr>';
      }
    } catch (e) {
      console.error('Error al cargar asistencias en recepción:', e);
    }
  }

  if (inputFechaAsistencia) {
    inputFechaAsistencia.addEventListener('change', cargarAsistenciasRecepcion);
  }
  if (btnRefrescarAsistencias) {
    btnRefrescarAsistencias.addEventListener('click', () => {
      cargarAsistenciasRecepcion();
      mostrarToast('Lista de asistencias actualizada');
    });
  }

  // E. EVALUACIÓN Y ACTUALIZACIÓN DE AFOROS/CUOTAS
  function actualizarMontoCuota() {
    if (!tallerSelect || !tallerSelect.options.length) return;
    const opt = tallerSelect.options[tallerSelect.selectedIndex];
    const displayElement = document.getElementById('monto-cuota-display');
    if (opt && opt.dataset.costo && displayElement) {
      displayElement.textContent = parseFloat(opt.dataset.costo).toFixed(2);
    }
  }

  function evaluarCupo() {
    if (!tallerSelect || !tallerSelect.options.length) return;
    const opt = tallerSelect.options[tallerSelect.selectedIndex];
    const cupo = parseInt(opt?.dataset?.cupo || '0', 10);

    if (cupo <= 0) {
      if (alertSobrecupo) alertSobrecupo.classList.add('visible');
      if (btnInscribir) {
        btnInscribir.disabled = true;
        btnInscribir.classList.add('disabled');
        btnInscribir.textContent = 'Inscripción Inhabilitada (Sobrecupo)';
      }
    } else {
      if (alertSobrecupo) alertSobrecupo.classList.remove('visible');
      if (btnInscribir) {
        btnInscribir.disabled = false;
        btnInscribir.classList.remove('disabled');
        btnInscribir.textContent = 'Completar Registro y Pago ➔';
      }
    }
  }

  if (tallerSelect) {
    tallerSelect.addEventListener('change', () => {
      evaluarCupo();
      actualizarMontoCuota();
    });
  }

  // F. EVENTO: INSCRIBIR ALUMNO Y COBRAR PAGO INICIAL
  if (btnInscribir) {
    btnInscribir.addEventListener('click', async () => {
      if (btnInscribir.disabled || isSubmittingInscripcion) return;

      const nombreInput = document.getElementById('alumno-nombre');
      const apellidosInput = document.getElementById('alumno-apellidos');
      const telefonoInput = document.getElementById('alumno-telefono');

      const nombre = nombreInput?.value.trim() || '';
      const apellidos = apellidosInput?.value.trim() || '';
      const telefono = telefonoInput?.value.trim() || '';
      const idGrupo = tallerSelect ? tallerSelect.value : null;
      const chkPago = document.getElementById('pago-confirmado');
      const registrarPago = chkPago && chkPago.checked ? '1' : '0';

      if (!nombre || !apellidos || !idGrupo) {
        alert('Por favor ingresa el nombre, apellidos y selecciona un taller.');
        return;
      }

      const fd = new FormData();
      fd.append('nombre', nombre);
      fd.append('apellidos', apellidos);
      fd.append('telefono', telefono);
      fd.append('id_grupo', idGrupo);
      fd.append('registrar_pago', registrarPago);

      isSubmittingInscripcion = true;
      btnInscribir.disabled = true;
      btnInscribir.textContent = 'Procesando...';

      try {
        const res = await fetch('php/inscribir_alumno.php', { method: 'POST', body: fd });
        if (!res.ok && res.status !== 400) {
          throw new Error(`Error HTTP ${res.status} al inscribir.`);
        }

        const result = await res.json();

        if (result.status === 'success') {
          mostrarToast(result.message);
          if (nombreInput) nombreInput.value = '';
          if (apellidosInput) apellidosInput.value = '';
          if (telefonoInput) telefonoInput.value = '';
          await cargarAforosCentrales();
        } else {
          alert(result.message || 'No se pudo completar la inscripción.');
          evaluarCupo();
        }
      } catch (e) {
        console.error('Error al inscribir:', e);
        alert('Error al procesar el registro.');
        evaluarCupo();
      } finally {
        isSubmittingInscripcion = false;
        evaluarCupo();
      }
    });
  }

  // G. EVENTO: REGISTRAR PAGO DE ADEUDO POSTERIOR
  if (btnPagoAdeudo) {
    btnPagoAdeudo.addEventListener('click', async () => {
      if (isSubmittingAdeudo) return;

      const opt = selectPendientes?.options[selectPendientes.selectedIndex];
      if (!opt || !opt.value) {
        alert('Por favor selecciona un alumno con adeudo.');
        return;
      }

      const fd = new FormData();
      fd.append('id_alumno', opt.value);
      fd.append('id_grupo', opt.dataset.grupo);
      fd.append('monto', opt.dataset.monto);

      isSubmittingAdeudo = true;
      btnPagoAdeudo.disabled = true;
      btnPagoAdeudo.textContent = 'Procesando...';

      try {
        const res = await fetch('php/registrar_pago_adeudo.php', { method: 'POST', body: fd });
        if (!res.ok) {
          throw new Error(`Error HTTP ${res.status} al registrar adeudo.`);
        }

        const result = await res.json();

        if (result.status === 'success') {
          mostrarToast(result.message);
          await cargarAforosCentrales();
        } else {
          alert(result.message || 'No se pudo registrar el pago.');
        }
      } catch (e) {
        console.error(e);
        alert('Error al registrar el pago.');
      } finally {
        isSubmittingAdeudo = false;
        btnPagoAdeudo.disabled = false;
        btnPagoAdeudo.textContent = 'Registrar Pago y Marcar Solvente ➔';
      }
    });
  }

  // H. EVENTO: CREAR NUEVO TALLER CON SALÓN, HORARIO E INSTRUCTOR
  if (btnCrearGrupo) {
    btnCrearGrupo.addEventListener('click', async (e) => {
      e.preventDefault();
      if (isSubmittingGrupo) return;

      const nombreInput = document.getElementById('nuevo-nombre-clase');
      const salonInput = document.getElementById('nuevo-salon');
      const horarioInput = document.getElementById('nuevo-horario');
      const cupoInput = document.getElementById('nuevo-cupo-maximo');
      const costoInput = document.getElementById('nuevo-costo-cuota');
      const instructorSel = document.getElementById('nuevo-instructor-select');

      const nombre = nombreInput ? nombreInput.value.trim() : '';
      const salon = salonInput && salonInput.value.trim() ? salonInput.value.trim() : 'Sala A';
      const horario = horarioInput && horarioInput.value.trim() ? horarioInput.value.trim() : '18:00 - 19:30';
      const cupo = cupoInput ? parseInt(cupoInput.value, 10) : 0;
      const costo = costoInput ? parseFloat(costoInput.value) : NaN;
      const idInstructor = instructorSel && instructorSel.value ? instructorSel.value : 1;

      if (!nombre || !cupo || cupo <= 0 || isNaN(costo) || costo < 0) {
        alert('Por favor completa correctamente todos los datos del nuevo grupo.');
        return;
      }

      isSubmittingGrupo = true;
      btnCrearGrupo.disabled = true;
      btnCrearGrupo.textContent = 'Guardando...';

      const formData = new FormData();
      formData.append('nombre_clase', nombre);
      formData.append('salon', salon);
      formData.append('horario', horario);
      formData.append('cupo_maximo', cupo);
      formData.append('costo_cuota', costo);
      formData.append('tipo_clase', 'Taller');
      formData.append('id_instructor', idInstructor);

      try {
        const response = await fetch('php/obtener_y_crear_grupos.php', {
          method: 'POST',
          body: formData
        });
        if (!response.ok) {
          throw new Error(`Error HTTP ${response.status} al crear grupo.`);
        }

        const result = await response.json();

        if (result.status === 'success') {
          mostrarToast(result.message);
          const form = document.getElementById('form-nuevo-grupo');
          if (form) form.reset();
          await cargarAforosCentrales();
        } else {
          alert(result.message || 'No se pudo registrar el taller.');
        }
      } catch (e) {
        console.error('Error al registrar grupo:', e);
        alert('Error de conexión al servidor.');
      } finally {
        isSubmittingGrupo = false;
        btnCrearGrupo.disabled = false;
        btnCrearGrupo.textContent = 'Guardar Taller, Salón y Horario';
      }
    });
  }

  // I. EVENTO: ABRIR MODAL AL CLICKEAR "LIBERAR ESPACIO"
  if (btnLiberarCupo) {
    btnLiberarCupo.addEventListener('click', () => {
      if (!selectLiberar || !selectLiberar.value) {
        alert('Selecciona una inscripción activa para liberar.');
        return;
      }

      const textoSeleccionado = selectLiberar.options[selectLiberar.selectedIndex]?.textContent || '--';
      idInscripcionPendienteBaja = selectLiberar.value;

      const modal = document.getElementById('modal-confirm-baja');
      const textElem = document.getElementById('modal-alumno-nombre');
      const btnConfirmar = document.getElementById('btn-modal-confirmar');
      const txtBtnConfirmar = document.getElementById('txt-btn-modal-confirmar');

      if (modal && textElem) {
        textElem.textContent = textoSeleccionado;

        const body = document.getElementById('modal-content-body');
        const success = document.getElementById('modal-success-state');
        if (body) body.style.display = 'block';
        if (success) success.style.display = 'none';

        if (btnConfirmar) btnConfirmar.disabled = false;
        if (txtBtnConfirmar) txtBtnConfirmar.textContent = 'Confirmar Baja ➔';

        modal.style.display = 'flex';
      }
    });
  }

  // PROCESAR CONFIRMACIÓN DE BAJA DENTRO DEL MODAL
  document.addEventListener('click', async (e) => {
    const btnConfirmar = e.target.closest('#btn-modal-confirmar');
    if (!btnConfirmar || isSubmittingBaja) return;
    if (!idInscripcionPendienteBaja) return;

    const txtBtnConfirmar = document.getElementById('txt-btn-modal-confirmar');
    const fd = new FormData();
    fd.append('id_inscripcion', idInscripcionPendienteBaja);

    isSubmittingBaja = true;
    btnConfirmar.disabled = true;
    if (txtBtnConfirmar) txtBtnConfirmar.textContent = 'Procesando...';

    try {
      const res = await fetch('php/liberar_cupo.php', { method: 'POST', body: fd });
      if (!res.ok) {
        throw new Error(`Error HTTP ${res.status} al liberar cupo.`);
      }

      const result = await res.json();

      if (result.status === 'success') {
        const body = document.getElementById('modal-content-body');
        const success = document.getElementById('modal-success-state');
        if (body) body.style.display = 'none';
        if (success) success.style.display = 'block';

        if (inputFiltroLiberar) inputFiltroLiberar.value = '';
        await cargarAforosCentrales();

        setTimeout(() => {
          cerrarModal();
        }, 800);
      } else {
        alert(result.message || 'No se pudo liberar el cupo.');
        btnConfirmar.disabled = false;
        if (txtBtnConfirmar) txtBtnConfirmar.textContent = 'Confirmar Baja ➔';
      }
    } catch (err) {
      console.error(err);
      alert('Error al liberar espacio.');
      btnConfirmar.disabled = false;
      if (txtBtnConfirmar) txtBtnConfirmar.textContent = 'Confirmar Baja ➔';
    } finally {
      isSubmittingBaja = false;
    }
  });

  // Carga inicial al arrancar el módulo
  cargarAforosCentrales();
}

// 5. CANVAS DE PARTÍCULAS AL FONDO (ANIMACIÓN NEÓN)
function initBgCanvas() {
  const canvas = document.getElementById('instructorBgCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width, height;
  let animationFrameId = null;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resize);
  resize();

  const particles = Array.from({ length: 35 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    radius: Math.random() * 2 + 0.8,
    speedX: Math.random() * 0.4 - 0.2,
    speedY: Math.random() * 0.4 - 0.2,
    alpha: Math.random() * 0.4 + 0.15
  }));

  function animate() {
    ctx.clearRect(0, 0, width, height);

    const grad = ctx.createRadialGradient(
      width / 2,
      height / 2,
      50,
      width / 2,
      height / 2,
      Math.max(width, height) * 0.7
    );
    grad.addColorStop(0, '#1c1038');
    grad.addColorStop(1, '#0c0a18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    particles.forEach((p) => {
      p.x += p.speedX;
      p.y += p.speedY;

      if (p.x < 0) p.x = width;
      if (p.x > width) p.x = 0;
      if (p.y < 0) p.y = height;
      if (p.y > height) p.y = 0;

      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(168, 85, 247, ${p.alpha})`;
      ctx.fill();
    });

    animationFrameId = requestAnimationFrame(animate);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && animationFrameId) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    } else if (!document.hidden && !animationFrameId) {
      animate();
    }
  });

  animate();
}