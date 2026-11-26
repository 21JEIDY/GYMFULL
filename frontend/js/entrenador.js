// =========================================================
// GYMFULL - PANEL DEL ENTRENADOR
// =========================================================

console.log("GymFull - Entrenador conectado correctamente");


// =========================================================
// USUARIO LOGUEADO
// =========================================================

const usuarioGuardado = localStorage.getItem("usuario");

if (!usuarioGuardado) {
    window.location.href = "/login.html";
}

let usuario = null;

try {
    usuario = JSON.parse(usuarioGuardado);
} catch (error) {
    console.error("Error leyendo usuario:", error);
    localStorage.removeItem("usuario");
    window.location.href = "/login.html";
}


// =========================================================
// COMPROBAR ROL
// =========================================================

if (usuario && Number(usuario.id_rol) !== 2) {

    if (Number(usuario.id_rol) === 3) {
        window.location.href = "/index_admin.html";
    } else {
        window.location.href = "/index2.html";
    }
}


// =========================================================
// VARIABLES
// =========================================================

const API_URL = "";

let usuariosEntrenador = [];
let misRutinas = [];
let ejerciciosDisponibles = [];
let ejerciciosSeleccionados = [];


// =========================================================
// MOSTRAR NOMBRE
// =========================================================

if (usuario) {

    const nombreCompleto =
        `${usuario.nombre || ""} ${usuario.apellido || ""}`.trim();

    const trainerName =
        document.getElementById("trainerName");

    const welcomeName =
        document.getElementById("welcomeName");

    if (trainerName) {
        trainerName.textContent =
            nombreCompleto || "Entrenador";
    }

    if (welcomeName) {
        welcomeName.textContent =
            usuario.nombre || "Entrenador";
    }
}


// =========================================================
// NAVEGACIÓN
// =========================================================

const menuItems =
    document.querySelectorAll(".menu-btn[data-section]");

const sections =
    document.querySelectorAll(".page-section");


function mostrarSeccion(nombreSeccion) {

    sections.forEach(function (section) {
        section.classList.remove("active");
    });

    menuItems.forEach(function (item) {
        item.classList.remove("active");
    });

    const seccion =
        document.getElementById(nombreSeccion);

    const boton =
        document.querySelector(
            `.menu-btn[data-section="${nombreSeccion}"]`
        );

    if (seccion) {
        seccion.classList.add("active");
    }

    if (boton) {
        boton.classList.add("active");
    }

    if (nombreSeccion === "usuarios") {
        cargarUsuarios();
    }

    if (nombreSeccion === "mis-rutinas") {
        cargarRutinas();
    }

    if (nombreSeccion === "asignar") {
        cargarDatosAsignacion();
    }

    if (nombreSeccion === "valoraciones") {
        cargarUsuariosValoracion();
    }
}


menuItems.forEach(function (item) {

    item.addEventListener("click", function () {

        mostrarSeccion(
            item.dataset.section
        );

    });

});


// =========================================================
// BOTONES data-go
// =========================================================

const botonesGo =
    document.querySelectorAll("[data-go]");

botonesGo.forEach(function (boton) {

    boton.addEventListener("click", function () {

        mostrarSeccion(
            boton.dataset.go
        );

    });

});


// =========================================================
// CARGAR USUARIOS DEL ENTRENADOR
// =========================================================

async function cargarUsuarios() {

    const lista =
        document.getElementById("usersList");

    if (!lista || !usuario) {
        return;
    }

    lista.innerHTML =
        "<p>Cargando usuarios...</p>";

    try {

        const respuesta =
            await fetch(
                `/entrenador/usuarios/${usuario.id_usuario}`
            );

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.detail ||
                "No se pudieron consultar los usuarios"
            );
        }

        usuariosEntrenador =
            datos.usuarios || [];

        actualizarContadorUsuarios();

        renderizarUsuarios();

    } catch (error) {

        console.error(
            "Error cargando usuarios:",
            error
        );

        usuariosEntrenador = [];

        actualizarContadorUsuarios();

        lista.innerHTML =
            "<p>No se pudieron cargar los usuarios.</p>";
    }
}


