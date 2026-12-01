
// ============================================
// 1. CONFIGURACIÓN
// ============================================
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
const parametrosURL = new URLSearchParams(window.location.search);
const idProyecto = parametrosURL.get("id");
// ============================================
// 2. OBTENER PROYECTO
// ============================================
function obtenerProyecto() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    const proyectos = datos ? JSON.parse(datos) : [];
    return proyectos.find(proyecto => proyecto.id === idProyecto);
}
// ============================================
// 3. FORMATO DE DATOS
// ============================================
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
// ============================================
// 4. MOSTRAR DATOS DE OBRA
// ============================================
function mostrarDatosObra(proyecto) {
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
}
// ============================================
// 5. GENERAR TABLA DE SUBITEMS
// ============================================
function generarTablaSubitems(item) {
    let filas = "";
    let subtotal = 0;
    const subitems = Array.isArray(item.subitems)
        ? item.subitems
        : [];
    subitems.forEach(subitem => {
        const cantidad = Number(subitem.cantidad) || 0;
        // Solo mostrar subitems computados
        if (cantidad <= 0) return;
        const precioUnitario =
            Number(subitem.apu?.precioUnitario) || 0;
        const parcial = cantidad * precioUnitario;
        subtotal += parcial;
        filas += `
            <tr>
                <td>${escaparHTML(subitem.codigo)}</td>
                <td>
                    ${escaparHTML(subitem.descripcion)}
                </td>
                <td>${escaparHTML(subitem.unidad)}</td>
                <td class="numero">
                    ${cantidad.toLocaleString("es-AR")}
                </td>
                <td class="numero">
                    ${formatearMoneda(precioUnitario)}
                </td>
                <td class="numero">
                    ${formatearMoneda(parcial)}
                </td>
            </tr>
            ${subitem.observaciones ? `
                <tr class="fila-observacion">
                    <td colspan="6">
                        <strong>Observaciones:</strong>
                        ${escaparHTML(subitem.observaciones)}
                    </td>
                </tr>
            ` : ""}
        `;
    });
    return {
        filas,
        subtotal
    };
}
// ============================================
// 6. GENERAR CONTENIDO POR RUBROS
// ============================================
function generarContenido(computo) {
    const contenido = document.getElementById("contenido-computo");
    contenido.innerHTML = "";
    // Agrupar elementos por rubro
    const rubros = new Map();
    computo.forEach(item => {
        const rubroId = item.rubroId.slice(-2) || "SIN-RUBRO";
        const rubroNombre = item.rubroNombre || "Sin rubro";
        if (!rubros.has(rubroId)) {
            rubros.set(rubroId, {
                id: rubroId,
                nombre: rubroNombre,
                items: []
            });
        }
        rubros.get(rubroId).items.push(item);
    });
    let totalGeneral = 0;
    rubros.forEach(rubro => {
        let contenidoRubro = "";
        let subtotalRubro = 0;
        rubro.items.forEach(item => {
            const resultado = generarTablaSubitems(item);
            // No mostrar ítems sin subítems computados
            if (resultado.subtotal <= 0) return;
            subtotalRubro += resultado.subtotal;
            contenidoRubro += `
                <section class="bloque-item">
                    <div class="encabezado-item">
                        <span>
                            ${escaparHTML(item.codigo)}
                        </span>
                        <strong>
                            ${escaparHTML(item.descripcion)}
                        </strong>
                        <span class="subtotal-item">
                            ${formatearMoneda(resultado.subtotal)}
                        </span>
                    </div>
                    <table class="tabla-computo">
                        <thead>
                            <tr>
                                <th>Código</th>
                                <th>Descripción</th>
                                <th>Unidad</th>
                                <th class="numero">Cantidad</th>
                                <th class="numero">Costo unitario</th>
                                <th class="numero">Importe parcial</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${resultado.filas}
                        </tbody>
                    </table>
                </section>
            `;
        });
        if (subtotalRubro <= 0) return;
        totalGeneral += subtotalRubro;
        const bloqueRubro = document.createElement("section");
        bloqueRubro.className = "bloque-rubro";
        bloqueRubro.innerHTML = `
            <div class="encabezado-rubro">
                <div>
                    <span>${escaparHTML(rubro.id)}</span>
                    <h3>${escaparHTML(rubro.nombre)}</h3>
                </div>
                <strong>
                    ${formatearMoneda(subtotalRubro)}
                </strong>
            </div>
            ${contenidoRubro}
        `;
        contenido.appendChild(bloqueRubro);
    });
    document.getElementById("total-general").textContent =
        formatearMoneda(totalGeneral);
}
// ============================================
// 7. INICIALIZAR DOCUMENTO
// ============================================
function iniciarDocumento() {
    const proyecto = obtenerProyecto();
    if (!proyecto) {
        /*La conexion esta rarisima aca*/
        document.getElementById("documento-pdf-2").innerHTML =
            "<h2>No se encontró el proyecto solicitado.</h2>";
        return;
    }
    const computo = Array.isArray(proyecto.computo)
        ? proyecto.computo
        : [];
    mostrarDatosObra(proyecto);
    generarContenido(computo);
}
// ============================================
// 8. IMPRIMIR DOCUMENTO
// ============================================
document.getElementById("btn-imprimir").addEventListener("click", () => {
    window.print();
});
// INICIAR
iniciarDocumento();
