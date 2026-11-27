// =========================================================
// CONFIGURACIÓN
// =========================================================

const API = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : window.location.origin;


// =========================================================
// USUARIO ACTUAL
// =========================================================

const usuario = JSON.parse(
    localStorage.getItem("usuario")
);





// =========================================================
// SEGURIDAD DEL PANEL ADMINISTRADOR
// ROL 3 = ADMINISTRADOR
// =========================================================

if (!usuario) {

    window.location.href = "/login.html";

}


if (
    usuario &&
    Number(usuario.id_rol) !== 3
) {

    console.warn(
        "Acceso denegado al panel administrativo.",
        usuario.id_rol
    );


    if (
        Number(usuario.id_rol) === 2
    ) {

        window.location.href =
            "/entrenador.html";

    } else {

        window.location.href =
            "/index2.html";

    }

}


// =========================================================
// PUBLICACIONES
// =========================================================

let publicaciones = [];

let publicacionEditar = null;


// =========================================================
// CARGAR PUBLICACIONES
// =========================================================

async function cargarPublicaciones() {

    try {

        const respuesta =
            await fetch(
                `${API}/publicaciones`
            );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudieron cargar las publicaciones."
            );

        }


        publicaciones =
            datos.publicaciones || [];


        mostrarPublicaciones();


    } catch (error) {

        console.error(
            "Error al cargar publicaciones:",
            error
        );

    }

}


// =========================================================
// MOSTRAR PUBLICACIONES
// =========================================================

function mostrarPublicaciones() {

    const contenedor =
        document.getElementById(
            "listaPublicaciones"
        );


    if (!contenedor) {
        return;
    }


    contenedor.innerHTML = "";


    if (publicaciones.length === 0) {

        contenedor.innerHTML = `
            <p class="loading">
                No hay publicaciones.
            </p>
        `;


        actualizarTotalPublicaciones();

        return;
    }


    publicaciones.forEach(post => {

        const card =
            document.createElement("div");


        card.className =
            "publicacion-admin";


        card.innerHTML = `

            <div class="publicacion-info">

                <strong>
                    ${post.usuario || "Usuario"}
                </strong>

                <span>
                    ${new Date(
            post.fecha
        ).toLocaleString()}
                </span>

            </div>


            <p>
                ${post.texto}
            </p>


            <div class="publicacion-acciones">

                <button
                    class="refresh-button"
                    onclick="editarPublicacion(
                        ${post.id_publicacion}
                    )"
                >
                    ✏️ Editar
                </button>


                <button
                    class="refresh-button"
                    onclick="eliminarPublicacion(
                        ${post.id_publicacion}
                    )"
                >
                    🗑️ Eliminar
                </button>

            </div>

        `;


        contenedor.appendChild(card);

    });


    actualizarTotalPublicaciones();

}


// =========================================================
// ACTUALIZAR TOTAL DE PUBLICACIONES
// =========================================================

function actualizarTotalPublicaciones() {

    const total =
        document.getElementById(
            "totalPublicaciones"
        );


    if (total) {

        total.textContent =
            publicaciones.length;

    }

}


// =========================================================
// CREAR PUBLICACIÓN
// =========================================================

async function crearPublicacion() {

    const campo =
        document.getElementById(
            "textoPublicacion"
        );


    if (!campo) {
        return;
    }


    const texto =
        campo.value.trim();


    if (!texto) {

        alert(
            "Escribe algo antes de publicar."
        );

        return;
    }


    try {

        const respuesta =
            await fetch(
                `${API}/publicaciones`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({

                            id_usuario:
                                usuario.id_usuario,

                            texto:
                                texto

                        })

                }
            );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudo crear la publicación."
            );

        }


        alert(
            datos.mensaje ||
            "Publicación creada correctamente."
        );


        campo.value = "";


        await cargarPublicaciones();


    } catch (error) {

        console.error(
            "Error al crear publicación:",
            error
        );


        alert(
            error.message ||
            "No se pudo crear la publicación."
        );

    }

}


// =========================================================
// EDITAR PUBLICACIÓN
// =========================================================

function editarPublicacion(id) {

    const post =
        publicaciones.find(
            p =>
                Number(
                    p.id_publicacion
                ) === Number(id)
        );


    if (!post) {
        return;
    }


    publicacionEditar =
        id;


    const input =
        document.getElementById(
            "textoEditarPublicacion"
        );


    if (input) {

        input.value =
            post.texto || "";

    }


    const modal =
        document.getElementById(
            "modalEditarPublicacion"
        );


    if (modal) {

        modal.classList.add("show");

    }

}