// =========================================================
// MOSTRAR USUARIOS
// =========================================================

function renderizarUsuarios() {

    const lista =
        document.getElementById("usersList");

    if (!lista) {
        return;
    }

    if (usuariosEntrenador.length === 0) {

        lista.innerHTML = `
            <div class="empty-state">
                <h3>No tienes usuarios asignados</h3>
                <p>Cuando un usuario tenga una relación activa contigo aparecerá aquí.</p>
            </div>
        `;

        return;
    }

    lista.innerHTML = "";

    usuariosEntrenador.forEach(function (user) {

        const elemento =
            document.createElement("div");

        elemento.className =
            "user-card";

        const estado =
            user.estado
                ? "Activo"
                : "Inactivo";

        const perfil =
            user.perfil;

        const valoracion =
            user.valoracion;

        elemento.innerHTML = `
            <div class="user-card-header">
                <div>
                    <h3>
                        ${escaparHTML(user.nombre)}
                        ${escaparHTML(user.apellido)}
                    </h3>

                    <p>
                        ${escaparHTML(user.correo)}
                    </p>
                </div>

                <span class="status-badge">
                    ${estado}
                </span>
            </div>

            <div class="user-card-body">

                ${perfil
                ? `
                            <p><strong>Edad:</strong> ${perfil.edad}</p>
                            <p><strong>Peso declarado:</strong> ${perfil.peso_declarado} kg</p>
                            <p><strong>Estatura declarada:</strong> ${perfil.estatura_declarada}</p>
                            <p><strong>Objetivo:</strong> ${escaparHTML(perfil.objetivo)}</p>
                            <p><strong>Condiciones:</strong> ${escaparHTML(perfil.condiciones_declaradas || "Ninguna declarada")}</p>
                        `
                : `
                            <p>El usuario todavía no tiene perfil físico.</p>
                        `
            }

                ${valoracion
                ? `
                            <div class="evaluation-summary">
                                <strong>Valoración del entrenador</strong>
                                <p><strong>Nivel:</strong> ${escaparHTML(valoracion.nivel)}</p>
                                <p><strong>Condición física:</strong> ${escaparHTML(valoracion.condicion_fisica || "No registrada")}</p>
                                <p><strong>Peso verificado:</strong> ${valoracion.peso_verificado} kg</p>
                                <p><strong>Estatura verificada:</strong> ${valoracion.estatura_verificada}</p>
                                <p><strong>Observaciones:</strong> ${escaparHTML(valoracion.observaciones || "Sin observaciones")}</p>
                            </div>
                        `
                : `
                            <div class="evaluation-summary">
                                <strong>Valoración pendiente</strong>
                                <p>Este usuario todavía no tiene una valoración registrada contigo.</p>
                            </div>
                        `
            }

            </div>
        `;

        lista.appendChild(elemento);
    });
}


// =========================================================
// CONTADOR USUARIOS
// =========================================================

function actualizarContadorUsuarios() {

    const totalUsers =
        document.getElementById("totalUsers");

    if (totalUsers) {
        totalUsers.textContent =
            usuariosEntrenador.length;
    }
}


// =========================================================
// CARGAR EJERCICIOS
// =========================================================

async function cargarEjercicios() {

    const input =
        document.getElementById("exerciseSelect");

    const lista =
        document.getElementById("exerciseOptions");

    if (!input || !lista) {
        return;
    }

    try {

        const respuesta =
            await fetch(`/ejercicios`);

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.detail ||
                "No se pudieron cargar los ejercicios"
            );
        }

        ejerciciosDisponibles =
            datos.ejercicios || [];

        lista.innerHTML = "";

        ejerciciosDisponibles.forEach(function (ejercicio) {

            const option =
                document.createElement("option");

            option.value = ejercicio.nombre;

            lista.appendChild(option);
        });

    } catch (error) {

        console.error(
            "Error cargando ejercicios:",
            error
        );

        ejerciciosDisponibles = [];
        lista.innerHTML = "";
    }
}


