const API = window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1"
    ? "http://127.0.0.1:8000"
    : window.location.origin;

document.addEventListener("DOMContentLoaded", () => {

    cargarEntrenadores();

});


/* =========================================================
   CARGAR ENTRENADORES
   ========================================================= */

async function cargarEntrenadores() {

    const contenedor =
        document.getElementById("entrenadoresList");

    if (!contenedor) {
        console.error(
            "No existe #entrenadoresList"
        );
        return;
    }


    try {

        const respuesta =
            await fetch(`${API_URL}/entrenadores`);

        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "Error al cargar entrenadores"
            );

        }


        const entrenadores =
            datos.entrenadores || [];


        if (entrenadores.length === 0) {

            contenedor.innerHTML = `
                <div class="empty-message">

                    <h3>
                        No hay entrenadores disponibles
                    </h3>

                    <p>
                        Actualmente no hay entrenadores
                        registrados en GymFull.
                    </p>

                </div>
            `;

            return;
        }


        contenedor.innerHTML =
            entrenadores
                .map(crearTarjetaEntrenador)
                .join("");


        activarEventos();

    } catch (error) {

        console.error(
            "Error:",
            error
        );


        contenedor.innerHTML = `
            <div class="empty-message">

                <h3>
                    No se pudieron cargar los entrenadores
                </h3>

                <p>
                    Verifica que el servidor de GymFull
                    esté funcionando.
                </p>

            </div>
        `;
    }

}


/* =========================================================
   TARJETA
   ========================================================= */

function crearTarjetaEntrenador(entrenador) {

    const nombre =
        escaparHTML(
            entrenador.nombre || ""
        );

    const apellido =
        escaparHTML(
            entrenador.apellido || ""
        );

    const correo =
        escaparHTML(
            entrenador.correo || ""
        );

    const telefono =
        escaparHTML(
            entrenador.telefono || ""
        );


    return `

        <article class="trainer-card">


            <!-- AVATAR -->

            <div class="trainer-avatar">
                <span>👤</span>
            </div>


            <!-- INFORMACIÓN PRINCIPAL -->

            <div class="trainer-main-info">

                <h3>
                    ${nombre} ${apellido}
                </h3>

                <p class="trainer-role">
                    Entrenador GymFull
                </p>


                <!-- CONTACTO -->

                <div class="trainer-contact">


                    <button
                        type="button"
                        class="copy-item"
                        data-copy="${correo}"
                        title="Haz clic para copiar"
                    >

                        <span class="copy-icon">
                            ✉
                        </span>

                        <span class="copy-text">
                            ${correo}
                        </span>

                        <span class="copy-hint">
                            Copiar
                        </span>

                    </button>


                    <button
                        type="button"
                        class="copy-item"
                        data-copy="${telefono}"
                        title="Haz clic para copiar"
                    >

                        <span class="copy-icon">
                            ☎
                        </span>

                        <span class="copy-text">
                            ${telefono || "No registrado"}
                        </span>

                        <span class="copy-hint">
                            Copiar
                        </span>

                    </button>


                </div>

            </div>


            <!-- BENEFICIOS -->

            <div class="trainer-benefits">

                <div class="benefit">

                    <span class="benefit-icon">
                        ✚
                    </span>

                    <span>
                        Entrenador<br>
                        certificado
                    </span>

                </div>


                <div class="benefit">

                    <span class="benefit-icon">
                        ☆
                    </span>

                    <span>
                        Experiencia<br>
                        en fitness
                    </span>

                </div>


                <div class="benefit">

                    <span class="benefit-icon">
                        ♢
                    </span>

                    <span>
                        Acompañamiento<br>
                        personalizado
                    </span>

                </div>

            </div>


            <!-- BOTONES -->

            <div class="trainer-actions">


                <button
                    type="button"
                    class="trainer-select-btn"
                    data-entrenador-id="${entrenador.id_usuario}"
                >

                    <span>
                        👤+
                    </span>

                    Elegir entrenador

                    <span>
                        →
                    </span>

                </button>


                <button
                    type="button"
                    class="trainer-profile-btn"
                    data-profile-id="${entrenador.id_usuario}"
                >

                    <span>
                        ◉
                    </span>

                    Ver perfil

                </button>


            </div>


        </article>

    `;

}


/* =========================================================
   EVENTOS
   ========================================================= */

