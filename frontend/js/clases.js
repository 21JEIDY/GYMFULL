let clasesGuardadas = [];

const usuario = JSON.parse(
    localStorage.getItem("usuario")
);

// ==========================================
// CARGAR CLASES
// ==========================================

async function cargarClases() {

    try {

        const respuesta = await fetch("/clases");

        const datos = await respuesta.json();

        if (!datos.exito) {
            console.log("No se pudieron cargar las clases");
            return;
        }

        const listaClases =
            document.getElementById("listaClases");

        listaClases.innerHTML = "";

        clasesGuardadas = datos.clases;
        datos.clases.forEach(clase => {

            const tarjeta = document.createElement("div");

            tarjeta.classList.add("clase-card");

            tarjeta.innerHTML = `
    <span class="circulos-neon"></span>

    <h2>${clase.nombre}</h2>

    <p>${clase.descripcion}</p>

    <p>👨‍🏫 ${clase.entrenador}</p>

    <p>📅 ${clase.fecha}</p>

    <p>🕐 ${clase.hora}</p>

    <p>⏱️ ${clase.duracion} minutos</p>

    <p>👥 ${clase.cupos_disponibles} cupos disponibles</p>

    <p>📍 ${clase.lugar}</p>

    <button class="boton-clase"
        onclick="verClase(${clase.id_clase})">
        Ver clase
    </button>
`;

            listaClases.appendChild(tarjeta);
        });

    } catch (error) {

        console.error(
            "Error al cargar las clases:",
            error
        );
    }
}


// ==========================================
// INICIAR
// ==========================================

cargarClases();

// ==========================================
// VER DETALLES DE UNA CLASE
// ==========================================

function verClase(id) {

    const clase = clasesGuardadas.find(
        c => c.id_clase === id
    );

    if (!clase) {
        return;
    }

    document.getElementById("modalNombreClase").textContent =
        clase.nombre;

    document.getElementById("modalDescripcion").textContent =
        clase.descripcion;

    document.getElementById("modalEntrenador").textContent =
        "👨‍🏫 Entrenador: " + clase.entrenador;

    document.getElementById("modalFecha").textContent =
        "📅 Fecha: " + clase.fecha;

    document.getElementById("modalHora").textContent =
        "🕐 Hora: " + clase.hora;

    document.getElementById("modalDuracion").textContent =
        "⏱️ Duración: " + clase.duracion + " minutos";

    document.getElementById("modalCupos").textContent =
        "👥 Cupos disponibles: " + clase.cupos_disponibles;

    document.getElementById("modalLugar").textContent =
        "📍 Lugar: " + clase.lugar;

    const botonReservar =
        document.querySelector(".boton-reservar");

    botonReservar.onclick = function () {
        reservarClase(clase.id_clase);
    };

    document.getElementById("claseModal")
        .classList.add("show");
}


// ==========================================
// CERRAR MODAL
// ==========================================

function cerrarClaseModal() {

    document.getElementById("claseModal")
        .classList.remove("show");
}
// ==========================================
// RESERVAR CLASE
// ==========================================

async function reservarClase(idClase) {

    if (!usuario) {
        alert("Debes iniciar sesión para reservar una clase");
        return;
    }

    try {

        const respuesta = await fetch(
            `/reservar-clase/${idClase}/${usuario.id_usuario}`,
            {
                method: "POST"
            }
        );

        const datos = await respuesta.json();

        alert(datos.mensaje);

        if (datos.exito) {
            cerrarClaseModal();
            cargarClases();
        }

    } catch (error) {

        console.error(
            "Error al reservar la clase:",
            error
        );

        alert("No se pudo realizar la reserva");
    }
}
