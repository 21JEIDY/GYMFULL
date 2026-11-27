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
console.log("🔥 RUTINAS.JS CARGADO");

let usuario = null;

let ejerciciosDisponibles = [];
let ejerciciosSeleccionados = [];

let rutinaPersonalEditandoId = null;


document.addEventListener("DOMContentLoaded", iniciarRutinas);

async function iniciarRutinas() {

    usuario = JSON.parse(localStorage.getItem("usuario"));

    if (!usuario) {
        window.location.href = "/login.html";
        return;
    }

    // =========================================================
    // MOSTRAR NOMBRE DEL USUARIO
    // =========================================================



    const nombreGrande = document.getElementById("nombreGrande");

    console.log("🟢 ELEMENTO nombreGrande:", nombreGrande);
    console.log("🟢 USUARIO:", usuario);
    console.log("🟢 NOMBRE:", usuario.nombre);

    if (nombreGrande) {
        nombreGrande.textContent = usuario.nombre || "Usuario";
    }





    // =========================================================
    // REDIRECCIONES SEGÚN ROL
    // =========================================================

    // El entrenador no debe entrar a la página de usuario
    if (Number(usuario.id_rol) === 2) {
        window.location.href = "/entrenador.html";
        return;
    }

    // El administrador tiene su propia página
    if (Number(usuario.id_rol) === 3) {
        window.location.href = "/admin.html";
        return;
    }

    // =========================================================
    // CARGAR INFORMACIÓN DE RUTINAS
    // =========================================================

    await Promise.all([
        cargarRutinasOficiales(),
        cargarRutinasAsignadas(),
        cargarEjerciciosDisponibles(),
        cargarPermisoRutinaPersonal(),
        cargarRutinasPersonales()
    ]);
}


// =========================================================
// RUTINAS OFICIALES
// =========================================================

async function cargarRutinasOficiales() {

    const contenedor = document.getElementById("officialRoutines");

    if (!contenedor) return;

    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/rutinas/oficiales`
        );

        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar las rutinas oficiales");
        }

        const datos = await respuesta.json();

        const rutinas = datos.rutinas || [];

        if (rutinas.length === 0) {

            contenedor.innerHTML = `
                <div class="empty-state">
                    No hay rutinas oficiales disponibles.
                </div>
            `;

            return;
        }

        contenedor.innerHTML = rutinas
            .map(crearTarjetaRutina)
            .join("");

    } catch (error) {

        console.error("Error cargando rutinas oficiales:", error);

        contenedor.innerHTML = `
            <div class="empty-state">
                No se pudieron cargar las rutinas oficiales.
            </div>
        `;
    }
}


// =========================================================
// RUTINAS ASIGNADAS POR ENTRENADOR
// =========================================================

async function cargarRutinasAsignadas() {

    const contenedor = document.getElementById("assignedRoutines");

    if (!contenedor) return;

    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/rutinas/asignadas/${usuario.id_usuario}`
        );

        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar las rutinas asignadas");
        }

        const datos = await respuesta.json();

        const rutinas = datos.rutinas || [];

        if (rutinas.length === 0) {

            contenedor.innerHTML = `
                <div class="empty-state">
                    No tienes rutinas asignadas por un entrenador.
                </div>
            `;

            return;
        }

        contenedor.innerHTML = rutinas
            .map(crearTarjetaRutina)
            .join("");

    } catch (error) {

        console.error("Error cargando rutinas asignadas:", error);

        contenedor.innerHTML = `
            <div class="empty-state">
                No se pudieron cargar las rutinas asignadas.
            </div>
        `;
    }
}


// =========================================================
// EJERCICIOS DISPONIBLES
// =========================================================

