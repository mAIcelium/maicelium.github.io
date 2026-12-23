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

## Contenido

La web estática incluye la historia en español e inglés, el vídeo en español y las escenas animadas. No requiere compilación, claves ni servidor de aplicaciones. Mantén las rutas relativas de todos los archivos.

Los tres casos de PostgreSQL, Redis y CPU están guionizados en `docs/app.js`. Las métricas son ficticias. La demo ilustra cómo nacerían las Hyphae temporales y qué registrarían en Substrate. No ejecuta agentes reales ni se conecta a producción.

El vídeo optimizado está en `docs/demo.mp4`. Para enlazarlo desde el README del repositorio puedes utilizar `[Ver la demo de mAIcelium](docs/demo.mp4)`.
