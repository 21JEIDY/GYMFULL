
/* =========================================
   GYMFULL - GESTIÓN DE COMUNICADOS
   Conexión con FastAPI y PostgreSQL
========================================= */
// =========================================================
// GYMFULL — ADMINISTRADOR
// RESUMEN GENERAL
// =========================================================

const API = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : window.location.origin;


// =========================================================
// CARGAR ESTADÍSTICAS
// =========================================================
const API_COMUNICADOS = `${API_BASE}/admin/comunicados`;

const formulario = document.getElementById("formComunicado");
const campoTitulo = document.getElementById("tituloComunicado");
const campoMensaje = document.getElementById("mensajeComunicado");
const campoDestinatarios = document.getElementById("destinatariosComunicado");
const campoPrioridad = document.getElementById("prioridadComunicado");

const listaComunicados = document.getElementById("listaComunicados");
const contadorCaracteres = document.getElementById("contadorCaracteres");

const campoBusqueda = document.getElementById("buscarComunicado");
const filtroEstado = document.getElementById("filtroEstado");
const filtroDestinatarios = document.getElementById("filtroDestinatarios");

const botonBorrador = document.getElementById("guardarBorrador");

let comunicados = [];
let cargando = false;

// =========================================
// OBTENER EL ADMINISTRADOR ACTUAL
// =========================================

function obtenerUsuarioActual() {
    try {
        const datos = localStorage.getItem("usuario");

        if (!datos) return null;

        const resultado = JSON.parse(datos);

        // Admite tanto la respuesta completa del login
        // como el objeto usuario guardado directamente.
        return resultado?.usuario ?? resultado;
    } catch (error) {
        console.error("No se pudo leer el usuario:", error);
        return null;
    }
}

function obtenerIdAdmin() {
    const usuario = obtenerUsuarioActual();

    if (!usuario) return null;

    const id = Number(usuario.id_usuario);

    return Number.isInteger(id) && id > 0 ? id : null;
}

// =========================================
// PETICIONES AL BACKEND
// =========================================

async function solicitarAPI(ruta, opciones = {}) {
    const idAdmin = obtenerIdAdmin();

    if (!idAdmin) {
        throw new Error(
            "No se encontró el ID del usuario autenticado. Cierra sesión e inicia sesión nuevamente."
        );
    }

    const respuesta = await fetch(`${API_BASE}${ruta}`, {
        ...opciones,
        headers: {
            "Content-Type": "application/json",
            "X-User-Id": String(idAdmin),
            ...(opciones.headers || {})
        }
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
        throw new Error(
            datos.detail ||
            datos.mensaje ||
            `Error del servidor (${respuesta.status}).`
        );
    }

    return datos;
}

// =========================================
// MENSAJES Y UTILIDADES
// =========================================

function mostrarError(error, accion = "realizar la operación") {
    console.error(`Error al ${accion}:`, error);

    alert(error.message || "Ocurrió un error inesperado.");
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const equivalencias = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return equivalencias[caracter];
    });
}