async function cargarEjerciciosDisponibles() {

    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/ejercicios`
        );

        if (!respuesta.ok) {
            throw new Error("No se pudieron cargar los ejercicios");
        }

        const datos = await respuesta.json();

        ejerciciosDisponibles = datos.ejercicios || [];

        console.log(
            "Ejercicios disponibles:",
            ejerciciosDisponibles
        );

    } catch (error) {

        console.error(
            "Error cargando ejercicios disponibles:",
            error
        );

        ejerciciosDisponibles = [];
    }
}


// =========================================================
// PERMISO PARA CREAR RUTINA PERSONAL
// =========================================================

async function cargarPermisoRutinaPersonal() {

    const tarjeta = document.querySelector(
        ".personal-routine-card"
    );

    if (!tarjeta) return;

    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/permisos/${usuario.id_usuario}`
        );

        if (!respuesta.ok) {
            throw new Error("No se pudo verificar el permiso");
        }

        const datos = await respuesta.json();

        if (datos.puede_crear_rutinas === true) {

            tarjeta.innerHTML = `
                <div class="permission-content">

                    <div>
                        <span class="permission-badge">
                            ✓ AVANZADO
                        </span>

                        <h3>
                            Crear rutina personal
                        </h3>

                        <p>
                            Puedes crear tus propias rutinas
                            seleccionando ejercicios de GymFull.
                        </p>
                    </div>

                    <button
                        type="button"
                        class="btn-principal"
                        id="btnAbrirConstructorPersonal"
                    >
                        + Crear rutina
                    </button>

                </div>
            `;

            const boton = document.getElementById(
                "btnAbrirConstructorPersonal"
            );

            if (boton) {

                boton.addEventListener(
                    "click",
                    () => abrirConstructorRutinaPersonal()
                );
            }

        } else {

            tarjeta.innerHTML = `
                <div class="permission-content">

                    <div>
                        <span class="permission-badge">
                            🔒 BLOQUEADO
                        </span>

                        <h3>
                            Rutinas personales
                        </h3>

                        <p>
                            Las rutinas personales estarán
                            disponibles cuando un entrenador
                            determine que tu nivel es Avanzado.
                        </p>
                    </div>

                </div>
            `;
        }

    } catch (error) {

        console.error(
            "Error verificando permiso:",
            error
        );

        tarjeta.innerHTML = `
            <div class="permission-content">

                <span class="permission-badge">
                    ⚠ ERROR
                </span>

                <h3>
                    No se pudo verificar el permiso
                </h3>

                <p>
                    Intenta nuevamente.
                </p>

            </div>
        `;
    }
}


// =========================================================
// ABRIR CONSTRUCTOR
// =========================================================

