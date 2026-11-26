const formulario = document.getElementById("formRestablecer");

const mensaje = document.getElementById("mensaje");


formulario.addEventListener("submit", async function(event) {

    event.preventDefault();


    // Obtener contraseñas

    const password = document.getElementById("password").value;

    const confirmarPassword =
        document.getElementById("confirmarPassword").value;


    // Verificar que coincidan

    if (password !== confirmarPassword) {

        mensaje.textContent =
            "Las contraseñas no coinciden";

        return;
    }


    // Obtener token de la URL

    const parametros =
        new URLSearchParams(window.location.search);

    const token = parametros.get("token");


    // Verificar token

    if (!token) {

        mensaje.textContent =
            "El enlace no es válido";

        return;
    }


    // Enviar datos a FastAPI

    const respuesta = await fetch(
        "/restablecer_contraseña",
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({

                contraseña: password,

                token: token

            })
        }
    );


    const datos = await respuesta.json();


    // Mostrar respuesta

    mensaje.textContent = datos.mensaje;


    // Si fue exitoso

    if (datos.exito) {

        formulario.reset();

    }

});