// =========================================================
// BUSCAR O CREAR EJERCICIO
// =========================================================

async function obtenerOCrearEjercicio(nombre) {

    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
        mostrarMensaje(
            "formMessage",
            "Escribe o selecciona un ejercicio.",
            "error"
        );
        return null;
    }

    // Primero buscamos si ya existe en los ejercicios cargados.
    let ejercicio = ejerciciosDisponibles.find(function (item) {
        return item.nombre.trim().toLowerCase() ===
            nombreLimpio.toLowerCase();
    });

    if (ejercicio) {
        return ejercicio;
    }

    const crear = confirm(
        `El ejercicio "${nombreLimpio}" no existe en la base de datos.\n\n¿Quieres crearlo?`
    );

    if (!crear) {
        return null;
    }

    try {

        // La categoría 1 es la categoría predeterminada para
        // ejercicios creados directamente desde este formulario.
        const parametros = new URLSearchParams({
            id_entrenador: String(usuario.id_usuario),
            nombre: nombreLimpio,
            id_categoria: "1",
            descripcion: "Ejercicio agregado desde GymFull",
            dificultad: "Media"
        });

        const respuesta = await fetch(
            `/entrenador/ejercicios?${parametros.toString()}`,
            {
                method: "POST"
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                datos.detail ||
                "No se pudo crear el ejercicio."
            );
        }

        // El backend también devuelve el id si el ejercicio ya existía.
        const nuevoEjercicio = {
            id_ejercicio: Number(datos.id_ejercicio),
            nombre: nombreLimpio,
            descripcion: "Ejercicio agregado desde GymFull",
            dificultad: "Media"
        };

        ejerciciosDisponibles.push(nuevoEjercicio);

        const lista =
            document.getElementById("exerciseOptions");

        if (lista && !Array.from(lista.options).some(function (option) {
            return option.value.trim().toLowerCase() ===
                nombreLimpio.toLowerCase();
        })) {
            const option = document.createElement("option");
            option.value = nombreLimpio;
            lista.appendChild(option);
        }

        mostrarMensaje(
            "formMessage",
            datos.existe
                ? "El ejercicio ya existía y fue seleccionado."
                : "Ejercicio creado correctamente y agregado a la lista.",
            "exito"
        );

        return nuevoEjercicio;

    } catch (error) {

        console.error("Error creando ejercicio:", error);

        mostrarMensaje(
            "formMessage",
            error.message || "No se pudo crear el ejercicio.",
            "error"
        );

        return null;
    }
}


// =========================================================
// AGREGAR EJERCICIO A LA RUTINA
// =========================================================

const addExerciseBtn =
    document.getElementById("addExerciseBtn");

if (addExerciseBtn) {

    addExerciseBtn.addEventListener(
        "click",
        async function () {

            const input =
                document.getElementById("exerciseSelect");

            const series =
                document.getElementById("exerciseSeries");

            const repeticiones =
                document.getElementById("exerciseReps");

            const peso =
                document.getElementById("exerciseWeight");

            const descanso =
                document.getElementById("exerciseRest");

            if (!input || !series || !repeticiones) {
                return;
            }

            const ejercicio =
                await obtenerOCrearEjercicio(input.value);

            if (!ejercicio) {
                return;
            }

            const idEjercicio =
                Number(ejercicio.id_ejercicio);

            const yaAgregado =
                ejerciciosSeleccionados.some(function (item) {
                    return Number(item.id_ejercicio) === idEjercicio;
                });

            if (yaAgregado) {
                mostrarMensaje(
                    "formMessage",
                    "Ese ejercicio ya está agregado a la rutina.",
                    "error"
                );
                return;
            }

            const nuevoEjercicio = {
                id_ejercicio: idEjercicio,
                nombre: ejercicio.nombre,
                series: Number(series.value),
                repeticiones: Number(repeticiones.value),
                peso: peso && peso.value
                    ? Number(peso.value)
                    : null,
                descanso: descanso && descanso.value
                    ? Number(descanso.value)
                    : null,
                orden: ejerciciosSeleccionados.length + 1
            };

            if (
                nuevoEjercicio.series <= 0 ||
                nuevoEjercicio.repeticiones <= 0
            ) {
                mostrarMensaje(
                    "formMessage",
                    "Las series y repeticiones deben ser mayores que cero.",
                    "error"
                );
                return;
            }

            ejerciciosSeleccionados.push(nuevoEjercicio);

            renderizarEjerciciosSeleccionados();

            input.value = "";
            series.value = "3";
            repeticiones.value = "10";

            if (peso) {
                peso.value = "";
            }

            if (descanso) {
                descanso.value = "";
            }

            mostrarMensaje(
                "formMessage",
                `"${ejercicio.nombre}" agregado a la rutina.`,
                "exito"
            );
        }
    );
}