function abrirConstructorRutinaPersonal(rutina = null) {

    const tarjeta = document.querySelector(
        ".personal-routine-card"
    );

    if (!tarjeta) return;

    rutinaPersonalEditandoId = rutina
        ? Number(rutina.id_rutina)
        : null;

    ejerciciosSeleccionados = [];

    if (rutina && Array.isArray(rutina.ejercicios)) {

        ejerciciosSeleccionados = rutina.ejercicios.map(
            (ejercicio, indice) => {

                return {
                    id_ejercicio: Number(
                        ejercicio.id_ejercicio
                    ),

                    nombre: ejercicio.nombre || obtenerNombreEjercicio(
                        ejercicio.id_ejercicio
                    ),

                    series: Number(ejercicio.series) || 1,

                    repeticiones:
                        Number(ejercicio.repeticiones) || 1,

                    peso:
                        ejercicio.peso !== null &&
                            ejercicio.peso !== undefined
                            ? Number(ejercicio.peso)
                            : null,

                    descanso:
                        ejercicio.descanso !== null &&
                            ejercicio.descanso !== undefined
                            ? Number(ejercicio.descanso)
                            : null,

                    orden:
                        Number(ejercicio.orden) ||
                        indice + 1
                };
            }
        );
    }

    const titulo = rutina
        ? "Editar rutina personal"
        : "Crear nueva rutina personal";

    tarjeta.innerHTML = `

        <div class="personal-builder">

            <div class="builder-header">

                <div>
                    <span class="permission-badge">
                        ${rutina ? "EDITANDO" : "NUEVA RUTINA"}
                    </span>

                    <h3>${titulo}</h3>

                    <p>
                        Selecciona los ejercicios y configura
                        series, repeticiones, peso y descanso.
                    </p>
                </div>

            </div>


            <div class="formulario">

                <div class="fila">

                    <label>
                        Nombre de la rutina
                    </label>

                    <input
                        type="text"
                        id="personalNombreInput"
                        placeholder="Ej: Rutina de pecho"
                        value="${rutina
            ? escaparHTML(rutina.nombre || "")
            : ""}"
                    >

                </div>


                <div class="fila">

                    <label>
                        Descripción
                    </label>

                    <textarea
                        id="personalDescripcionInput"
                        placeholder="Describe tu rutina"
                    >${rutina
            ? escaparHTML(rutina.descripcion || "")
            : ""}</textarea>

                </div>


                <div
                    class="personal-exercise-builder"
                    style="
                        margin-top:20px;
                        padding:18px;
                        border:1px solid rgba(130,90,255,.35);
                        border-radius:12px;
                    "
                >

                    <h4 style="margin-top:0;">
                        Agregar ejercicio
                    </h4>


                    <div
                        style="
                            display:grid;
                            grid-template-columns:
                                minmax(220px, 2fr)
                                repeat(4, minmax(90px, 1fr))
                                auto;
                            gap:10px;
                            align-items:end;
                        "
                    >

                        <div>
                            <label>
                                Ejercicio
                            </label>

                            <select id="personalEjercicioSelect">
                                <option value="">
                                    Selecciona un ejercicio
                                </option>

                                ${crearOpcionesEjercicios()}
                            </select>
                        </div>


                        <div>
                            <label>
                                Series
                            </label>

                            <input
                                type="number"
                                id="personalSeriesInput"
                                min="1"
                                value="3"
                            >
                        </div>


                        <div>
                            <label>
                                Repeticiones
                            </label>

                            <input
                                type="number"
                                id="personalRepeticionesInput"
                                min="1"
                                value="10"
                            >
                        </div>


                        <div>
                            <label>
                                Peso
                            </label>

                            <input
                                type="number"
                                id="personalPesoInput"
                                min="0"
                                step="0.01"
                                placeholder="0"
                            >
                        </div>


                        <div>
                            <label>
                                Descanso (seg)
                            </label>

                            <input
                                type="number"
                                id="personalDescansoInput"
                                min="0"
                                value="60"
                            >
                        </div>


                        <button
                            type="button"
                            class="btn-principal"
                            id="btnAgregarEjercicioPersonal"
                        >
                            + Agregar
                        </button>

                    </div>

                </div>


                <div style="margin-top:20px;">

                    <h4>
                        Ejercicios de la rutina
                    </h4>

                    <div id="personalSelectedExercises">
                    </div>

                </div>


                <div
                    class="acciones"
                    style="margin-top:20px;"
                >

                    <button
                        type="button"
                        class="btn-cancelar"
                        id="btnCancelarConstructorPersonal"
                    >
                        Cancelar
                    </button>

                    <button
                        type="button"
                        class="btn-principal"
                        id="btnGuardarConstructorPersonal"
                    >
                        ${rutina
            ? "Guardar cambios"
            : "Guardar rutina"}
                    </button>

                </div>

            </div>

        </div>
    `;


    document
        .getElementById("btnAgregarEjercicioPersonal")
        ?.addEventListener(
            "click",
            agregarEjercicioPersonal
        );


    document
        .getElementById("btnCancelarConstructorPersonal")
        ?.addEventListener(
            "click",
            cancelarConstructorPersonal
        );


    document
        .getElementById("btnGuardarConstructorPersonal")
        ?.addEventListener(
            "click",
            guardarRutinaPersonal
        );


    renderizarEjerciciosSeleccionados();
}


// =========================================================
// OPCIONES DEL SELECT
// =========================================================

function crearOpcionesEjercicios() {

    if (ejerciciosDisponibles.length === 0) {

        return `
            <option value="">
                No hay ejercicios disponibles
            </option>
        `;
    }

    return ejerciciosDisponibles
        .map(ejercicio => {

            return `
                <option value="${Number(
                ejercicio.id_ejercicio
            )}">
                    ${escaparHTML(ejercicio.nombre)}
                </option>
            `;
        })
        .join("");
}


// =========================================================
// AGREGAR EJERCICIO
// =========================================================

