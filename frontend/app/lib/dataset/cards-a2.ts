import { correction, word } from "./card-factory";

export const a2Cards = [
  word("A2", 1, "voyage", "Déplacement vers un lieu assez éloigné de celui où l'on vit."),
  word("A2", 2, "travail", "Activité accomplie pour produire quelque chose ou atteindre un résultat."),
  word("A2", 3, "souvent", "Un grand nombre de fois, de manière fréquente."),
  word("A2", 4, "choisir", "Décider de prendre une possibilité parmi plusieurs."),
  word("A2", 5, "quartier", "Partie d'une ville possédant une identité ou des limites reconnues."),
  word("A2", 6, "bientôt", "Dans peu de temps."),
  word("A2", 7, "réussir", "Obtenir le résultat que l'on souhaitait."),
  word("A2", 8, "pourtant", "Introduit un fait opposé à ce que l'on pouvait attendre."),
  correction("A2", 9, "J'ai allé au marché.", "Je suis allé au marché.", "Le verbe « aller » se conjugue avec l'auxiliaire « être » au passé composé."),
  correction("A2", 10, "Ce film est plus meilleur.", "Ce film est meilleur.", "« Meilleur » est déjà le comparatif de « bon »; on ne lui ajoute pas « plus »."),
];