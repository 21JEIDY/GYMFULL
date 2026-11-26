
// ==========================================
// DATOS DEL USUARIO
// ==========================================

const usuario = JSON.parse(
    localStorage.getItem("usuario")
);

let profile = {
    name: usuario ? usuario.nombre + " " + usuario.apellido : "",
    email: usuario ? usuario.correo : "",
    telefono: usuario ? usuario.telefono : "",
    id_usuario: usuario ? usuario.id_usuario : null,
    role: usuario ? usuario.rol : "miembro",

    age: "",
    weight: "",
    height: "",
    tienePerfilFisico: false,

    goal: "Ganar masa muscular",
    level: "Intermedio",
    days: "4 días por semana",

    specialty: "Entrenamiento de fuerza",
    experience: "5 años",
    certification: "Entrenador personal",

    public: true
};


// ==========================================
// CARGAR DATOS
// ==========================================

function loadProfile() {

    console.log("1 profileName");

    document.getElementById("profileName").textContent =
        profile.name;

    console.log("2 profileEmail");

    document.getElementById("profileEmail").textContent =
        profile.email;

    console.log("3 profileGoal");

    document.getElementById("profileGoal").textContent =
        profile.goal;

    console.log("4 infoName");

    document.getElementById("infoName").textContent =
        profile.name;

    console.log("5 infoEmail");

    document.getElementById("infoEmail").textContent =
        profile.email;

    console.log("6 infoPhone");

    document.getElementById("infoPhone").textContent =
        profile.telefono || "No registrado";

    console.log("7 infoGoal");

    document.getElementById("infoGoal").textContent =
        profile.goal;

    console.log("8 goalMain");

    document.getElementById("goalMain").textContent =
        profile.goal;

    console.log("9 goalLevel");

    document.getElementById("goalLevel").textContent =
        profile.level;

    document.getElementById("profileAge").textContent =
        profile.age ? profile.age + " años" : "No registrado";

    document.getElementById("profileWeight").textContent =
        profile.weight ? profile.weight + " kg" : "No registrado";

    document.getElementById("profileHeight").textContent =
        profile.height ? profile.height : "No registrado";

    console.log("10 goalDays");

    document.getElementById("goalDays").textContent =
        profile.days;

    console.log("11 trainerSpecialty");

    document.getElementById("trainerSpecialty").textContent =
        profile.specialty;

    console.log("12 trainerExperience");

    document.getElementById("trainerExperience").textContent =
        profile.experience;

    console.log("13 trainerCertification");

    document.getElementById("trainerCertification").textContent =
        profile.certification;

    console.log("14 avatar");

    const firstLetter =
        profile.name.charAt(0).toUpperCase();

    document.getElementById("avatar").textContent =
        firstLetter;

    console.log("15 privacyToggle");

    document.getElementById("privacyToggle").checked =
        profile.public;

    console.log("16 profileVisibility");

    document.getElementById("profileVisibility").textContent =
        profile.public ? "Público" : "Privado";

    console.log("17 TODO CORRECTO");
}


// ==========================================
// MODAL EDITAR PERFIL
// ==========================================

function openEditModal() {

    document.getElementById("editName").value =
        profile.name;

    document.getElementById("editEmail").value =
        profile.email;

    document.getElementById("editPhone").value =
        profile.telefono;

    document.getElementById("editAge").value =
        profile.age;

    document.getElementById("editWeight").value =
        profile.weight;

    document.getElementById("editHeight").value =
        profile.height;

    document.getElementById("editGoal").value =
        profile.goal;

    document.getElementById("editLevel").value =
        profile.level;

    document.getElementById("editDays").value =
        profile.days;

    document.getElementById("editModal")
        .classList.add("show");
}


function closeEditModal() {

    document.getElementById("editModal")
        .classList.remove("show");
}


// ==========================================
// GUARDAR PERFIL
// ==========================================