function agregarEjercicioPersonal() {

    const select = document.getElementById(
        "personalEjercicioSelect"
    );

    const seriesInput = document.getElementById(
        "personalSeriesInput"
    );

    const repeticionesInput = document.getElementById(
        "personalRepeticionesInput"
    );

    const pesoInput = document.getElementById(
        "personalPesoInput"
    );

    const descansoInput = document.getElementById(
        "personalDescansoInput"
    );


    if (!select || !select.value) {

        alert("Selecciona un ejercicio.");

        return;
    }


    const idEjercicio = Number(select.value);


    const yaExiste = ejerciciosSeleccionados.some(
        ejercicio =>
            Number(ejercicio.id_ejercicio) === idEjercicio
    );


    if (yaExiste) {

        alert(
            "Ese ejercicio ya está agregado a la rutina."
        );

        return;
    }


    const ejercicioBD =
        ejerciciosDisponibles.find(
            ejercicio =>
                Number(ejercicio.id_ejercicio) ===
                idEjercicio
        );


    if (!ejercicioBD) {

        alert("No se encontró el ejercicio.");

        return;
    }


    const series = Number(seriesInput.value);

    const repeticiones =
        Number(repeticionesInput.value);

    const peso =
        pesoInput.value === ""
            ? null
            : Number(pesoInput.value);

    const descanso =
        descansoInput.value === ""
            ? null
            : Number(descansoInput.value);


    if (!Number.isInteger(series) || series < 1) {

        alert("Las series deben ser mayores a 0.");

        return;
    }


    if (
        !Number.isInteger(repeticiones) ||
        repeticiones < 1
    ) {

        alert(
            "Las repeticiones deben ser mayores a 0."
        );

        return;
    }


    if (
        peso !== null &&
        (Number.isNaN(peso) || peso < 0)
    ) {

        alert("El peso no puede ser negativo.");

        return;
    }


    if (
        descanso !== null &&
        (Number.isNaN(descanso) || descanso < 0)
    ) {

        alert(
            "El descanso no puede ser negativo."
        );

        return;
    }


    ejerciciosSeleccionados.push({

        id_ejercicio: idEjercicio,

        nombre: ejercicioBD.nombre,

        series: series,

        repeticiones: repeticiones,

        peso: peso,

        descanso: descanso,

        orden: ejerciciosSeleccionados.length + 1

    });


    renderizarEjerciciosSeleccionados();


    // Limpiar selección
    select.value = "";

    seriesInput.value = 3;

    repeticionesInput.value = 10;

    pesoInput.value = "";

    descansoInput.value = 60;
}


// =========================================================
// MOSTRAR EJERCICIOS SELECCIONADOS
// =========================================================

function renderizarEjerciciosSeleccionados() {

    const contenedor = document.getElementById(
        "personalSelectedExercises"
    );

    if (!contenedor) return;


    if (ejerciciosSeleccionados.length === 0) {

        contenedor.innerHTML = `
            <div
                style="
                    padding:18px;
                    border:1px dashed rgba(150,120,255,.4);
                    border-radius:10px;
                    text-align:center;
                "
            >
                Todavía no has agregado ejercicios.
            </div>
        `;

        return;
    }


    contenedor.innerHTML =
        ejerciciosSeleccionados
            .map((ejercicio, indice) => {

                return `
                    <div
                        style="
                            display:grid;
                            grid-template-columns:
                                1.8fr
                                repeat(4, minmax(80px, 1fr))
                                auto;
                            gap:10px;
                            align-items:end;
                            padding:14px;
                            margin-bottom:10px;
                            border:1px solid rgba(130,90,255,.25);
                            border-radius:10px;
                        "
                    >

                        <div>

                            <strong>
                                ${indice + 1}.
                                ${escaparHTML(
                    ejercicio.nombre
                )}
                            </strong>

                        </div>


                        <div>

                            <label>
                                Series
                            </label>

                            <input
                                type="number"
                                min="1"
                                value="${ejercicio.series}"
                                data-campo="series"
                                data-indice="${indice}"
                            >

                        </div>


                        <div>

                            <label>
                                Repeticiones
                            </label>

                            <input
                                type="number"
                                min="1"
                                value="${ejercicio.repeticiones}"
                                data-campo="repeticiones"
                                data-indice="${indice}"
                            >

                        </div>


                        <div>

                            <label>
                                Peso
                            </label>

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value="${ejercicio.peso ?? ""}"
                                data-campo="peso"
                                data-indice="${indice}"
                            >

                        </div>


                        <div>

                            <label>
                                Descanso
                            </label>

                            <input
                                type="number"
                                min="0"
                                value="${ejercicio.descanso ?? ""}"
                                data-campo="descanso"
                                data-indice="${indice}"
                            >

                        </div>


                        <button
                            type="button"
                            class="btn-cancelar"
                            data-eliminar-ejercicio="${indice}"
                        >
                            Quitar
                        </button>

                    </div>
                `;
            })
            .join("");


    // Cambios en series, repeticiones, peso y descanso
    contenedor
        .querySelectorAll("[data-campo]")
        .forEach(input => {

            input.addEventListener(
                "input",
                function () {

                    const indice =
                        Number(this.dataset.indice);

                    const campo =
                        this.dataset.campo;

                    let valor = this.value;

                    if (
                        campo === "series" ||
                        campo === "repeticiones" ||
                        campo === "descanso"
                    ) {

                        valor =
                            valor === ""
                                ? null
                                : Number(valor);
                    }

                    if (campo === "peso") {

                        valor =
                            valor === ""
                                ? null
                                : Number(valor);
                    }

                    ejerciciosSeleccionados[
                        indice
                    ][campo] = valor;
                }
            );
        });


    // Quitar ejercicio
    contenedor
        .querySelectorAll(
            "[data-eliminar-ejercicio]"
        )
        .forEach(boton => {

            boton.addEventListener(
                "click",
                function () {

                    const indice =
                        Number(
                            this.dataset
                                .eliminarEjercicio
                        );

                    ejerciciosSeleccionados
                        .splice(indice, 1);

                    ejerciciosSeleccionados
                        .forEach(
                            (ejercicio, index) => {
                                ejercicio.orden =
                                    index + 1;
                            }
                        );

                    renderizarEjerciciosSeleccionados();
                }
            );
        });
}


