import { correction, word } from "./card-factory";

export const a1Cards = [
  word("A1", 1, "bonjour", "Formule utilisée pour saluer quelqu'un pendant la journée."),
  word("A1", 2, "maison", "Bâtiment où une ou plusieurs personnes habitent."),
  word("A1", 3, "manger", "Prendre de la nourriture pour se nourrir."),
  word("A1", 4, "eau", "Liquide transparent indispensable à la vie."),
  word("A1", 5, "ami", "Personne avec laquelle on partage une relation d'affection et de confiance."),
  word("A1", 6, "livre", "Ensemble de pages reliées que l'on peut lire."),
  word("A1", 7, "école", "Lieu où des élèves reçoivent un enseignement."),
  word("A1", 8, "aujourd'hui", "Le jour où l'on se trouve maintenant."),
  correction("A1", 9, "Je suis vingt ans.", "J'ai vingt ans.", "En français, l'âge se construit avec le verbe « avoir »."),
  correction("A1", 10, "Il aller à l'école.", "Il va à l'école.", "Le verbe « aller » doit être conjugué à la troisième personne du singulier."),
];