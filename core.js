(function (root) {
  const money = cents => new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const berlinDate = (date = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
  const weekday = date => new Date(date + 'T12:00:00Z').getUTCDay();
  function bookingError(date, time, now = new Date()) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date + 'T12:00:00Z')) || new Date(date + 'T12:00:00Z').toISOString().slice(0, 10) !== date) return 'Bitte wähle ein gültiges Datum.';
    if (date < berlinDate(now)) return 'Bitte wähle ein Datum ab heute.';
    if (weekday(date) === 1) return 'Montags haben wir Ruhetag. Wähle bitte einen anderen Tag.';
    const [hour, minute] = time.split(':').map(Number);
    const minutes = hour * 60 + minute;
    const last = weekday(date) === 0 ? 20 * 60 + 30 : 21 * 60;
    if (!/^\d{2}:\d{2}$/.test(time) || ![0, 30].includes(minute) || minutes < 11 * 60 || minutes > last) return 'Bitte wähle eine Uhrzeit innerhalb unserer Öffnungszeiten.';
    if (date === berlinDate(now)) {
      const current = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now).split(':').map(Number);
      if (minutes <= current[0] * 60 + current[1]) return 'Diese Uhrzeit liegt bereits in der Vergangenheit.';
    }
    return '';
  }
  const whatsapp = text => 'https://wa.me/493445201873?text=' + encodeURIComponent(text);
  function orderMessage(rows, details) {
    const lines = rows.map(({ item, quantity }) => `${quantity} × ${item.name} (${item.id}) — ${money(item.price * quantity)}`);
    const total = rows.reduce((sum, { item, quantity }) => sum + item.price * quantity, 0);
    return ['Hallo AN Sushibar, ich möchte eine Bestellung zur Abholung anfragen:', '', ...lines, '', 'Gesamt laut Speisekarte: ' + money(total), 'Name: ' + details.name.trim(), 'Gewünschte Abholung: ' + details.pickup.trim(), details.note.trim() ? 'Hinweise: ' + details.note.trim() : '', '', 'Bitte bestätigt meine Bestellung und die Abholzeit. Vielen Dank!'].filter(line => line !== undefined).join('\n');
  }
  const api = { money, escape, berlinDate, weekday, bookingError, whatsapp, orderMessage };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.AnCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