// =========================================================
// GUARDAR / EDITAR RUTINA
// =========================================================

async function guardarRutinaPersonal() {

    const nombreInput = document.getElementById(
        "personalNombreInput"
    );

    const descripcionInput =
        document.getElementById(
            "personalDescripcionInput"
        );


    const nombre =
        nombreInput?.value.trim() || "";

    const descripcion =
        descripcionInput?.value.trim() || "";


    if (!nombre) {

        alert(
            "Escribe el nombre de la rutina."
        );

        return;
    }


    if (ejerciciosSeleccionados.length === 0) {

        alert(
            "Debes agregar al menos un ejercicio."
        );

        return;
    }


    const ejercicios = ejerciciosSeleccionados.map(
        (ejercicio, indice) => {

            return {

                id_ejercicio:
                    Number(
                        ejercicio.id_ejercicio
                    ),

                series:
                    Number(ejercicio.series),

                repeticiones:
                    Number(ejercicio.repeticiones),

                peso:
                    ejercicio.peso === "" ||
                        ejercicio.peso === null ||
                        ejercicio.peso === undefined
                        ? null
                        : Number(ejercicio.peso),

                descanso:
                    ejercicio.descanso === "" ||
                        ejercicio.descanso === null ||
                        ejercicio.descanso === undefined
                        ? null
                        : Number(ejercicio.descanso),

                orden:
                    indice + 1
            };
        }
    );


    // Validar datos
    for (const ejercicio of ejercicios) {

        if (
            !Number.isInteger(ejercicio.series) ||
            ejercicio.series < 1
        ) {

            alert(
                "Todas las series deben ser mayores a 0."
            );

            return;
        }


        if (
            !Number.isInteger(
                ejercicio.repeticiones
            ) ||
            ejercicio.repeticiones < 1
        ) {

            alert(
                "Todas las repeticiones deben ser mayores a 0."
            );

            return;
        }
    }


    const datos = {

        id_usuario:
            Number(usuario.id_usuario),

        nombre: nombre,

        descripcion: descripcion,

        ejercicios: ejercicios
    };


    const editando =
        rutinaPersonalEditandoId !== null;


    const url = editando

        ? `${API_URL}/usuario/rutinas/personales/${rutinaPersonalEditandoId}`

        : `${API_URL}/usuario/rutinas/personales`;


    try {

        const respuesta = await fetch(
            url,
            {
                method: editando
                    ? "PUT"
                    : "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body:
                    JSON.stringify(datos)
            }
        );


        const resultado =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                resultado.detail ||
                "No se pudo guardar la rutina."
            );
        }


        alert(
            editando
                ? "Rutina actualizada correctamente."
                : "Rutina creada correctamente."
        );


        rutinaPersonalEditandoId = null;

        ejerciciosSeleccionados = [];


        await cargarRutinasPersonales();

        await cargarPermisoRutinaPersonal();


    } catch (error) {

        console.error(
            "Error guardando rutina:",
            error
        );

        alert(error.message);
    }
}


// =========================================================
// CANCELAR CONSTRUCTOR
// =========================================================

async function cancelarConstructorPersonal() {

    rutinaPersonalEditandoId = null;

    ejerciciosSeleccionados = [];

    await cargarPermisoRutinaPersonal();
}


