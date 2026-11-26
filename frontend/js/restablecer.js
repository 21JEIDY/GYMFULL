
document.addEventListener("DOMContentLoaded", function () {

    const formulario = document.getElementById("restablecerForm");
    const mensaje = document.getElementById("mensaje");
    const botonLogin = document.querySelector(".volver-login");
    const titulo = document.querySelector(".reset-card h1");
    const subtitulo = document.querySelector(".reset-subtitle");
    const icono = document.querySelector(".reset-icon");

    if (!formulario) {
        console.error("No se encontró el formulario restablecerForm");
        return;
    }

    // El botón de inicio de sesión solo aparece cuando el cambio es exitoso.
    if (botonLogin) {
        botonLogin.hidden = true;
    }

    formulario.addEventListener("submit", async function (event) {

        event.preventDefault();

        mensaje.textContent = "";
        mensaje.className = "";

        const password = document.getElementById("nuevaPassword").value;
        const confirmarPassword = document.getElementById("confirmarPassword").value;
        const boton = formulario.querySelector(".reset-button");

        if (password !== confirmarPassword) {
            mensaje.textContent = "Las contraseñas no coinciden.";
            mensaje.className = "error";
            return;
        }

        const parametros = new URLSearchParams(window.location.search);
        const token = parametros.get("token");

        if (!token) {
            mensaje.textContent = "El enlace no es válido o ha expirado.";
            mensaje.className = "error";
            return;
        }

        try {

            boton.disabled = true;
            boton.textContent = "Actualizando contraseña...";

            const respuesta = await fetch("/restablecer_contraseña", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    contraseña: password,
                    token: token
                })
            });

            const datos = await respuesta.json();

            if (respuesta.ok && datos.exito) {

                // Ocultar el formulario.
                formulario.style.display = "none";

                // Cambiar el contenido de la tarjeta.
                titulo.textContent = "¡Contraseña restablecida!";
                subtitulo.textContent =
                    "Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión en GymFull con tu nueva contraseña.";

                icono.textContent = "✓";
                icono.classList.add("reset-success-icon");

                // Mostrar confirmación.
                mensaje.textContent = "¡Tu contraseña se cambió exitosamente!";
                mensaje.className = "success";

                // Mostrar botón para volver al login.
                if (botonLogin) {
                    botonLogin.hidden = false;
                    botonLogin.textContent = "Volver a iniciar sesión";
                    botonLogin.classList.add("login-success-button");
                }

            } else {

                mensaje.textContent =
                    datos.mensaje || "No fue posible restablecer la contraseña.";

                mensaje.className = "error";

                boton.disabled = false;
                boton.textContent = "Cambiar contraseña";
            }

        } catch (error) {

            console.error("Error:", error);

            mensaje.textContent =
                "No fue posible conectar con el servidor. Inténtalo nuevamente.";

            mensaje.className = "error";

            boton.disabled = false;
            boton.textContent = "Cambiar contraseña";
        }

    });

});
