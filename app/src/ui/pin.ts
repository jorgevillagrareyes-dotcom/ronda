// Pantalla de PIN: crear la base la primera vez, o desbloquearla.

import * as almacen from "../db/almacen";
import * as boveda from "../db/boveda";
import { PinIncorrecto, textoASobre } from "../seguridad/cripto";
import { aviso, campo, h, mensajeDeError, vaciar } from "./dom";

const ESPERA_TRAS_FALLOS = [0, 0, 0, 5, 15, 30, 60]; // segundos, según intentos fallidos

function controlPin(nombre: string, autocompletar: string): HTMLInputElement {
  return h("input", {
    name: nombre,
    type: "password",
    inputmode: "numeric",
    pattern: "\\d*",
    autocomplete: autocompletar,
    minlength: 6,
    maxlength: 12,
    required: true,
    class: "pin",
  });
}

export async function mostrarPin(raiz: HTMLElement, alAbrir: () => void): Promise<void> {
  const existe = await boveda.existe();
  const contenido = existe ? desbloquear(alAbrir) : primeraVez(alAbrir);
  vaciar(
    raiz,
    h(
      "main",
      { class: "bloqueo" },
      h(
        "div",
        { class: "bloqueo__tarjeta" },
        h("img", { src: `${import.meta.env.BASE_URL}iconos/icono.svg`, alt: "", class: "bloqueo__icono", width: 56, height: 56 }),
        h("h1", { class: "bloqueo__titulo" }, "Ronda"),
        h("p", { class: "bloqueo__lema" }, "Gestión del paciente hospitalizado"),
        contenido,
      ),
    ),
  );
  raiz.querySelector<HTMLInputElement>("input")?.focus();
}

function desbloquear(alAbrir: () => void): HTMLElement {
  let fallos = Number(sessionStorage.getItem("ronda-fallos") ?? 0);
  const pin = controlPin("pin", "current-password");
  const boton = h("button", { type: "submit", class: "boton boton--primario boton--ancho" }, "Abrir");
  const formulario = h(
    "form",
    {
      class: "bloqueo__formulario",
      onsubmit: async (e: Event) => {
        e.preventDefault();
        boton.disabled = true;
        boton.textContent = "Abriendo…";
        try {
          await almacen.abrir(pin.value);
          sessionStorage.removeItem("ronda-fallos");
          const recuperada = almacen.copiaRecuperada();
          alAbrir();
          if (recuperada) aviso(`La última copia estaba dañada. Se abrió la del ${new Date(recuperada).toLocaleString("es-CL")}.`, "error");
        } catch (error) {
          pin.value = "";
          if (error instanceof PinIncorrecto) {
            fallos += 1;
            sessionStorage.setItem("ronda-fallos", String(fallos));
            const espera = ESPERA_TRAS_FALLOS[Math.min(fallos, ESPERA_TRAS_FALLOS.length - 1)] ?? 60;
            aviso(espera ? `PIN incorrecto. Espera ${espera} s para volver a intentar.` : "PIN incorrecto.", "error");
            if (espera) {
              window.setTimeout(() => {
                boton.disabled = false;
                boton.textContent = "Abrir";
              }, espera * 1000);
              boton.textContent = "Espera…";
              return;
            }
          } else {
            aviso(mensajeDeError(error), "error");
          }
          boton.disabled = false;
          boton.textContent = "Abrir";
          pin.focus();
        }
      },
    },
    campo("PIN", pin),
    boton,
  );
  return h(
    "div",
    {},
    formulario,
    h(
      "details",
      { class: "bloqueo__ayuda" },
      h("summary", {}, "¿Olvidaste el PIN?"),
      h(
        "p",
        {},
        "El PIN cifra tus pacientes y no se puede recuperar. Puedes restaurar un respaldo con el PIN con que lo guardaste, o borrar todo y empezar de nuevo.",
      ),
      h(
        "button",
        {
          type: "button",
          class: "boton boton--peligro",
          onclick: async () => {
            const confirmacion = prompt("Esto borra para siempre todos los pacientes de este dispositivo. Escribe BORRAR para confirmar.");
            if (confirmacion !== "BORRAR") return;
            await almacen.borrarTodo();
            location.reload();
          },
        },
        "Borrar todo y empezar de nuevo",
      ),
    ),
  );
}

function primeraVez(alAbrir: () => void): HTMLElement {
  const pin = controlPin("pin", "new-password");
  const repetir = controlPin("repetir", "new-password");
  const archivo = h("input", { type: "file", accept: ".ronda,application/json", class: "oculto" });
  const formulario = h(
    "form",
    {
      class: "bloqueo__formulario",
      onsubmit: async (e: Event) => {
        e.preventDefault();
        if (pin.value !== repetir.value) {
          aviso("Los PIN no coinciden.", "error");
          return;
        }
        try {
          await almacen.crear(pin.value);
          alAbrir();
        } catch (error) {
          aviso(mensajeDeError(error), "error");
        }
      },
    },
    h(
      "p",
      { class: "bloqueo__texto" },
      "Elige un PIN de 6 a 12 dígitos. Cifra a tus pacientes en este dispositivo: sin él nadie puede leerlos, y si lo olvidas no se puede recuperar.",
    ),
    campo("PIN nuevo", pin),
    campo("Repite el PIN", repetir),
    h("button", { type: "submit", class: "boton boton--primario boton--ancho" }, "Crear mi sala"),
  );
  archivo.addEventListener("change", async () => {
    const elegido = archivo.files?.[0];
    if (!elegido) return;
    const pinRespaldo = prompt("PIN con que se guardó ese respaldo:");
    if (!pinRespaldo) return;
    try {
      await almacen.restaurar(textoASobre(await elegido.text()), pinRespaldo);
      alAbrir();
      aviso("Respaldo restaurado. Desde ahora Ronda se abre con ese PIN.");
    } catch (error) {
      aviso(error instanceof PinIncorrecto ? "Ese PIN no abre el respaldo." : mensajeDeError(error), "error");
    }
  });
  return h(
    "div",
    {},
    formulario,
    h("p", { class: "bloqueo__alterno" }, h("button", { type: "button", class: "enlace", onclick: () => archivo.click() }, "Restaurar un respaldo"), archivo),
  );
}