// =========================================================
// CARGAR RUTINAS PERSONALES
// =========================================================

async function cargarRutinasPersonales() {

    const contenedor = document.getElementById(
        "personalRoutines"
    );

    if (!contenedor) return;


    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/rutinas/personales/${usuario.id_usuario}`
        );


        if (!respuesta.ok) {

            throw new Error(
                "No se pudieron cargar las rutinas personales"
            );
        }


        const datos =
            await respuesta.json();


        const rutinas =
            datos.rutinas || [];


        if (rutinas.length === 0) {

            contenedor.innerHTML = `
                <div class="empty-state">
                    Todavía no tienes rutinas personales.
                </div>
            `;

            return;
        }


        contenedor.innerHTML =
            rutinas
                .map(
                    crearTarjetaRutinaPersonal
                )
                .join("");


        // Botones editar
        contenedor
            .querySelectorAll(
                "[data-editar-rutina]"
            )
            .forEach(boton => {

                boton.addEventListener(
                    "click",
                    () => {

                        editarRutinaPersonal(
                            Number(
                                boton.dataset
                                    .editarRutina
                            )
                        );
                    }
                );
            });


        // Botones eliminar
        contenedor
            .querySelectorAll(
                "[data-eliminar-rutina]"
            )
            .forEach(boton => {

                boton.addEventListener(
                    "click",
                    () => {

                        eliminarRutinaPersonal(
                            Number(
                                boton.dataset
                                    .eliminarRutina
                            )
                        );
                    }
                );
            });


    } catch (error) {

        console.error(
            "Error cargando rutinas personales:",
            error
        );

        contenedor.innerHTML = `
            <div class="empty-state">
                No se pudieron cargar las rutinas personales.
            </div>
        `;
    }
}


// =========================================================
// TARJETA RUTINA PERSONAL
// =========================================================

function crearTarjetaRutinaPersonal(rutina) {

    const ejercicios =
        Array.isArray(rutina.ejercicios)
            ? rutina.ejercicios
            : [];


    let ejerciciosHTML = "";


    if (ejercicios.length > 0) {

        ejerciciosHTML = `
            <div
                style="
                    margin-top:15px;
                    display:flex;
                    flex-direction:column;
                    gap:8px;
                "
            >

                ${ejercicios
                .map(
                    (ejercicio, indice) => {

                        return `
                                <div
                                    style="
                                        padding:10px;
                                        border:1px solid rgba(130,90,255,.2);
                                        border-radius:8px;
                                    "
                                >

                                    <strong>
                                        ${indice + 1}.
                                        ${escaparHTML(
                            ejercicio.nombre ||
                            obtenerNombreEjercicio(
                                ejercicio.id_ejercicio
                            )
                        )}
                                    </strong>

                                    <div
                                        style="
                                            margin-top:5px;
                                            font-size:.85rem;
                                        "
                                    >
                                        ${ejercicio.series}
                                        series ×
                                        ${ejercicio.repeticiones}
                                        rep

                                        ${ejercicio.peso !==
                                null &&
                                ejercicio.peso !==
                                undefined
                                ? ` · ${ejercicio.peso} kg`
                                : ""
                            }

                                        ${ejercicio.descanso !==
                                null &&
                                ejercicio.descanso !==
                                undefined
                                ? ` · ${ejercicio.descanso} seg descanso`
                                : ""
                            }
                                    </div>

                                </div>
                            `;
                    }
                )
                .join("")}

            </div>
        `;

    } else {

        ejerciciosHTML = `
            <p>
                Esta rutina todavía no tiene ejercicios.
            </p>
        `;
    }


    return `

        <article
            class="routine-card personal-routine"
        >

            <div class="routine-card-header">

                <div>

                    <span class="routine-badge">
                        PERSONAL
                    </span>

                    <h3>
                        ${escaparHTML(
        rutina.nombre || ""
    )}
                    </h3>

                </div>

            </div>


            ${rutina.descripcion
            ? `
                        <p>
                            ${escaparHTML(
                rutina.descripcion
            )}
                        </p>
                    `
            : ""
        }


            ${ejerciciosHTML}


            <div
                class="acciones"
                style="
                    margin-top:15px;
                    display:flex;
                    gap:10px;
                "
            >

                <button
                    type="button"
                    class="btn-principal"
                    data-editar-rutina="${Number(rutina.id_rutina)
        }"
                >
                    Editar
                </button>


                <button
                    type="button"
                    class="btn-cancelar"
                    data-eliminar-rutina="${Number(rutina.id_rutina)
        }"
                >
                    Eliminar
                </button>

            </div>

        </article>
    `;
}


// =========================================================
// EDITAR RUTINA
// =========================================================

async function editarRutinaPersonal(idRutina) {

    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/rutinas/personales/detalle/${idRutina}/${usuario.id_usuario}`
        );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudo obtener la rutina."
            );
        }


        abrirConstructorRutinaPersonal(
            datos.rutina
        );


    } catch (error) {

        console.error(
            "Error editando rutina:",
            error
        );

        alert(error.message);
    }
}


