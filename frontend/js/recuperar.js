const recuperarForm = document.getElementById("recuperarForm");

if (recuperarForm) {
  recuperarForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    const correo = document.getElementById("correo").value.trim();

    const boton = document.getElementById("recuperarButton");

    const mensaje = document.getElementById("mensaje");

    boton.disabled = true;
    boton.textContent = "Enviando...";

    try {
      const respuesta = await fetch("/recuperar_contraseña", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          correo: correo,
        }),
      });

      const datos = await respuesta.json();

      if (datos.exito) {
        mensaje.textContent = datos.mensaje;

        mensaje.className = "exito";
        mensaje.style.display = "block";
      } else {
        mensaje.textContent = datos.mensaje;

        mensaje.className = "error";
        mensaje.style.display = "block";

        boton.disabled = false;
        boton.textContent = "Enviar enlace";
      }
    } catch (error) {
      console.error("Error recuperando contraseña:", error);

      mensaje.textContent = "No se pudo conectar con el servidor.";

      mensaje.className = "error";
      mensaje.style.display = "block";

      boton.disabled = false;
      boton.textContent = "Enviar enlace";
    }
  });
}
