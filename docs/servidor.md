# Montar el servidor

Una sola máquina entrega la página, las partidas y las cuentas. Con 64 jugadores simulados usa cerca de 11 % de un núcleo y 145 MB.

## Primera vez (Ubuntu o Debian, x86 o ARM)
```sh
curl -fsSL https://bun.sh/install | bash && sudo install ~/.bun/bin/bun /usr/local/bin/bun
sudo useradd --system --home /var/lib/pumzaka pumzaka
sudo git clone https://github.com/ninidev20/pumzaka /opt/pumzaka && cd /opt/pumzaka
sudo bun install --frozen-lockfile && sudo bun run build
sudo cp despliegue/pumzaka.env.ejemplo /etc/pumzaka.env     # y ajústalo
sudo cp despliegue/*.service despliegue/*.timer /etc/systemd/system/
sudo systemctl enable --now pumzaka pumzaka-respaldo.timer
sudo cp despliegue/Caddyfile /etc/caddy/Caddyfile           # con tu dominio
```
Las llaves de las cuentas quedan amarradas al dominio. **Escoge el dominio antes de abrir**: si cambia, nadie puede entrar con su llave.

## Actualizar
`git pull && bun install --frozen-lockfile && bun run build && sudo systemctl restart pumzaka`

Al reiniciar, lo ganado se guarda y la gente sigue su partida contra bots en su propio aparato. Las partidas de liga se anulan sin quitarle puntos a nadie.

## Copias de seguridad
Salen solas cada seis horas y duran 14 días. Cada una se abre y se revisa antes de darla por buena. Bájalas a otra máquina: una copia que vive en el mismo disco se pierde con él.

- Revisar una: `bun herramientas/respaldo.ts revisa copias/cuentas-….db.gz`
- Quien borra su cuenta desaparece también de las copias a los 14 días.

## Mudarse a otra máquina
1. Monta la nueva como arriba, sin arrancarla.
2. En la vieja: `sudo systemctl stop pumzaka` y saca una copia.
3. En la nueva: `bun herramientas/respaldo.ts restaura cuentas-….db.gz /var/lib/pumzaka/cuentas.db`, con `pumzaka` de dueño.
4. Arráncala y mueve el dominio.

Este camino se ensaya solo en cada cambio: `pruebas/mudanza.test.ts` monta dos servidores, muda las cuentas y confirma que la sesión, las llaves y el progreso siguen ahí.

## Enterarse si se cae
Desde otra máquina: `SALUD=https://tu-dominio/salud AVISAR_A=<webhook> bun herramientas/vigila.ts`. Avisa a las dos fallas seguidas (un minuto), cuando va lento y cuando vuelve.
