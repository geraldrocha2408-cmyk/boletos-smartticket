# Registro rápido · Smart Ticket en tiendas am:pm

## Cómo funciona
1. El cliente escanea el **cartel QR** en la fila → abre `index.html` en su celular.
2. Llena: nombre, apellido, DUI (se valida el dígito verificador), teléfono, correo (con aviso de espacio y corrector de errores tipo `gmial.com`), localidad y cantidad (máx. 6).
3. Recibe un **número de 5 dígitos** (y un QR de respaldo).
4. El cajero abre `caja.html`, escribe el número y le aparecen los datos **en el mismo orden que la pantalla de Smart Ticket** (Teléfono, Nombre, Apellido, Correo, DUI), con botón **Copiar** en cada uno.
5. El cajero cobra (si es tarjeta, en el POS de Smart Ticket) y pulsa **Atendido · siguiente cliente** (o Enter).

Los datos quedan en **tu propia Hoja de Google** (privada). Las páginas públicas no guardan nada; para ver datos en `caja.html` hace falta el **PIN de caja**. No existe ninguna lista pública de clientes.

Reglas que aplica solo: máximo **6 boletos por DUI** sumando todos sus registros; si el mismo DUI se registra dos veces sin pasar a caja, recibe el mismo número (no duplica). El cajero ve un aviso si el DUI tiene otros registros.

Si al cliente se le cae el internet, igual ve su QR: el cajero lo escanea (cámara o lector USB) y los datos aparecen sin base de datos.

---

## Paso 1 · Base de datos (Google Sheets) — 5 minutos
1. Entra a https://sheets.new (con la cuenta de Google que quieras usar) y ponle nombre, p. ej. **Registros Smart Ticket**.
2. Menú **Extensiones → Apps Script**.
3. Borra lo que aparece y pega todo el contenido de `google-apps-script/Codigo.gs`.
4. **Cambia el PIN** en la línea `var PIN_CAJA = "2026";` (usa uno que solo sepan los cajeros).
5. Guarda (💾). Arriba elige la función **configurar** y pulsa **Ejecutar** → acepta los permisos (Avanzado → Ir a… → Permitir).
6. **Implementar → Nueva implementación** → tipo **Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
   - **Implementar** → copia la **URL de la aplicación web** (termina en `/exec`).
7. Abre `js/config.js` y pega la URL entre las comillas de `API_URL: ""`.

> Si después cambias el código del script: **Implementar → Gestionar implementaciones → editar (lápiz) → Versión: Nueva → Implementar**. Así la URL no cambia.

## Paso 2 · Publicar con GitHub Desktop
1. GitHub Desktop → **File → Add local repository** → elige esta carpeta → si pregunta, **create a repository**.
2. **Commit to main** → **Publish repository** → **desmarca "Keep this code private"** (GitHub Pages gratis requiere repositorio público; el código no contiene datos de clientes ni el PIN).
3. En github.com, abre el repositorio → **Settings → Pages** → Source: **Deploy from a branch** → Branch **main** / **(root)** → Save.
4. En 1–2 minutos queda en: `https://TU-USUARIO.github.io/NOMBRE-REPO/`

## Paso 3 · Imprimir y repartir
- **Cartel para la fila:** `https://TU-USUARIO.github.io/NOMBRE-REPO/cartel.html` → Imprimir (tamaño carta). El QR apunta solo al formulario.
- **Cajeros:** `https://TU-USUARIO.github.io/NOMBRE-REPO/caja.html` → nombre de la caja + PIN. Ideal: abrir la caja y Smart Ticket lado a lado.

## Usarlo en otro evento
1. **Empieza en limpio:** en la Hoja de Google, cambia el nombre de la pestaña **Registros** (ej. "Registros Final dic 2026"). El sistema crea una pestaña nueva vacía con el siguiente registro. Así el límite de boletos por DUI arranca de cero.
2. **Opcional:** en `js/config.js` puedes poner el nombre del evento (`EVENTO`), sus localidades (`LOCALIDADES`, ej. `["General", "VIP"]`) y el máximo por persona (`MAX_BOLETOS`). Si cambias el máximo, cámbialo también en el Apps Script (`MAX_BOLETOS`).
3. Sube los cambios con GitHub Desktop. El cartel y los enlaces siguen siendo los mismos.

## Ver/descargar registros
Todo queda en la hoja **Registros** (código, fecha, datos, estado, caja que atendió, hora). Se puede filtrar o descargar como Excel.

## Archivos
| Archivo | Para qué |
|---|---|
| `index.html` | Formulario del cliente (celular) |
| `caja.html` | Búsqueda del cajero (requiere PIN) |
| `cartel.html` | Cartel imprimible con el QR |
| `js/config.js` | URL de la base de datos, datos del evento, localidades |
| `google-apps-script/Codigo.gs` | Código de la base de datos (va en Google, no se ejecuta en GitHub) |
