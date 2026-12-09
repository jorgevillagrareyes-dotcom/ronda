// Escribe directamente en la bóveda para simular daños.
export function put(clave: string, valor: unknown): Promise<void> {
  return new Promise((resolver, rechazar) => {
    const pedido = indexedDB.open("ronda", 1);
    pedido.onsuccess = () => {
      const tx = pedido.result.transaction("boveda", "readwrite");
      tx.objectStore("boveda").put(valor, clave);
      tx.oncomplete = () => {
        pedido.result.close();
        resolver();
      };
      tx.onerror = () => rechazar(tx.error);
    };
    pedido.onerror = () => rechazar(pedido.error);
  });
}
