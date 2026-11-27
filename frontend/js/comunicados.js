const API = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : window.location.origin;

const contenedor = document.getElementById(
    "contenedorComunicados"
);


// ===============================================================
// CARGAR COMUNICADOS
// ===============================================================

async function cargarComunicados() {

    try {

        const respuesta = await fetch(
            `${API_URL}/comunicados`
        );

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exito) {

            throw new Error(
                datos.detail ||
                "No se pudieron cargar los comunicados."
            );
        }

        mostrarComunicados(datos.comunicados);

    } catch (error) {

        console.error(
            "Error cargando comunicados:",
            error
        );

        contenedor.innerHTML = `
            <div class="mensaje-error">

                <span>⚠️</span>

                <h3>
                    No se pudieron cargar los comunicados
                </h3>

                <p>
                    Intenta nuevamente más tarde.
                </p>

            </div>
        `;
    }
}


// ===============================================================
// MOSTRAR COMUNICADOS
// ===============================================================

function mostrarComunicados(comunicados) {

    if (!comunicados || comunicados.length === 0) {

        contenedor.innerHTML = `
            <div class="sin-comunicados">

                <span>📭</span>

                <h3>
                    No hay comunicados
                </h3>

                <p>
                    Actualmente no hay novedades publicadas.
                </p>

            </div>
        `;

        return;
    }


    contenedor.innerHTML = comunicados.map(comunicado => {

        const fecha = formatearFecha(
            comunicado.fecha_creacion
        );

        return `
            <article class="comunicado">

                <div class="comunicado-icono">
                    📢
                </div>

                <div class="comunicado-contenido">

                    <div class="comunicado-cabecera">

                        <h2>
                            ${escapeHTML(comunicado.titulo)}
                        </h2>

                        <span class="fecha">
                            ${fecha}
                        </span>

                    </div>

                    <p>
                        ${escapeHTML(comunicado.texto)}
                    </p>

                </div>

            </article>
        `;

    }).join("");
}


// ===============================================================
// FORMATEAR FECHA
// ===============================================================

function formatearFecha(fecha) {

    if (!fecha) {
        return "";
    }

    const fechaObj = new Date(fecha);

    return fechaObj.toLocaleDateString(
        "es-CO",
        {
            day: "2-digit",
            month: "long",
            year: "numeric"
        }
    );
}


// ===============================================================
// SEGURIDAD
// ===============================================================

function escapeHTML(texto) {

    const div = document.createElement("div");

    div.textContent = texto;

    return div.innerHTML;
}


// ===============================================================
// INICIAR
// ===============================================================

cargarComunicados();