// =========================================================
// GUARDAR EDICIÓN DE PUBLICACIÓN
// =========================================================

async function guardarEdicionPublicacion() {

    if (!publicacionEditar) {
        return;
    }


    const input =
        document.getElementById(
            "textoEditarPublicacion"
        );


    if (!input) {
        return;
    }


    const texto =
        input.value.trim();


    if (!texto) {

        alert(
            "La publicación no puede estar vacía."
        );

        return;
    }


    try {

        const respuesta =
            await fetch(
                `${API}/publicaciones/${publicacionEditar}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({

                            id_usuario:
                                usuario.id_usuario,

                            texto:
                                texto

                        })

                }
            );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudo editar la publicación."
            );

        }


        alert(
            datos.mensaje ||
            "Publicación actualizada correctamente."
        );


        cerrarModalEditarPublicacion();


        await cargarPublicaciones();


    } catch (error) {

        console.error(
            "Error al editar publicación:",
            error
        );


        alert(
            error.message ||
            "No se pudo editar la publicación."
        );

    }

}


// =========================================================
// CERRAR MODAL DE PUBLICACIÓN
// =========================================================

function cerrarModalEditarPublicacion() {

    const modal =
        document.getElementById(
            "modalEditarPublicacion"
        );


    if (modal) {

        modal.classList.remove("show");

    }


    publicacionEditar = null;

}


// =========================================================
// ELIMINAR PUBLICACIÓN
// =========================================================

async function eliminarPublicacion(id) {

    if (
        !confirm(
            "¿Quieres eliminar esta publicación?"
        )
    ) {

        return;

    }


    try {

        const respuesta =
            await fetch(
                `${API}/publicaciones/${id}?id_usuario=${usuario.id_usuario}`,
                {
                    method: "DELETE"
                }
            );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudo eliminar la publicación."
            );

        }


        alert(
            datos.mensaje ||
            "Publicación eliminada correctamente."
        );


        await cargarPublicaciones();


    } catch (error) {

        console.error(
            "Error al eliminar publicación:",
            error
        );


        alert(
            error.message ||
            "No se pudo eliminar la publicación."
        );

    }

}


// =========================================================
// USUARIOS
// =========================================================

let usuarios = [];


// =========================================================
// ABRIR MODAL — CREAR USUARIO
// =========================================================

function abrirModalCrearUsuario() {

    const modal =
        document.getElementById(
            "modalUsuario"
        );


    const formulario =
        document.getElementById(
            "formUsuario"
        );


    if (!modal || !formulario) {

        console.error(
            "No se encontró el modal o formulario de usuario."
        );

        return;
    }


    formulario.reset();


    document.getElementById(
        "idUsuario"
    ).value = "";


    document.getElementById(
        "tituloModalUsuario"
    ).textContent =
        "Crear usuario";


    document.getElementById(
        "btnGuardarUsuario"
    ).textContent =
        "Crear usuario";


    const campoPassword =
        document.getElementById(
            "campoPassword"
        );


    const passwordInput =
        document.getElementById(
            "passwordUsuario"
        );


    if (campoPassword) {

        campoPassword.style.display =
            "flex";

    }


    if (passwordInput) {

        passwordInput.required =
            true;

        passwordInput.value =
            "";

    }


    modal.classList.add("show");

}


// =========================================================
// EDITAR USUARIO
// =========================================================

function editarUsuario(idUsuario) {

    const usuarioEditar =
        usuarios.find(
            usuario =>
                Number(
                    usuario.id_usuario
                ) === Number(idUsuario)
        );


    if (!usuarioEditar) {

        alert(
            "No se encontró el usuario."
        );

        return;
    }


    const modal =
        document.getElementById(
            "modalUsuario"
        );


    if (!modal) {
        return;
    }


    // =====================================================
    // TÍTULO Y BOTÓN
    // =====================================================

    document.getElementById(
        "tituloModalUsuario"
    ).textContent =
        "Editar usuario";


    document.getElementById(
        "btnGuardarUsuario"
    ).textContent =
        "Guardar cambios";


    // =====================================================
    // ID
    // =====================================================

    document.getElementById(
        "idUsuario"
    ).value =
        usuarioEditar.id_usuario;


    // =====================================================
    // DATOS
    // =====================================================

    document.getElementById(
        "nombreUsuario"
    ).value =
        usuarioEditar.nombre || "";


    document.getElementById(
        "apellidoUsuario"
    ).value =
        usuarioEditar.apellido || "";


    document.getElementById(
        "correoUsuario"
    ).value =
        usuarioEditar.correo || "";


    document.getElementById(
        "telefonoUsuario"
    ).value =
        usuarioEditar.telefono || "";


    document.getElementById(
        "rolUsuario"
    ).value =
        usuarioEditar.id_rol || "";


    // =====================================================
    // CONTRASEÑA
    // =====================================================

    const campoPassword =
        document.getElementById(
            "campoPassword"
        );


    const passwordInput =
        document.getElementById(
            "passwordUsuario"
        );


    if (campoPassword) {

        campoPassword.style.display =
            "none";

    }


    if (passwordInput) {

        passwordInput.required =
            false;

        passwordInput.value =
            "";

    }


    // =====================================================
    // MOSTRAR MODAL
    // =====================================================

    modal.classList.add("show");

}


// =========================================================
// CERRAR MODAL USUARIO
// =========================================================

function cerrarModalUsuario() {

    const modal =
        document.getElementById(
            "modalUsuario"
        );


    if (modal) {

        modal.classList.remove("show");

    }

}


// =========================================================
// CREAR / EDITAR USUARIO
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const formulario =
            document.getElementById(
                "formUsuario"
            );


        if (!formulario) {
            return;
        }


        formulario.addEventListener(
            "submit",
            async function (event) {

                event.preventDefault();


                // =================================================
                // DATOS
                // =================================================

                const idUsuario =
                    document.getElementById(
                        "idUsuario"
                    ).value.trim();


                const nombre =
                    document.getElementById(
                        "nombreUsuario"
                    ).value.trim();


                const apellido =
                    document.getElementById(
                        "apellidoUsuario"
                    ).value.trim();


                const correo =
                    document.getElementById(
                        "correoUsuario"
                    ).value.trim();


                const telefono =
                    document.getElementById(
                        "telefonoUsuario"
                    ).value.trim();


                const password =
                    document.getElementById(
                        "passwordUsuario"
                    ).value;


                const id_rol =
                    Number(
                        document.getElementById(
                            "rolUsuario"
                        ).value
                    );


                // =================================================
                // CAMPOS OBLIGATORIOS
                // =================================================

                if (
                    !nombre ||
                    !apellido ||
                    !correo
                ) {

                    alert(
                        "Completa nombre, apellido y correo."
                    );

                    return;
                }


                // =================================================
                // CONTRASEÑA SOLO AL CREAR
                // =================================================

                if (!idUsuario) {

                    if (!password) {

                        alert(
                            "La contraseña es obligatoria para crear un usuario."
                        );

                        return;
                    }


                    if (password.length < 6) {

                        alert(
                            "La contraseña debe tener mínimo 6 caracteres."
                        );

                        return;
                    }

                }


                try {

                    let respuesta;


                    // =================================================
                    // EDITAR
                    // =================================================

                    if (idUsuario) {

                        console.log(
                            "✏️ EDITANDO USUARIO:",
                            idUsuario
                        );


                        respuesta =
                            await fetch(
                                `${API}/admin/usuarios/${idUsuario}`,
                                {
                                    method: "PUT",

                                    headers: {
                                        "Content-Type":
                                            "application/json"
                                    },

                                    body:
                                        JSON.stringify({

                                            nombre:
                                                nombre,

                                            apellido:
                                                apellido,

                                            correo:
                                                correo,

                                            telefono:
                                                telefono,

                                            id_rol:
                                                id_rol

                                        })
                                }
                            );

                    }


                    // =================================================
                    // CREAR
                    // =================================================

                    else {

                        console.log(
                            "➕ CREANDO USUARIO"
                        );


                        respuesta =
                            await fetch(
                                `${API}/admin/usuarios`,
                                {
                                    method: "POST",

                                    headers: {
                                        "Content-Type":
                                            "application/json"
                                    },

                                    body:
                                        JSON.stringify({

                                            nombre:
                                                nombre,

                                            apellido:
                                                apellido,

                                            correo:
                                                correo,

                                            telefono:
                                                telefono,

                                            password:
                                                password,

                                            id_rol:
                                                id_rol

                                        })
                                }
                            );

                    }


                    // =================================================
                    // RESPUESTA
                    // =================================================

                    const datos =
                        await respuesta.json();


                    console.log(
                        "RESPUESTA DEL BACKEND:",
                        datos
                    );


                    if (!respuesta.ok) {

                        throw new Error(
                            datos.detail ||
                            "Error en el servidor."
                        );

                    }


                    if (!datos.exito) {

                        alert(
                            typeof datos.mensaje === "string"
                                ? datos.mensaje
                                : JSON.stringify(
                                    datos,
                                    null,
                                    2
                                )
                        );

                        return;
                    }


                    // =================================================
                    // ÉXITO
                    // =================================================

                    alert(
                        datos.mensaje ||
                        "Usuario guardado correctamente."
                    );


                    formulario.reset();


                    document.getElementById(
                        "idUsuario"
                    ).value = "";


                    document.getElementById(
                        "tituloModalUsuario"
                    ).textContent =
                        "Crear usuario";


                    document.getElementById(
                        "btnGuardarUsuario"
                    ).textContent =
                        "Crear usuario";


                    document.getElementById(
                        "campoPassword"
                    ).style.display =
                        "flex";


                    document.getElementById(
                        "passwordUsuario"
                    ).required =
                        true;


                    cerrarModalUsuario();


                    await cargarUsuarios();


                } catch (error) {

                    console.error(
                        "❌ ERROR AL GUARDAR USUARIO:",
                        error
                    );


                    alert(
                        error.message ||
                        "No se pudo guardar el usuario."
                    );

                }

            }
        );

    }
);


// =========================================================
// CARGAR USUARIOS
// =========================================================

async function cargarUsuarios() {

    try {

        const respuesta =
            await fetch(
                `${API}/admin/usuarios`
            );


        const datos =
            await respuesta.json();


        if (
            !respuesta.ok ||
            !datos.exito
        ) {

            throw new Error(
                datos.detail ||
                "No se pudieron cargar los usuarios."
            );

        }


        usuarios =
            datos.usuarios || [];


        console.log(
            "👥 USUARIOS CARGADOS:",
            usuarios
        );


        mostrarUsuarios();


        actualizarTotalUsuarios();


    } catch (error) {

        console.error(
            "❌ ERROR AL CARGAR USUARIOS:",
            error
        );


        const contenedor =
            document.getElementById(
                "listaUsuarios"
            );


        if (contenedor) {

            contenedor.innerHTML = `
                <tr>
                    <td
                        colspan="7"
                        class="usuarios-loading"
                    >
                        No se pudieron cargar los usuarios.
                    </td>
                </tr>
            `;

        }

    }

}


// =========================================================
// MOSTRAR USUARIOS
// =========================================================

function mostrarUsuarios() {

    const contenedor =
        document.getElementById(
            "listaUsuarios"
        );


    if (!contenedor) {

        console.warn(
            "⚠️ No se encontró #listaUsuarios"
        );

        return;
    }


    contenedor.innerHTML = "";


    if (usuarios.length === 0) {

        contenedor.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    class="usuarios-loading"
                >
                    No hay usuarios registrados.
                </td>
            </tr>
        `;

        return;
    }


    usuarios.forEach(
        usuario => {

            contenedor.appendChild(
                crearFilaUsuario(usuario)
            );

        }
    );

}


// =========================================================
// CREAR FILA DE USUARIO
// =========================================================

function crearFilaUsuario(usuario) {

    const fila =
        document.createElement("tr");


    const estadoClase =
        usuario.estado
            ? ""
            : "inactivo";


    const estadoTexto =
        usuario.estado
            ? "Activo"
            : "Inactivo";


    fila.innerHTML = `

        <td class="usuario-id">
            #${usuario.id_usuario}
        </td>


        <td class="usuario-nombre">
            ${usuario.nombre || ""}
            ${usuario.apellido || ""}
        </td>


        <td class="usuario-correo">
            ${usuario.correo || "Sin correo"}
        </td>


        <td>
            ${usuario.telefono || "Sin teléfono"}
        </td>


        <td>

            <span class="usuario-rol">
                ${usuario.rol || "Sin rol"}
            </span>

        </td>


        <td>

            <span
                class="usuario-estado ${estadoClase}"
            >
                ${estadoTexto}
            </span>

        </td>


        <td class="usuario-acciones">

            <button
                class="usuario-menu-btn"
                type="button"
                onclick="abrirMenuUsuario(
                    ${usuario.id_usuario}
                )"
                title="Opciones"
            >
                ⋮
            </button>


            <div
                class="usuario-menu"
                id="menuUsuario-${usuario.id_usuario}"
            >

                <button
                    type="button"
                    onclick="editarUsuario(
                        ${usuario.id_usuario}
                    )"
                >
                    <span>✏️</span>
                    Editar
                </button>


                <button
                    type="button"
                    onclick="bloquearUsuario(
                        ${usuario.id_usuario}
                    )"
                >
                    <span>🔒</span>
                    Bloquear
                </button>


                <button
                    type="button"
                    onclick="restablecerPassword(
                        ${usuario.id_usuario}
                    )"
                >
                    <span>🔑</span>
                    Restablecer contraseña
                </button>


                <button
                    type="button"
                    class="menu-danger"
                    onclick="eliminarUsuario(
                        ${usuario.id_usuario}
                    )"
                >
                    <span>🗑️</span>
                    Eliminar
                </button>

            </div>

        </td>

    `;


    return fila;

}

function mostrarAlerta(titulo, mensaje, callback) {

    const alerta = document.getElementById("alertaGym");

    document.getElementById("alertaTitulo").textContent = titulo;

    document.getElementById("alertaMensaje").textContent = mensaje;

    alerta.classList.add("mostrar");


    document.getElementById("alertaAceptar").onclick = () => {

        alerta.classList.remove("mostrar");

        callback();

    };


    document.getElementById("alertaCancelar").onclick = () => {

        alerta.classList.remove("mostrar");

    };

}


// =========================================================
// ACTUALIZAR TOTAL
// =========================================================

function actualizarTotalUsuarios() {

    const total =
        document.getElementById(
            "totalUsuarios"
        );


    if (!total) {
        return;
    }


    total.textContent =
        usuarios.length;

}


// =========================================================
// BUSCADOR
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        const buscador =
            document.getElementById(
                "buscarUsuario"
            );


        if (!buscador) {
            return;
        }


        buscador.addEventListener(
            "input",
            () => {

                const texto =
                    buscador.value
                        .trim()
                        .toLowerCase();


                const usuariosFiltrados =
                    usuarios.filter(
                        usuario => {

                            const id =
                                String(
                                    usuario.id_usuario ||
                                    ""
                                ).toLowerCase();


                            const nombre =
                                String(
                                    usuario.nombre ||
                                    ""
                                ).toLowerCase();


                            const apellido =
                                String(
                                    usuario.apellido ||
                                    ""
                                ).toLowerCase();


                            const correo =
                                String(
                                    usuario.correo ||
                                    ""
                                ).toLowerCase();


                            const telefono =
                                String(
                                    usuario.telefono ||
                                    ""
                                ).toLowerCase();


                            const rol =
                                String(
                                    usuario.rol ||
                                    ""
                                ).toLowerCase();


                            return (

                                id.includes(texto) ||

                                nombre.includes(texto) ||

                                apellido.includes(texto) ||

                                correo.includes(texto) ||

                                telefono.includes(texto) ||

                                rol.includes(texto)

                            );

                        }
                    );


                mostrarUsuariosFiltrados(
                    usuariosFiltrados
                );

            }
        );

    }
);


