# Publicar en ninidev20.dev/pumzaka

Esto pone en la web la página que se juega **contra bots**. Las partidas en línea, las cuentas y las ligas no salen hasta montar el [servidor propio](servidor.md).

En la cuenta de Cloudflare de NiniDev20, **Workers & Pages → Create → Import a repository**, y elegir `ninidev20/pumzaka`:

| Campo | Valor |
|---|---|
| Nombre del Worker | `pumzaka` |
| Rama de producción | `main` |
| Build command | `bun run build:cf` |
| Deploy command | `bunx cf deploy` |

No lleva secretos. Desde ahí, cada fusión a `main` se publica sola.
