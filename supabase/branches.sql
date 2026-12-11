-- =========================================================
-- TRAEVOO · agencias de entrega (base inicial)
-- Fuente: directorios públicos de Tealca, MRW y Zoom (2026).
-- Es un punto de partida: el administrador debe completar y
-- verificar el resto desde el panel.
-- =========================================================

insert into public.branches (carrier, state, city, name, address, phone) values
  ('tealca', 'Distrito Capital', 'Caracas', 'Sabana Grande', 'Av. Los Jabillos, entre Av. Francisco Solano López y Calle Las Flores, Galpón N° 6, Sabana Grande', '0414-322-16-06'),
  ('tealca', 'Distrito Capital', 'Caracas', 'La Trinidad', 'Calle San Sebastián, C.C. Baruta, PB Local 09, Urb. Charallavito', '0422-832-52-20'),
  ('tealca', 'Distrito Capital', 'Caracas', 'Boleíta', 'Av. Principal de Boleíta Sur, entre 4ta y 3ra transversal, Quinta La Campiña', '0416-623-56-94'),
  ('tealca', 'Distrito Capital', 'Caracas', 'Montecristo', 'Av. Primera de Montecristo, entre 3ra y 4ta transversal, Quinta Laura, PB', '0212-234-70-87'),
  ('tealca', 'Distrito Capital', 'Caracas', 'La California', 'Av. París con Santiago de León, Edif. Premier, Urb. California Norte', '0424-108-55-01'),
  ('tealca', 'Distrito Capital', 'Caracas', 'El Paraíso', 'Av. Washington, Quinta Nina, PB, Parroquia El Paraíso', ''),
  ('tealca', 'Distrito Capital', 'Caracas', 'Los Palos Grandes', '4ta avenida entre 2da y 3era transversal, Edificio Los Eucaliptos, PB local B', ''),
  ('tealca', 'Distrito Capital', 'Caracas', 'Catia', 'Calle Maury, Casa La Valenciana N° PB, Urbanización Catia', ''),

  ('mrw', 'Distrito Capital', 'Caracas', 'Montalbán', 'Av. Principal de Montalbán, Caracas', ''),
  ('mrw', 'Distrito Capital', 'Caracas', 'Bello Monte', 'Av. Miguel Ángel, Edificio Oberón, Local E, Colinas de Bello Monte', ''),
  ('mrw', 'Distrito Capital', 'Caracas', 'Santa Mónica', 'Av. Arturo Michelena con Agustín Codazzi, Local 5-B, Urb. Santa Mónica', ''),
  ('mrw', 'Distrito Capital', 'Caracas', 'Catia', 'Sector Catia, frente a la Clínica Popular Catia', ''),

  ('zoom', 'Miranda', 'Petare', 'Petare', 'Av. Principal Petare, C.C. Super Petare (Sambil Petare), Local A-18', '0416-718-2904'),
  ('zoom', 'Distrito Capital', 'Caracas', 'Coche', 'Vereda 60 de Coche, Caracas', '')
on conflict (carrier, state, city, name) do nothing;