function activarEventos() {


    /* -----------------------------------------------
       COPIAR CORREO / TELÉFONO
       ----------------------------------------------- */

    document
        .querySelectorAll(".copy-item")
        .forEach(boton => {

            boton.addEventListener(
                "click",
                () => {

                    const texto =
                        boton.dataset.copy;


                    if (
                        !texto ||
                        texto === "No registrado"
                    ) {

                        mostrarToast(
                            "No hay información para copiar"
                        );

                        return;
                    }


                    copiarTexto(texto);

                }
            );

        });


    /* -----------------------------------------------
       ELEGIR ENTRENADOR
       ----------------------------------------------- */

    document
        .querySelectorAll(".trainer-select-btn")
        .forEach(boton => {

            boton.addEventListener(
                "click",
                () => {

                    const idEntrenador =
                        Number(
                            boton.dataset.entrenadorId
                        );

                    seleccionarEntrenador(
                        idEntrenador
                    );

                }
            );

        });


    /* -----------------------------------------------
       VER PERFIL
       ----------------------------------------------- */

    document
        .querySelectorAll(".trainer-profile-btn")
        .forEach(boton => {

            boton.addEventListener(
                "click",
                () => {

                    const idEntrenador =
                        boton.dataset.profileId;

                    /*
                       Más adelante aquí podemos abrir
                       el perfil completo del entrenador.
                    */

                    mostrarToast(
                        "Perfil del entrenador próximamente"
                    );

                }
            );

        });

}


/* =========================================================
   COPIAR
   ========================================================= */

async function copiarTexto(texto) {

    try {

        await navigator.clipboard.writeText(texto);

        mostrarToast(
            "✓ Copiado al portapapeles"
        );

    } catch (error) {

        const textarea =
            document.createElement("textarea");

        textarea.value = texto;

        textarea.style.position = "fixed";
        textarea.style.opacity = "0";

        document.body.appendChild(
            textarea
        );

        textarea.focus();
        textarea.select();

        try {

            document.execCommand("copy");

            mostrarToast(
                "✓ Copiado al portapapeles"
            );

        } catch (error) {

            alert(
                "No se pudo copiar automáticamente."
            );

        }

        document.body.removeChild(
            textarea
        );

    }

}


/* =========================================================
   SELECCIONAR ENTRENADOR
   ========================================================= */

async function seleccionarEntrenador(idEntrenador) {

    const usuarioGuardado =
        localStorage.getItem("usuario");


    if (!usuarioGuardado) {

        alert(
            "Debes iniciar sesión para elegir un entrenador."
        );

        window.location.href =
            "login.html";

        return;
    }


    let usuario;


    try {

        usuario =
            JSON.parse(
                usuarioGuardado
            );

    } catch (error) {

        console.error(
            "Error leyendo la sesión:",
            error
        );

        alert(
            "La sesión no es válida. Inicia sesión nuevamente."
        );

        window.location.href =
            "login.html";

        return;
    }


    if (!usuario.id_usuario) {

        alert(
            "No se pudo identificar tu usuario."
        );

        return;
    }


    /*
       Evita hacer doble clic mientras se procesa
    */

    const botones =
        document.querySelectorAll(
            ".trainer-select-btn"
        );


    botones.forEach(boton => {

        boton.disabled = true;

    });


    try {

        const respuesta =
            await fetch(
                `${API_URL}/usuario/entrenador`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        id_usuario:
                            Number(
                                usuario.id_usuario
                            ),

                        id_entrenador:
                            Number(
                                idEntrenador
                            )

                    })
                }
            );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudo seleccionar el entrenador"
            );

        }


        if (!datos.exito) {

            throw new Error(
                datos.mensaje ||
                "No se pudo seleccionar el entrenador"
            );

        }


        /*
           Guardamos la selección localmente
           también, para poder utilizarla
           en las siguientes páginas.
        */

        localStorage.setItem(
            "entrenadorSeleccionado",
            JSON.stringify({

                id_relacion:
                    datos.id_relacion,

                id_usuario:
                    Number(
                        usuario.id_usuario
                    ),

                id_entrenador:
                    Number(
                        idEntrenador
                    )

            })
        );


        mostrarToast(
            "✓ " + (
                datos.mensaje ||
                "Entrenador seleccionado correctamente"
            )
        );


        /*
           Marcamos visualmente el botón
        */

        botones.forEach(boton => {

            const id =
                Number(
                    boton.dataset.entrenadorId
                );


            if (id === Number(idEntrenador)) {

                boton.innerHTML =
                    "✓ Entrenador seleccionado";

                boton.classList.add(
                    "selected"
                );

            }

        });


    } catch (error) {

        console.error(
            "Error seleccionando entrenador:",
            error
        );


        alert(
            error.message ||
            "No se pudo seleccionar el entrenador."
        );


        botones.forEach(boton => {

            boton.disabled = false;

        });

    }

}


/* =========================================================
   TOAST
   ========================================================= */

let toastTimer = null;


function mostrarToast(mensaje) {

    const toast =
        document.getElementById("copyToast");


    if (!toast) {
        return;
    }


    toast.textContent =
        mensaje;


    toast.classList.add("show");


    clearTimeout(
        toastTimer
    );


    toastTimer =
        setTimeout(() => {

            toast.classList.remove(
                "show"
            );

        }, 1800);

}


/* =========================================================
   ESCAPAR HTML
   ========================================================= */

function escaparHTML(valor) {

    return String(valor)

        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");

}