document.getElementById("profileForm")
    .addEventListener("submit", async function (event) {

        event.preventDefault();

        const nombreCompleto =
            document.getElementById("editName").value.trim();

        const partes =
            nombreCompleto.split(" ");

        const nombre =
            partes[0];

        const apellido =
            partes.slice(1).join(" ");

        const correo =
            document.getElementById("editEmail").value.trim();

        const telefono =
            document.getElementById("editPhone").value.trim();

        const edad =
            parseInt(
                document.getElementById("editAge").value
            );

        const peso =
            parseFloat(
                document.getElementById("editWeight").value
            );

        const estatura =
            parseFloat(
                document.getElementById("editHeight").value
            );

        const objetivo =
            document.getElementById("editGoal").value;

        try {

            // ==========================================
            // ACTUALIZAR DATOS DEL USUARIO
            // ==========================================

            const respuesta = await fetch(
                `/perfil/${profile.id_usuario}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        nombre: nombre,
                        apellido: apellido,
                        correo: correo,
                        telefono: telefono
                    })
                }
            );

            const datos = await respuesta.json();

            console.log(
                "Respuesta actualizar usuario:",
                datos
            );

            if (!respuesta.ok || !datos.exito) {

                alert(
                    datos.detail ||
                    datos.mensaje ||
                    "No se pudo actualizar el perfil"
                );

                return;
            }


            // ==========================================
            // GUARDAR / ACTUALIZAR PERFIL FÍSICO
            // ==========================================

            const respuestaFisica = await fetch(
                `/perfil-fisico/${profile.id_usuario}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        id_usuario: profile.id_usuario,
                        edad: edad,
                        peso_declarado: peso,
                        estatura_declarada: estatura,
                        objetivo: objetivo,
                        condiciones_declaradas: null
                    })
                }
            );

            const datosFisicos =
                await respuestaFisica.json();

            console.log(
                "Respuesta perfil físico:",
                datosFisicos
            );

            if (
                !respuestaFisica.ok ||
                !datosFisicos.exito
            ) {

                alert(
                    datosFisicos.detail ||
                    datosFisicos.mensaje ||
                    "No se pudo guardar el perfil físico"
                );

                return;
            }


            // ==========================================
            // ACTUALIZAR DATOS LOCALES
            // ==========================================

            profile.tienePerfilFisico = true;

            profile.age = edad;

            profile.weight = peso;

            profile.height = estatura;

            profile.goal = objetivo;


            // ==========================================
            // ACTUALIZAR DATOS DEL USUARIO
            // ==========================================

            profile.name =
                datos.usuario.nombre +
                " " +
                datos.usuario.apellido;

            profile.email =
                datos.usuario.correo;

            profile.telefono =
                datos.usuario.telefono;


            // ==========================================
            // GUARDAR USUARIO EN LOCALSTORAGE
            // ==========================================

            localStorage.setItem(
                "usuario",
                JSON.stringify(datos.usuario)
            );


            // ==========================================
            // ACTUALIZAR PANTALLA
            // ==========================================

            loadProfile();

            closeEditModal();

            alert(
                "Perfil actualizado correctamente"
            );

        } catch (error) {

            console.error(
                "Error al actualizar perfil:",
                error
            );

            alert(
                "No se pudo conectar con el servidor"
            );
        }

    });


// ==========================================
// MODAL ENTRENADOR
// ==========================================

function openTrainerModal() {

    document.getElementById("editSpecialty").value =
        profile.specialty;

    document.getElementById("editExperience").value =
        profile.experience;

    document.getElementById("editCertification").value =
        profile.certification;

    document.getElementById("trainerModal")
        .classList.add("show");
}


function closeTrainerModal() {

    document.getElementById("trainerModal")
        .classList.remove("show");
}


// ==========================================
// GUARDAR INFORMACIÓN DEL ENTRENADOR
// ==========================================

document.getElementById("trainerForm")
    .addEventListener("submit", function (event) {

        event.preventDefault();

        profile.specialty =
            document.getElementById("editSpecialty").value;

        profile.experience =
            document.getElementById("editExperience").value;

        profile.certification =
            document.getElementById("editCertification").value;

        localStorage.setItem(
            "gymfullProfile",
            JSON.stringify(profile)
        );

        loadProfile();

        closeTrainerModal();

        alert(
            "Información profesional actualizada"
        );
    });


// ==========================================
// PRIVACIDAD
// ==========================================

function changePrivacy() {

    const toggle =
        document.getElementById("privacyToggle");

    profile.public =
        toggle.checked;

    localStorage.setItem(
        "gymfullProfile",
        JSON.stringify(profile)
    );

    document.getElementById(
        "profileVisibility"
    ).textContent =
        profile.public ? "Público" : "Privado";

    if (profile.public) {

        alert(
            "Tu perfil ahora es público. Otros usuarios podrán consultar tu información pública."
        );

    } else {

        alert(
            "Tu perfil ahora es privado. Otros usuarios no podrán consultar tu información."
        );
    }
}


// ==========================================
// VER PERFIL DE OTRO USUARIO
// ==========================================

function viewUser(name) {

    const modal =
        document.getElementById("userModal");

    const publicName =
        document.getElementById("publicName");

    const publicAvatar =
        document.getElementById("publicAvatar");

    const publicGoal =
        document.getElementById("publicGoal");

    publicName.textContent =
        name;

    publicAvatar.textContent =
        name.charAt(0).toUpperCase();

    if (name === "Daniela Gómez") {

        publicGoal.textContent =
            "Mejorar resistencia";

    } else {

        publicGoal.textContent =
            "Ganar fuerza";
    }

    modal.classList.add("show");
}


function closeUserModal() {

    document.getElementById("userModal")
        .classList.remove("show");
}


// ==========================================
// CERRAR MODALES AL HACER CLICK AFUERA
// ==========================================

window.addEventListener(
    "click",
    function (event) {

        const editModal =
            document.getElementById("editModal");

        const trainerModal =
            document.getElementById("trainerModal");

        const userModal =
            document.getElementById("userModal");

        if (event.target === editModal) {
            closeEditModal();
        }

        if (event.target === trainerModal) {
            closeTrainerModal();
        }

        if (event.target === userModal) {
            closeUserModal();
        }

    }
);