// =========================================================
// MOSTRAR EJERCICIOS SELECCIONADOS
// =========================================================

function renderizarEjerciciosSeleccionados() {

    const lista =
        document.getElementById(
            "selectedExercises"
        );

    if (!lista) {
        return;
    }

    if (ejerciciosSeleccionados.length === 0) {

        lista.innerHTML = `
            <div class="empty-state">
                <p>Aún no has agregado ejercicios.</p>
            </div>
        `;

        return;
    }

    lista.innerHTML = "";

    ejerciciosSeleccionados.forEach(
        function (ejercicio, indice) {

            const fila =
                document.createElement("div");

            fila.className =
                "exercise-row";

            fila.innerHTML = `
                <div>
                    <strong>
                        ${escaparHTML(ejercicio.nombre)}
                    </strong>

                    <p>
                        ${ejercicio.series} series ·
                        ${ejercicio.repeticiones} repeticiones
                        ${ejercicio.peso !== null
                    ? ` · ${ejercicio.peso} kg`
                    : ""
                }
                        ${ejercicio.descanso !== null
                    ? ` · ${ejercicio.descanso} seg descanso`
                    : ""
                }
                    </p>
                </div>

                <button
                    type="button"
                    class="outline-btn"
                    onclick="eliminarEjercicioSeleccionado(${indice})"
                >
                    Eliminar
                </button>
            `;

            lista.appendChild(fila);
        }
    );
}


// =========================================================
// ELIMINAR EJERCICIO
// =========================================================

function eliminarEjercicioSeleccionado(indice) {

    ejerciciosSeleccionados.splice(
        indice,
        1
    );

    ejerciciosSeleccionados.forEach(
        function (ejercicio, posicion) {

            ejercicio.orden =
                posicion + 1;

        }
    );

    renderizarEjerciciosSeleccionados();
}


// =========================================================
// CREAR RUTINA
// =========================================================

const routineForm =
    document.getElementById("routineForm");

