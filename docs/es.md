# StreamLabs

Medidores de agua StreamLabs: consumo diario, mensual y anual, y modo ausente de cada vivienda.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **StreamLabs** y pulse **Instalar**. Espere a que arranque el contenedor.

## Configuración

Cree una clave API en su cuenta StreamLabs, péguela en el campo **Clave API** de la integración y guarde. El botón **Probar la conexión StreamLabs** la comprueba. El intervalo de actualización (de 60 s a 1 h, 5 min por defecto) fija la frecuencia de lectura del consumo en la nube de StreamLabs.

## Uso

Busque dispositivos: cada vivienda (ubicación) de su cuenta se convierte en un dispositivo con su consumo diario, mensual y anual en litros (la API de StreamLabs da galones, convertidos por usted) y un interruptor **Modo ausente** que activa la vigilancia de fugas. La integración necesita Internet: todo pasa por la nube de StreamLabs.

## Escenas y paneles

- Disparador **Modo ausente modificado**: se emite cuando cambia el modo de una vivienda (filtros vivienda y modo; variables `mode`, `location`).
- Acción **Ajustar el modo ausente**: pone una vivienda en casa o ausente.
- Acción **Actualizar el consumo de agua**: lee el consumo ahora (salidas: litros de hoy y del mes).
- Widget **Consumo de agua**: consumo diario y mensual en directo, modo de cada vivienda y un botón para cambiarlo.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-streamlabs/issues).
