
const API = "/publicaciones";

const form = document.getElementById("formPublicacion");
const textarea = document.getElementById("textoPublicacion");
const lista = document.getElementById("listaPublicaciones");
const inputImagen = document.getElementById("imagenPublicacion");
const preview = document.getElementById("previewImagen");
const previewContainer = document.getElementById("previewContainer");
const toast = document.getElementById("toast");

let publicaciones = [];
let imagenTemporal = null;

function obtenerUsuario() {
    try {
        const usuario = JSON.parse(localStorage.getItem("usuario") || "{}");
        return usuario.id_usuario || usuario.id || usuario.usuario?.id_usuario || null;
    } catch {
        return null;
    }
}

function mostrarMensaje(mensaje) {
    toast.textContent = mensaje;
    toast.classList.add("show");
    setTimeout(() => toast.classList.remove("show"), 3000);
}

async function peticion(url, opciones = {}) {
    const respuesta = await fetch(url, {
        ...opciones,
        headers: {
            "Content-Type": "application/json",
            ...(opciones.headers || {})
        }
    });

    const datos = await respuesta.json().catch(() => ({}));

    if (!respuesta.ok) {
        throw new Error(datos.detail || datos.mensaje || "No se pudo completar la operación.");
    }

    return datos;
}

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}

function obtenerCampo(objeto, campos, defecto = "") {
    for (const campo of campos) {
        if (objeto[campo] !== undefined && objeto[campo] !== null) {
            return objeto[campo];
        }
    }
    return defecto;
}

async function cargarPublicaciones() {
    lista.innerHTML = '<div class="loading">Cargando publicaciones...</div>';

    try {
        const datos = await peticion(API);
        publicaciones = Array.isArray(datos) ? datos : (datos.publicaciones || []);

        renderizarPublicaciones();
        actualizarEstadisticas();
    } catch (error) {
        lista.innerHTML = `<div class="empty-state">${escapar(error.message)}</div>`;
        mostrarMensaje("Error al cargar las publicaciones.");
    }
}

function actualizarEstadisticas() {
    const reacciones = publicaciones.reduce((total, p) =>
        total + Number(obtenerCampo(p, ["total_reacciones", "reacciones"], 0)), 0);

    const comentarios = publicaciones.reduce((total, p) =>
        total + Number(obtenerCampo(p, ["total_comentarios", "comentarios"], 0)), 0);

    document.getElementById("totalPublicaciones").textContent = publicaciones.length;
    document.getElementById("totalReacciones").textContent = reacciones;
    document.getElementById("totalComentarios").textContent = comentarios;
}

function renderizarPublicaciones() {
    if (!publicaciones.length) {
        lista.innerHTML = '<div class="empty-state">Todavía no hay publicaciones. ¡Crea la primera!</div>';
        return;
    }

    lista.innerHTML = publicaciones.map(p => {
        const id = obtenerCampo(p, ["id_publicacion", "id"]);
        const texto = obtenerCampo(p, ["texto", "contenido", "descripcion"]);
        const autor = obtenerCampo(p, ["nombre_usuario", "autor", "nombre"], "Usuario GymFull");
        const fecha = obtenerCampo(p, ["fecha_creacion", "fecha"], "");
        const reacciones = obtenerCampo(p, ["total_reacciones", "reacciones"], 0);
        const comentarios = obtenerCampo(p, ["total_comentarios", "comentarios"], 0);

        return `
            <article class="post-card">
                <div class="post-top">
                    <span class="post-author">● ${escapar(autor)}</span>
                    <span class="post-date">${escapar(fecha)}</span>
                </div>
                <p class="post-text">${escapar(texto)}</p>
                <div class="post-metrics">
                    <span>♡ ${escapar(reacciones)} reacciones</span>
                    <span>☏ ${escapar(comentarios)} comentarios</span>
                </div>
                <div class="post-actions">
                    <button onclick="editarPublicacion(${Number(id)})">✎ Editar</button>
                    <button class="delete" onclick="eliminarPublicacion(${Number(id)})">Eliminar</button>
                </div>
            </article>
        `;
    }).join("");
}

form.addEventListener("submit", async (evento) => {
    evento.preventDefault();

    const idUsuario = obtenerUsuario();
    const texto = textarea.value.trim();

    if (!idUsuario) {
        mostrarMensaje("No se encontró el usuario administrador. Inicia sesión nuevamente.");
        return;
    }

    if (!texto) {
        mostrarMensaje("Escribe el contenido de la publicación.");
        return;
    }

    const boton = document.getElementById("btnPublicar");
    boton.disabled = true;
    boton.textContent = "PUBLICANDO...";

    try {
        await peticion(API, {
            method: "POST",
            body: JSON.stringify({
                id_usuario: idUsuario,
                texto: texto
            })
        });

        form.reset();
        quitarImagen();
        mostrarMensaje("¡Publicación creada correctamente!");
        await cargarPublicaciones();
    } catch (error) {
        mostrarMensaje(error.message);
    } finally {
        boton.disabled = false;
        boton.innerHTML = 'PUBLICAR AHORA <span>↗</span>';
    }
});

async function editarPublicacion(id) {
    const publicacion = publicaciones.find(p =>
        Number(obtenerCampo(p, ["id_publicacion", "id"])) === Number(id)
    );

    if (!publicacion) return;

    const textoActual = obtenerCampo(publicacion, ["texto", "contenido", "descripcion"]);
    const nuevoTexto = prompt("Edita el contenido de la publicación:", textoActual);

    if (nuevoTexto === null || !nuevoTexto.trim()) return;

    const idUsuario = obtenerUsuario();

    try {
        await peticion(`${API}/${id}`, {
            method: "PUT",
            body: JSON.stringify({
                id_usuario: idUsuario,
                texto: nuevoTexto.trim()
            })
        });

        mostrarMensaje("Publicación actualizada.");
        await cargarPublicaciones();
    } catch (error) {
        mostrarMensaje(error.message);
    }
}

async function eliminarPublicacion(id) {
    if (!confirm("¿Seguro que deseas eliminar esta publicación?")) return;

    const idUsuario = obtenerUsuario();

    try {
        await peticion(`${API}/${id}?id_usuario=${encodeURIComponent(idUsuario)}`, {
            method: "DELETE"
        });

        mostrarMensaje("Publicación eliminada.");
        await cargarPublicaciones();
    } catch (error) {
        mostrarMensaje(error.message);
    }
}

inputImagen.addEventListener("change", () => {
    const archivo = inputImagen.files[0];

    if (!archivo) return;

    if (!archivo.type.startsWith("image/")) {
        mostrarMensaje("Selecciona un archivo de imagen.");
        inputImagen.value = "";
        return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
        mostrarMensaje("La imagen no puede superar los 5 MB.");
        inputImagen.value = "";
        return;
    }

    imagenTemporal = URL.createObjectURL(archivo);
    preview.src = imagenTemporal;
    previewContainer.hidden = false;
});

function quitarImagen() {
    if (imagenTemporal) URL.revokeObjectURL(imagenTemporal);
    imagenTemporal = null;
    preview.src = "";
    previewContainer.hidden = true;
    inputImagen.value = "";
}

document.getElementById("quitarImagen").addEventListener("click", quitarImagen);
document.getElementById("btnActualizar").addEventListener("click", cargarPublicaciones);

cargarPublicaciones();