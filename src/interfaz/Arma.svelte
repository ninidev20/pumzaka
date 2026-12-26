<script lang="ts">
	// Siluetas en cuadritos de cada arma: salen en la lista de armas y en quién eliminó a quién.
	let { n, alto = 18 }: { n: string; alto?: number } = $props();
	const D: Record<string, string[]> = {
		metralleta: ['      ##  #     ', '  #############.', '##############  ', '#  ####  ##     ', '#   ## # ##     ', '       # ##     ', '         #      '],
		sniper: ['      ######       ', '       ####        ', '  #################', '###########        ', '####  ## #         ', '##     #           ', '                   '],
		bazuca: ['##            ##', '################', '################', '##  ########  ##', '     ##  ##     ', '     ##  ##     ', '                '],
		rifle: ['      ###           ', '     ## ##          ', '####################', '#################   ', '###  ## ##          ', '     #  ##          ', '        ##          '],
		escopeta: ['                    ', '    ################', '  #################.', ' ######  #######    ', '#### #              ', '###                 ', '                    '],
		pistola: ['           ', ' ##########', ' ##########', '  ####  #  ', '  ### ##   ', '  ###      ', '  ###      '],
		granada: ['   ##   ', '  ####  ', ' ###### ', '########', '########', ' ###### ', '  ####  '],
		canon: ['          #######   ', '      ##############', '  ##########        ', '################    ', '#################   ', ' # ## ## ## ## #    ', '  #############     '],
		atropello: ['     ######         ', '    ##   ###        ', ' ################## ', '####################', '####################', '  ####       ####   ', '   ##         ##    '],
		agua: ['    ##    ', '   ####   ', '  ######  ', ' ######## ', ' ####  ## ', '  ######  ', '   ####   ']
	};
	const f = $derived(D[n] ?? D.metralleta), w = $derived(f[0].length);
	const d = $derived(f.flatMap((r, y) => [...r.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`)).join(''));
</script>

<svg viewBox="0 0 {w} {f.length}" height={alto} width={(alto * w) / f.length} shape-rendering="crispEdges" aria-hidden="true"><path {d} fill="currentColor" /></svg>

<style>svg { display: block; flex: none; }</style>
