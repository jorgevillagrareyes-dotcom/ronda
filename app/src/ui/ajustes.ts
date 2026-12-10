// Ajustes: respaldo cifrado, traspasos recibidos, plantillas, PIN, egresados y borrado.

import * as almacen from "../db/almacen";
import { cambiarPlazoEgresados, diaHospitalizacion, fechaDeBorrado, listarSala, PLAZOS_EGRESADOS, plazoEgresados } from "../dominio/episodios";
import { fechaIndice, totalPaginas } from "../dominio/laficha";
import { hoy } from "../dominio/comun";
import { sobreATexto } from "../seguridad/cripto";
import { aviso, campo, fechaCorta, h, mensajeDeError, vaciar } from "./dom";
import { seccionPlantillas } from "./indicaciones";
import { recibir } from "./traspaso";

export const CLAVE_ULTIMO_RESPALDO = "ronda-ultimo-respaldo";

export async function descargarRespaldo(): Promise<void> {
  const texto = sobreATexto(await almacen.sobreDeRespaldo());
  const archivo = new Blob([texto], { type: "application/json" });
  const enlace = h("a", { href: URL.createObjectURL(archivo), download: `ronda-respaldo-${hoy()}.ronda` });
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(enlace.href);
  localStorage.setItem(CLAVE_ULTIMO_RESPALDO, new Date().toISOString());
  aviso("Respaldo descargado. Se abre con tu PIN actual.");
}

export function diasDesdeRespaldo(): number | null {
  const ultimo = localStorage.getItem(CLAVE_ULTIMO_RESPALDO);
  if (!ultimo) return null;
  return Math.floor((Date.now() - Date.parse(ultimo)) / 86_400_000);
}

export function dibujarAjustes(contenedor: HTMLElement): void {
  const dias = diasDesdeRespaldo();
  const actual = h("input", { type: "password", inputmode: "numeric", autocomplete: "current-password", required: true, minlength: 6, maxlength: 12 });
  const nuevo = h("input", { type: "password", inputmode: "numeric", autocomplete: "new-password", required: true, minlength: 6, maxlength: 12 });
  vaciar(
    contenedor,
    h(
      "div",
      { class: "ajustes" },
      h("a", { href: "#/", class: "ficha__volver" }, "← Mi sala"),
      h("h1", { class: "titulo-seccion" }, "Ajustes"),
      h(
        "section",
        { class: "bloque" },
        h("h2", {}, "Respaldo"),
        h(
          "p",
          {},
          "Tus pacientes viven solo en este dispositivo. Si lo pierdes o borras el navegador sin respaldo, se pierden. El respaldo es un archivo cifrado con tu PIN: guárdalo donde quieras.",
        ),
        h("p", { class: dias === null || dias > 2 ? "alerta" : "tenue" }, dias === null ? "Aún no has descargado un respaldo." : `Último respaldo hace ${dias === 0 ? "menos de un día" : `${dias} días`}.`),
        h("button", { type: "button", class: "boton boton--primario", onclick: () => descargarRespaldo().catch((e) => aviso(mensajeDeError(e), "error")) }, "Descargar respaldo"),
      ),
      h(
        "section",
        { class: "bloque" },
        h("h2", {}, "Recibir un paciente"),
        h("p", {}, "Si otro integrante te entrega un paciente, abre aquí el archivo con el código que te dictó."),
        h("button", { type: "button", class: "boton", onclick: recibir }, "Recibir traspaso"),
      ),
      seccionPlantillas(),
      h(
        "section",
        { class: "bloque" },
        h("h2", {}, "Cambiar PIN"),
        h(
          "form",
          {
            class: "formulario",
            onsubmit: async (ev: Event) => {
              ev.preventDefault();
              try {
                await almacen.cambiarPin(actual.value, nuevo.value);
                actual.value = nuevo.value = "";
                aviso("PIN cambiado. Los respaldos anteriores siguen abriéndose con el PIN anterior.");
              } catch (error) {
                aviso(mensajeDeError(error), "error");
              }
            },
          },
          h("div", { class: "formulario__fila" }, campo("PIN actual", actual), campo("PIN nuevo", nuevo)),
          h("div", { class: "formulario__acciones" }, h("button", { type: "submit", class: "boton" }, "Cambiar PIN")),
        ),
      ),
      seccionEgresados(),
      h(
        "section",
        { class: "bloque" },
        h("h2", {}, "Acerca de"),
        h("p", {}, `Ronda ${__VERSION__}. Índice de laficha: ${totalPaginas} resúmenes, generado el ${fechaCorta(fechaIndice)}.`),
        h("p", { class: "tenue" }, "Ronda organiza y recuerda; no diagnostica ni prescribe. La decisión clínica es del médico tratante. No reemplaza la ficha clínica oficial."),
      ),
      h(
        "section",
        { class: "bloque" },
        h("h2", {}, "Borrar todo"),
        h("p", {}, "Elimina para siempre todos los pacientes de este dispositivo."),
        h(
          "button",
          {
            type: "button",
            class: "boton boton--peligro",
            onclick: async () => {
              if (prompt("Escribe BORRAR para eliminar todos los pacientes de este dispositivo.") !== "BORRAR") return;
              await almacen.borrarTodo();
              location.hash = "";
              location.reload();
            },
          },
          "Borrar todo",
        ),
      ),
    ),
  );
}

function seccionEgresados(): HTMLElement {
  const egresados = listarSala(almacen.base(), "dia", ["ALTA", "ANULADO", "ENTREGADO"]).reverse();
  const plazo = plazoEgresados(almacen.base());
  const selector = h(
    "select",
    { "aria-label": "Días que se conservan los egresados" },
    ...PLAZOS_EGRESADOS.map((d) => h("option", { value: String(d), selected: d === plazo }, `${d} días`)),
  );
  selector.addEventListener("change", () => {
    almacen
      .cambiar((b) => cambiarPlazoEgresados(b, Number(selector.value)))
      .then(() => aviso(`Los egresados se conservarán ${selector.value} días.`))
      .catch((error: unknown) => aviso(mensajeDeError(error), "error"));
  });
  return h(
    "section",
    { class: "bloque", id: "egresados" },
    h("h2", {}, "Egresados"),
    h(
      "p",
      { class: "egresados__plazo" },
      "Se borran solos, con todo lo registrado, ",
      selector,
      " después de salir de la sala. Los respaldos que ya descargaste no cambian.",
    ),
    egresados.length
      ? h(
          "ul",
          { class: "lista-simple" },
          ...egresados.map((e) => {
            const dias = diaHospitalizacion(e);
            const borrado = fechaDeBorrado(e.egresado ?? e.actualizado.slice(0, 10), plazo);
            const detalle = [
              e.estado === "ANULADO" ? "Anulado" : e.estado === "ENTREGADO" ? "Entregado" : e.fecha_egreso ? `Alta ${fechaCorta(e.fecha_egreso)}` : "Alta",
              dias ? `${dias} días` : null,
              e.motivo,
              `se borra el ${fechaCorta(borrado)}`,
            ]
              .filter(Boolean)
              .join(" · ");
            return h("li", {}, h("a", { href: `#/p/${e.id}` }, e.alias), h("span", { class: "tenue" }, ` ${detalle}`));
          }),
        )
      : h("p", { class: "tenue" }, "Sin pacientes egresados."),
  );
}
