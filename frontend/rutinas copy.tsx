// <!DOCTYPE html>
// <html lang="es">

// <head>

//     <meta charset="UTF-8">

//     <meta
//         name="viewport"
//         content="width=device-width, initial-scale=1.0"
//     >

//     <title>GymFull - Rutinas</title>

//     <link
//         rel="stylesheet"
//         href="/css/rutinas.css"
//     >

// </head>

// <body>

//     <!-- =====================================================
//          BARRA SUPERIOR
//     ====================================================== -->

//     <header class="topbar">

//         <div class="logo">
//             <span class="logo-icon">🏋️</span>
//             <span>GymFull</span>
//         </div>

//         <nav class="navbar">

//             <a href="/index2.html">
//                 Inicio
//             </a>

//             <a
//                 href="/rutinas.html"
//                 class="active"
//             >
//                 Rutinas
//             </a>

//             <a href="/clases.html">
//                 Clases
//             </a>

//             <a href="/comunidad.html">
//                 Comunidad
//             </a>

//             <a href="/perfil.html">
//                 Mi perfil
//             </a>

//             <button
//                 type="button"
//                 id="logoutBtn"
//             >
//                 Cerrar sesión
//             </button>

//         </nav>

//     </header>


//     <!-- =====================================================
//          CONTENIDO
//     ====================================================== -->

//     <main class="rutinas-container">

//         <section class="rutinas-header">

//             <div>

//                 <span class="module-label">
//                     🏋️ MÓDULO DE ENTRENAMIENTO
//                 </span>

//                 <h1>
//                     Mis <span>Rutinas</span>
//                 </h1>

//                 <p>
//                     Consulta tus rutinas oficiales de GymFull
//                     y las rutinas asignadas por tu entrenador.
//                 </p>

//             </div>

//         </section>


//         <!-- =================================================
//              INFORMACIÓN
//         ================================================== -->

//         <section class="rutinas-info">

//             <div class="info-card">

//                 <span class="info-icon">
//                     ⭐
//                 </span>

//                 <div>

//                     <h3>
//                         Rutinas oficiales GymFull
//                     </h3>

//                     <p>
//                         Tienes acceso a las 7 rutinas oficiales,
//                         una para cada día de la semana.
//                     </p>

//                 </div>

//             </div>


//             <div class="info-card">

//                 <span class="info-icon">
//                     👨‍🏫
//                 </span>

//                 <div>

//                     <h3>
//                         Rutinas de tu entrenador
//                     </h3>

//                     <p>
//                         Aquí aparecerán las rutinas que tu
//                         entrenador te haya asignado.
//                     </p>

//                 </div>

//             </div>

//         </section>


//         <!-- =================================================
//              RUTINAS OFICIALES
//         ================================================== -->

//         <section class="rutinas-section">

//             <div class="section-title">

//                 <div>

//                     <span class="section-label">
//                         GYMFULL
//                     </span>

//                     <h2>
//                         Rutinas oficiales
//                     </h2>

//                     <p>
//                         Una rutina oficial para cada día
//                         de la semana.
//                     </p>

//                 </div>

//             </div>


//             <div
//                 id="officialRoutines"
//                 class="routine-grid"
//             >

//                 <div class="loading-state">
//                     Cargando rutinas oficiales...
//                 </div>

//             </div>

//         </section>


//         <!-- =================================================
//              RUTINAS DEL ENTRENADOR
//         ================================================== -->

//         <section class="rutinas-section">

//             <div class="section-title">

//                 <div>

//                     <span class="section-label">
//                         ENTRENADOR
//                     </span>

//                     <h2>
//                         Rutinas asignadas
//                     </h2>

//                     <p>
//                         Rutinas creadas y asignadas
//                         específicamente para ti.
//                     </p>

//                 </div>

//             </div>


//             <div
//                 id="assignedRoutines"
//                 class="routine-grid"
//             >

//                 <div class="loading-state">
//                     Cargando rutinas asignadas...
//                 </div>

//             </div>

//         </section>


//         <!-- =================================================
//              RUTINA PERSONAL
//         ================================================== -->

//         <section class="rutinas-section">

//             <div class="personal-routine-card">

//                 <div class="personal-routine-icon">
//                     🔒
//                 </div>

//                 <div>

//                     <span class="section-label">
//                         RUTINA PERSONAL
//                     </span>

//                     <h2>
//                         Guarda tus propias rutinas
//                     </h2>

//                     <p>
//                         La opción para guardar tus propias
//                         rutinas estará disponible después de
//                         cumplir 2 meses en GymFull.
//                     </p>

//                     <span class="locked-badge">
//                         Disponible después de 2 meses
//                     </span>

//                 </div>

//             </div>

//         </section>

//     </main>


//     <!-- =====================================================
//          JAVASCRIPT
//     ====================================================== -->

//     <script
//         src="/js/rutinas.js"
//     ></script>

// </body>

// </html>