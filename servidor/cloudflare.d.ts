// Lo poco de Cloudflare que usa `nube.ts`. Sus tipos completos chocan con los de Bun y los del navegador.
interface EnchufeNube extends WebSocket { accept(): void }
interface EspacioNube<T> { getByName(nombre: string): { [K in keyof T]: T[K] extends (...a: infer A) => infer R ? (...a: A) => Promise<Awaited<R>> : never } & { fetch(r: Request): Promise<Response> } }
declare const WebSocketPair: { new (): { 0: EnchufeNube; 1: EnchufeNube } };
declare module 'cloudflare:workers' {
	export class DurableObject<E = unknown> { protected ctx: { id: { name?: string }; waitUntil(p: Promise<unknown>): void }; protected env: E; constructor(ctx: unknown, env: E); }
}
