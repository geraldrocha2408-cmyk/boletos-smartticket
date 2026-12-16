/* ============================================================
   CONFIGURACIÓN — lo único que hay que editar
   ============================================================ */
window.CONFIG = {
  // Pega aquí la URL de la "Aplicación web" de Google Apps Script
  // (termina en /exec). Mira LEEME.md, paso 1.
  API_URL: "https://script.google.com/macros/s/AKfycby_J_h5xzUBNB_H-yx4M9KS3XRCimmGzKSm5GjPHx8FDlg2Pg0v0FqG9XMhKKX_Fu0B/exec",

  // Textos generales (sirven para cualquier evento). Si quieres, pon el nombre del evento.
  EVENTO: {
    etiqueta: "Venta de boletos",
    titulo: "Compra tu boleto más rápido",
    subtitulo: "Boletos Smart Ticket en tiendas am:pm"
  },

  // Opcional: zonas/localidades del evento, ej. ["General", "VIP"]. Vacío = no se pregunta.
  LOCALIDADES: [],

  // Máximo de boletos por persona (cámbialo también en el Apps Script si lo modificas)
  MAX_BOLETOS: 6
};

/* ============================================================
   Utilidades compartidas (no hace falta tocarlas)
   ============================================================ */
window.Util = (function () {
  // DUI salvadoreño: 8 dígitos + dígito verificador
  function duiValido(dui) {
    var d = String(dui).replace(/\D/g, "");
    if (d.length !== 9 || /^0{9}$/.test(d)) return false;
    var suma = 0;
    for (var i = 0; i < 8; i++) suma += parseInt(d[i], 10) * (9 - i);
    return (10 - (suma % 10)) % 10 === parseInt(d[8], 10);
  }
  function formatoDui(v) {
    var d = String(v).replace(/\D/g, "").slice(0, 9);
    return d.length > 8 ? d.slice(0, 8) + "-" + d.slice(8) : d;
  }
  function formatoTel(v) {
    var d = String(v).replace(/\D/g, "").slice(0, 8);
    return d.length > 4 ? d.slice(0, 4) + "-" + d.slice(4) : d;
  }
  function telValido(v) {
    return /^[267]\d{7}$/.test(String(v).replace(/\D/g, ""));
  }
  var RX_CORREO = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
  var DOMINIOS = ["gmail.com", "hotmail.com", "outlook.com", "yahoo.com", "icloud.com",
    "live.com", "hotmail.es", "yahoo.es", "outlook.es", "msn.com", "me.com", "proton.me"];
  var ERRORES = {
    "gmial.com": "gmail.com", "gmai.com": "gmail.com", "gamil.com": "gmail.com", "gmal.com": "gmail.com",
    "gmail.co": "gmail.com", "gmail.con": "gmail.com", "gmail.cm": "gmail.com", "gmail.om": "gmail.com",
    "gnail.com": "gmail.com", "gmaill.com": "gmail.com", "gmail.es": "gmail.com", "g.mail.com": "gmail.com",
    "hotmal.com": "hotmail.com", "hotmial.com": "hotmail.com", "hotmai.com": "hotmail.com",
    "hotmail.co": "hotmail.com", "hotmail.con": "hotmail.com", "hormail.com": "hotmail.com", "hotamil.com": "hotmail.com",
    "yaho.com": "yahoo.com", "yahoo.co": "yahoo.com", "yahoo.con": "yahoo.com", "yahooo.com": "yahoo.com",
    "outlok.com": "outlook.com", "outllok.com": "outlook.com", "outlook.co": "outlook.com", "outlook.con": "outlook.com",
    "icloud.co": "icloud.com", "icoud.com": "icloud.com", "iclod.com": "icloud.com"
  };
  function distancia(a, b) {
    var m = [];
    for (var i = 0; i <= b.length; i++) m[i] = [i];
    for (var j = 0; j <= a.length; j++) m[0][j] = j;
    for (i = 1; i <= b.length; i++) for (j = 1; j <= a.length; j++)
      m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[j - 1] === b[i - 1] ? 0 : 1));
    return m[b.length][a.length];
  }
  // Devuelve un correo sugerido si el dominio parece mal escrito, o null
  function sugerirCorreo(correo) {
    var c = String(correo).trim().toLowerCase();
    var p = c.split("@");
    if (p.length !== 2 || !p[1]) return null;
    var dom = p[1];
    if (DOMINIOS.indexOf(dom) >= 0) return null;
    if (ERRORES[dom]) return p[0] + "@" + ERRORES[dom];
    if (dom.indexOf(".") < 0) {
      var sinPunto = DOMINIOS.filter(function (x) { return x.split(".")[0] === dom; })[0];
      if (sinPunto) return p[0] + "@" + sinPunto;
    }
    var mejor = null, dmin = 3;
    DOMINIOS.forEach(function (x) { var d = distancia(dom, x); if (d < dmin) { dmin = d; mejor = x; } });
    return mejor ? p[0] + "@" + mejor : null;
  }
  // Contenido del QR del cliente: el cajero lo puede escanear aunque no haya internet
  function armarQR(r) {
    return ["ST1", r.codigo, r.telefono, r.nombre, r.apellido, r.correo, r.tipoDoc, r.documento,
      r.localidad || "", r.cantidad || ""].map(function (x) { return String(x).replace(/\|/g, " "); }).join("|");
  }
  function leerQR(txt) {
    var p = String(txt).trim().split("|");
    if (p[0] !== "ST1" || p.length < 8) return null;
    return { codigo: p[1], telefono: p[2], nombre: p[3], apellido: p[4], correo: p[5],
      tipoDoc: p[6], documento: p[7], localidad: p[8] || "", cantidad: p[9] || "" };
  }
  // Llamada al backend (Google Apps Script). Content-type text/plain para evitar CORS preflight.
  function api(datos, ms) {
    var url = window.CONFIG.API_URL;
    if (!url) return Promise.reject(new Error("SIN_API"));
    var ctrl = window.AbortController ? new AbortController() : null;
    var t = ctrl ? setTimeout(function () { ctrl.abort(); }, ms || 15000) : null;
    return fetch(url, {
      method: "POST", body: JSON.stringify(datos), redirect: "follow",
      headers: { "Content-Type": "text/plain;charset=utf-8" }, signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { return r.json(); })
      .finally(function () { if (t) clearTimeout(t); });
  }
  function dibujarQR(el, texto, celda) {
    if (qrcode.stringToBytesFuncs && qrcode.stringToBytesFuncs["UTF-8"]) qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
    var q = qrcode(0, "M"); q.addData(texto); q.make();
    el.innerHTML = q.createSvgTag({ cellSize: celda || 6, margin: 2, scalable: true });
  }
  return { duiValido: duiValido, formatoDui: formatoDui, formatoTel: formatoTel, telValido: telValido,
    correoValido: function (c) { return RX_CORREO.test(String(c).trim()); }, sugerirCorreo: sugerirCorreo,
    armarQR: armarQR, leerQR: leerQR, api: api, dibujarQR: dibujarQR };
})();
