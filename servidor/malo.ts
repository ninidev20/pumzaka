/** Algo que la persona pidió y no se puede, dicho para ella y con su código de HTTP. */
export class Malo extends Error { constructor(readonly codigo: number, mensaje: string) { super(mensaje); } }
