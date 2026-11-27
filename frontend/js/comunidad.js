// Datos principales
let publicaciones = [];
let publicacionEditar = null;

const API = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : window.location.origin;

// Usuario actual
const usuario = JSON.parse(localStorage.getItem("usuario"));

if (!usuario) {
    window.location.href = "login.html";
}

// Elementos
const postText = document.getElementById("postText");
const publishButton = document.getElementById("publishButton");
const postsContainer = document.getElementById("postsContainer");
const characterCount = document.getElementById("characterCount");

// Contador
postText.addEventListener("input", () => {
    characterCount.textContent =
        `${postText.value.length} / 500`;
});

// Cargar publicaciones
async function cargarPublicaciones() {

    try {
        const respuesta =
            await fetch(`${API}/publicaciones`);

        const datos = await respuesta.json();

        publicaciones = datos.publicaciones || [];

        mostrarPublicaciones();

    } catch (error) {
        console.error("Error al cargar publicaciones:", error);
        alert("No se pudieron cargar las publicaciones.");
    }
}

// Crear publicación
publishButton.addEventListener("click", crearPublicacion);

async function crearPublicacion() {

    const texto = postText.value.trim();

    if (!texto) {
        alert("Escribe algo antes de publicar.");
        return;
    }

    try {

        const respuesta = await fetch(
            `${API}/publicaciones`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id_usuario: usuario.id_usuario,
                    texto: texto
                })
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(datos.detail);
        }

        postText.value = "";
        characterCount.textContent = "0 / 500";

        await cargarPublicaciones();

    } catch (error) {

        console.error(error);
        alert("No se pudo crear la publicación.");
    }
}

// Mostrar publicaciones
function mostrarPublicaciones() {

    postsContainer.innerHTML = "";

    if (publicaciones.length === 0) {

        postsContainer.innerHTML = `
            <div class="empty-posts">
                <h3>Aún no hay publicaciones</h3>
                <p>Sé el primero en compartir algo.</p>
            </div>
        `;

        return;
    }

    publicaciones.forEach(post => {

        const card = document.createElement("article");

        card.className = "post-card";

        card.innerHTML = `
            <div class="post-top">

                <div class="post-user">

                    <div class="user-avatar">
                        👤
                    </div>

                    <div>
                        <strong>
                            ${post.usuario}
                        </strong>

                        <span>
                            ${new Date(post.fecha).toLocaleString()}
                        </span>
                    </div>

                </div>

                ${post.id_usuario === usuario.id_usuario
                ? `
                    <div class="post-options">

                        <button
                            onclick="editarPublicacion(${post.id_publicacion})">
                            ✏️
                        </button>

                        <button
                            onclick="eliminarPublicacion(${post.id_publicacion})">
                            🗑️
                        </button>

                    </div>
                    `
                : ""
            }

            </div>

            <p class="post-text">
                ${post.texto}
            </p>

            <div class="post-actions">

                <button
                    onclick="reaccionar(${post.id_publicacion})">
                    ❤️ ${post.reacciones}
                </button>

                <button
                    onclick="mostrarComentario(${post.id_publicacion})">
                    💬 ${post.comentarios.length}
                </button>

                <button
                    onclick="compartir(${post.id_publicacion})">
                    🔗 Compartir
                </button>

            </div>

            <div class="comments">

                ${post.comentarios.map(comentario => `
                        <div class="comment">

                            <strong>
                                ${comentario.usuario}
                            </strong>

                            <span>
                                ${comentario.texto}
                            </span>

                        </div>
                    `).join("")
            }

                <div class="comment-box">

                    <input
                        id="input-${post.id_publicacion}"
                        type="text"
                        placeholder="Escribe un comentario..."
                    >

                    <button
                        onclick="comentar(${post.id_publicacion})">
                        Enviar
                    </button>

                </div>

            </div>
        `;

        postsContainer.appendChild(card);
    });
}

// Reaccionar
async function reaccionar(id) {

    try {

        const respuesta = await fetch(
            `${API}/publicaciones/${id}/reaccion`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id_usuario: usuario.id_usuario
                })
            }
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo reaccionar");
        }

        await cargarPublicaciones();

    } catch (error) {

        console.error(error);
        alert("No se pudo realizar la reacción.");
    }
}

// Comentar
async function comentar(id) {

    const input =
        document.getElementById(`input-${id}`);

    const texto = input.value.trim();

    if (!texto) {
        return;
    }

    try {

        const respuesta = await fetch(
            `${API}/publicaciones/${id}/comentarios`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    id_usuario: usuario.id_usuario,
                    texto: texto
                })
            }
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo comentar");
        }

        await cargarPublicaciones();

    } catch (error) {

        console.error(error);
        alert("No se pudo agregar el comentario.");
    }
}
// Compartir
async function compartir(id) {

    const post =
        publicaciones.find(
            p => p.id_publicacion === id
        );

    if (!post) {
        return;
    }

    const texto =
        `Mira esta publicación de GymFull: "${post.texto}"`;

    try {

        if (navigator.share) {

            await navigator.share({
                title: "GymFull",
                text: texto
            });

        } else {

            await navigator.clipboard.writeText(texto);

            alert("Publicación copiada para compartir.");
        }

    } catch (error) {

        console.error(error);
    }
}

// Editar publicación
async function editarPublicacion(id) {

    const post =
        publicaciones.find(
            p => p.id_publicacion === id
        );

    if (!post) {
        return;
    }

    publicacionEditar = id;

    document.getElementById("editPostText").value =
        post.texto;

    document
        .getElementById("editModal")
        .classList.add("show");
}

// Guardar edición
document.getElementById("saveEdit")
    .addEventListener("click", async () => {

        const texto =
            document
                .getElementById("editPostText")
                .value
                .trim();

        if (!texto) {
            alert("La publicación no puede estar vacía.");
            return;
        }

        try {

            const respuesta = await fetch(
                `${API}/publicaciones/${publicacionEditar}`,
                {
                    method: "PUT",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        id_usuario: usuario.id_usuario,
                        texto: texto
                    })
                }
            );

            if (!respuesta.ok) {
                throw new Error("No se pudo editar");
            }

            document
                .getElementById("editModal")
                .classList.remove("show");

            await cargarPublicaciones();

        } catch (error) {

            console.error(error);
            alert("No se pudo editar la publicación.");
        }
    });

// Cerrar modal
document.getElementById("closeModal")
    .addEventListener("click", () => {

        document
            .getElementById("editModal")
            .classList.remove("show");
    });

// Eliminar publicación
async function eliminarPublicacion(id) {

    if (!confirm("¿Quieres eliminar esta publicación?")) {
        return;
    }

    try {

        const respuesta = await fetch(
            `${API}/publicaciones/${id}?id_usuario=${usuario.id_usuario}`,
            {
                method: "DELETE"
            }
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo eliminar");
        }

        await cargarPublicaciones();

    } catch (error) {

        console.error(error);
        alert("No se pudo eliminar la publicación.");
    }
}

// Actualizar
document.getElementById("refreshPosts")
    .addEventListener(
        "click",
        cargarPublicaciones
    );

// Iniciar
cargarPublicaciones();