// =========================================================
// MOSTRAR RESULTADOS DEL BUSCADOR
// =========================================================

function mostrarUsuariosFiltrados(
    usuariosFiltrados
) {

    const contenedor =
        document.getElementById(
            "listaUsuarios"
        );


    if (!contenedor) {
        return;
    }


    contenedor.innerHTML = "";


    if (
        usuariosFiltrados.length === 0
    ) {

        contenedor.innerHTML = `
            <tr>
                <td
                    colspan="7"
                    class="usuarios-loading"
                >
                    No se encontraron usuarios.
                </td>
            </tr>
        `;

        return;
    }


    usuariosFiltrados.forEach(
        usuario => {

            contenedor.appendChild(
                crearFilaUsuario(usuario)
            );

        }
    );

}

// =========================================================
// BLOQUEAR / DESBLOQUEAR USUARIO
// =========================================================

// =========================================================
// BLOQUEAR / DESBLOQUEAR USUARIO
// =========================================================

async function bloquearUsuario(idUsuario) {

    const usuarioEncontrado = usuarios.find(
        usuario =>
            Number(usuario.id_usuario) === Number(idUsuario)
    );

    if (!usuarioEncontrado) {
        alert("No se encontró el usuario.");
        return;
    }

    const estaActivo = Boolean(
        usuarioEncontrado.estado
    );

    const accion = estaActivo
        ? "bloquear"
        : "desbloquear";

    const nombreCompleto =
        `${usuarioEncontrado.nombre || ""} ${usuarioEncontrado.apellido || ""}`.trim();


    // =====================================================
    // ALERTA PERSONALIZADA
    // =====================================================

    mostrarAlerta(
        estaActivo
            ? "¿Bloquear usuario?"
            : "¿Desbloquear usuario?",

        `¿Seguro que quieres ${accion} a ${nombreCompleto}?`,

        async () => {

            try {

                const respuesta = await fetch(
                    `${API}/admin/usuarios/${idUsuario}/estado`,
                    {
                        method: "PUT",
                        headers: {
                            "Content-Type": "application/json"
                        }
                    }
                );


                const datos = await respuesta.json();


                console.log(
                    "RESPUESTA CAMBIO ESTADO:",
                    datos
                );


                if (!respuesta.ok) {

                    throw new Error(
                        datos.detail ||
                        datos.mensaje ||
                        "No se pudo cambiar el estado."
                    );

                }


                if (!datos.exito) {

                    alert(
                        datos.mensaje ||
                        "No se pudo cambiar el estado."
                    );

                    return;
                }


                // =================================================
                // ÉXITO
                // =================================================

                await cargarUsuarios();

            } catch (error) {

                console.error(
                    "ERROR AL CAMBIAR ESTADO:",
                    error
                );

                alert(
                    error.message ||
                    "No se pudo cambiar el estado del usuario."
                );
            }

        }
    );
}
// =========================================================
// ELIMINAR USUARIO
// =========================================================

