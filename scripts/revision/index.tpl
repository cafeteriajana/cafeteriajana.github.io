<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <meta name="robots" content="noindex">
  <title>Revisión de fotos · Jana</title>
  <link rel="stylesheet" href="revision.css">
</head>
<body>
  <header class="cabecera">
    <h1>Revisión de fotos</h1>
    <p><a href="antes-despues.html">Antes y después: recorte con BiRefNet y mesa ampliada con IA →</a></p>
    <p>Toca una miniatura para elegir la principal. Arrastra la foto grande para moverla y usa − / + para el zoom. Marca cada producto como OK o Repetir foto y pulsa Guardar al final.</p>
  </header>
  <main id="productos"></main>
  <footer class="barra">
    <span id="cuenta" aria-live="polite"></span>
    <button type="button" id="guardar" class="boton boton-principal">Guardar</button>
  </footer>
  <p id="aviso" class="aviso" role="status" aria-live="polite" hidden></p>
  <script src="datos.js"></script>
  <script src="revision.js"></script>
</body>
</html>
