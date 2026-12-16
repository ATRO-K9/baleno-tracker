// Usual seats by model. ikman ads do not say this, so it is a hand-made list of what each
// model normally has in Sri Lanka. Models we are not sure about are left out (seats unknown).
// "Comfortable for 5" = 5 or more seats and a body about 1.73 m wide or more.
const LIST = {
  2: 'mazda-roadster toyota-supra porsche-718-cayman',
  4: 'daihatsu-mira suzuki-wagonr-fx suzuki-wagonr-zx suzuki-wagonr-stingray suzuki-wagonr-fz nissan-dayz nissan-roox nissan-roox-highway-star-x mitsubishi-ek-wagon mitsubishi-ek-space mitsubishi-ek-custom suzuki-spacia suzuki-every nissan-clipper daihatsu-hijet tata-nano bajaj-qute maruti-suzuki-800 suzuki-maruti daihatsu-taft toyota-pixis honda-n-wgn honda-n-box honda-n-one suzuki-hustler suzuki-smile daihatsu-move mazda-carol mazda-flair nissan-sakura mini-cooper suzuki-jimny nissan-gt-r morris-minor bmw-i8 honda-prelude ford-mustang',
  // 4 in some editions, 5 in others
  '4-5': 'suzuki-alto maruti-suzuki-alto suzuki-wagonr audi-a1 suzuki-zen suzuki-spresso',
  // 5 seats, narrow: fine for 4 adults, tight for 5
  '5n': 'toyota-raize toyota-yaris toyota-roomy toyota-vitz toyota-axio toyota-aqua toyota-premio toyota-allion toyota-passo toyota-vios toyota-belta toyota-carina toyota-corona toyota-starlet toyota-ist toyota-sprinter toyota-soluna toyota-tercel toyota-wigo toyota-tank toyota-cami suzuki-swift suzuki-celerio suzuki-estilo suzuki-a-star suzuki-xbee suzuki-liana honda-fit honda-fit-shuttle honda-grace honda-city honda-insight nissan-sunny nissan-march nissan-bluebird nissan-ad-wagon nissan-wingroad nissan-tiida nissan-b11 nissan-fb13 nissan-primera nissan-pulsar nissan-sylphy daihatsu-boon daihatsu-rocky daihatsu-terios daihatsu-charade daihatsu-thor micro-panda micro-panda-cross micro-trend chery-qq renault-kwid datsun-redi-go tata-indica tata-indigo perodua-viva-elite perodua-axia perodua-bezza perodua-kelisa hyundai-eon hyundai-grand-i10 hyundai-accent kia-picanto kia-rio mazda-familia mazda-demio ford-laser proton-wira isuzu-gemini mitsubishi-galant mitsubishi-rvr mahindra-kuv100',
  5: 'honda-vezel honda-vezel-rs-premium honda-crv honda-zrv-z honda-city-rs honda-accord toyota-taisor toyota-hilux toyota-prius toyota-ch-r toyota-harrier toyota-yaris-cross toyota-yaris-ativ toyota-crown toyota-urban-cruiser-hyryder toyota-hyryder-v kia-sonet kia-syros kia-sportage kia-cerato kia-optima kia-stonic hyundai-venue hyundai-tucson hyundai-sonata hyundai-elantra suzuki-fronx suzuki-baleno suzuki-grand-vitara suzuki-s-cross nissan-magnite nissan-almera nissan-qashqai nissan-tekton nissan-leaf nissan-navara mg-zs mg-hs-hybrid+ baic-x55-ii byd-sealion-6 byd-atto-3 byd-seal jaecoo-j7 tata-curvv mahindra-scorpio-double-cab mahindra-xuv-3xo mitsubishi-eclipse-cross mitsubishi-l200 mitsubishi-asx ford-raptor-ranger ford-ranger subaru-xv mazda-6 mazda-axela peugeot-3008 peugeot-2008 peugeot-406 peugeot-407 peugeot-508 volkswagen-taigun volkswagen-t-cross volkswagen-tiguan volkswagen-passat jeep-compass jeep-gladiator-rubicon ssang-yong-actyon ssang-yong-korando volvo-s60 tesla-model-3 tesla-model-y audi-a3 audi-a4 audi-a5 audi-a6 audi-a8 audi-q2 audi-q3 audi-q5 audi-e-tron audi-q8-e-tron-50 bmw-318i bmw-320d bmw-520d bmw-520i bmw-523i bmw-525i bmw-530e bmw-630i bmw-740i bmw-740le bmw-740e bmw-i7 bmw-x1 bmw-x2 bmw-x3 bmw-218i mercedes-benz-c180 mercedes-benz-c200 mercedes-benz-c220 mercedes-benz-c300 mercedes-benz-c350 mercedes-benz-e200 mercedes-benz-e300 mercedes-benz-e350 mercedes-benz-s300 mercedes-benz-s350 mercedes-benz-s400 mercedes-benz-s580e mercedes-benz-a180 mercedes-benz-b250e mercedes-benz-cla-180 mercedes-benz-cla-200 mercedes-benz-cla-250 mercedes-benz-gla-180 mercedes-benz-g-wagon mercedes-benz-g450d mercedes-benz-g63-amg land-rover-range-rover land-rover-range-rover-evoque land-rover-range-rover-velar land-rover-range-rover-phev land-rover-freelander jaguar-xf jaguar-f-pace porsche-macan porsche-cayenne lexus-lbx lexus-rx350 lexus-rx500h',
  // 5 or 7 seats, depending on the edition
  '5-7': 'toyota-land-cruiser-prado toyota-land-cruiser toyota-land-cruiser-sahara nissan-x-trail nissan-patrol mitsubishi-montero mitsubishi-pajero mitsubishi-outlander land-rover-defender land-rover-defender-110 land-rover-discovery land-rover-discovery-sport land-rover-range-rover-sport kia-sorento hyundai-santa-fe dfsk-glory dfsk-glory-i-auto mahindra-scorpio ssang-yong-rexton ssang-yong-kyron micro-rexton mercedes-benz-glb mercedes-benz-gle-300d bmw-x5 bmw-x5-edrive bmw-x5-m jetour-t2 jaecoo-j8 lexus-lx600 lexus-lx570',
  7: 'peugeot-5008 audi-q7 toyota-fortuner toyota-vellfire toyota-alphard toyota-voxy toyota-noah toyota-sienta toyota-avanza toyota-veloz nissan-serena nissan-gravite honda-freed mitsubishi-xpander kia-carens hyundai-trajet mg-hector-plus volvo-xc90 bmw-x7',
};
// Models that became wider in a later year: narrow before it, comfortable from it.
const WIDER = { 'toyota-corolla': 2019, 'honda-civic': 2006, 'mitsubishi-lancer': 2007, 'toyota-rav4': 2006, 'toyota-urban-cruiser': 2019, 'volkswagen-golf': 2004, 'volkswagen-polo': 2018, 'suzuki-vitara': 2015 };
const KIND = {
  2: [2, 2, false, '2'], 4: [4, 4, false, '4'], '4-5': [4, 5, false, '4 or 5'], '5n': [5, 5, false, '5, tight for 5 adults'],
  5: [5, 5, true, '5'], '5-7': [5, 7, true, '5 or 7'], 7: [7, 7, true, '7'],
};
const byModel = new Map(Object.entries(LIST).flatMap(([kind, keys]) => keys.split(' ').map(k => [k, kind])));

export function seatsOf(key, year) {
  const kind = WIDER[key] ? (year >= WIDER[key] ? '5' : '5n') : byModel.get(key);
  if (!kind) return null;
  const [min, max, comfy, text] = KIND[kind];
  return { min, max, comfy, text };
}
// people: 4, 5 or 7. Unknown seats never count as a match.
export const seatsFit = (s, people) => !!s && (people === 5 ? s.comfy : people === 7 ? s.max >= 7 : s.min >= 4);
export const allSeatKeys = () => [...byModel.keys(), ...Object.keys(WIDER)];
