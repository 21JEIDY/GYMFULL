/* =========================
   CARGAR USUARIO
========================= */

const usuarioGuardado =
    localStorage.getItem("usuario");


if (!usuarioGuardado) {

    window.location.href =
        "login.html";

} else {

    let usuario;


    try {

        usuario =
            JSON.parse(usuarioGuardado);

    } catch (error) {

        console.error(
            "No se pudo leer el usuario:",
            error
        );

        localStorage.removeItem("usuario");

        window.location.href =
            "login.html";

    }


    if (usuario) {

        const nombreUsuario =
            document.getElementById(
                "nombreUsuario"
            );


        const nombreGrande =
            document.getElementById(
                "nombreGrande"
            );


        if (nombreUsuario) {

            nombreUsuario.textContent =
                `${usuario.nombre} ${usuario.apellido}`;

        }


        if (nombreGrande) {

            nombreGrande.textContent =
                usuario.nombre;

        }

    }

}


/* =========================
   CERRAR SESIÓN
========================= */

const logoutButton =
    document.getElementById(
        "logoutButton"
    );


if (logoutButton) {

    logoutButton.addEventListener(
        "click",
        function () {

            localStorage.removeItem(
                "usuario"
            );

            window.location.href =
                "login.html";

        }
    );

}


/* =========================
   ENTRENAMIENTO
========================= */

const startButton =
    document.getElementById(
        "startButton"
    );


if (startButton) {

    startButton.addEventListener(
        "click",
        function () {

            alert(
                "🚀 Próximamente podrás comenzar tu entrenamiento."
            );

        }
    );

}


/* =========================
   RUTINA SEGÚN EL DÍA
========================= */

const dias = [
    "domingo",
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado"
];


const hoy = new Date();

const nombreDia =
    dias[hoy.getDay()];


/* =========================
   RUTINAS DE LA SEMANA
========================= */

const rutinas = {

    lunes: {
        titulo: "Pecho y tríceps",
        descripcion:
            "Entrenamiento enfocado en fortalecer el pecho y trabajar los tríceps.",
        imagen:
            "img/lunes.avif",
        duracion:
            "⏱ 45 min",
        intensidad:
            "🔥 Intensidad media",
        tipo:
            "💪 Fuerza"
    },


    martes: {
        titulo: "Espalda y bíceps",
        descripcion:
            "Rutina para fortalecer la espalda y desarrollar los músculos de los brazos.",
        imagen:
            "img/martes.webp",
        duracion:
            "⏱ 45 min",
        intensidad:
            "🔥 Intensidad media",
        tipo:
            "💪 Fuerza"
    },


    miércoles: {
        titulo: "Piernas",
        descripcion:
            "Entrenamiento enfocado en fortalecer las piernas y mejorar la resistencia muscular.",
        imagen:
            "img/miercoles.jpg",
        duracion:
            "⏱ 50 min",
        intensidad:
            "🔥 Intensidad alta",
        tipo:
            "🦵 Piernas"
    },


    jueves: {
        titulo: "Hombros y abdomen",
        descripcion:
            "Trabaja los hombros y fortalece el abdomen con ejercicios de estabilidad.",
        imagen:
            "img/jueves.webp",
        duracion:
            "⏱ 40 min",
        intensidad:
            "🔥 Intensidad media",
        tipo:
            "💪 Fuerza"
    },


    viernes: {
        titulo: "Glúteos y piernas",
        descripcion:
            "Rutina enfocada en fortalecer glúteos y piernas mediante ejercicios de fuerza.",
        imagen:
            "img/viernes.webp",
        duracion:
            "⏱ 50 min",
        intensidad:
            "🔥 Intensidad alta",
        tipo:
            "🍑 Tren inferior"
    },


    sábado: {
        titulo: "Cuerpo completo",
        descripcion:
            "Entrenamiento general para trabajar diferentes grupos musculares de todo el cuerpo.",
        imagen:
            "img/sabado.webp",
        duracion:
            "⏱ 45 min",
        intensidad:
            "🔥 Intensidad media",
        tipo:
            "🏋️ Full body"
    },


    domingo: {
        titulo: "Recuperación y movilidad",
        descripcion:
            "Día para recuperar el cuerpo, realizar movilidad y preparar los músculos para la semana.",
        imagen:
            "img/domingo.jpg",
        duracion:
            "⏱ 30 min",
        intensidad:
            "🌿 Intensidad baja",
        tipo:
            "🧘 Recuperación"
    }

};


/* =========================
   MOSTRAR RUTINA DEL DÍA
========================= */

const rutinaDelDia =
    rutinas[nombreDia];


const diaActual =
    document.getElementById(
        "diaActual"
    );


const rutinaTitulo =
    document.getElementById(
        "rutinaTitulo"
    );


const rutinaDescripcion =
    document.getElementById(
        "rutinaDescripcion"
    );


const imagenRutina =
    document.getElementById(
        "imagenRutina"
    );


const rutinaDuracion =
    document.getElementById(
        "rutinaDuracion"
    );


const rutinaIntensidad =
    document.getElementById(
        "rutinaIntensidad"
    );


const rutinaTipo =
    document.getElementById(
        "rutinaTipo"
    );


/* =========================
   MOSTRAR EL DÍA
========================= */

if (diaActual) {

    diaActual.textContent =
        nombreDia.toUpperCase();

}


/* =========================
   MOSTRAR LA RUTINA
========================= */

if (rutinaDelDia) {

    if (rutinaTitulo) {

        rutinaTitulo.textContent =
            rutinaDelDia.titulo;

    }


    if (rutinaDescripcion) {

        rutinaDescripcion.textContent =
            rutinaDelDia.descripcion;

    }


    if (imagenRutina) {

        imagenRutina.src =
            rutinaDelDia.imagen;

        imagenRutina.alt =
            rutinaDelDia.titulo;

    }


    if (rutinaDuracion) {

        rutinaDuracion.textContent =
            rutinaDelDia.duracion;

    }


    if (rutinaIntensidad) {

        rutinaIntensidad.textContent =
            rutinaDelDia.intensidad;

    }


    if (rutinaTipo) {

        rutinaTipo.textContent =
            rutinaDelDia.tipo;

    }

}