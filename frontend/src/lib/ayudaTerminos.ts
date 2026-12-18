export const TERMINOS_AYUDA = {
  onchainid: {
    etiqueta: "ONCHAINID",
    resumen: "Identidad del inversor en la cadena, separada de su wallet.",
  },
  claim: {
    etiqueta: "Claim",
    resumen: "Sello de KYC firmado por un Trusted Issuer y guardado en la identidad.",
  },
  "identity-registry": {
    etiqueta: "Identity Registry",
    resumen: "Registro común de inversores: wallet, identidad y país.",
  },
  compliance: {
    etiqueta: "Compliance",
    resumen: "Reglas del token: países, saldo máximo y tope de inversores.",
  },
  "trex-factory": {
    etiqueta: "TREX Factory",
    resumen: "Contrato que despliega el token y la suite de un fideicomiso.",
  },
  supply: {
    etiqueta: "Supply",
    resumen: "Tokens emitidos que siguen en circulación.",
  },
  "wei-decimales": {
    etiqueta: "Wei y decimales",
    resumen: "El contrato guarda enteros. 1 token son 10^18 unidades si hay 18 decimales.",
  },
} as const;

export type TerminoAyuda = keyof typeof TERMINOS_AYUDA;

export function esTerminoAyuda(value: string): value is TerminoAyuda {
  return value in TERMINOS_AYUDA;
}
