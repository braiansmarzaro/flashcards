import { correction, word } from "./card-factory";

export const b2Cards = [
  word("B2", 1, "nuancer", "Exprimer une idée en apportant des distinctions ou des réserves."),
  word("B2", 2, "préjugé", "Opinion adoptée sans examen suffisant des faits."),
  word("B2", 3, "aboutir", "Arriver au résultat final d'une action ou d'un processus."),
  word("B2", 4, "approfondir", "Étudier une question de façon plus complète et précise."),
  word("B2", 5, "contraignant", "Qui impose des limites ou des obligations difficiles à éviter."),
  word("B2", 6, "essor", "Développement rapide et important d'une activité."),
  word("B2", 7, "susciter", "Faire naître une réaction, une idée ou un sentiment."),
  word("B2", 8, "pertinent", "Qui convient exactement à la situation ou au sujet traité."),
  correction("B2", 9, "Après qu'il soit parti, nous avons fermé.", "Après qu'il est parti, nous avons fermé.", "Dans l'usage soigné, « après que » présente un fait réel et se construit avec l'indicatif."),
  correction("B2", 10, "C'est moi qui a préparé le repas.", "C'est moi qui ai préparé le repas.", "Le verbe introduit par « qui » s'accorde avec son antécédent « moi », première personne du singulier."),
];