// =========================================================
// ELIMINAR USUARIO
// =========================================================

async function eliminarUsuario(idUsuario) {

    const usuarioEncontrado = usuarios.find(
        usuario =>
            Number(usuario.id_usuario) === Number(idUsuario)
    );


    if (!usuarioEncontrado) {

        alert("No se encontró el usuario.");

        return;
    }


    const nombreCompleto =
        `${usuarioEncontrado.nombre || ""} ${usuarioEncontrado.apellido || ""}`.trim();


    // =====================================================
    // ALERTA PERSONALIZADA
    // =====================================================

    mostrarAlerta(

        "¿Eliminar usuario?",

        `¿Seguro que quieres eliminar a ${nombreCompleto}? Esta acción no se puede deshacer.`,

        async () => {

            try {

                const respuesta = await fetch(
                    `${API}/admin/usuarios/${idUsuario}`,
                    {
                        method: "DELETE"
                    }
                );


                const datos = await respuesta.json();


                console.log(
                    "RESPUESTA ELIMINAR USUARIO:",
                    datos
                );


                if (!respuesta.ok) {

                    throw new Error(
                        datos.detail ||
                        datos.mensaje ||
                        "No se pudo eliminar el usuario."
                    );

                }


                if (!datos.exito) {

                    alert(
                        datos.mensaje ||
                        "No se pudo eliminar el usuario."
                    );

                    return;
                }


                // =================================================
                // ÉXITO
                // =================================================

                await cargarUsuarios();


            } catch (error) {

                console.error(
                    "ERROR AL ELIMINAR USUARIO:",
                    error
                );


                alert(
                    error.message ||
                    "No se pudo eliminar el usuario."
                );

            }

        }

    );
}
// =========================================================
// MENÚ DE ACCIONES
// =========================================================

function abrirMenuUsuario(idUsuario) {

    const menu =
        document.getElementById(
            `menuUsuario-${idUsuario}`
        );


    if (!menu) {
        return;
    }


    document
        .querySelectorAll(
            ".usuario-menu.show"
        )
        .forEach(
            menuAbierto => {

                if (
                    menuAbierto !== menu
                ) {

                    menuAbierto.classList.remove(
                        "show"
                    );

                }

            }
        );


    menu.classList.toggle(
        "show"
    );

}


// =========================================================
// CERRAR MENÚ AL HACER CLIC AFUERA
// =========================================================

document.addEventListener(
    "click",
    event => {

        if (
            !event.target.closest(
                ".usuario-acciones"
            )
        ) {

            document
                .querySelectorAll(
                    ".usuario-menu.show"
                )
                .forEach(
                    menu => {

                        menu.classList.remove(
                            "show"
                        );

                    }
                );

        }

    }
);


// =========================================================
// INICIAR
// =========================================================

document.addEventListener(
    "DOMContentLoaded",
    () => {

        cargarPublicaciones();

        cargarUsuarios();

    }
);