
const registerForm = document.getElementById("registerForm");

registerForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    event.stopPropagation();

    const boton = document.getElementById("registerButton");
    const mensaje = document.getElementById("mensaje");

    const nombre = document.getElementById("nombre").value.trim();
    const apellido = document.getElementById("apellido").value.trim();
    const correo = document.getElementById("correo").value.trim();
    const telefono = document.getElementById("telefono").value.trim();

    const password = document.getElementById("password").value;
    const confirmarPassword = document.getElementById("confirmarPassword").value;

    const tipo_documento = document.getElementById("tipo_documento").value;
    const numero_documento = document.getElementById("numero_documento").value.trim();
    const fecha_nacimiento = document.getElementById("fecha_nacimiento").value;

    const peso_declarado = Number(
        document.getElementById("peso_declarado").value
    );

    // Aceptar coma o punto en la estatura
    const estaturaTexto = document.getElementById("estatura_declarada").value.trim();
    const estatura_declarada = Number(estaturaTexto.replace(",", "."));

    const objetivo = document.getElementById("objetivo").value;
    const condiciones_declaradas =
        document.getElementById("condiciones_declaradas").value.trim();

    mensaje.textContent = "";
    mensaje.style.display = "block";
    mensaje.style.color = "#ff4d4d";

    function mostrarError(texto) {
        mensaje.textContent = texto;
        boton.disabled = false;
        boton.textContent = "CREAR MI CUENTA";
    }

    // Validar teléfono
    if (!/^[0-9]{10}$/.test(telefono)) {
        mostrarError("El teléfono debe contener exactamente 10 dígitos.");
        return;
    }

    // Validar número de documento
    if (!/^[0-9]{1,10}$/.test(numero_documento)) {
        mostrarError("El documento debe contener máximo 10 dígitos y solo números.");
        return;
    }

    // Validar fecha de nacimiento
    if (!fecha_nacimiento) {
        mostrarError("Selecciona tu fecha de nacimiento.");
        return;
    }

    const [anio, mes, dia] = fecha_nacimiento.split("-").map(Number);
    const nacimiento = new Date(anio, mes - 1, dia);
    const hoy = new Date();

    if (nacimiento > hoy) {
        mostrarError("La fecha de nacimiento no puede ser futura.");
        return;
    }

    let edad = hoy.getFullYear() - anio;

    if (
        hoy.getMonth() < mes - 1 ||
        (hoy.getMonth() === mes - 1 && hoy.getDate() < dia)
    ) {
        edad--;
    }

    if (edad < 14) {
        mostrarError("Para registrarte en GymFull debes tener mínimo 14 años.");
        return;
    }

    // Validar contraseña: 8 caracteres, letras, números y símbolos

    const cumpleLetras = /[A-Za-z]/.test(password);
    const cumpleNumeros = /[0-9]/.test(password);
    const cumpleSimbolos = /[^A-Za-z0-9\s]/.test(password);

    if (
        password.length < 8 ||
        !cumpleLetras ||
        !cumpleNumeros ||
        !cumpleSimbolos ||
        /\s/.test(password)
    ) {
        mostrarError(
            "La contraseña debe tener mínimo 8 caracteres, letras, números y símbolos."
        );
        return;
    }

    // Validar peso y estatura
    if (!Number.isFinite(peso_declarado) || peso_declarado <= 0) {
        mostrarError("Ingresa un peso válido.");
        return;
    }

    if (!Number.isFinite(estatura_declarada) || estatura_declarada <= 0) {
        mostrarError("Ingresa una estatura válida. Ejemplo: 1,60.");
        return;
    }

    if (estatura_declarada > 2.5) {
        mostrarError("La estatura debe ingresarse en metros. Ejemplo: 1,60.");
        return;
    }

    boton.disabled = true;
    boton.textContent = "CREANDO CUENTA...";

    try {
        const respuesta = await fetch("/registro", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                nombre,
                apellido,
                correo,
                telefono,
                password,
                tipo_documento,
                numero_documento,
                fecha_nacimiento,
                peso_declarado,
                estatura_declarada,
                objetivo,
                condiciones_declaradas: condiciones_declaradas || null
            })
        });

        const datos = await respuesta.json();

        // Comprobar tanto el estado HTTP como la respuesta del backend
        if (!respuesta.ok || datos.exito !== true) {
            mostrarError(datos.mensaje || "No se pudo crear la cuenta.");
            return;
        }

        mensaje.style.color = "#39ff14";
        mensaje.textContent =
            datos.mensaje || "¡Cuenta creada correctamente!";

        boton.textContent = "CUENTA CREADA";

        setTimeout(function () {
            window.location.href = "login.html";
        }, 1500);

    } catch (error) {
        console.error("Error de registro:", error);
        mostrarError(
            "No se pudo conectar con el servidor. Verifica que esté iniciado."
        );
    }
});
