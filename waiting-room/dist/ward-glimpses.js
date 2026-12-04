"use strict";

window.buildWardGlimpses = function (visits, stories) {
  const ageRanges = {
    "Under 18": [5, 17], "18-24": [18, 24], "25-39": [25, 39], "40-64": [40, 64],
    "65-74": [65, 74], "75 plus": [75, 94],
  };
  const names = {
    Female: ["Margaret", "Sophie", "Fiona", "Maryam", "Shona", "Iona", "Eilidh", "Grace", "Nadia", "Maya", "Louise", "Anne", "Helen", "Jasmin", "Beth", "Amina", "Rose", "Leanne"],
    Male: ["Robert", "Callum", "Harris", "Yusuf", "Euan", "Angus", "Neil", "Hamza", "Jamie", "Lewis", "Thomas", "Brian", "Hugh", "Daniel", "Adam", "Fraser", "Joseph", "Ravi"],
  };
  const everyday = [
    "Left the washing out and is hoping the rain holds off.",
    "Promised to bring tablet to a neighbour and has already eaten two pieces.",
    "Knows which seat on the bus gives the best view of the Clyde.",
    "Has a photo of the dog as a phone wallpaper. There are better photos, but this one has both ears up.",
    "Is looking for a particular book in the charity shops on Byres Road. The title is long forgotten.",
    "Made too much soup yesterday and put some aside for the neighbour upstairs.",
    "Knows the whole route through Queen’s Park by heart, including where the mud collects.",
    "Has a plate with a chip in it that somehow always comes out of the cupboard first.",
    "Is halfway through a jigsaw and suspects the last corner piece is under the sofa.",
    "Is waiting to hear whether a friend made it home in the rain.",
    "Keeps meaning to take a photo of the first crocuses in the park. Every year they catch everyone by surprise.",
    "Has been trying to grow tomatoes on the windowsill. The smallest plant is doing the best.",
    "Has a favourite bench in the Botanic Gardens and can tell when someone has moved it.",
    "Saved the last biscuit for someone else and is starting to regret it.",
    "Hums the same tune while making tea. Nobody in the house can place it.",
    "Took a photo of the sky from the window this morning and sent it to a friend with no caption.",
  ];
  const childhood = [
    "Has drawn a comic with a cliffhanger and is saving the next page for a friend.",
    "Is hoping someone remembers that the library book is in the school bag.",
    "Keeps a smooth stone from a walk beside the Kelvin in a coat pocket.",
    "Is halfway through building a cardboard city. The bridge is the difficult bit.",
    "Has been practising a card trick and needs one more person to try it on.",
    "Has a sticking plaster on a teddy at home because the teddy fell out of bed last week.",
  ];
  const adulthood = [
    "Is halfway through decorating a first flat. The living room is still covered in dust sheets.",
    "Has started taking the long way home past the Barrowland sign when it’s lit.",
    "Still has a card on the fridge from the first day at a new job.",
    "Is trying to learn a family recipe from a set of instructions that ends with ‘you’ll know’.",
    "Has promised to help a friend carry a second-hand bookcase up three flights of stairs.",
    "Is meant to pick a song for a friend’s wedding and has narrowed it down to nine.",
    "Got talking to a neighbour on the tenement stairs last week and has been swapping books ever since.",
    "Has a pair of walking boots drying in the hall after a weekend on the Campsies.",
    "Is teaching a friend to cycle and has been looking for a quiet stretch of path.",
    "Has a coat waiting at the alterations shop. There’s still a cinema ticket in one pocket.",
    "Has a half-painted bedroom door and a colour sample taped to the handle.",
    "Has been recording family recipes in a notebook that already smells of cumin.",
  ];
  const laterLife = [
    "Is wondering whether the neighbour remembered to feed the cat.",
    "Has just retired and has been teaching themself to play the piano.",
    "Is sorting old photographs and writing the names on the back before anyone forgets.",
    "Plays dominoes on Tuesdays and keeps a tally of wins on the back of an envelope.",
    "Has been saving a cutting from the garden for someone at the library.",
    "Still buys two copies of a favourite magazine, one for the friend who used to live next door.",
    "Has a grandchild who rings every Sunday to ask for help with the crossword.",
    "Is mending an old cardigan because the new one doesn’t have deep enough pockets.",
  ];
  const passages = {
    "Under 18": childhood.concat(everyday),
    "18-24": adulthood.concat(everyday),
    "25-39": adulthood.concat(everyday),
    "40-64": adulthood.slice(1).concat(everyday),
    "65-74": laterLife.concat(everyday),
    "75 plus": laterLife.concat(everyday),
  };

  // Rank by a seeded integer mix so the same visits keep their profiles on reload.
  function mix(value) {
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
    value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
    return (value ^ (value >>> 16)) >>> 0;
  }

  const otherVisits = visits.filter(visit => !stories[visit.id]);
  return new Map(otherVisits
    .filter(visit => ageRanges[visit.age] && names[visit.sex])
    .map(visit => ({ visit, rank: mix(visit.id) }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, Math.round(otherVisits.length / 5))
    .map(({ visit }) => {
      const [minimum, maximum] = ageRanges[visit.age];
      const nameOptions = names[visit.sex];
      const glimpseOptions = passages[visit.age];
      return [visit.id, {
        name: nameOptions[mix(visit.id + 2000) % nameOptions.length],
        age: minimum + mix(visit.id + 4000) % (maximum - minimum + 1),
        text: glimpseOptions[mix(visit.id + 6000) % glimpseOptions.length],
      }];
    }));
};
