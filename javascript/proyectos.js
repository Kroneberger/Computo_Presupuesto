// ===========================================
// PROYECTOS - CÓMPUTO Y PRESUPUESTO
// ============================================

// --------------------------------------------
// 1. CONFIGURACIÓN Y ALMACENAMIENTO
// --------------------------------------------
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
function obtenerProyectos() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    return datos ? JSON.parse(datos) : [];
}
function guardarProyectos(proyectos) {
    localStorage.setItem(
        CLAVE_PROYECTOS,
        JSON.stringify(proyectos)
    );
}
// --------------------------------------------
// 2. ELEMENTOS DEL DOM
// --------------------------------------------
const listaProyectos = document.getElementById("lista-proyectos");
const modalProyecto = document.getElementById("modal-proyecto");
const formularioProyecto = document.getElementById("formulario-proyecto");
const botonCrearProyecto = document.getElementById("boton-crear-proyecto");
const botonCerrarModal = document.getElementById("cerrar-modal-proyecto");
const botonCancelarProyecto = document.getElementById("cancelar-proyecto");
const buscadorProyectos = document.getElementById("buscar-proyecto");
const filtroProyectos = document.getElementById("filtrar-proyectos");
const mensajeSinProyectos = document.getElementById("mensaje-sin-proyectos");
// --------------------------------------------
// 3. FUNCIONES AUXILIARES
// --------------------------------------------
function generarIdProyecto() {
    return "PROY-" + Date.now();
}
function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caracter => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };
        return caracteres[caracter];
    });
}
function formatearFecha(fecha) {
    if (!fecha) return "Sin fecha";
    const partes = fecha.split("-");
    if (partes.length !== 3) return "Sin fecha";
    return `${partes[2]}/${partes[1]}/${partes[0]}`;
}
// --------------------------------------------
// 4. ABRIR Y CERRAR MODAL
// --------------------------------------------
function abrirModalProyecto() {
    modalProyecto.classList.add("activo");
    document.body.classList.add("modal-abierto");
    document.getElementById("nombre-proyecto").focus();
}
function cerrarModalProyecto() {
    modalProyecto.classList.remove("activo");
    document.body.classList.remove("modal-abierto");
    formularioProyecto.reset();
}
botonCrearProyecto.addEventListener("click", abrirModalProyecto);
botonCerrarModal.addEventListener("click", cerrarModalProyecto);
botonCancelarProyecto.addEventListener("click", cerrarModalProyecto);
// Botón de crear proyecto dentro del mensaje vacío
document.querySelectorAll(".mensaje-sin-proyectos .boton-crear-proyecto")
    .forEach(boton => {
        boton.addEventListener("click", abrirModalProyecto);
    });