if (routineForm) {

    routineForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const nombre =
                document.getElementById(
                    "routineName"
                ).value.trim();

            const diaSemana =
                document.getElementById(
                    "routineDay"
                ).value;

            const descripcion =
                document.getElementById(
                    "routineDescription"
                ).value.trim();

            if (!nombre) {

                mostrarMensaje(
                    "formMessage",
                    "El nombre de la rutina es obligatorio.",
                    "error"
                );

                return;
            }

            if (!diaSemana) {

                mostrarMensaje(
                    "formMessage",
                    "Selecciona el día de la rutina.",
                    "error"
                );

                return;
            }

            if (ejerciciosSeleccionados.length === 0) {

                mostrarMensaje(
                    "formMessage",
                    "Agrega al menos un ejercicio.",
                    "error"
                );

                return;
            }

            const datosRutina = {

                id_entrenador:
                    usuario.id_usuario,

                nombre:
                    nombre,

                descripcion:
                    descripcion || null,

                dia_semana:
                    diaSemana,

                ejercicios:
                    ejerciciosSeleccionados.map(
                        function (ejercicio) {

                            return {

                                id_ejercicio:
                                    ejercicio.id_ejercicio,

                                series:
                                    ejercicio.series,

                                repeticiones:
                                    ejercicio.repeticiones,

                                peso:
                                    ejercicio.peso,

                                descanso:
                                    ejercicio.descanso,

                                orden:
                                    ejercicio.orden
                            };
                        }
                    )
            };

            console.log(
                "Enviando rutina:",
                datosRutina
            );

            try {

                const respuesta =
                    await fetch(
                        `/entrenador/rutinas`,
                        {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify(
                                    datosRutina
                                )
                        }
                    );

                const datos =
                    await respuesta.json();

                if (!respuesta.ok) {

                    throw new Error(
                        datos.detail ||
                        "No se pudo crear la rutina"
                    );
                }

                mostrarMensaje(
                    "formMessage",
                    "Rutina creada correctamente.",
                    "exito"
                );

                routineForm.reset();

                ejerciciosSeleccionados = [];

                renderizarEjerciciosSeleccionados();

                await cargarDatosAsignacion();

            } catch (error) {

                console.error(
                    "Error creando rutina:",
                    error
                );

                mostrarMensaje(
                    "formMessage",
                    error.message ||
                    "No se pudo crear la rutina.",
                    "error"
                );
            }
        }
    );
}


// =========================================================
// LIMPIAR RUTINA
// =========================================================

const clearRoutineBtn =
    document.getElementById(
        "clearRoutineBtn"
    );

if (clearRoutineBtn) {

    clearRoutineBtn.addEventListener(
        "click",
        function () {

            if (routineForm) {
                routineForm.reset();
            }

            ejerciciosSeleccionados = [];

            renderizarEjerciciosSeleccionados();

            mostrarMensaje(
                "formMessage",
                "",
                ""
            );
        }
    );
}


// =========================================================
// CARGAR MIS RUTINAS
// =========================================================

async function cargarRutinas() {

    const lista =
        document.getElementById(
            "routinesList"
        );

    const homeLista =
        document.getElementById(
            "homeRoutines"
        );

    if (!usuario) {
        return;
    }

    try {

        const respuesta =
            await fetch(
                `/entrenador/rutinas/${usuario.id_usuario}`
            );

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudieron consultar las rutinas"
            );
        }

        misRutinas =
            datos.rutinas || [];

        const totalRoutines =
            document.getElementById(
                "totalRoutines"
            );

        if (totalRoutines) {

            totalRoutines.textContent =
                misRutinas.length;
        }

        renderizarRutinas(
            lista,
            misRutinas
        );

        renderizarRutinas(
            homeLista,
            misRutinas.slice(0, 4)
        );

    } catch (error) {

        console.error(
            "Error cargando rutinas:",
            error
        );

        if (lista) {

            lista.innerHTML =
                "<p>No se pudieron cargar las rutinas.</p>";
        }

    }
}


// =========================================================
// MOSTRAR RUTINAS
// =========================================================

