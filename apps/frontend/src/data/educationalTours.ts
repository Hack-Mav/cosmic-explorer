export interface EducationalTour {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  category: string;
  ageGroup: 'children' | 'teens' | 'adults' | 'all';
  estimatedDuration: number;
  waypoints: {
    objectId: string;
    order: number;
    duration: number;
    description: string;
    educationalContent: {
      title: string;
      facts: string[];
      didYouKnow?: string;
      vocabulary?: { term: string; definition: string }[];
    };
    viewState: {
      position: { rightAscension: number; declination: number; distance: number };
      zoom: number;
      orientation: { x: number; y: number; z: number; w: number };
    };
  }[];
  tags: string[];
  learningObjectives: string[];
}

export const educationalTours: EducationalTour[] = [
  {
    id: 'tour-solar-system',
    title: 'Tour the Solar System',
    description: 'Explore our cosmic neighborhood from the Sun to the outer planets',
    difficulty: 'beginner',
    category: 'Solar System',
    ageGroup: 'all',
    estimatedDuration: 15,
    learningObjectives: [
      'Understand the structure of our solar system',
      'Learn about the characteristics of each planet',
      'Discover the differences between terrestrial and gas giant planets',
    ],
    waypoints: [
      {
        objectId: 'sun',
        order: 0,
        duration: 120,
        description: 'Our journey begins at the heart of our solar system - the Sun, a massive ball of hot plasma that provides energy for all life on Earth.',
        educationalContent: {
          title: 'The Sun: Our Star',
          facts: [
            'The Sun contains 99.86% of the mass in our solar system',
            'It takes 8 minutes for sunlight to reach Earth',
            'The Sun is about 4.6 billion years old',
            'Surface temperature is approximately 5,500°C (9,932°F)',
          ],
          didYouKnow: 'The Sun is so large that about 1.3 million Earths could fit inside it!',
          vocabulary: [
            { term: 'Plasma', definition: 'A state of matter where gas is so hot that electrons separate from atoms' },
            { term: 'Solar wind', definition: 'A stream of charged particles released from the Sun' },
          ],
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 1000000 },
          zoom: 1,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'mercury',
        order: 1,
        duration: 90,
        description: 'Mercury is the smallest planet and closest to the Sun. Despite being so close to the Sun, it has ice in its polar craters!',
        educationalContent: {
          title: 'Mercury: The Swift Planet',
          facts: [
            'Mercury orbits the Sun in just 88 Earth days',
            'One day on Mercury lasts 59 Earth days',
            'It has no atmosphere to trap heat',
            'Temperature ranges from -173°C to 427°C',
          ],
          didYouKnow: 'Mercury is named after the Roman messenger god because it moves so quickly across the sky.',
          vocabulary: [
            { term: 'Terrestrial planet', definition: 'A planet composed primarily of rock and metal' },
          ],
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 500000 },
          zoom: 1.5,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'venus',
        order: 2,
        duration: 90,
        description: 'Venus is often called Earth\'s twin due to similar size, but its thick atmosphere makes it the hottest planet in our solar system.',
        educationalContent: {
          title: 'Venus: Earth\'s Twin',
          facts: [
            'Venus rotates backwards compared to most planets',
            'A day on Venus is longer than its year',
            'Surface pressure is 92 times that of Earth',
            'Thick clouds of sulfuric acid cover the planet',
          ],
          didYouKnow: 'Venus is the brightest natural object in the night sky after the Moon!',
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 450000 },
          zoom: 1.5,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'earth',
        order: 3,
        duration: 120,
        description: 'Our home planet - the only known world to harbor life. Earth\'s unique conditions make it a special place in the universe.',
        educationalContent: {
          title: 'Earth: Our Home',
          facts: [
            'Earth is 71% covered by water',
            'The atmosphere protects us from harmful radiation',
            'Earth has one natural satellite: the Moon',
            'It takes 365.25 days to orbit the Sun',
          ],
          didYouKnow: 'Earth is the only planet not named after a Greek or Roman god!',
          vocabulary: [
            { term: 'Biosphere', definition: 'The regions of Earth where life exists' },
            { term: 'Atmosphere', definition: 'The layer of gases surrounding a planet' },
          ],
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 400000 },
          zoom: 2,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'mars',
        order: 4,
        duration: 120,
        description: 'The Red Planet has fascinated humans for centuries. Mars has the largest volcano and canyon in the solar system!',
        educationalContent: {
          title: 'Mars: The Red Planet',
          facts: [
            'Mars appears red due to iron oxide (rust) on its surface',
            'It has two small moons: Phobos and Deimos',
            'Olympus Mons is the largest volcano in the solar system',
            'Evidence suggests Mars once had liquid water',
          ],
          didYouKnow: 'A day on Mars is only 37 minutes longer than a day on Earth!',
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 350000 },
          zoom: 1.8,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'jupiter',
        order: 5,
        duration: 120,
        description: 'Jupiter is the largest planet in our solar system - so big that all other planets could fit inside it!',
        educationalContent: {
          title: 'Jupiter: The Giant',
          facts: [
            'Jupiter is a gas giant with no solid surface',
            'The Great Red Spot is a storm larger than Earth',
            'Jupiter has 95 known moons',
            'It has the strongest magnetic field of any planet',
          ],
          didYouKnow: 'Jupiter acts as a cosmic vacuum cleaner, protecting Earth from many asteroids and comets!',
          vocabulary: [
            { term: 'Gas giant', definition: 'A large planet composed mainly of hydrogen and helium' },
          ],
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 800000 },
          zoom: 1.2,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'saturn',
        order: 6,
        duration: 120,
        description: 'Saturn is famous for its spectacular ring system, made of billions of pieces of ice and rock.',
        educationalContent: {
          title: 'Saturn: Lord of the Rings',
          facts: [
            'Saturn\'s rings are made of ice and rock particles',
            'The rings are incredibly thin - only about 10 meters thick',
            'Saturn has 146 known moons',
            'Saturn is the least dense planet - it would float in water!',
          ],
          didYouKnow: 'Saturn\'s largest moon, Titan, has lakes and rivers of liquid methane!',
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 900000 },
          zoom: 1.2,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'uranus',
        order: 7,
        duration: 90,
        description: 'Uranus is unique because it rotates on its side, likely due to a massive collision billions of years ago.',
        educationalContent: {
          title: 'Uranus: The Tilted Planet',
          facts: [
            'Uranus rotates at a 98-degree angle to its orbit',
            'It has 13 known rings',
            'Uranus has 27 known moons',
            'It takes 84 Earth years to orbit the Sun',
          ],
          didYouKnow: 'Uranus was the first planet discovered with a telescope in 1781!',
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 700000 },
          zoom: 1.3,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'neptune',
        order: 8,
        duration: 90,
        description: 'Neptune, the farthest planet from the Sun, has the strongest winds in the solar system - up to 2,000 km/h!',
        educationalContent: {
          title: 'Neptune: The Windy World',
          facts: [
            'Neptune has the fastest winds in the solar system',
            'It takes 165 Earth years to orbit the Sun',
            'Neptune has 14 known moons',
            'It was discovered through mathematical predictions',
          ],
          didYouKnow: 'Neptune is so far from the Sun that it hasn\'t completed one full orbit since its discovery in 1846!',
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 700000 },
          zoom: 1.3,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    ],
    tags: ['solar system', 'planets', 'beginner', 'educational'],
  },
  {
    id: 'tour-black-holes',
    title: 'Exploring Black Holes',
    description: 'Journey into the most mysterious objects in the universe - black holes and their incredible properties',
    difficulty: 'advanced',
    category: 'Deep Space',
    ageGroup: 'teens',
    estimatedDuration: 12,
    learningObjectives: [
      'Understand what black holes are and how they form',
      'Learn about different types of black holes',
      'Explore the effects of extreme gravity',
    ],
    waypoints: [
      {
        objectId: 'sagittarius-a-star',
        order: 0,
        duration: 180,
        description: 'At the center of our Milky Way galaxy lies Sagittarius A*, a supermassive black hole with a mass of 4 million suns.',
        educationalContent: {
          title: 'Sagittarius A*: Our Galactic Center',
          facts: [
            'Mass is approximately 4 million times that of the Sun',
            'Located about 26,000 light-years from Earth',
            'First image captured in 2022 by the Event Horizon Telescope',
            'Stars orbit around it at incredible speeds',
          ],
          didYouKnow: 'The closest star to Sagittarius A* completes an orbit in just 16 years, reaching speeds of 5,000 km/s!',
          vocabulary: [
            { term: 'Supermassive black hole', definition: 'A black hole with a mass millions to billions times that of the Sun' },
            { term: 'Event horizon', definition: 'The boundary around a black hole beyond which nothing can escape' },
          ],
        },
        viewState: {
          position: { rightAscension: 266.4, declination: -29.0, distance: 26000 },
          zoom: 1,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'cygnus-x-1',
        order: 1,
        duration: 150,
        description: 'Cygnus X-1 was the first object widely accepted as a black hole. It\'s a stellar-mass black hole in a binary system.',
        educationalContent: {
          title: 'Cygnus X-1: The First Black Hole',
          facts: [
            'Discovered in 1964 through X-ray observations',
            'Mass is about 21 times that of the Sun',
            'Located about 6,000 light-years away',
            'Pulls material from its companion star',
          ],
          didYouKnow: 'Stephen Hawking famously bet against Cygnus X-1 being a black hole and lost the bet in 1990!',
          vocabulary: [
            { term: 'Stellar-mass black hole', definition: 'A black hole formed from the collapse of a massive star' },
            { term: 'Binary system', definition: 'Two celestial objects orbiting their common center of mass' },
          ],
        },
        viewState: {
          position: { rightAscension: 299.6, declination: 35.2, distance: 6000 },
          zoom: 1.5,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'm87-black-hole',
        order: 2,
        duration: 180,
        description: 'The black hole at the center of galaxy M87 was the first black hole ever photographed, a historic achievement in 2019.',
        educationalContent: {
          title: 'M87*: The First Photographed Black Hole',
          facts: [
            'Mass is 6.5 billion times that of the Sun',
            'Located 55 million light-years away',
            'First direct image of a black hole captured in 2019',
            'Has a powerful jet extending thousands of light-years',
          ],
          didYouKnow: 'The image of M87* required data from 8 radio telescopes around the world, creating an Earth-sized virtual telescope!',
        },
        viewState: {
          position: { rightAscension: 187.7, declination: 12.4, distance: 55000000 },
          zoom: 1,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'gw150914-merger',
        order: 3,
        duration: 210,
        description: 'In 2015, scientists detected gravitational waves from two black holes merging - the first direct detection of these ripples in spacetime.',
        educationalContent: {
          title: 'GW150914: Colliding Black Holes',
          facts: [
            'First direct detection of gravitational waves',
            'Two black holes merged 1.3 billion years ago',
            'Released more energy than all stars in the observable universe',
            'Confirmed Einstein\'s prediction from 100 years earlier',
          ],
          didYouKnow: 'The collision released 3 solar masses worth of energy as gravitational waves in a fraction of a second!',
          vocabulary: [
            { term: 'Gravitational waves', definition: 'Ripples in spacetime caused by accelerating massive objects' },
            { term: 'Merger', definition: 'The collision and combination of two black holes into one' },
          ],
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 1300000000 },
          zoom: 1,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    ],
    tags: ['black holes', 'advanced', 'deep space', 'physics'],
  },
  {
    id: 'tour-moon-exploration',
    title: 'Journey to the Moon',
    description: 'Explore Earth\'s closest neighbor and learn about lunar features, Apollo missions, and future exploration',
    difficulty: 'beginner',
    category: 'Solar System',
    ageGroup: 'children',
    estimatedDuration: 10,
    learningObjectives: [
      'Learn about the Moon\'s formation and features',
      'Discover the history of lunar exploration',
      'Understand the Moon\'s influence on Earth',
    ],
    waypoints: [
      {
        objectId: 'moon',
        order: 0,
        duration: 120,
        description: 'The Moon is Earth\'s only natural satellite and the fifth largest moon in our solar system.',
        educationalContent: {
          title: 'Our Moon',
          facts: [
            'The Moon is about 384,400 km from Earth',
            'It takes 27.3 days to orbit Earth',
            'The same side always faces Earth',
            'The Moon causes tides on Earth',
          ],
          didYouKnow: 'The Moon is slowly moving away from Earth at about 3.8 cm per year!',
          vocabulary: [
            { term: 'Satellite', definition: 'An object that orbits a planet' },
            { term: 'Tides', definition: 'The rise and fall of sea levels caused by the Moon\'s gravity' },
          ],
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 384400 },
          zoom: 2,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'mare-tranquillitatis',
        order: 1,
        duration: 150,
        description: 'The Sea of Tranquility is where humans first landed on the Moon during the Apollo 11 mission in 1969.',
        educationalContent: {
          title: 'Apollo 11 Landing Site',
          facts: [
            'Neil Armstrong and Buzz Aldrin landed here on July 20, 1969',
            'The lunar module was called "Eagle"',
            'They spent about 21 hours on the Moon',
            'Collected 21.5 kg of lunar samples',
          ],
          didYouKnow: 'Neil Armstrong\'s first words on the Moon were "That\'s one small step for man, one giant leap for mankind"!',
        },
        viewState: {
          position: { rightAscension: 0, declination: 0, distance: 100000 },
          zoom: 5,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'tycho-crater',
        order: 2,
        duration: 120,
        description: 'Tycho is one of the most prominent craters on the Moon, with bright rays extending across the lunar surface.',
        educationalContent: {
          title: 'Tycho Crater',
          facts: [
            'About 85 km in diameter',
            'Formed about 108 million years ago',
            'Has a central peak 2 km high',
            'Bright rays extend over 1,500 km',
          ],
          didYouKnow: 'Tycho crater is named after the famous Danish astronomer Tycho Brahe!',
        },
        viewState: {
          position: { rightAscension: 0, declination: -43.3, distance: 150000 },
          zoom: 4,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
      {
        objectId: 'south-pole-aitken-basin',
        order: 3,
        duration: 150,
        description: 'The South Pole-Aitken Basin is one of the largest impact craters in the solar system and a target for future exploration.',
        educationalContent: {
          title: 'South Pole-Aitken Basin',
          facts: [
            'About 2,500 km in diameter',
            'Up to 13 km deep',
            'One of the oldest impact basins on the Moon',
            'May contain water ice in permanently shadowed craters',
          ],
          didYouKnow: 'This basin is so large it could fit the entire United States inside it!',
        },
        viewState: {
          position: { rightAscension: 0, declination: -90, distance: 200000 },
          zoom: 3,
          orientation: { x: 0, y: 0, z: 0, w: 1 },
        },
      },
    ],
    tags: ['moon', 'apollo', 'beginner', 'solar system'],
  },
];
