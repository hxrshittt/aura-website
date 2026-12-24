// The website's built-in menus, shared by the site and the admin panel. Once the admin saves any menu change, the saved list is used instead.
window.withMenuDefaults = saved => {
  if (saved.some(m => m.id === "products")) return saved;
  const group = (id, name, prefix, names) => [{id, name, parent: "", fixed: true}, ...names.map((n, i) => ({id: prefix + i, name: n, parent: id}))];
  return [
    ...group("products", "Products", "c", ["UV-Vis spectrophotometers", "HPLC and GC systems", "pH and conductivity meters", "Titrators", "Analytical balances", "Melting point apparatus"]),
    ...group("service", "Service", "v", ["Installation and training", "Calibration", "IQ / OQ / PQ", "Repair", "Annual maintenance contract", "Spares and consumables", "Warranty", "Documentation"]),
    ...saved];
};
