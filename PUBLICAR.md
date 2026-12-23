# mAIcelium · Hyphae emergentes

## Probar en local

Descomprime el ZIP y, desde la carpeta que contiene este archivo, ejecuta el siguiente comando.

```sh
python3 -m http.server 8080 --directory docs
```

Abre [la portada](http://localhost:8080/) o entra directamente en [el simulador](http://localhost:8080/#simulador). Usa la rueda del ratón, desliza el dedo o elige un capítulo. Pulsa sobre cada agente señalado para ver qué ha descubierto.

## Publicar en GitHub Pages

1. Abre o crea el repositorio de organización `mAIcelium/maicelium.github.io`.
2. Copia la carpeta `docs` completa en la raíz del repositorio. Debe quedar `docs/index.html`. Si ya hay una web, conserva una copia antes de sustituirla. Para mantener ambas, puedes poner el contenido de esta carpeta en `docs/hyphae/` y conservar la portada anterior.
3. Revisa los cambios, incluye el fichero oculto `.nojekyll` y sube el commit a `main`.
4. En **Settings → Pages → Build and deployment**, elige **Deploy from a branch**, selecciona **main** y **/docs** y pulsa **Save**.
5. Cuando termine el despliegue, abre [la web de la organización](https://maicelium.github.io/) o [la versión secundaria](https://maicelium.github.io/hyphae/) si has conservado la portada anterior.

[Guía de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Probar la reutilización de Hyphae

Entra directamente en [el capítulo de facturación](http://localhost:8080/#reactivacion) y pulsa **Simular esta alerta**. La demo recoge las dos Hyphae registradas durante el caso de pedidos. Ante la nueva alerta se reactivan para investigar una causa distinta.

También puedes empezar desde el [simulador](http://localhost:8080/#simulador).

1. Si quieres empezar desde cero, abre **Registro** y pulsa **Vaciar registro de la demo** si ya contiene Hyphae.
2. Elige la API de pedidos y pulsa **Simular incidencia**. Al terminar, PostgreSQL y Validación quedan disponibles. **Ver resultado** permite saltar al final de la prueba.
3. Pulsa **Probar facturación**. La red reutiliza ambas Hyphae. Puedes inspeccionarlas pulsando los nodos dorados. El registro mostrará dos usos por cada una cuando se complete el caso.
4. Prueba los fallos de caché del catálogo o el límite de CPU. La red crea la especialidad que le falta y reutiliza Validación.

## Contenido

La web estática incluye la historia en español e inglés, el vídeo de 1 min 40 s en español y las escenas animadas. No requiere compilación, claves ni servidor de aplicaciones. Mantén las rutas relativas de todos los archivos.

Los cuatro casos se definen en `docs/app.js`. Las métricas son ficticias. La demo representa la memoria de diagnósticos de Substrate y el registro de Hyphae reutilizables del Core. No ejecuta agentes reales ni se conecta a producción.

El registro del simulador conserva la especialidad, su caso de origen y el número de usos en `localStorage` con la clave `maicelium.simulator.hyphae.v1`. Es local a cada navegador y origen web. Si el almacenamiento está bloqueado, solo dura mientras la página siga abierta.

El vídeo optimizado está en `docs/demo.mp4`. Para enlazarlo desde el README del repositorio puedes utilizar `[Ver la demo de mAIcelium](docs/demo.mp4)`.