function formatearFecha(fecha) {
    if (!fecha) return "Fecha no disponible";

    const fechaValida = new Date(fecha);

    if (Number.isNaN(fechaValida.getTime())) {
        return "Fecha no disponible";
    }

    return fechaValida.toLocaleString("es-CO", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

// =========================================
// INDICADORES Y CONTADOR
// =========================================

function actualizarIndicadores() {
    document.getElementById("totalComunicados").textContent =
        comunicados.length;

    document.getElementById("totalPublicados").textContent =
        comunicados.filter(item => item.estado === "Publicado").length;

    document.getElementById("totalBorradores").textContent =
        comunicados.filter(item => item.estado === "Borrador").length;
}

function actualizarContador() {
    contadorCaracteres.textContent =
        `${campoMensaje.value.length}/2000`;
}

campoMensaje.addEventListener("input", actualizarContador);

// =========================================
// CARGAR COMUNICADOS DESDE POSTGRESQL
// =========================================

async function cargarComunicados() {
    if (cargando) return;

    cargando = true;

    listaComunicados.innerHTML = `
        <div class="comunicados-vacio">
            <span>⏳</span>
            <h3>Cargando comunicados</h3>
            <p>Consultando la base de datos...</p>
        </div>
    `;

    try {
        const datos = await solicitarAPI("/admin/comunicados");

        comunicados = (datos.comunicados || []).map(item => ({
            ...item,
            id: item.id_comunicado,
            fechaCreacion: item.fecha_creacion,
            fechaActualizacion: item.fecha_actualizacion
        }));

        renderizarComunicados();
    } catch (error) {
        listaComunicados.innerHTML = `
            <div class="comunicados-vacio">
                <span>⚠️</span>
                <h3>No se pudieron cargar los comunicados</h3>
                <p>${escaparHTML(error.message)}</p>
                <button type="button" id="reintentarComunicados">
                    Intentar nuevamente
                </button>
            </div>
        `;

        actualizarIndicadores();
    } finally {
        cargando = false;
    }
}

listaComunicados.addEventListener("click", function (evento) {
    if (evento.target.closest("#reintentarComunicados")) {
        cargarComunicados();
    }
});

// =========================================
// LIMPIAR FORMULARIO
// =========================================

function limpiarFormulario() {
    formulario.reset();
    actualizarContador();
    campoTitulo.focus();
}

formulario.addEventListener("reset", function () {
    setTimeout(actualizarContador, 0);
});

// =========================================
// CREAR COMUNICADO EN EL BACKEND
// =========================================

async function crearComunicado(estado) {
    const titulo = campoTitulo.value.trim();
    const mensaje = campoMensaje.value.trim();

    if (!titulo || !mensaje) {
        alert("Escribe el título y el mensaje del comunicado.");
        return;
    }

    if (titulo.length > 100) {
        alert("El título no puede superar los 100 caracteres.");
        return;
    }

    if (mensaje.length > 2000) {
        alert("El mensaje no puede superar los 2000 caracteres.");
        return;
    }

    const botonEnviar = formulario.querySelector(
        'button[type="submit"]'
    );

    if (botonEnviar) botonEnviar.disabled = true;
    botonBorrador.disabled = true;

    try {
        const datos = await solicitarAPI("/admin/comunicados", {
            method: "POST",
            body: JSON.stringify({
                titulo,
                mensaje,
                destinatarios: campoDestinatarios.value,
                prioridad: campoPrioridad.value,
                estado
            })
        });

        await cargarComunicados();
        limpiarFormulario();

        alert(
            estado === "Publicado"
                ? "¡Comunicado publicado y guardado en la base de datos!"
                : "Borrador guardado correctamente en la base de datos."
        );
    } catch (error) {
        mostrarError(error, "guardar el comunicado");
    } finally {
        if (botonEnviar) botonEnviar.disabled = false;
        botonBorrador.disabled = false;
    }
}

formulario.addEventListener("submit", function (evento) {
    evento.preventDefault();
    crearComunicado("Publicado");
});

botonBorrador.addEventListener("click", function () {
    crearComunicado("Borrador");
});

// =========================================
// MOSTRAR HISTORIAL Y APLICAR FILTROS
// =========================================

function renderizarComunicados() {
    const busqueda = campoBusqueda.value.trim().toLowerCase();
    const estadoSeleccionado = filtroEstado.value;
    const destinatarioSeleccionado = filtroDestinatarios.value;

    const filtrados = comunicados.filter(item => {
        const titulo = String(item.titulo || "").toLowerCase();
        const mensaje = String(item.mensaje || "").toLowerCase();

        const coincideBusqueda =
            titulo.includes(busqueda) || mensaje.includes(busqueda);

        const coincideEstado =
            estadoSeleccionado === "Todos" ||
            item.estado === estadoSeleccionado;

        const coincideDestinatario =
            destinatarioSeleccionado === "Todos" ||
            item.destinatarios === destinatarioSeleccionado;

        return coincideBusqueda &&
            coincideEstado &&
            coincideDestinatario;
    });

    actualizarIndicadores();

    if (filtrados.length === 0) {
        listaComunicados.innerHTML = comunicados.length === 0
            ? `
                <div class="comunicados-vacio">
                    <span>📭</span>
                    <h3>Aún no hay comunicados</h3>
                    <p>Cuando crees un aviso, aparecerá aquí.</p>
                </div>
            `
            : `
                <div class="comunicados-vacio">
                    <span>🔎</span>
                    <h3>No se encontraron resultados</h3>
                    <p>Prueba con otra búsqueda o cambia los filtros.</p>
                </div>
            `;

        return;
    }

    listaComunicados.innerHTML = filtrados.map(item => {
        const claseEstado = item.estado === "Publicado"
            ? "etiqueta-publicado"
            : "etiqueta-borrador";

        const clasePrioridad = item.prioridad === "Urgente"
            ? "etiqueta-urgente"
            : "";

        const fecha = formatearFecha(item.fechaCreacion);

        return `
            <article class="comunicado-item">
                <div class="comunicado-item-top">
                    <div>
                        <h3>${escaparHTML(item.titulo)}</h3>

                        <div class="comunicado-item-meta">
                            <span class="comunicado-etiqueta ${claseEstado}">
                                ${escaparHTML(item.estado)}
                            </span>

                            <span class="comunicado-etiqueta">
                                ${escaparHTML(item.destinatarios)}
                            </span>

                            <span class="comunicado-etiqueta ${clasePrioridad}">
                                ${escaparHTML(item.prioridad)}
                            </span>
                        </div>
                    </div>
                </div>

                <p class="comunicado-item-mensaje">${escaparHTML(item.mensaje)}</p>

                <div class="comunicado-item-fecha">
                    Creado: ${escaparHTML(fecha)}
                </div>

                <div class="comunicado-item-actions">
                    ${item.estado === "Borrador"
                ? `
                            <button
                                type="button"
                                class="btn-accion-comunicado"
                                data-accion="publicar"
                                data-id="${escaparHTML(item.id)}"
                            >
                                Publicar
                            </button>
                        `
                : `
                            <button
                                type="button"
                                class="btn-accion-comunicado"
                                data-accion="borrador"
                                data-id="${escaparHTML(item.id)}"
                            >
                                Pasar a borrador
                            </button>
                        `
            }

                    <button
                        type="button"
                        class="btn-accion-comunicado btn-eliminar-comunicado"
                        data-accion="eliminar"
                        data-id="${escaparHTML(item.id)}"
                    >
                        Eliminar
                    </button>
                </div>
            </article>
        `;
    }).join("");
}

// =========================================
// PUBLICAR, CAMBIAR ESTADO Y ELIMINAR
// =========================================

listaComunicados.addEventListener("click", async function (evento) {
    const boton = evento.target.closest("button[data-accion]");

    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.accion;

    if (!Number.isInteger(id) || id <= 0) {
        alert("No se pudo identificar el comunicado.");
        return;
    }

    const comunicado = comunicados.find(
        item => Number(item.id_comunicado) === id
    );

    if (!comunicado) return;

    if (accion === "eliminar") {
        const confirmado = confirm(
            "¿Seguro que deseas eliminar este comunicado de la base de datos? Esta acción no se puede deshacer."
        );

        if (!confirmado) return;
    }

    const botones = listaComunicados.querySelectorAll(
        `button[data-id="${id}"]`
    );

    botones.forEach(elemento => elemento.disabled = true);

    try {
        if (accion === "eliminar") {
            await solicitarAPI(`/admin/comunicados/${id}`, {
                method: "DELETE"
            });

            await cargarComunicados();
            alert("Comunicado eliminado correctamente.");
            return;
        }

        if (accion === "publicar" || accion === "borrador") {
            const estado = accion === "publicar"
                ? "Publicado"
                : "Borrador";

            await solicitarAPI(
                `/admin/comunicados/${id}/estado`,
                {
                    method: "PATCH",
                    body: JSON.stringify({ estado })
                }
            );

            await cargarComunicados();
        }
    } catch (error) {
        mostrarError(error, "actualizar el comunicado");
        botones.forEach(elemento => elemento.disabled = false);
    }
});

// =========================================
// BÚSQUEDA Y FILTROS
// =========================================

campoBusqueda.addEventListener("input", renderizarComunicados);
filtroEstado.addEventListener("change", renderizarComunicados);
filtroDestinatarios.addEventListener("change", renderizarComunicados);

// =========================================
// INICIO
// =========================================

actualizarContador();
cargarComunicados();