function renderizarRutinas(
    contenedor,
    rutinas
) {

    if (!contenedor) {
        return;
    }

    if (!rutinas || rutinas.length === 0) {

        contenedor.innerHTML = `
            <div class="empty-state">
                <h3>No tienes rutinas creadas</h3>
                <p>Crea tu primera rutina desde la sección "Crear rutina".</p>
            </div>
        `;

        return;
    }

    contenedor.innerHTML = "";

    rutinas.forEach(function (rutina) {

        const tarjeta =
            document.createElement("div");

        tarjeta.className =
            "routine-card";

        const ejercicios =
            rutina.ejercicios || [];

        let ejerciciosHTML = "";

        if (ejercicios.length > 0) {

            ejerciciosHTML = `
                <div class="routine-exercises">
                    ${ejercicios.map(
                function (ejercicio) {

                    return `
                                <div class="routine-exercise">
                                    <strong>
                                        ${escaparHTML(ejercicio.nombre)}
                                    </strong>

                                    <span>
                                        ${ejercicio.series} x
                                        ${ejercicio.repeticiones}
                                        ${ejercicio.peso !== null &&
                            ejercicio.peso !== undefined
                            ? ` · ${ejercicio.peso} kg`
                            : ""
                        }
                                        ${ejercicio.descanso !== null &&
                            ejercicio.descanso !== undefined
                            ? ` · ${ejercicio.descanso} seg`
                            : ""
                        }
                                    </span>
                                </div>
                            `;
                }
            ).join("")}
                </div>
            `;

        } else {

            ejerciciosHTML = `
                <p>No hay ejercicios registrados.</p>
            `;
        }

        tarjeta.innerHTML = `
            <div class="routine-icon">⚡</div>

            <div class="routine-content">

                <h3>
                    ${escaparHTML(rutina.nombre)}
                </h3>

                <p>
                    ${escaparHTML(
            rutina.descripcion ||
            "Sin descripción"
        )}
                </p>

                <span class="routine-level">
                    ${escaparHTML(
            rutina.dia_semana ||
            "Sin día"
        )}
                </span>

                ${ejerciciosHTML}

            </div>
        `;

        contenedor.appendChild(tarjeta);
    });
}


// =========================================================
// CARGAR DATOS PARA ASIGNAR
// =========================================================

async function cargarDatosAsignacion() {

    await Promise.all([
        cargarUsuarios(),
        cargarRutinas()
    ]);

    llenarSelectUsuarios();
    llenarSelectRutinas();

    await cargarAsignaciones();
}

// =========================================================
// SELECT DE USUARIOS
// =========================================================

function llenarSelectUsuarios() {

    const select =
        document.getElementById(
            "assignUser"
        );

    if (!select) {
        return;
    }

    select.innerHTML =
        '<option value="">Selecciona un usuario</option>';

    usuariosEntrenador.forEach(function (user) {

        const option =
            document.createElement("option");

        option.value =
            user.id_usuario;

        option.textContent =
            `${user.nombre} ${user.apellido}`;

        select.appendChild(option);
    });
}


// =========================================================
// SELECT DE RUTINAS
// =========================================================

function llenarSelectRutinas() {

    const select =
        document.getElementById(
            "assignRoutine"
        );

    if (!select) {
        return;
    }

    select.innerHTML =
        '<option value="">Selecciona una rutina</option>';

    misRutinas.forEach(function (rutina) {

        const option =
            document.createElement("option");

        option.value =
            rutina.id_rutina;

        option.textContent =
            `${rutina.nombre} - ${rutina.dia_semana || "Sin día"}`;

        select.appendChild(option);
    });
}


// =========================================================
// ASIGNAR RUTINA
// =========================================================

const assignRoutineBtn =
    document.getElementById(
        "assignRoutineBtn"
    );

if (assignRoutineBtn) {

    assignRoutineBtn.addEventListener(
        "click",
        async function () {

            const usuarioSelect =
                document.getElementById(
                    "assignUser"
                );

            const rutinaSelect =
                document.getElementById(
                    "assignRoutine"
                );

            if (!usuarioSelect || !rutinaSelect) {
                return;
            }

            const idUsuario =
                Number(usuarioSelect.value);

            const idRutina =
                Number(rutinaSelect.value);

            if (!idUsuario || !idRutina) {

                mostrarMensaje(
                    "assignmentMessage",
                    "Selecciona un usuario y una rutina.",
                    "error"
                );

                return;
            }

            try {

                const respuesta =
                    await fetch(
                        `/entrenador/rutinas/asignar`,
                        {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify({

                                    id_entrenador:
                                        usuario.id_usuario,

                                    id_usuario:
                                        idUsuario,

                                    id_rutina:
                                        idRutina
                                })
                        }
                    );

                const datos =
                    await respuesta.json();

                if (!respuesta.ok) {

                    throw new Error(
                        datos.detail ||
                        "No se pudo asignar la rutina"
                    );
                }

                mostrarMensaje(
                    "assignmentMessage",
                    "Rutina asignada correctamente.",
                    "exito"
                );

                usuarioSelect.value = "";
                rutinaSelect.value = "";

                await cargarAsignaciones();

            } catch (error) {

                console.error(
                    "Error asignando rutina:",
                    error
                );

                mostrarMensaje(
                    "assignmentMessage",
                    error.message ||
                    "No se pudo asignar la rutina.",
                    "error"
                );
            }
        }
    );
}


