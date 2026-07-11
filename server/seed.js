const { randomUUID } = require('crypto');

function seedRecipes() {
  const now = new Date().toISOString();
  return [
    {
      id: randomUUID(),
      name: 'Sweet Potato & Pear Purée',
      stage: 1,
      tags: ['vegetarian', 'sweet'],
      prepTime: 20,
      ingredients: [
        '1 small sweet potato, peeled and cubed',
        '1 ripe pear, peeled and cubed',
        'Water or breast milk/formula for thinning'
      ],
      instructions: [
        'Steam sweet potato cubes for 10-12 minutes until fork-tender.',
        'Add pear and steam for another 3-4 minutes.',
        'Blend with liquid until smooth, adding more liquid to reach a thin, silky consistency.',
        'Cool completely before serving.'
      ],
      notes: 'Freeze extra portions in an ice cube tray for up to 1 month.',
      createdBy: 'Mom',
      createdAt: now,
      source: 'library'
    },
    {
      id: randomUUID(),
      name: 'Baked Broccoli & Cheddar Tots',
      stage: 3,
      tags: ['finger-food', 'veggie'],
      prepTime: 35,
      ingredients: [
        '2 cups broccoli florets, steamed and finely chopped',
        '1/2 cup shredded mild cheddar cheese',
        '1/3 cup breadcrumbs',
        '1 egg, beaten'
      ],
      instructions: [
        'Preheat oven to 375°F (190°C) and line a baking sheet with parchment.',
        'Combine chopped broccoli, cheese, breadcrumbs, and egg in a bowl.',
        'Form into small tot shapes sized for little hands.',
        'Bake for 18-20 minutes, flipping halfway, until golden.',
        'Cool until safe to touch before serving.'
      ],
      notes: 'Great self-feeding practice for stage 3 eaters.',
      createdBy: 'Dad',
      createdAt: now,
      source: 'library'
    },
    {
      id: randomUUID(),
      name: 'Creamy Apple & Oat Mash',
      stage: 2,
      tags: ['breakfast', 'fruit'],
      prepTime: 15,
      ingredients: [
        '1 apple, peeled, cored and diced',
        '2 tablespoons rolled oats, cooked soft',
        'Pinch of cinnamon',
        'Water or milk for thinning'
      ],
      instructions: [
        'Simmer diced apple in a small pot with a splash of water until very soft, about 8 minutes.',
        'Stir in cooked oats and cinnamon.',
        'Mash with a fork to a thicker, slightly textured consistency.',
        'Adjust thickness with water or milk as needed.'
      ],
      notes: 'A cozy first-thing-in-the-morning meal.',
      createdBy: 'Mom',
      createdAt: now,
      source: 'library'
    },
    {
      id: randomUUID(),
      name: 'Soft Banana Pancake Bites',
      stage: 3,
      tags: ['breakfast', 'finger-food'],
      prepTime: 15,
      ingredients: [
        '1 ripe banana, mashed',
        '1 egg',
        '1/4 cup oat flour',
        'Splash of milk if needed'
      ],
      instructions: [
        'Whisk mashed banana and egg together until smooth.',
        'Fold in oat flour to form a thick batter.',
        'Cook small silver-dollar-sized bites on a lightly greased pan, 2 minutes per side.',
        'Cut into strips or small pieces before serving.'
      ],
      notes: 'No added sugar — naturally sweetened by banana.',
      createdBy: 'Nanny',
      createdAt: now,
      source: 'library'
    },
    {
      id: randomUUID(),
      name: 'Mini Turkey & Veggie Meatballs',
      stage: 4,
      tags: ['dinner', 'protein'],
      prepTime: 40,
      ingredients: [
        '1/2 lb ground turkey',
        '1/4 cup finely grated carrot and zucchini',
        '1/4 cup breadcrumbs',
        '1 egg',
        'Pinch of oregano'
      ],
      instructions: [
        'Preheat oven to 400°F (200°C).',
        'Mix all ingredients in a bowl until combined.',
        'Roll into bite-sized meatballs, about 1 inch across.',
        'Bake for 15-18 minutes until cooked through.',
        'Slice or quarter for younger toddlers before serving.'
      ],
      notes: 'Pairs well with soft pasta or mashed potatoes for a full family-style meal.',
      createdBy: 'Dad',
      createdAt: now,
      source: 'library'
    }
  ];
}

module.exports = { seedRecipes };
