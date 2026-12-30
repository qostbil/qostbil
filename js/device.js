// Which version of the site this device gets: true = the lighter one for phones and tablets, false = the full one for computers.
// The only place that decides it. Loaded before the other scripts; ?version=phone or ?version=computer shows the other one.
window.BIL_PHONE = (v => (v ? v === 'phone' : matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 600))(new URLSearchParams(location.search).get('version'));
