/**
 * Marcas e modelos usados como sugestão de preenchimento. A lista não limita o cadastro:
 * qualquer texto pode ser digitado, e o que a oficina cadastrar passa a ser sugerido.
 */
const lista = (texto: string) => texto.split(',').map((t) => t.trim())

export const MARCAS: Record<string, string[]> = {
  Fiat: lista('Argo, Bravo, Cronos, Doblò, Ducato, Elba, Fastback, Fiorino, Freemont, Grand Siena, Idea, Linea, Marea, Mobi, Palio, Palio Weekend, Premio, Pulse, Punto, Scudo, Siena, Stilo, Strada, Tempra, Tipo, Titano, Toro, Uno, 500'),
  Volkswagen: lista('Amarok, Bora, CrossFox, Fox, Fusca, Gol, Golf, Jetta, Kombi, Logus, New Beetle, Nivus, Parati, Passat, Pointer, Polo, Quantum, Santana, Saveiro, SpaceFox, T-Cross, Taos, Tera, Tiguan, Touareg, up!, Virtus, Voyage'),
  Chevrolet: lista('Agile, Astra, Blazer, Camaro, Captiva, Celta, Chevette, Classic, Cobalt, Corsa, Cruze, D20, Equinox, Ipanema, Kadett, Meriva, Montana, Monza, Omega, Onix, Onix Plus, Opala, Prisma, S10, Silverado, Sonic, Spin, Tracker, Trailblazer, Vectra, Zafira'),
  Ford: lista('Belina, Bronco Sport, Courier, Del Rey, EcoSport, Edge, Escort, F-1000, F-250, Fiesta, Focus, Fusion, Ka, Maverick, Mondeo, Pampa, Ranger, Territory, Transit, Verona, Versailles'),
  Toyota: lista('Bandeirante, Camry, Corolla, Corolla Cross, Etios, Fielder, Hilux, Hilux SW4, Prius, RAV4, Yaris, Yaris Cross'),
  Honda: lista('Accord, City, Civic, CR-V, Fit, HR-V, WR-V, ZR-V'),
  Hyundai: lista('Azera, Creta, Elantra, HB20, HB20S, HB20X, HR, i30, ix35, Santa Fe, Sonata, Tucson, Veloster, Veracruz'),
  Renault: lista('Boreal, Captur, Clio, Duster, Fluence, Kangoo, Kardian, Kwid, Laguna, Logan, Master, Mégane, Oroch, Sandero, Scénic, Symbol'),
  Nissan: lista('Frontier, Grand Livina, Kicks, Livina, March, Pathfinder, Sentra, Tiida, Versa, X-Terra, X-Trail'),
  Mitsubishi: lista('ASX, Eclipse Cross, L200, L200 Triton, Lancer, Outlander, Pajero, Pajero Dakar, Pajero Full, Pajero Sport, Pajero TR4'),
  Jeep: lista('Cherokee, Commander, Compass, Gladiator, Grand Cherokee, Renegade, Wrangler'),
  Peugeot: lista('106, 206, 207, 208, 2008, 3008, 306, 307, 308, 405, 406, 407, 408, 5008, Boxer, Expert, Hoggar, Partner'),
  'Citroën': lista('Aircross, Basalt, Berlingo, C3, C3 Aircross, C3 Picasso, C4, C4 Cactus, C4 Lounge, C4 Pallas, C4 Picasso, C5, DS3, Jumper, Jumpy, Xsara, Xsara Picasso'),
  Kia: lista('Bongo, Carnival, Cerato, Mohave, Niro, Optima, Picanto, Sorento, Soul, Sportage, Stonic'),
  Iveco: lista('Daily'),
  'Mercedes-Benz': lista('Classe A, Classe B, Classe C, Classe E, GLA, GLB, GLC, Sprinter, Vito'),
  Ram: lista('1500, 2500, 3500, Classic, Rampage'),
  Audi: lista('A1, A3, A4, A5, A6, Q3, Q5, Q7, TT'),
  BMW: lista('Série 1, Série 3, Série 5, X1, X3, X5, X6'),
  'BYD': lista('Dolphin, Dolphin Mini, King, Seal, Shark, Song Plus, Song Pro, Yuan Plus, Yuan Pro'),
  'Caoa Chery': lista('Arrizo 5, Arrizo 6, Celer, Cielo, Face, QQ, Tiggo 2, Tiggo 3X, Tiggo 5X, Tiggo 7, Tiggo 8'),
  Dodge: lista('Dakota, Durango, Journey, Ram 2500'),
  GWM: lista('Haval H6, Haval H9, Ora 03, Poer, Tank 300'),
  JAC: lista('J2, J3, J5, J6, T40, T5, T50, T6, T60, T8, V260'),
  'Land Rover': lista('Defender, Discovery, Discovery Sport, Freelander, Range Rover, Range Rover Evoque, Range Rover Sport, Range Rover Velar'),
  Lifan: lista('320, 530, 620, X60, X80'),
  SsangYong: lista('Actyon, Actyon Sports, Korando, Kyron, Rexton'),
  Subaru: lista('Forester, Impreza, Outback, XV'),
  Suzuki: lista('Grand Vitara, Jimny, Jimny Sierra, S-Cross, Swift, SX4, Vitara'),
  Troller: lista('Pantanal, T4'),
  Volvo: lista('C30, S40, S60, V40, XC40, XC60, XC90'),
}

export const COMBUSTIVEIS = ['Flex', 'Gasolina', 'Etanol', 'Diesel', 'GNV', 'Flex e GNV', 'Híbrido', 'Elétrico']
export const TRANSMISSOES = ['Manual', 'Automática', 'CVT', 'Automatizada', 'Dupla embreagem']
export const CILINDRADAS = ['1.0', '1.3', '1.4', '1.5', '1.6', '1.8', '2.0', '2.2', '2.3', '2.4', '2.5', '2.8', '3.0', '3.2']