// Cerrar al hacer clic fuera del contenido
modalProyecto.addEventListener("click", (e) => {
    if (e.target === modalProyecto) {
        cerrarModalProyecto();
    }
});
// --------------------------------------------
// 5. CREAR NUEVO PROYECTO
// --------------------------------------------
formularioProyecto.addEventListener("submit", (e) => {
    e.preventDefault();
    const proyectos = obtenerProyectos();
    const nuevoProyecto = {
        id: generarIdProyecto(),
        nombre: document.getElementById("nombre-proyecto").value.trim(),
        comitente: document.getElementById("comitente-proyecto").value.trim(),
        ubicacion: document.getElementById("ubicacion-proyecto").value.trim(),
        superficie: Number(document.getElementById("superficie-proyecto").value) || 0,
        fecha: document.getElementById("fecha-proyecto").value,
        descripcion: document.getElementById("descripcion-proyecto").value.trim(),
        estado: document.getElementById("estado-proyecto").value,
        fechaCreacion: new Date().toISOString(),
        // Estos datos se desarrollarán en la ficha individual
        computo: [],
        presupuesto: []
    };
    proyectos.push(nuevoProyecto);
    guardarProyectos(proyectos);
    cerrarModalProyecto();
    mostrarProyectos();
});
// --------------------------------------------
// 6. MOSTRAR PROYECTOS
// --------------------------------------------
function mostrarProyectos() {
    const proyectos = obtenerProyectos();
    const busqueda = buscadorProyectos.value.toLowerCase().trim();
    const estadoSeleccionado = filtroProyectos.value;
    // Filtrar proyectos
    const proyectosFiltrados = proyectos.filter(proyecto => {
        const coincideNombre = proyecto.nombre.toLowerCase().includes(busqueda);
        const coincideUbicacion = (proyecto.ubicacion || "")
            .toLowerCase().includes(busqueda);
        const coincideComitente = (proyecto.comitente || "")
            .toLowerCase().includes(busqueda);
        const coincideBusqueda =
            coincideNombre || coincideUbicacion || coincideComitente;
        const coincideEstado =
            estadoSeleccionado === "todos" ||
            proyecto.estado === estadoSeleccionado;
        return coincideBusqueda && coincideEstado;
    });
    // Actualizar indicadores
    document.getElementById("total-proyectos").textContent =
        proyectos.length;
    document.getElementById("proyectos-en-curso").textContent =
        proyectos.filter(p => p.estado === "en-curso").length;
    document.getElementById("proyectos-finalizados").textContent =
        proyectos.filter(p => p.estado === "finalizado").length;
    // Mostrar mensaje vacío
    mensajeSinProyectos.style.display =
        proyectos.length === 0 ? "block" : "none";
    if (proyectos.length === 0) {
        listaProyectos.innerHTML = "";
        return;
    }
    if (proyectosFiltrados.length === 0) {
        listaProyectos.innerHTML = `
            <p class="sin-resultados-proyectos">
                No se encontraron proyectos con esos criterios.
            </p>
        `;
        return;
    }
    // Generar tarjetas
    listaProyectos.innerHTML = proyectosFiltrados.map(proyecto => {
        const estados = {
            "en-curso": "En curso",
            "pausado": "Pausado",
            "finalizado": "Finalizado"
        };
        return `
            <article class="tarjeta-proyecto">
                <div class="tarjeta-proyecto-encabezado">
                    <span class="estado-proyecto estado-${escaparHTML(proyecto.estado)}">
                        ${estados[proyecto.estado] || "Sin estado"}
                    </span>
                    <button
                        class="boton-eliminar-proyecto"
                        data-id="${escaparHTML(proyecto.id)}"
                        title="Eliminar proyecto"
                        aria-label="Eliminar proyecto"
                    >
                        &times;
                    </button>
                </div>
                <div class="tarjeta-proyecto-contenido">
                    <span class="id-proyecto">
                        ${escaparHTML(proyecto.id)}
                    </span>
                    <h3>${escaparHTML(proyecto.nombre)}</h3>
                    <p class="ubicacion-proyecto">
                        ${escaparHTML(proyecto.ubicacion || "Sin ubicación")}
                    </p>
                    <div class="datos-tarjeta-proyecto">
                        <div>
                            <span>Comitente</span>
                            <strong>
                                ${escaparHTML(proyecto.comitente || "Sin especificar")}
                            </strong>
                        </div>
                        <div>
                            <span>Superficie</span>
                            <strong>
                                ${Number(proyecto.superficie).toLocaleString("es-AR")} m²
                            </strong>
                        </div>
                        <div>
                            <span>Fecha de inicio</span>
                            <strong>
                                ${formatearFecha(proyecto.fecha)}
                            </strong>
                        </div>
                    </div>
                </div>
                <div class="tarjeta-proyecto-pie">
                    <a
                        href="proyecto.html?id=${encodeURIComponent(proyecto.id)}"
                        class="boton-abrir-proyecto"
                    >
                        Abrir proyecto →
                    </a>
                </div>
            </article>
        `;
    }).join("");
    // Asignar eventos de eliminación
    document.querySelectorAll(".boton-eliminar-proyecto")
        .forEach(boton => {
            boton.addEventListener("click", () => {
                eliminarProyecto(boton.dataset.id);
            });
        });
}
// --------------------------------------------
// 7. ELIMINAR PROYECTO
// --------------------------------------------
function eliminarProyecto(id) {
    const proyectos = obtenerProyectos();
    const proyecto = proyectos.find(p => p.id === id);
    if (!proyecto) return;
    const confirmar = confirm(
        `¿Estás seguro de que querés eliminar el proyecto "${proyecto.nombre}"?`
    );
    if (!confirmar) return;
    const proyectosActualizados = proyectos.filter(p => p.id !== id);
    guardarProyectos(proyectosActualizados);
    mostrarProyectos();
}
// --------------------------------------------
// 8. BUSCADOR Y FILTROS
// --------------------------------------------
buscadorProyectos.addEventListener("input", mostrarProyectos);
filtroProyectos.addEventListener("change", mostrarProyectos);
// --------------------------------------------
// 9. INICIALIZACIÓN
// --------------------------------------------
mostrarProyectos();