// ==========================================
// CARGAR PERFIL FÍSICO DESDE POSTGRESQL
// ==========================================

async function cargarPerfilFisico() {

    if (!profile.id_usuario) {

        console.log(
            "No hay usuario identificado"
        );

        return;
    }

    try {

        const respuesta = await fetch(
            `/perfil-fisico/${profile.id_usuario}`
        );

        if (respuesta.status === 404) {

            console.log(
                "El usuario todavía no tiene perfil físico"
            );

            profile.tienePerfilFisico = false;

            document.getElementById(
                "physicalProfileModal"
            ).classList.add("show");

            return;
        }

        const datos =
            await respuesta.json();

        if (!datos.exito) {

            console.log(
                datos.mensaje
            );

            return;
        }

        const perfilFisico =
            datos.perfil;

        profile.tienePerfilFisico = true;

        profile.age =
            perfilFisico.edad;

        profile.weight =
            perfilFisico.peso_declarado;

        profile.height =
            perfilFisico.estatura_declarada;

        profile.goal =
            perfilFisico.objetivo;

        // El nivel lo maneja el entrenador.
        // No se modifica desde el perfil del usuario.


        // ==========================================
        // CARGAR DATOS EN EL FORMULARIO
        // ==========================================

        document.getElementById("editAge").value =
            profile.age || "";

        document.getElementById("editWeight").value =
            profile.weight || "";

        document.getElementById("editHeight").value =
            profile.height || "";

        document.getElementById("editGoal").value =
            profile.goal || "";


        loadProfile();

        console.log(
            "Perfil físico cargado correctamente",
            perfilFisico
        );

    } catch (error) {

        console.error(
            "Error al cargar perfil físico:",
            error
        );
    }
}


// ==========================================
// OPCIONES DEL PERFIL FÍSICO
// ==========================================

function yaTengoPerfil() {

    document.getElementById(
        "physicalProfileModal"
    ).classList.remove("show");

    openEditModal();
}


function crearPerfilFisico() {

    document.getElementById(
        "physicalProfileModal"
    ).classList.remove("show");

    openEditModal();
}


// ==========================================
// CARGAR MIS RESERVAS
// ==========================================

async function cargarReservas() {

    console.log(
        "🚨 CARGAR RESERVAS SE EJECUTÓ"
    );

    if (!usuario) {
        return;
    }

    try {

        const respuesta = await fetch(
            `/mis-reservas/${usuario.id_usuario}`
        );

        console.log(
            "Estado reservas:",
            respuesta.status
        );

        const datos =
            await respuesta.json();

        console.log(
            "Datos reservas:",
            datos
        );

        const listaReservas =
            document.getElementById(
                "listaReservas"
            );

        console.log(
            "Lista de reservas:",
            listaReservas
        );

        console.log(
            "Usuario:",
            usuario
        );

        if (!datos.exito) {

            listaReservas.innerHTML =
                "<p>No se pudieron cargar tus reservas.</p>";

            return;
        }

        if (datos.reservas.length === 0) {

            listaReservas.innerHTML =
                "<p>No tienes clases reservadas.</p>";

            return;
        }

        listaReservas.innerHTML = "";

        datos.reservas.forEach(
            reserva => {

                const tarjeta =
                    document.createElement("div");

                tarjeta.classList.add(
                    "reserva-card"
                );

                tarjeta.innerHTML = `
                    <h3>${reserva.nombre}</h3>

                    <p>👨‍🏫 ${reserva.entrenador}</p>

                    <p>📅 ${reserva.fecha}</p>

                    <p>🕐 ${reserva.hora}</p>

                    <p>⏱️ ${reserva.duracion} minutos</p>

                    <p>📍 ${reserva.lugar}</p>

                    <button
                        class="btn-cancelar-reserva"
                        onclick="cancelarReserva(${reserva.id_reserva})">
                        Cancelar reserva
                    </button>
                `;

                listaReservas.appendChild(
                    tarjeta
                );
            }
        );

    } catch (error) {

        console.error(
            "Error al cargar reservas:",
            error
        );
    }
}


// ==========================================
// CANCELAR RESERVA
// ==========================================

async function cancelarReserva(idReserva) {

    const confirmar =
        confirm(
            "¿Estás seguro de que quieres cancelar esta reserva?"
        );

    if (!confirmar) {
        return;
    }

    try {

        const respuesta = await fetch(
            `/cancelar-reserva/${idReserva}`,
            {
                method: "DELETE"
            }
        );

        const datos =
            await respuesta.json();

        if (datos.exito) {

            alert(
                datos.mensaje
            );

            cargarReservas();

        } else {

            alert(
                datos.mensaje
            );
        }

    } catch (error) {

        console.error(
            "Error al cancelar reserva:",
            error
        );

        alert(
            "No se pudo cancelar la reserva"
        );
    }
}


// ==========================================
// INICIAR
// ==========================================

loadProfile();

cargarPerfilFisico();

cargarReservas();

