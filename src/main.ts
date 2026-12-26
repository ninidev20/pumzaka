import { mount } from 'svelte';
import './estilo.css';
import { diccionario, idiomaDe, traducir } from './idiomas/idioma';
import App from './interfaz/App.svelte';
import { cargarAjustes } from './juego/ajustes';

const idioma = (document.documentElement.lang = idiomaDe(cargarAjustes().idioma));
mount(App, { target: document.getElementById('app')! });
if (idioma !== 'es') {
	const va = () => void diccionario().then((d) => traducir(document.documentElement, d));
	if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', va); else va();
}
