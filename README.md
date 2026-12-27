# Spin Johnny Spin

Juego infinito en pixel art: Johnny corre alrededor de un planeta que encoge cada 10 segundos.
Se juega en https://play.mcbridge.pro/spinjohnnyspin

- `src/juego.html`: el código del juego. Los ajustes de dificultad están al principio del script.
- `build.py`: genera `index.html`, el juego en un solo archivo, y la copia para las pruebas.
- `pruebas/`: robots que juegan solos (`node bot4.js <mundo 0-6> [m]`) y prueba con teclado y toque (`node real.js`). Necesitan Playwright.
- `imagenes/`: genera la portada y la imagen para compartir.
- `deploy.py`: publica en Play sin tocar los demás juegos. Necesita el token en `../.env.local`, que nunca se sube, y `../whichpokemon/deploy.py`.

Las letras son Pixelify Sans y Press Start 2P, con licencia OFL.
