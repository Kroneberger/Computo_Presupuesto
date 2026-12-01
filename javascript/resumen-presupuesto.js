// ============================================
// RESUMEN DE PRESUPUESTO
// ============================================

// 1. CONFIGURACIÓN
const CLAVE_PROYECTOS = "computo_presupuesto_proyectos";
const parametrosURL = new URLSearchParams(window.location.search);
const idProyecto = parametrosURL.get("id");
// 2. OBTENER EL PROYECTO DESDE LOCALSTORAGE
function obtenerProyecto() {
    const datos = localStorage.getItem(CLAVE_PROYECTOS);
    const proyectos = datos ? JSON.parse(datos) : [];
    return proyectos.find(proyecto => proyecto.id === idProyecto);
}
// 3. ELEMENTOS HTML
const elementoPresupuestoTotal =
    document.getElementById("presupuesto-total-2");
const elementoSuperficie =
    document.getElementById("resumen-superficie");
const elementoCostoM2 =
    document.getElementById("resumen-costo-m2");
const elementoSubitemsComputados =
    document.getElementById("resumen-subitems-computados");
const cuerpoTabla =
    document.getElementById("cuerpo-resumen-presupuesto");
const totalTabla =
    document.getElementById("total-tabla-presupuesto");
const mensajeResumen =
    document.getElementById("mensaje-resumen-presupuesto");
// 4. FORMATEAR MONEDA
function formatearMoneda(valor) {
    return Number(valor || 0).toLocaleString("es-AR", {
        style: "currency",
        currency: "ARS",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}
// 5. CALCULAR EL RESUMEN POR RUBRO

function calcularResumen(proyecto) {
    let costoTotal = 0;
    let totalSubitemsComputados = 0;
    const items = Array.isArray(proyecto.computo)
        ? proyecto.computo
        : [];
    // Creamos un mapa para agrupar los costos por rubro
    const rubros = new Map();
    items.forEach(item => {
        // Identificamos el rubro al que pertenece el ítem
        const rubroId = item.rubroId;
        const rubroNombre = item.rubroNombre || "Sin rubro";
        // Si todavía no existe el rubro, lo incorporamos
        if (!rubros.has(rubroId)) {
            rubros.set(rubroId, {
                id: rubroId,
                nombre: rubroNombre,
                costo: 0,
                cantidadSubitems: 0
            });
        }
        const rubro = rubros.get(rubroId);
        const subitems = Array.isArray(item.subitems)
            ? item.subitems
            : [];
        subitems.forEach(subitem => {
            const cantidad = Number(subitem.cantidad) || 0;
            const precioUnitario = Number(
                subitem.apu?.precioUnitario
            ) || 0;
            if (cantidad > 0) {
                const precioParcial = cantidad * precioUnitario;
                rubro.costo += precioParcial;
                rubro.cantidadSubitems++;
                totalSubitemsComputados++;
            }
        });
    });
    // Convertimos el mapa en un array
    const resumenRubros = Array.from(rubros.values());
    // Calculamos el costo total
    resumenRubros.forEach(rubro => {
        costoTotal += rubro.costo;
    });
    // Calculamos la incidencia de cada rubro
    resumenRubros.forEach(rubro => {
        rubro.incidencia = costoTotal > 0
            ? (rubro.costo / costoTotal) * 100
            : 0;
    });
    return {
        costoTotal,
        totalSubitemsComputados,
        resumenRubros
    };
}
// 6. MOSTRAR LOS INDICADORES
function mostrarIndicadores(proyecto, resumen) {
    const superficie = Number(proyecto.superficie) || 0;
    elementoPresupuestoTotal.textContent = "";
    elementoPresupuestoTotal.textContent =
        formatearMoneda(resumen.costoTotal);
    elementoSuperficie.textContent =
        `${superficie.toLocaleString("es-AR")} m²`;
    elementoCostoM2.textContent =
        formatearMoneda(
            superficie > 0
                ? resumen.costoTotal / superficie
                : 0
        );
    elementoSubitemsComputados.textContent =
        resumen.totalSubitemsComputados;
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

// 7. MOSTRAR LA TABLA
// 7. MOSTRAR LA TABLA POR RUBRO

function mostrarTabla(resumen) {
    cuerpoTabla.innerHTML = "";
    resumen.resumenRubros.forEach(rubro => {
        // Omitimos rubros sin subítems computados
        if (rubro.cantidadSubitems === 0) return;
        const fila = document.createElement("tr");
        fila.innerHTML = `
            <td>${escaparHTML(rubro.id.slice(-2))}</td>
            <td>${escaparHTML(rubro.nombre)}</td>
            <td>${rubro.cantidadSubitems}</td>
            <td>${formatearMoneda(rubro.costo)}</td>
            <td>${rubro.incidencia.toFixed(2)} %</td>
        `;
        cuerpoTabla.appendChild(fila);
    });
    totalTabla.textContent =
        formatearMoneda(resumen.costoTotal);
    mensajeResumen.hidden =
        cuerpoTabla.children.length > 0;
}

// 8. INICIAR EL RESUMEN
function iniciarResumenPresupuesto() {
    const proyecto = obtenerProyecto();
    if (!proyecto) return;
    const resumen = calcularResumen(proyecto);
    mostrarIndicadores(proyecto, resumen);
    mostrarTabla(resumen);
}
iniciarResumenPresupuesto();
