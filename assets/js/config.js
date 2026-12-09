// =========================================================
// KUNA Equipo — configuración
// Pega aquí la URL y la clave pública (anon) de tu proyecto de
// Supabase (Project Settings > API). Mientras estén vacías, la
// intranet funciona en MODO DEMO con datos de prueba guardados
// solo en este navegador.
// La clave "anon" es pública por diseño: la seguridad la dan las
// reglas de la base de datos (supabase/esquema.sql).
// =========================================================
window.KUNA_CONFIG = {
  SUPABASE_URL: "",
  SUPABASE_ANON_KEY: "",

  // Festivos de Colombia (AAAA-MM-DD) que no cuentan como días hábiles
  // para la meta mensual de horas. Agrégalos al inicio de cada año.
  FESTIVOS: [],

  // Escala del honorario variable (porcentaje del variable máximo)
  ESCALA_VARIABLE: [
    { desde: 95, pct: 1.00 },
    { desde: 90, pct: 0.75 },
    { desde: 80, pct: 0.50 },
    { desde: 70, pct: 0.25 },
    { desde: 0,  pct: 0.00 }
  ],

  // Por debajo de este porcentaje de horas soportadas, el fijo se paga en proporción
  UMBRAL_HORAS: 0.9
};