// =========================================================
// CARGAR ASIGNACIONES
// =========================================================

async function cargarAsignaciones() {

    const lista =
        document.getElementById(
            "assignmentsList"
        );

    if (!lista || !usuario) {
        return;
    }

    try {

        const respuesta =
            await fetch(
                `/entrenador/rutinas/asignadas/${usuario.id_usuario}`
            );

        const datos =
            await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudieron consultar las asignaciones"
            );
        }

        const asignaciones =
            datos.asignaciones || [];

        if (asignaciones.length === 0) {

            lista.innerHTML = `
                <div class="empty-state">
                    <p>Aún no has asignado rutinas.</p>
                </div>
            `;

            return;
        }

        lista.innerHTML = "";

        asignaciones.forEach(function (asignacion) {

            const elemento =
                document.createElement("div");

            elemento.className =
                "assignment-row";

            elemento.innerHTML = `
                <div>
                    <strong>
                        ${escaparHTML(asignacion.rutina)}
                    </strong>

                    <p>
                        Usuario:
                        ${escaparHTML(asignacion.usuario_nombre)}
                        ${escaparHTML(asignacion.usuario_apellido)}
                    </p>
                </div>

                <span>
                    ${asignacion.estado ? "Activa" : "Inactiva"}
                </span>
            `;

            lista.appendChild(elemento);
        });

    } catch (error) {

        console.error(
            "Error cargando asignaciones:",
            error
        );

        lista.innerHTML =
            "<p>No se pudieron cargar las asignaciones.</p>";
    }
}


// =========================================================
// CARGAR USUARIOS PARA VALORACIÓN
// =========================================================

async function cargarUsuariosValoracion() {

    await cargarUsuarios();

    const select =
        document.getElementById(
            "evaluationUser"
        );

    if (!select) {
        return;
    }

    select.innerHTML =
        '<option value="">Selecciona un usuario</option>';

    usuariosEntrenador.forEach(function (user) {

        const option =
            document.createElement("option");

        option.value =
            user.id_usuario;

        option.textContent =
            `${user.nombre} ${user.apellido}`;

        select.appendChild(option);
    });

    renderizarValoraciones();
}


// =========================================================
// MOSTRAR VALORACIONES
// =========================================================

function renderizarValoraciones() {

    const lista =
        document.getElementById(
            "evaluationsList"
        );

    if (!lista) {
        return;
    }

    const usuariosConValoracion =
        usuariosEntrenador.filter(
            function (user) {
                return user.valoracion;
            }
        );

    const totalEvaluations =
        document.getElementById(
            "totalEvaluations"
        );

    if (totalEvaluations) {

        totalEvaluations.textContent =
            usuariosConValoracion.length;
    }

    if (usuariosConValoracion.length === 0) {

        lista.innerHTML = `
            <div class="empty-state">
                <p>Aún no tienes valoraciones registradas.</p>
            </div>
        `;

        return;
    }

    lista.innerHTML = "";

    usuariosConValoracion.forEach(
        function (user) {

            const valoracion =
                user.valoracion;

            const elemento =
                document.createElement("div");

            elemento.className =
                "evaluation-row";

            elemento.innerHTML = `
                <div>
                    <strong>
                        ${escaparHTML(user.nombre)}
                        ${escaparHTML(user.apellido)}
                    </strong>

                    <p>
                        Nivel:
                        ${escaparHTML(valoracion.nivel)}
                    </p>

                    <p>
                        Condición:
                        ${escaparHTML(
                valoracion.condicion_fisica ||
                "No registrada"
            )}
                    </p>
                </div>

                <div>
                    <strong>
                        ${valoracion.peso_verificado} kg
                    </strong>

                    <p>
                        ${valoracion.estatura_verificada}
                    </p>
                </div>
            `;

            lista.appendChild(elemento);
        }
    );
}


