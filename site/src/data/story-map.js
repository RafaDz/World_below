(() => {
  'use strict';

  const isNode = typeof module === 'object' && module.exports;
  const { STAGES } = isNode ? require('./stages.js') : globalThis.WorldBelow.stages;

  // Coordinates are percentages of the illustration. Placement is a draft.
  const LOCATIONS = {
    'arctic-ice': { name: 'Arctic Ice', x: 13, y: 10, label: 'Arctic Ice', detail: 'Jean Paul’s expedition found Arghal and his longbow frozen here. Shown as an inset within the atlas.' },
    'expedition-sites': { name: 'Ancient Expedition Sites', x: 27, y: 8, detail: 'Jean Paul funded expeditions to burial sites, buried structures and retreating ice fields. Their whereabouts are open.' },
    'mountain-temple': { name: 'Hidden Mountain Temple', x: 47, y: 13, label: 'Hidden Temple', detail: 'Hui’s Buddhist temple stands on the mountain behind the main city. Ergo trained here before joining the military.' },
    'rain-dark-city': { name: 'Rain-dark City', x: 24, y: 32, label: 'Rain-dark City', stageId: 'rain-dark-city', detail: 'A rain-soaked passage in the unnamed main city, where Forge and Felix patrol.' },
    'jean-paul-tower': { name: 'Jean Paul’s Tower', x: 33, y: 20, detail: 'Jean Paul keeps his private archive in his office above the city, in the tower known as the mountain of the modern world.' },
    'chimera-gang-district': { name: 'Chimera Gang District', x: 11, y: 29, detail: 'The city district retaken in a joint police and military operation where Forge saved Ergo.' },
    'veronica-hospital': { name: 'Reconstruction Hospital', x: 20, y: 23, detail: 'Veronica received a bionic jaw after the laboratory escape. The hospital’s whereabouts are open.' },
    'hope-foster-home': { name: 'Hope’s Foster Home', x: 39, y: 33, detail: 'Hope lived with his foster family after leaving the research programme. The home’s whereabouts are open.' },
    'george-house': { name: 'George’s House', x: 53, y: 27, detail: 'George lived and worked as an artist in these woods before his capture. Troops burned the house to cover the operation.' },
    'forest-refuge': { name: 'Forest Refuge', x: 69, y: 32, label: 'Forest Refuge', stageId: 'forest-refuge', detail: 'George and the escaped chimeras built a fortified refuge deeper in the forest. The arena is the yard inside the gate.' },
    'settlement': { name: 'Destiny’s Settlement', x: 75, y: 15, label: 'Settlement', detail: 'Destiny’s family lived in this settlement near a biological research district.' },
    'military-base': { name: 'Military Base', x: 90, y: 22, label: 'Military Base', stageId: 'military-base', detail: 'Destiny recovered and trained here. Ergo met her after joining the military augmentation programme.' },
    'research-district': { name: 'Biological Research District', x: 81, y: 25, detail: 'One of the research districts near Destiny’s childhood settlement.' },
    'thorg-workshop': { name: 'Thorg’s Workshop', x: 17, y: 51, label: 'Workshop', stageId: 'thorg-workshop', detail: 'Thorg makes and repairs bionic limbs beneath the city. Mara Voss takes shelter and works with him here.' },
    'city-service-passages': { name: 'City Service Passages', x: 21, y: 42, detail: 'Service passages and busy districts gave Thorg escape routes when Forge pursued him.' },
    'martinez-cryo-lab': { name: 'Martinez’s Laboratory', x: 33, y: 55, label: 'Cryo Labs', stageId: 'martinez-cryo-lab', detail: 'The Chimera Project held George here. The playable arena depicts the containment wing before the breakout.' },
    'jean-paul-cryo': { name: 'Jean Paul’s Cryogenic Collection', x: 40, y: 48, detail: 'Arghal was revived and held in a secured facility. This collection has its own map entry.' },
    'reproductive-lab': { name: 'Reproductive Research Facility', x: 49, y: 51, detail: 'Hope was born at a facility belonging to Jean Paul’s experimental reproductive programme. Its whereabouts are open.' },
    'descent-routes': { name: 'Underground Routes', x: 60, y: 46, label: 'Descent Routes', detail: 'The First Pulse drew the fighters to the passages and chambers below the surface. The precise routes are open.' },
    'abandoned-labs': { name: 'Abandoned Medical Facilities', x: 46, y: 61, detail: 'Mortis and Stinger used abandoned medical facilities and hidden rooms. Destiny searches abandoned labs during her own descent. Their connection is open.' },
    'deep-chambers': { name: 'Deep Chambers', x: 72, y: 55, label: 'Deep Chambers', detail: 'The descent crosses isolated chambers. The ruined architecture shown here is a visual proposal.' },
    'guardian-approach': { name: 'Guardian Approach', x: 61, y: 70, label: 'Guardian Approach', stageId: 'guardian-approach', detail: 'The last terrace above the World Heart, where the shared seventh fight against the Orb Guardian takes place.' },
    'world-heart': { name: 'World Heart', x: 54, y: 83, label: 'World Heart', stageId: 'world-heart', detail: 'The Orb’s chamber and the site of the shared final fight against the Keeper.' },
  };

  // This route demonstrates the map. Campaigns can supply their own ordered IDs.
  const PREVIEW_ROUTE = Object.freeze([
    'forest-refuge', 'rain-dark-city', 'thorg-workshop', 'martinez-cryo-lab',
    'descent-routes', 'deep-chambers', 'guardian-approach', 'world-heart'
  ]);

  function getDestination(locationId) {
    if (!Object.hasOwn(LOCATIONS, locationId)) return null;
    const location = LOCATIONS[locationId];
    const stageId = Object.hasOwn(STAGES, location.stageId) ? location.stageId : null;
    return { ...location, locationId, stageId, stageName: stageId ? STAGES[stageId].name : null };
  }

  function getRouteStop(route, index) {
    if (!Number.isInteger(index) || index < 0 || index >= route.length) return null;
    return getDestination(route[index]);
  }

  const api = { LOCATIONS, PREVIEW_ROUTE, getDestination, getRouteStop };
  if (isNode) module.exports = api;
  else (globalThis.WorldBelow ??= {}).storyMapData = api;
})();
