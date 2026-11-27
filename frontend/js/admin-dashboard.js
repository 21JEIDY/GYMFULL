// =========================================================
// GYMFULL — ADMINISTRADOR
// RESUMEN GENERAL
// =========================================================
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
// =========================================================
// CARGAR ESTADÍSTICAS
// =========================================================

async function cargarEstadisticasDashboard() {

    try {

        const respuesta = await fetch(
            `${API}/admin/dashboard/stats`
        );

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exito) {

            throw new Error(
                datos.detail ||
                "No se pudieron cargar las estadísticas"
            );

        }


        console.log(
            "📊 ESTADÍSTICAS DEL DASHBOARD:",
            datos
        );


        // =====================================================
        // USUARIOS
        // =====================================================

        actualizarTexto(
            "totalUsuarios",
            datos.usuarios.total
        );

        actualizarTexto(
            "usuariosActivosNumero",
            datos.usuarios.activos
        );

        actualizarTexto(
            "usuariosInactivos",
            datos.usuarios.bloqueados
        );


        // =====================================================
        // RUTINAS
        // =====================================================

        actualizarTexto(
            "totalRutinas",
            datos.rutinas.total
        );


        // =====================================================
        // CLASES
        // =====================================================

        actualizarTexto(
            "totalClases",
            datos.clases.total
        );


        // =====================================================
        // PUBLICACIONES
        // =====================================================

        actualizarTexto(
            "totalPublicaciones",
            datos.publicaciones.total
        );


        // =====================================================
        // BARRA DE USUARIOS
        // =====================================================

        actualizarTexto(
            "usuariosActivos",
            `${datos.usuarios.porcentaje_activos}% activos`
        );

        actualizarBarra(
            "barraUsuarios",
            datos.usuarios.porcentaje_activos
        );


        // =====================================================
        // BARRA DE PUBLICACIONES
        // =====================================================

        actualizarTexto(
            "publicacionesEstado",
            `${datos.publicaciones.porcentaje}%`
        );

        actualizarBarra(
            "barraPublicaciones",
            datos.publicaciones.porcentaje
        );


        // =====================================================
        // BARRA DE CLASES
        // =====================================================

        actualizarTexto(
            "clasesEstado",
            `${datos.clases.porcentaje}%`
        );

        actualizarBarra(
            "barraClases",
            datos.clases.porcentaje
        );


    } catch (error) {

        console.error(
            "❌ ERROR AL CARGAR EL DASHBOARD:",
            error
        );

    }

}


// =========================================================
// ACTUALIZAR TEXTO
// =========================================================

function actualizarTexto(id, valor) {

    const elemento = document.getElementById(id);

    if (!elemento) {

        console.warn(
            `⚠️ No se encontró el elemento #${id}`
        );

        return;
    }

    elemento.textContent = valor;

}


// =========================================================
// ACTUALIZAR BARRA
// =========================================================

function actualizarBarra(id, porcentaje) {

    const barra = document.getElementById(id);

    if (!barra) {

        console.warn(
            `⚠️ No se encontró la barra #${id}`
        );

        return;
    }

    const valor = Math.max(
        0,
        Math.min(
            100,
            Number(porcentaje) || 0
        )
    );

    barra.style.width = `${valor}%`;

}


// =========================================================
// INICIAR DASHBOARD
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    cargarEstadisticasDashboard
);
