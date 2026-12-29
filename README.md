# Spin Johnny Spin

Juego infinito en pixel art: Johnny corre alrededor de un planeta que encoge cada 10 segundos.
Se juega en https://play.mcbridge.pro/spinjohnnyspin

- `src/juego.html`: el código del juego. Los ajustes de dificultad están al principio del script.
- `build.py`: genera `index.html`, el juego en un solo archivo, y la copia para las pruebas.
- `pruebas/`: robots que juegan solos (`node bot4.js <mundo 0-6> [m]`) y prueba con teclado y toque (`node real.js`). Necesitan Playwright.
- `imagenes/`: genera la portada y la imagen para compartir.
- `servidor/api/`: funciones de Vercel que guardan los récords (`spinjohnnyspin-scores.js`) y registran las partidas (`spinjohnnyspin-plays.js`). La dirección de la base de datos se lee de `DATABASE_URL`, que nunca se sube.
- `deploy.py`: publica en Play sin tocar los demás juegos. Necesita el token en `../.env.local`, que nunca se sube, y `../whichpokemon/deploy.py`.

Las letras son Pixelify Sans y Press Start 2P, con licencia OFL.

## Datos

Los récords se firman con 3 letras y son comunes para todos. Cada partida se registra al empezar, al cambiar de mundo, al salir y al terminar, sin cookies, sin guardar la IP y sin saber si alguien vuelve otro día. A los 25 meses se borran los datos de la visita y quedan los resultados.

- `spinjohnnyspin_scores`: récords. `run_id` une con la partida.
- `spinjohnnyspin_plays`: una fila por partida. `world_n` es el número de planeta, `stage` el tamaño del planeta (1 a 4) y `killer` el obstáculo de la última vida. `ended` es falso si se dejó a medias o sigue en juego.

Las filas con `game = 'prueba'` son pruebas. Si el servicio no responde, o si se abre el archivo desde el disco, el juego funciona sin tabla.
