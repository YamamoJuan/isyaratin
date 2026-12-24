/** Letters with a pose of their own (`alfabet_<letter>`), and what the fingers of the model do. */
export const LETTERS = {
  A: "Empat jari menekuk. Ibu jari terbuka ke samping.",
  B: "Empat jari tegak. Ibu jari menekuk ke telapak.",
  C: "Semua jari melengkung. Ibu jari terbuka.",
  D: "Telunjuk tegak. Jari lain melengkung.",
  E: "Semua jari menekuk ke telapak.",
  I: "Kelingking tegak. Jari lain menekuk.",
  L: "Telunjuk tegak. Ibu jari lurus ke samping.",
  O: "Semua jari melengkung ke arah ibu jari.",
  U: "Telunjuk dan jari tengah tegak berdampingan.",
  W: "Telunjuk, jari tengah, dan jari manis tegak.",
  Y: "Ibu jari dan kelingking terbuka. Jari lain menekuk.",
};

export type Letter = keyof typeof LETTERS;
