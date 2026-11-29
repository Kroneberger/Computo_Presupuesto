import { rendimientos } from "./database/rendimientos.js";
// ==========================================
// ELEMENTOS DEL DOM
// ==========================================
const listaRendimientos = document.getElementById("lista-rendimientos");
const buscadorRendimientos = document.getElementById("buscador-rendimientos");
const contadorRendimientos = document.getElementById("contador-rendimientos");
// ==========================================
// ORDENAR RENDIMIENTOS POR ID
// ==========================================
function ordenarRendimientos(rendimientos) {
    return [...rendimientos].sort((a, b) =>
        a.id.localeCompare(b.id, undefined, {
            numeric: true
        })
    );
}
// ==========================================
// GENERAR TARJETAS
// ==========================================
function mostrarRendimientos(datos) {
    listaRendimientos.innerHTML = "";
    contadorRendimientos.textContent =
        `${datos.length} rendimientos`;
    if (datos.length === 0) {
        listaRendimientos.innerHTML = `
            <p class="mensaje-vacio">
                No se encontraron rendimientos.
            </p>
        `;
        return;
    }
    datos.forEach(rendimiento => {
        const tarjeta = document.createElement("article");
        tarjeta.classList.add("tarjeta-rendimiento");
        tarjeta.innerHTML = `
            <div class="tarjeta-rendimiento-encabezado">
                <span class="id-rendimiento">
                    ${rendimiento.id}
                </span>
                <span class="tipo-obrero">
                    ${rendimiento.tipoObrero}
                </span>
            </div>
            <div class="tarjeta-rendimiento-contenido">
                <h3>
                    ${rendimiento.nombre}
                </h3>
                <p>
                    ${rendimiento.descripcion}
                </p>
                <span class="categoria-rendimiento">
                    ${rendimiento.categoria}
                </span>
            </div>
            <div class="tarjeta-rendimiento-datos">
                <div class="dato-rendimiento">
                    <span>Tiempo</span>
                    <strong>
                        ${rendimiento.tiempo} ${rendimiento.unidadTiempo}
                    </strong>
                </div>
                <div class="dato-rendimiento">
                    <span>Producción</span>
                    <strong>
                        ${rendimiento.cantidadProduccion}
                        ${rendimiento.unidadProduccion}
                    </strong>
                </div>
                <div class="dato-rendimiento">
                    <span>Rendimiento</span>
                    <strong>
                        ${calcularRendimiento(rendimiento)}
                    </strong>
                </div>
            </div>
            <div class="tarjeta-rendimiento-footer">
                <a
                    href="fuentes.html#${encodeURIComponent(rendimiento.fuenteId)}"
                    class="enlace-fuente"
                >
                    Ver fuente
                </a>
            </div>
        `;
        listaRendimientos.appendChild(tarjeta);
    });
}
// ==========================================
// CALCULAR TIEMPO POR UNIDAD
// ==========================================
function calcularRendimiento(rendimiento) {
    const resultado =
        rendimiento.tiempo / rendimiento.cantidadProduccion;
    return `${Number(resultado.toFixed(3))} ${rendimiento.unidadTiempo}/${rendimiento.unidadProduccion}`;
}
// ==========================================
// BUSCADOR
// ==========================================
function filtrarRendimientos() {
    const busqueda = buscadorRendimientos.value
        .toLowerCase()
        .trim();
    const resultados = rendimientosOrdenados.filter(rendimiento => {
        return (
            rendimiento.id.toLowerCase().includes(busqueda) ||
            rendimiento.nombre.toLowerCase().includes(busqueda) ||
            rendimiento.descripcion.toLowerCase().includes(busqueda) ||
            rendimiento.categoria.toLowerCase().includes(busqueda) ||
            rendimiento.tipoObrero.toLowerCase().includes(busqueda)
        );
    });
    mostrarRendimientos(resultados);
}
// ==========================================
// INICIALIZACIÓN
// ==========================================
const rendimientosOrdenados = ordenarRendimientos(rendimientos);
mostrarRendimientos(rendimientosOrdenados);
buscadorRendimientos.addEventListener(
    "input",
    filtrarRendimientos
);