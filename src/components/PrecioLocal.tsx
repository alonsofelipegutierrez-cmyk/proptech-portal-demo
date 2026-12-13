import React, { useEffect, useState } from 'react';
import { getConversionAutomatica, formatearPrecioLocal } from '../lib/geoCurrency';

/**
 * Muestra, debajo de un precio en UF, su equivalente automático en la
 * moneda del país del visitante (detectado solo, sin preguntarle nada).
 *
 * Si el visitante es de Chile, o no se pudo determinar su país/moneda,
 * este componente simplemente no muestra nada -- el resto del precio
 * (UF + CLP/USD que ya existía) se ve igual que siempre.
 */
export default function PrecioLocal({ montoUF, className }: { montoUF: number; className?: string }) {
  const [texto, setTexto] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    getConversionAutomatica().then((datos) => {
      if (vivo && datos) setTexto(formatearPrecioLocal(montoUF, datos));
    });
    return () => { vivo = false; };
  }, [montoUF]);

  if (!texto) return null;
  return <span className={className}>≈ {texto}</span>;
}
