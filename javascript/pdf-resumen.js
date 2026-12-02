const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
// 1. OBTENER ID DEL PROYECTO
const parametrosURL = new URLSearchParams(window.location.search);
const idProyecto = parametrosURL.get("id");
// 2. OBTENER PROYECTO
function obtenerProyecto() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    const proyectos = datos ? JSON.parse(datos) : [];
    return proyectos.find(proyecto => proyecto.id === idProyecto);
}
// 3. FORMATEAR VALORES
function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caracter => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caracter]);
}
// 4. CALCULAR RESUMEN POR RUBROS
function calcularResumen(proyecto) {
    const rubros = new Map();
    let costoTotal = 0;
    let cantidadSubitems = 0;
    const computo = Array.isArray(proyecto.computo)
        ? proyecto.computo
        : [];
    computo.forEach(item => {
        const rubroId = item.rubroId || "SIN-RUBRO";
        const rubroNombre = item.rubroNombre || "Sin rubro";
        if (!rubros.has(rubroId)) {
            rubros.set(rubroId, {
                id: rubroId,
                nombre: rubroNombre,
                costo: 0
            });
        }
        const rubro = rubros.get(rubroId);
        const subitems = Array.isArray(item.subitems)
            ? item.subitems
            : [];
        subitems.forEach(subitem => {
            const cantidad = Number(subitem.cantidad) || 0;
            const precioUnitario =
                Number(subitem.apu?.precioUnitario) || 0;
            if (cantidad <= 0) return;
            const parcial = cantidad * precioUnitario;
            rubro.costo += parcial;
            costoTotal += parcial;
            cantidadSubitems++;
        });
    });
    const resumenRubros = Array.from(rubros.values())
        .filter(rubro => rubro.costo > 0);
    resumenRubros.forEach(rubro => {
        rubro.incidencia = costoTotal > 0
            ? (rubro.costo / costoTotal) * 100
            : 0;
    });
    return {
        costoTotal,
        cantidadSubitems,
        resumenRubros
    };
}
// 5. MOSTRAR DATOS DE LA OBRA
function mostrarDatosObra(proyecto, resumen) {
    document.getElementById("nombre-obra").textContent =
        proyecto.nombre || "Sin nombre";
    document.getElementById("comitente-obra").textContent =
        proyecto.comitente || "-";
    document.getElementById("ubicacion-obra").textContent =
        proyecto.ubicacion || "-";
    document.getElementById("superficie-obra").textContent =
        proyecto.superficie
            ? `${proyecto.superficie} m²`
            : "-";
    document.getElementById("fecha-obra").textContent =
        proyecto.fecha || "-";
    document.getElementById("pie-nombre-obra").textContent =
        proyecto.nombre || "";
    document.getElementById("costo-total").textContent =
        formatearMoneda(resumen.costoTotal);
    document.getElementById("total-tabla").textContent =
        formatearMoneda(resumen.costoTotal);
    document.getElementById("cantidad-subitems").textContent =
        resumen.cantidadSubitems;
    const superficie = Number(proyecto.superficie) || 0;
    document.getElementById("costo-m2").textContent =
        superficie > 0
            ? formatearMoneda(resumen.costoTotal / superficie)
            : "No disponible";
    // Descripción opcional
    if (proyecto.descripcion) {
        document.getElementById("seccion-descripcion").hidden = false;
        document.getElementById("descripcion-obra").textContent =
            proyecto.descripcion;
    }
}
// 6. MOSTRAR TABLA DE RUBROS
function mostrarRubros(resumen) {
    const cuerpo = document.getElementById("cuerpo-rubros");
    cuerpo.innerHTML = "";
    resumen.resumenRubros.forEach(rubro => {
        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td>${escaparHTML(rubro.id.slice(-2))}</td>
            <td>${escaparHTML(rubro.nombre)}</td>
            <td class="alinear-derecha">
                ${formatearMoneda(rubro.costo)}
            </td>
            <td class="alinear-derecha">
                ${rubro.incidencia.toFixed(2)} %
            </td>
        `;
        cuerpo.appendChild(fila);
    });
}
// 7. INICIALIZAR DOCUMENTO
function iniciarDocumento() {
    const proyecto = obtenerProyecto();
    if (!proyecto) {
        document.getElementById("documento-pdf").innerHTML =
            "<h2>No se encontró el proyecto solicitado.</h2>";
        return;
    }
    const resumen = calcularResumen(proyecto);
    mostrarDatosObra(proyecto, resumen);
    mostrarRubros(resumen);
}
// 8. IMPRIMIR / GUARDAR COMO PDF
document.getElementById("btn-imprimir").addEventListener("click", () => {
    window.print();
});
iniciarDocumento();
