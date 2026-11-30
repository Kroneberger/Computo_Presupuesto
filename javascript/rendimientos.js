import { rendimientos } from "./database/rendimientos.js";
// ==========================================
// ELEMENTOS DEL DOM
// ==========================================
const listaRendimientos = document.getElementById(
    "lista-rendimientos"
);
const buscadorRendimientos = document.getElementById(
    "buscador-rendimientos"
);
const contadorRendimientos = document.getElementById(
    "contador-rendimientos"
);
// ==========================================
// FUNCIONES AUXILIARES
// ==========================================
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}
// ==========================================
// ORDENAMIENTO
// ==========================================
function ordenarRendimientos(datos) {
    return [...datos].sort((a, b) =>
        a.id.localeCompare(b.id, "es", {
            numeric: true,
            sensitivity: "base"
        })
    );
}
// ==========================================
// GENERAR TARJETA
// ==========================================
function generarTarjeta(rendimiento) {
    const manoObraHTML = rendimiento.manoObra.map(obrero => {
        const categoria = escaparHTML(obrero.categoria);
        const cantidad = Number(obrero.cantidad) || 0;
        const tiempo = Number(obrero.tiempo) || 0;
        const unidad = escaparHTML(obrero.unidadTiempo || "h");
        return `
            <div class="dato-rendimiento-obrero">
                <div class="dato-rendimiento-categoria">
                    <span>${categoria}</span>
                    <small>${cantidad} ${cantidad === 1 ? "obrero" : "obreros"}</small>
                </div>
                <strong>
                    ${tiempo.toFixed(2)} ${unidad}
                </strong>
            </div>
        `;
    }).join("");
    const fuenteHTML = rendimiento.fuenteId
        ? `
            <a
                href="fuentes.html#${encodeURIComponent(rendimiento.fuenteId)}"
                class="enlace-fuente"
            >
                Ver fuente
            </a>
        `
        : `
            <span class="fuente-sin-asignar">
                Sin fuente asignada
            </span>
        `;
    const observacionesHTML = rendimiento.observaciones
        ? `
            <div class="observaciones-rendimiento">
                <strong>Observaciones:</strong>
                <p>${escaparHTML(rendimiento.observaciones)}</p>
            </div>
        `
        : "";
    return `
        <article class="tarjeta-rendimiento">
            <div class="tarjeta-rendimiento-encabezado">
                <span class="rendimiento-id">
                    ${escaparHTML(rendimiento.id)}
                </span>
                <span class="rendimiento-unidad">
                    ${escaparHTML(rendimiento.unidadProduccion)}
                </span>
            </div>
            <div class="tarjeta-rendimiento-contenido">
                <h3>
                    ${escaparHTML(rendimiento.nombre)}
                </h3>
                <p class="rendimiento-descripcion">
                    ${escaparHTML(rendimiento.descripcion)}
                </p>
                <div class="rendimiento-mano-obra">
                    <h4>Mano de obra</h4>
                    <div class="lista-rendimiento-obreros">
                        ${manoObraHTML}
                    </div>
                </div>
                ${observacionesHTML}
            </div>
            <footer class="tarjeta-rendimiento-footer">
                ${fuenteHTML}
            </footer>
        </article>
    `;
}
// ==========================================
// MOSTRAR RENDIMIENTOS
// ==========================================
function mostrarRendimientos(datos) {
    const rendimientosOrdenados = ordenarRendimientos(datos);
    listaRendimientos.innerHTML = rendimientosOrdenados
        .map(generarTarjeta)
        .join("");
    // Actualizar contador
    const cantidad = datos.length;
    contadorRendimientos.textContent =
        `${cantidad} ${cantidad === 1 ? "rendimiento" : "rendimientos"}`;
    // Mensaje cuando no hay resultados
    if (cantidad === 0) {
        listaRendimientos.innerHTML = `
            <div class="rendimientos-sin-resultados">
                <p>No se encontraron rendimientos.</p>
            </div>
        `;
    }
}
// ==========================================
// BUSCADOR
// ==========================================
function buscarRendimientos() {
    const busqueda = buscadorRendimientos.value
        .trim()
        .toLowerCase();
    const resultados = rendimientos.filter(rendimiento => {
        const textoPrincipal = [
            rendimiento.id,
            rendimiento.nombre,
            rendimiento.descripcion,
            rendimiento.unidadProduccion
        ].join(" ").toLowerCase();
        const textoManoObra = rendimiento.manoObra
            .map(obrero => obrero.categoria)
            .join(" ")
            .toLowerCase();
        return (
            textoPrincipal.includes(busqueda) ||
            textoManoObra.includes(busqueda)
        );
    });
    mostrarRendimientos(resultados);
}
// ==========================================
// EVENTOS
// ==========================================
buscadorRendimientos.addEventListener(
    "input",
    buscarRendimientos
);
// ==========================================
// INICIALIZACIÓN
// ==========================================
mostrarRendimientos(rendimientos);