// =========================================================
// ELIMINAR RUTINA
// =========================================================

async function eliminarRutinaPersonal(idRutina) {

    const confirmar = confirm(
        "¿Seguro que deseas eliminar esta rutina personal?"
    );


    if (!confirmar) return;


    try {

        const respuesta = await fetch(
            `${API_URL}/usuario/rutinas/personales/${idRutina}/${usuario.id_usuario}`,
            {
                method: "DELETE"
            }
        );


        const datos =
            await respuesta.json();


        if (!respuesta.ok) {

            throw new Error(
                datos.detail ||
                "No se pudo eliminar la rutina."
            );
        }


        alert(
            "Rutina eliminada correctamente."
        );


        await cargarRutinasPersonales();


    } catch (error) {

        console.error(
            "Error eliminando rutina:",
            error
        );

        alert(error.message);
    }
}


// =========================================================
// TARJETAS GENERALES
// =========================================================

function crearTarjetaRutina(rutina) {

    const ejercicios =
        Array.isArray(rutina.ejercicios)
            ? rutina.ejercicios
            : [];


    return `

        <article class="routine-card">

            <span class="routine-badge">
                ${escaparHTML(
        rutina.tipo_rutina ||
        "RUTINA"
    )}
            </span>

            <h3>
                ${escaparHTML(
        rutina.nombre || ""
    )}
            </h3>

            ${rutina.descripcion
            ? `
                        <p>
                            ${escaparHTML(
                rutina.descripcion
            )}
                        </p>
                    `
            : ""
        }


            ${rutina.dia_semana
            ? `
                        <p>
                            <strong>
                                Día:
                            </strong>
                            ${escaparHTML(
                rutina.dia_semana
            )}
                        </p>
                    `
            : ""
        }


            ${ejercicios.length > 0
            ? `
                        <div
                            style="
                                margin-top:12px;
                            "
                        >

                            ${ejercicios
                .map(
                    ejercicio => `
                                        <div
                                            style="
                                                padding:7px 0;
                                                border-bottom:
                                                    1px solid
                                                    rgba(255,255,255,.08);
                                            "
                                        >

                                            <strong>
                                                ${escaparHTML(
                        ejercicio.nombre ||
                        obtenerNombreEjercicio(
                            ejercicio.id_ejercicio
                        )
                    )}
                                            </strong>

                                            <br>

                                            <small>
                                                ${ejercicio.series}
                                                series ×
                                                ${ejercicio.repeticiones}
                                                rep

                                                ${ejercicio.peso !==
                            null &&
                            ejercicio.peso !==
                            undefined
                            ? ` · ${ejercicio.peso} kg`
                            : ""
                        }

                                                ${ejercicio.descanso !==
                            null &&
                            ejercicio.descanso !==
                            undefined
                            ? ` · ${ejercicio.descanso} seg`
                            : ""
                        }
                                            </small>

                                        </div>
                                    `
                )
                .join("")}

                        </div>
                    `
            : ""
        }

        </article>
    `;
}


// =========================================================
// UTILIDADES
// =========================================================

function obtenerNombreEjercicio(idEjercicio) {

    const ejercicio =
        ejerciciosDisponibles.find(
            item =>
                Number(item.id_ejercicio) ===
                Number(idEjercicio)
        );


    return ejercicio
        ? ejercicio.nombre
        : "Ejercicio";
}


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
// CERRAR SESIÓN
// =========================================================

const logoutBtn =
    document.getElementById("logoutBtn");


if (logoutBtn) {

    logoutBtn.addEventListener(
        "click",
        function () {

            localStorage.removeItem("usuario");

            localStorage.removeItem(
                "entrenadorSeleccionado"
            );

            window.location.href =
                "/login.html";
        }
    );
}