// =========================================================
// GUARDAR VALORACIÓN
// =========================================================

const evaluationForm =
    document.getElementById(
        "evaluationForm"
    );

if (evaluationForm) {

    evaluationForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();

            const idUsuario =
                Number(
                    document.getElementById(
                        "evaluationUser"
                    ).value
                );

            const peso =
                Number(
                    document.getElementById(
                        "verifiedWeight"
                    ).value
                );

            const estatura =
                Number(
                    document.getElementById(
                        "verifiedHeight"
                    ).value
                );

            const nivel =
                document.getElementById(
                    "evaluationLevel"
                ).value.trim();

            const condicion =
                document.getElementById(
                    "physicalCondition"
                ).value.trim();

            const observaciones =
                document.getElementById(
                    "evaluationObservations"
                ).value.trim();

            if (!idUsuario) {

                mostrarMensaje(
                    "evaluationMessage",
                    "Selecciona un usuario.",
                    "error"
                );

                return;
            }

            if (!peso || !estatura || !nivel) {

                mostrarMensaje(
                    "evaluationMessage",
                    "Completa peso, estatura y nivel profesional.",
                    "error"
                );

                return;
            }

            const datos = {

                id_usuario:
                    idUsuario,

                id_entrenador:
                    usuario.id_usuario,

                peso_verificado:
                    peso,

                estatura_verificada:
                    estatura,

                nivel:
                    nivel,

                condicion_fisica:
                    condicion || null,

                observaciones:
                    observaciones || null
            };

            try {

                const respuesta =
                    await fetch(
                        `${API_URL}/valoraciones-fisicas`,
                        {

                            method: "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            body:
                                JSON.stringify(datos)
                        }
                    );

                const datosRespuesta =
                    await respuesta.json();

                if (!respuesta.ok) {

                    throw new Error(
                        datosRespuesta.detail ||
                        "No se pudo registrar la valoración"
                    );
                }

                mostrarMensaje(
                    "evaluationMessage",
                    "Valoración registrada correctamente.",
                    "exito"
                );

                evaluationForm.reset();

                await cargarUsuarios();

                renderizarValoraciones();

            } catch (error) {

                console.error(
                    "Error guardando valoración:",
                    error
                );

                mostrarMensaje(
                    "evaluationMessage",
                    error.message ||
                    "No se pudo registrar la valoración.",
                    "error"
                );
            }
        }
    );
}


// =========================================================
// CERRAR SESIÓN
// =========================================================

const logoutBtn =
    document.getElementById(
        "logoutBtn"
    );

if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "usuario"
            );

            localStorage.removeItem(
                "gymfullProfile"
            );

            window.location.href =
                "/login.html";
        }
    );
}


// =========================================================
// MENSAJES
// =========================================================

function mostrarMensaje(
    id,
    texto,
    tipo
) {

    const elemento =
        document.getElementById(id);

    if (!elemento) {
        return;
    }

    elemento.textContent =
        texto;

    elemento.className =
        tipo
            ? `message ${tipo}`
            : "message";

    elemento.style.display =
        texto
            ? "block"
            : "none";
}


// =========================================================
// SEGURIDAD HTML
// =========================================================

function escaparHTML(valor) {

    if (valor === null || valor === undefined) {
        return "";
    }

    return String(valor)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}


// =========================================================
// INICIO
// =========================================================

async function iniciarPanel() {

    if (!usuario) {
        return;
    }

    await cargarEjercicios();

    renderizarEjerciciosSeleccionados();

    await cargarUsuarios();

    await cargarRutinas();

    await cargarAsignaciones();

    renderizarValoraciones();
}

iniciarPanel();