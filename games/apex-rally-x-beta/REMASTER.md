# Apex Rally X Beta

Version 0.9. Produced by Jack Orville Rose Jr. Made from Apex Rally X 1.1 (`JORJ1989F/JORJ1989F09/games/apex-rally-x`), which is not changed. Its saves are copied once on first start and left as they are.

Apex Rally X is seven rally games in one. Its engine is Apex Rally's, and Apex Rally already has a Beta (`JORJ1989F21/games/apex-rally-beta`) with remade ground, woods, light and menus. This Beta starts from Apex Rally X, takes everything that Beta remade (merged file by file against the original Apex Rally, so nothing X added is lost), and then does the same work for the 31 rallies and maps that only X has.

## What was remade

| Part | Before | Now |
| --- | --- | --- |
| Ground, verge, rock | Flat colours with generated noise | Photographed surfaces, evened out and tinted with each rally's own colours, blended by slope, height and wetness: six for every one of the 56 maps |
| Road | Flat colour, generated grain | Photographed gravel, tarmac, snow, sand and mud with wheel tracks, wet shine, cracks and worn paint |
| Trees and plants | Cones, balls and crossed cards | Trees grown from photographed leaves on modelled boughs; for X's own kinds, fluted saguaros, tall jungle trees, glowing fantasy trees, giant toadstools and crystal spires; undergrowth on every verge and a forest beyond the course |
| Landmarks | None | One at every one of the 56 maps, 36 m or more from the road, except the Interstate 64 arch, which spans it (see the map list) |
| Roadside | Plain start and finish posts | Timing arches, arrow boards, course tape, feather flags, a service park; invented sponsors |
| People, animals, service cars | Boxes | Rounded figures that stand, wave and graze as before |
| Sky | Flat cloud pattern | Clouds with a lit and a shaded side; a low sun no longer whites out the road |
| Light | One table of hours for every rally | A light plan for each of the 56 maps (below), one filmic grade |
| Menus | A panel with tabs and chips, browser-like | A rally road book on the service van's rubber mat, run like a console game (below) |
| Music | None | A new soundtrack written in code: twelve pieces, a background sound for every place, menu sounds and warnings. "Classic" keeps the original's sound |
| Settings | 40 rows, many of them browser buttons | 98 rows in six tabs (29 graphics, 31 sound), 6 more on the stage and car pages, 3 on the pause screen |

## What was not changed

Of the original's 2,021 files, 2,013 are in the Beta byte for byte: the driving physics, tyres and damage (`physics.js`, `realism.js`), every vehicle (`car.js`, `coachwork.js`, `parts.js`, `kitcars.js`, `morecars.js`, `kit/`, `models/`), the police, garage and weapons (`law.js`, `club.js`, `weapons.js`), rivals and points, traffic, the 632 cameras, the engine and road sound (`audio.js`), the film looks, the GPU terrain code, the real hills, the kit scenery and every stage and road (`data/`, `stages/`). The eight that changed are the page, the two style sheets, `main.js` (menus, settings, light and sound), `world.js` (ground, trees, landmarks), `rallylife.js` (rounder people), `data.js` (the graphics levels only) and the offline lists. The number of trees and rocks, and the size of each trunk a car can hit, are the original's.

## The look

Each place is drawn as itself in its own light: photographed ground and rock with real relief, woods that thin out up the hills and stand thick behind the course, one built landmark that belongs only there, and a sky and haze that separate the near road from the far hills. The camera, the car and the HUD are where they were. Someone who drove the original sees the same roads, now in the place they were always meant to be.

## Every map

| # | Rally or map | What it is | Surface | Stages | Landmark |
| --- | --- | --- | --- | --- | --- |
| 1 | Finland | Lakeland gravel | gravel | 6 generated + 14 fixed stages in 4 games or areas | The lakeside church |
| 2 | Sweden | Arctic snow | snow | 6 generated + 33 fixed stages in 4 games or areas | The ice hall |
| 3 | Monte Carlo | Alpine tarmac | tarmac | 6 generated + 10 fixed stages in 2 games or areas | The hill village |
| 4 | Wales | Forest mud | gravel | 6 generated + 11 fixed stages in 3 games or areas | The ruined castle |
| 5 | Kenya | Savanna safari | gravel | 6 generated + 34 fixed stages in 5 games or areas | The baobabs and the balloons |
| 6 | Greece | Rocky mountains | gravel | 6 generated + 15 fixed stages in 3 games or areas | The temple |
| 7 | Japan | Forest tarmac | tarmac | 6 generated + 33 fixed stages in 4 games or areas | The pagoda and the red gates |
| 8 | Chile | Andes gravel | gravel | 6 generated + 5 fixed stages in 2 games or areas | The mountain observatory |
| 9 | Sardinia | Coastal sand | gravel | 6 generated special stages | The stone tower |
| 10 | Iceland | Volcanic black | gravel | 6 generated + 15 fixed stages in 4 games or areas | The black church and the geyser |
| 11 | West Virginia | Real roads · 55 counties | gravel | 3075 real roads in 55 counties | The coal tipple |
| 12 | Ohio | Real roads · 88 counties | gravel | 2816 real roads in 88 counties | The round barn and the silos |
| 13 | Rhode Island | Real roads · 5 counties | gravel | 175 real roads in 5 counties | The lighthouse |
| 14 | Vermont | Real roads · 14 counties | gravel | 476 real roads in 14 counties | The white steeple |
| 15 | South Dakota | Real roads · 66 counties | gravel | 2109 real roads in 66 counties | The wind farm |
| 16 | Wyoming | Real roads · 23 counties | gravel | 725 real roads in 23 counties | The lone tower |
| 17 | Hawaii | Real roads · 5 counties | gravel | 153 real roads in 5 counties | The lava vent |
| 18 | Delaware | Real roads · 3 counties | gravel | 108 real roads in 3 counties | The shore towers |
| 19 | Washington, D.C. | Real streets · 8 wards | gravel | 212 real roads in 8 wards | The obelisk and the rotunda |
| 20 | Greenland | Real roads · 6 municipalities | gravel | 90 real roads in 7 municipalities | The painted houses and the iceberg |
| 21 | Antarctica | Real ice roads · 26 stations | snow | 267 real roads in 35 stations | The research station |
| 22 | New Hampshire | Real roads · 10 counties | gravel | 100 real roads in 10 counties | The fire lookout |
| 23 | WV Interstates | 20 real runs · no speed limit | tarmac | 61 interstate runs | The arch over the interstate |
| 24 | Charleston, WV | Real roads · up Hillcrest Drive East | tarmac | 1 real roads in 1 area | The gold dome |
| 25 | Clendenin, WV | Real roads · 25 courses | gravel | 25 real roads in 1 area | The river bridge and the coal train |
| 26 | Maine | Real roads | gravel | 32 real roads in 16 counties | The lighthouse on the ledges |
| 27 | Mississippi | Real roads | gravel | 82 real roads in 82 counties | The cotton gin and the water tower |
| 28 | Montana | Real roads | gravel | 56 real roads in 56 counties | The ranch gate and the old headframe |
| 29 | Nebraska | Real roads | gravel | 93 real roads in 93 counties | The grain elevator |
| 30 | Puerto Rico | Real roads | gravel | 78 real roads in 78 municipalities | The old Spanish watchtower |
| 31 | Mexico | Sierra gravel | gravel | 18 fixed stages in 3 games or areas | The mission church |
| 32 | Portugal | Dusty gravel | gravel | 10 fixed stages in 1 games or areas | The windmill on the ridge |
| 33 | Australia | Red centre | gravel | 18 fixed stages in 3 games or areas | The red monolith and the windpump |
| 34 | Scotland | Highland moor | gravel | 28 fixed stages in 3 games or areas | The ruined broch and the bothy |
| 35 | Norway | Fjord snow | snow | 16 fixed stages in 4 games or areas | The stave church |
| 36 | Croatia | Coastal tarmac | tarmac | 5 fixed stages in 1 games or areas | The walled town and the bell tower |
| 37 | Argentina | Pampa gravel | gravel | 10 fixed stages in 2 games or areas | The estancia and the gauchos’ windmill |
| 38 | New Zealand | Green hill gravel | gravel | 8 fixed stages in 2 games or areas | The woolshed and the hilltop trig |
| 39 | Morocco | Sahara sand | gravel | 10 fixed stages in 2 games or areas | The kasbah |
| 40 | Canada | Maple forest | gravel | 15 fixed stages in 3 games or areas | The sugar shack and the covered bridge |
| 41 | Italy | White gravel hills | gravel | 10 fixed stages in 2 games or areas | The hill town and the cypress drive |
| 42 | Ireland | Emerald lanes | gravel | 10 fixed stages in 2 games or areas | The round tower and the cottage |
| 43 | Egypt | Pharaoh dunes | gravel | 5 fixed stages in 1 games or areas | The pyramids |
| 44 | Brazil | Rainforest mud | gravel | 10 fixed stages in 2 games or areas | The waterfall |
| 45 | Switzerland | Alpine pass | tarmac | 5 fixed stages in 1 games or areas | The chalet and the cable car |
| 46 | France | Col d'Alpine | tarmac | 4 fixed stages in 2 games or areas | The col’s stone refuge and the tunnel |
| 47 | Thailand | Jungle red mud | gravel | 5 fixed stages in 1 games or areas | The hill temple |
| 48 | Montana | Big sky gravel | gravel | 5 fixed stages in 1 games or areas | The big-sky barn and the stock tank |
| 49 | Pinehollow Country Club | Fairways and cart paths | gravel | 3 fixed stages in 1 games or areas | The clubhouse and the flag on the eighteenth |
| 50 | Florida | Sandy cart paths | gravel | 25 fixed stages in 2 games or areas | The old fort and the gator pond |
| 51 | Arizona | Red rock canyon | gravel | 5 fixed stages in 1 games or areas | The canyon arch and the old trading post |
| 52 | Colorado | Aspen divide | gravel | 5 fixed stages in 1 games or areas | The mining town’s opera house and the aspen grove |
| 53 | Alaska | Denali haul road | snow | 5 fixed stages in 1 games or areas | The trading post and the dog yard |
| 54 | Hawaii | Volcano coast | gravel | 5 fixed stages in 1 games or areas | The sea arch and the surf shack |
| 55 | Off-road | No road is a road | gravel | 60 fixed stages in 3 games or areas | The quarry crane |
| 56 | Fantasy | Mushroom hollows and crystal wastes | gravel | 60 fixed stages in 3 games or areas | The crystal spire and the giant mushroom ring |

56 rallies and maps, 11,324 named stages and roads, and any number of generated stages from a stage code.

## Light plan

On "Rally default", every stage without an hour of its own takes this light. A road or fixed stage that came from another game with its own hour (night, storm, snow, dawn) keeps it; "Time and weather" still offers all of them in every rally.

| Map | Hour | Key light (sun height, bearing, colour, strength) | Fill (sky colour, strength) | Haze | Exposure | What is in the air, and the light | The eye goes to first |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Finland | sunset | 9.5° up, 248°, #ffc48a, 4.4 | #9db8dc, 0.95 | #dcbf9e × 0.95 | 1 | Low gold sun over the lakes, long pine shadows across the road | the pale road between dark woods |
| Sweden | morning | 6.5° up, 118°, #ffcf9f, 3.6 | #9cbcec, 0.95 | #c6d4ea × 1 | 0.95 | Arctic sunrise: amber light, blue snow shadows, breath in the air | the polished blue ruts |
| Monte Carlo | sunset | 17° up, 236°, #ffd2a2, 4.6 | #8fb0e0, 0.75 | #c4c0cc × 1.25 | 0.92 | Late light raking the cliffs, the valley already in blue shade | the white edge lines at the hairpins |
| Wales | noon | 34° up, 190°, #e4e8ea, 1.5 | #c6d0d6, 1.25 | #aebabd × 1.5 | 0.98 | Soft grey light after rain, cloud lying in the trees | the shine of the wet road |
| Kenya | morning | 24° up, 96°, #ffe0b0, 4.8 | #a8c4e8, 0.7 | #e2c9a6 × 1.5 | 0.84 | Hard morning sun through hanging red dust | the red road against straw grass |
| Greece | noon | 64° up, 176°, #fff6e4, 5.2 | #9fc2f0, 0.62 | #c9d3dc × 0.7 | 0.68 | White overhead sun, short hard shadows, bleached stone | the car: it is the darkest and brightest thing there |
| Japan | morning | 21° up, 128°, #fff0cc, 4.2 | #a9cfc4, 0.9 | #cfdcd2 × 2 | 0.9 | Morning shafts through cedar mist | the lit gaps between the trunks |
| Chile | sunset | 12° up, 285°, #ffb68e, 4.3 | #a4aede, 0.85 | #c9b2bd × 0.85 | 0.98 | Pink evening light on the snow of the Andes, violet valleys | the lit ridge ahead |
| Sardinia | noon | 47° up, 218°, #fff0d6, 5 | #92c4f4, 0.75 | #bcd6e8 × 0.75 | 0.7 | Clear sea light, bounce off pale sand | the turquoise bay and the pale road |
| Iceland | sunset | 5.5° up, 338°, #ffb594, 4.2 | #8fa2d8, 0.9 | #b9a6b8 × 1.1 | 1.06 | Midnight sun under broken cloud, magenta on black sand | the rim of light on everything |
| West Virginia | morning | 15° up, 102°, #ffe2b8, 4 | #a6c0dc, 0.85 | #ced8dc × 2.2, lying low | 0.94 | Morning fog filling the hollows, sun just over the ridge | the road climbing out of the fog |
| Ohio | noon | 42° up, 205°, #fff2da, 4.8 | #9cc4f2, 0.75 | #c2d4e4 × 0.8 | 0.74 | Big fair-weather clouds sliding shadows over the fields | the straight road to the grain silos |
| Rhode Island | morning | 19° up, 88°, #fff0d8, 3.7 | #b4cde4, 0.95 | #d6e0e6 × 1.6 | 0.88 | Pearly sea haze, soft early sun from the water | the lighthouse |
| Vermont | morning | 23° up, 132°, #ffe6bc, 4.6 | #9dbde8, 0.78 | #d8d2c6 × 1.2 | 0.86 | Crisp fall morning, leaves lit from behind | red and gold maples over the road |
| South Dakota | noon | 29° up, 238°, #ffe4b6, 4.9 | #9cbcea, 0.65 | #d8c8ac × 0.9 | 0.84 | Afternoon sun on banded badlands, storm cloud far off | the gravel line to the horizon |
| Wyoming | morning | 27° up, 112°, #fff0d2, 5 | #8cb4ee, 0.65 | #b8c8da × 0.6 | 0.78 | Thin high-plains air, sharp light, deep blue sky | the lone tower of rock |
| Hawaii | morning | 31° up, 92°, #fff2d6, 4.7 | #96cbe8, 0.85 | #c2dade × 1.3 | 0.78 | Trade-wind clouds, steamy green light, red earth | the red road through the green |
| Delaware | noon | 25° up, 246°, #ffeac4, 4.4 | #a8c8e8, 0.85 | #dcd8c8 × 1.1 | 0.86 | Late afternoon over flat marsh, warm and level | the pale road through the reeds |
| Washington, D.C. | noon | 36° up, 168°, #fff2dc, 4.5 | #a2c6f0, 0.8 | #cbd8e2 × 1 | 0.78 | Clean spring midday, blossom and white stone | the white obelisk over the trees |
| Greenland | morning | 10.5° up, 150°, #ffdcb4, 4 | #98bcee, 0.9 | #c4d2e2 × 0.9 | 0.88 | Low cold sun off the icebergs | the painted houses |
| Antarctica | noon | 14° up, 200°, #fff0dc, 3.6 | #a2c2ee, 0.9 | #cfdcea × 1.2 | 0.84 | A sun that circles low all day, white-out at the edges | the orange station |
| New Hampshire | morning | 26° up, 146°, #fff0d0, 4.5 | #9ac2ea, 0.82 | #cad8dc × 1.3 | 0.84 | Fresh spring light under the White Mountains | birch trunks at the roadside |
| WV Interstates | noon | 40° up, 222°, #fff0d8, 4.6 | #9ec2f0, 0.72 | #bccddc × 1 | 0.76 | Bright open road, sun over the right shoulder | the lanes ahead |
| Charleston, WV | morning | 12° up, 84°, #ffd6a4, 4.2 | #a0b8de, 0.9 | #d6cabe × 1.7, lying low | 0.96 | River mist and first sun on the gold dome | the dome below the hill |
| Clendenin, WV | sunset | 13° up, 252°, #ffc890, 4.3 | #9cb0d8, 0.82 | #cdb8a4 × 1.3 | 0.98 | End of a November day along the Elk River | the lit windows of the town |
| Maine | morning | 8° up, 96°, #ffd7a6, 3.9 | #a4bcd8, 0.95 | #c9d2d6 × 1.8, lying low | 0.98 | Sea fog burning off the spruce coast, sun just up out of the Atlantic | the pale road coming out of the mist |
| Mississippi | noon | 58° up, 196°, #fff1d4, 5.4 | #a8c2e0, 0.8 | #d8d4be × 1.4 | 0.66 | Heavy summer heat, white sky, the air shimmering over the road | the red-brown road under the pines |
| Montana | morning | 18° up, 118°, #ffe6c0, 4.7 | #8ab0ec, 0.7 | #b6c6dc × 0.55 | 0.86 | Clear cold morning under the Rockies, long blue shadows across the range | the snow on the far peaks above the road |
| Nebraska | noon | 46° up, 232°, #fff3dc, 5 | #98c0ee, 0.7 | #d2cfb4 × 0.75 | 0.74 | Big plains sky, summer cumulus throwing slow shadows over the corn | the straight gravel line to the grain elevator |
| Puerto Rico | morning | 28° up, 84°, #fff0d2, 4.6 | #94cce4, 0.9 | #c4dcd8 × 1.5, lying low | 0.8 | Wet green morning after a shower, steam rising from the hills | the road between the palms |
| Mexico | morning | 22° up, 104°, #ffdcae, 5 | #9cc0ea, 0.6 | #dcc4a2 × 1 | 0.8 | Hard early sun on the sierra, red rock and long cactus shadows | the pale gravel against the red slopes |
| Portugal | noon | 52° up, 214°, #fff2d8, 5.3 | #9cc4f0, 0.65 | #d8cbb2 × 1.2 | 0.7 | Dry midday dust hanging in the eucalyptus | the dust trail of the car ahead |
| Australia | morning | 16° up, 78°, #ffc896, 4.8 | #a0c4ee, 0.6 | #e0b490 × 0.9 | 0.86 | Low red dawn over the centre, the ground glowing back up | the orange road to the rock on the horizon |
| Scotland | noon | 24° up, 172°, #e8e8e2, 2.2 | #b8c4cc, 1.2 | #a6b0b4 × 1.9, lying low | 0.98 | Low cloud over the moor, soft light and drifting rain | the wet shine of the road over the heather |
| Norway | morning | 4.5° up, 150°, #ffc6a0, 3.4 | #9cb8ec, 1 | #c2d0e8 × 1.1 | 1 | Polar noon: the sun barely over the fjord wall, pink on the snow | the blue ruts on the white road |
| Croatia | noon | 60° up, 200°, #fff6e6, 5.4 | #90c2f4, 0.66 | #c6d8e8 × 0.7 | 0.68 | Clear Adriatic noon, white karst and dark cypress | the white edge lines along the coast road |
| Argentina | sunset | 11° up, 292°, #ffbe88, 4.4 | #a2b0dc, 0.8 | #d0b8a6 × 0.9 | 0.98 | Evening on the pampa, gold grass and the Andes turning pink | the lit grass at the road edge |
| New Zealand | morning | 30° up, 40°, #fff2d6, 4.6 | #9ec6ee, 0.82 | #c6d8de × 1.1 | 0.82 | Fresh southern morning, sun in the north, bright green hills | the road over the green crests |
| Morocco | noon | 66° up, 180°, #fff4e0, 5.6 | #a6c4ea, 0.55 | #e6cfa6 × 1.1 | 0.64 | White Saharan noon, heat haze and sand-light from below | the darker packed track through the pale sand |
| Canada | sunset | 19° up, 236°, #ffcf96, 4.5 | #9cbce6, 0.82 | #d6c6ae × 1.2 | 0.92 | Fall afternoon, low sun through red maples | red and gold leaves lit from behind over the road |
| Italy | noon | 44° up, 236°, #fff0d2, 5.1 | #9cc2ec, 0.72 | #dcd4bc × 1 | 0.74 | Tuscan afternoon light on white gravel, cypress rows on the ridges | the white road on the green hills |
| Ireland | noon | 32° up, 210°, #f2eedc, 3.4 | #b2c6d4, 1.05 | #b4c4c4 × 1.6 | 0.9 | Sun breaking through after a shower, everything shining green | the wet lane between the stone walls |
| Egypt | noon | 70° up, 160°, #fff2dc, 5.6 | #a8c2e4, 0.55 | #e2c8a0 × 1.3 | 0.62 | Overhead desert sun, blown sand in the air near the dunes | the pyramids beyond the course |
| Brazil | noon | 54° up, 30°, #fff2d6, 4.2 | #a6cce0, 0.95 | #b6d0c0 × 2, lying low | 0.82 | Steaming rainforest under a white sky, light dropping through the canopy | the red mud road in the green |
| Switzerland | sunset | 14° up, 250°, #ffcc9a, 4.6 | #98b8e8, 0.8 | #c8c4d0 × 0.9 | 0.94 | Alpenglow on the glaciers, the pass road already in shade | the lit peaks above the hairpins |
| France | sunset | 23° up, 218°, #ffd8ac, 4.8 | #94b4e6, 0.74 | #c8c2c4 × 1 | 0.86 | Late afternoon on the col, warm rock walls and cool larch shade | the painted names on the tarmac |
| Thailand | noon | 48° up, 150°, #fff0d0, 4.4 | #a4c8dc, 0.92 | #c8d2b8 × 1.8, lying low | 0.8 | Monsoon break: wet jungle, hot light and mist in the valleys | the red mud road past the temple |
| Montana | sunset | 9° up, 270°, #ffb880, 4.4 | #9aa8dc, 0.85 | #cdb4a6 × 0.7 | 1 | Big-sky sunset, clouds lit orange from underneath | the sky and the lone ranch road |
| Pinehollow Country Club | sunset | 20° up, 258°, #ffd6a2, 4.6 | #9ec2ea, 0.78 | #d4cab6 × 0.8 | 0.9 | Golden hour on the course, sprinklers ticking, long tree shadows on the fairways | the cart path between the clipped greens |
| Florida | noon | 62° up, 170°, #fff4e0, 5 | #94c6f0, 0.82 | #cadce4 × 1.1 | 0.7 | Humid Gulf noon with thunderheads building inland | the white sand path past the water |
| Arizona | morning | 12° up, 92°, #ffc88e, 4.8 | #98bcea, 0.6 | #dcb49a × 0.7 | 0.92 | Sunrise lighting the canyon rim red, the floor still in blue shade | the lit rock walls ahead |
| Colorado | noon | 38° up, 196°, #fff0d0, 5 | #8cb4ee, 0.7 | #c4ccd8 × 0.7 | 0.78 | Thin mountain air, golden aspens shaking against dark spruce | the gold aspen groves by the road |
| Alaska | morning | 7° up, 140°, #ffd0a6, 3.6 | #a4bcec, 0.95 | #cad6ea × 1 | 0.96 | Sub-arctic morning, the great mountain pink over the haul road | the white peak at the end of the road |
| Hawaii | morning | 34° up, 76°, #fff0d4, 4.6 | #96cae6, 0.88 | #c2d6da × 1.4 | 0.8 | Trade-wind morning on the volcano coast, black rock and blue sea | the road along the black lava |
| Off-road | noon | 24° up, 235°, #ffdcae, 4.3 | #9db6d2, 0.72 | #cdc5ae × 1.35 | 0.84 | Late afternoon over rough country: a low sun throws every rut and rock into shadow | the long shadows across the ruts |
| Fantasy | sunset | 10° up, 300°, #ffb0d0, 4 | #9a8ee0, 0.95 | #b8a6d8 × 1.4, lying low | 1 | A violet dusk that never ends, glowing caps and crystals lighting the hollows | the glowing mushrooms along the road |

## What grows there

| Map | Trees (as the original) | Verges | Woods beyond the course |
| --- | --- | --- | --- |
| Finland | pine, spruce, birch | fern, heather, shrub | 1.2 |
| Sweden | spruce, pine | none | 1.1 |
| Monte Carlo | pine, spruce | shrub, drygrass, flowers | 0.8 |
| Wales | spruce, pine, oak | fern, shrub | 1.4 |
| Kenya | acacia | drygrass, shrub | 0.35 |
| Greece | olive, pine→cypress, bush | shrub, drygrass, flowers | 0.6 |
| Japan | cedar, oak→maple | fern, shrub | 1.5 |
| Chile | eucalyptus, pine | shrub, drygrass, heather | 0.7 |
| Sardinia | bush, olive, pine | shrub, flowers, drygrass | 0.7 |
| Iceland | none | heather, flowers | 0 |
| West Virginia | oak, spruce, birch, pine | fern, shrub, flowers | 1.4 |
| Ohio | oak, birch→maple, pine | flowers, drygrass, shrub | 0.6 |
| Rhode Island | oak, birch, pine | shrub, fern, flowers | 0.9 |
| Vermont | birch, oak→maple, spruce, pine | fern, shrub, flowers | 1.4 |
| South Dakota | pine, oak | drygrass, flowers | 0.2 |
| Wyoming | pine, spruce | drygrass, shrub, flowers | 0.4 |
| Hawaii | eucalyptus→palm, acacia, bush | fern, shrub | 1.2 |
| Delaware | oak, pine, birch | drygrass, shrub | 0.7 |
| Washington, D.C. | oak, birch→cherry | flowers, shrub | 0.7 |
| Greenland | none | heather, flowers | 0 |
| Antarctica | none | none | 0 |
| New Hampshire | birch, oak, spruce, pine | fern, flowers, shrub | 1.4 |
| WV Interstates | oak, spruce, pine, birch | flowers, drygrass | 1.3 |
| Charleston, WV | oak, spruce, birch→maple, pine | shrub, fern, flowers | 1.3 |
| Clendenin, WV | oak, spruce, birch→maple, pine | fern, drygrass, shrub | 1.3 |
| Maine | spruce, pine, birch | fern, shrub, heather | 1.4 |
| Mississippi | pine, oak | fern, drygrass, shrub | 1.2 |
| Montana | pine, spruce | drygrass, shrub, flowers | 0.5 |
| Nebraska | pine, oak | drygrass, flowers | 0.2 |
| Puerto Rico | palm, jungle, oak, bush | fern, shrub | 1.3 |
| Mexico | cactus, bush, acacia | drygrass, shrub | 0.25 |
| Portugal | eucalyptus, pine, olive, bush | shrub, drygrass, flowers | 0.8 |
| Australia | eucalyptus, bush, acacia | drygrass, shrub | 0.3 |
| Scotland | pine, birch, bush, heather | heather, fern | 0.4 |
| Norway | spruce, pine, birch | none | 1 |
| Croatia | cypress, olive, pine, bush | shrub, drygrass, flowers | 0.6 |
| Argentina | eucalyptus, pine | drygrass, flowers | 0.4 |
| New Zealand | oak, cedar, bush, eucalyptus | fern, shrub | 0.9 |
| Morocco | palm, bush | drygrass | 0.05 |
| Canada | spruce, pine, birch, oak→maple | fern, shrub, flowers | 1.5 |
| Italy | cypress, olive, oak, bush | shrub, flowers, drygrass | 0.6 |
| Ireland | oak, birch, bush | fern, shrub, flowers | 0.6 |
| Egypt | palm | none | 0 |
| Brazil | jungle, palm, bush | fern, shrub | 1.6 |
| Switzerland | spruce, pine | flowers, shrub | 0.9 |
| France | pine, spruce | flowers, shrub, drygrass | 0.8 |
| Thailand | palm, jungle, bush | fern, shrub | 1.6 |
| Montana | pine, spruce | drygrass, flowers, shrub | 0.6 |
| Pinehollow Country Club | oak, pine, birch→cherry | flowers, shrub | 0.8 |
| Florida | palm, oak, bush | shrub, fern, drygrass | 0.6 |
| Arizona | cactus, bush | drygrass, shrub | 0.15 |
| Colorado | birch, spruce, pine | flowers, drygrass, shrub | 1.2 |
| Alaska | spruce | none | 0.8 |
| Hawaii | eucalyptus, acacia, bush | fern, shrub, drygrass | 1 |
| Off-road | oak, pine, bush, birch | heather, drygrass, shrub, fern | 0.65 |
| Fantasy | shroom, fae, crystal | flowers, fern, heather | 1 |

## Characters, vehicles, items and effects

Nothing here was taken away or added to the rules; what changed is how they are drawn.

- **Vehicles:** 505 in all: Apex Rally's 135 and Rally!!'s 12, and the 400 of the shared garage of TurfWarRally, OffCourseRally, Street Illegal Rally and Wild & Wonderful! (40 of them are Apex's own cars and keep Apex's bodies; 358 are built by the kit's builders). Every one is the original model, part for part.
- **Rivals:** eleven named drivers who set times on every stage, at the original's levels.
- **Police:** patrol cars, a speed trap, chases, roadblocks, spike strips, a helicopter, the charge sheet, one warrant a place, wanted posters.
- **Garage:** credits, nine tuning parts, set-up, paint, thirteen accessories, twelve teams with a perk each.
- **Weapons:** the six kit weapons on tanks or bolted to anything, with target boards.
- **People and animals:** marshals, onlookers, photographers, farm animals behind fences, deer and reindeer that cross, all as the original has them, drawn rounder (they stay people).
- **Roadside:** start and finish, corner boards, marker poles, tape, flags, service parks; one landmark per map.
- **Effects:** dust, gravel, spray, snow, mud, rain, snowfall, lightning, headlights, brake glow, northern lights, the kit's fantasy effects.

## Rules and numbers

`physics.js`, `realism.js`, `car.js`, `coachwork.js`, `parts.js`, `rivals.js`, `traffic.js`, `law.js`, `club.js`, `weapons.js`, `kitcars.js`, `morecars.js` and every file in `data/`, `kit/` and `models/` are the original's, byte for byte, so speed, grip, damage, timing, scoring, police heat and credits are the original numbers. The ones the remade parts could have touched are kept by hand:

| Number | Original | Beta |
| --- | --- | --- |
| Trees and rocks a car can hit, per level | Lowest 2,600 / 350, Low 6,000 / 900, Medium 13,000 / 1,800, High 21,000 / 2,600, Ultra 32,000 / 3,600 | the same |
| Trunk sizes a car hits | pine 0.30 m, spruce 0.32, cedar 0.36, birch 0.22, oak 0.42, acacia 0.30, olive 0.35, eucalyptus 0.30, palm 0.26, cypress 0.30, jungle 0.50, cactus 0.40, toadstool 0.55, fae tree 0.24, crystal 0.40 | the same, whatever tree is now drawn there |
| Put back on the road | 30 m from it, +5 s | the same; every landmark but the Interstate 64 arch is placed 36 m or more from the road |
| Grip from time and weather | from the hour's weather | the same: a light plan changes only the light |

## Controls

| Action | Keyboard | Controller | Touch |
| --- | --- | --- | --- |
| Throttle / brake, reverse | W / S or arrows | RT / LT | GAS / BRAKE |
| Steer | A / D or arrows | left stick | two buttons, or the slider |
| Handbrake | Space | B | HAND |
| Shift up / down | E / Q | A / X | |
| Change view, fit the spare | V (Shift: back) | Y (hold: first view) | CAM |
| Next / previous / first view | V, Shift+V, 0 | D-pad up / down / left | |
| Look back | B (hold) | right stick click | |
| Headlights / wipers | L / I | RB / LB | |
| Fire (a vehicle with a weapon) | G | RB | FIRE |
| Reset to the road (+5 s) | R | left stick click | |
| 2D or 3D | T | D-pad right | |
| Pause | Esc or P | Menu | II |
| Readouts on or off | H | View | |
| Film looks | [ and ] | | |

Every key and every button can be moved (Settings, Controls). Menus: arrows or D-pad move, Enter or A chooses, Esc or B goes back, Q / E or LB / RB turn the pages, G or Menu starts the stage. A mouse and a finger work everywhere, with no hover needed.

## Saves

Settings, best times, ghosts, the season, the garage and the road of the day are kept in this browser under `apexrallyxbeta.`, so they never mix with Apex Rally X's (`apexrallyx.`) or any other game's. On the first start the Beta copies Apex Rally X's best times, ghosts, season, garage and road-of-the-day results, and leaves the old save as it was. Settings, Game, Save code gives the whole save as text to keep or move; Restore from a code brings it back. A broken or blocked save does not stop the game.

## What must stand out, in order

The same on every map:

1. The car: a soft edge of sky light all round it, and its own contact shadow
2. Dangers: the next corner's boards and pace notes, the police and their spikes, the drop beside the road
3. Things to use: the timing arches, the road of the day, the stage's split boards
4. The path: the road is always the lightest or the smoothest thing in the picture
5. Scenery: woods, houses, people
6. Background: the landmark, the hills and the sky, softer and bluer with distance

Nothing hidden in the original is easier to find now. "High visibility" turns the edge light up, makes the readouts solid black and frames the pace notes.

## Menus and screens

**Style: Xbox current**, because Apex Rally X is a racing game with many modes: a firm grid of large panels (the rallies), one solid highlight on the focused thing, pages across the top turned with the shoulder buttons. It is built out of what a rally crew actually uses: the co-driver's road book, cream pages with numbered boxes, on the black rubber mat of the service van; yellow always means "this is the thing you are on" and orange always means "go". The logo is drawn for this game: the Apex Rally plate with a road-marked X beside it.

| Screen | Before | Now |
| --- | --- | --- |
| Graphics level | none: it chose by itself | the first screen; nothing large downloads before it |
| Loading | a bar | a road with the car's progress, a way back to the chooser |
| Title | none: straight into the menu | "Press any button" over the live start of the stage |
| Stage, Season, Car, Garage | one long panel of chips | pages of the road book; rally tiles with their country's code; a find box for rallies and one for vehicles; road of the day, police and collections on the stage page |
| Settings | one scrolling list of chips | six tabs in short groups, a note for the focused row |
| Warrants, quilt, postcards, wanted posters | a pop-up sheet | the same sheet in the road book's paper |
| Sound test | none | every piece, short piece, menu sound and warning |
| Controller | none | every button and stick as the game reads them, and remapping |
| HUD | as the original | as the original, with its sizes, a cue line for warnings and subtitles |
| Pause, results, credits | browser-style panels | road-book cards; credits name Jack Orville Rose Jr |
| Turn the phone | none | a notice, only where it helps |

## Graphics levels

| Level | Drawn at up to | What it is for |
| --- | --- | --- |
| Quick (Low) | 900p | older laptops, Intel graphics, any phone |
| Medium | 1080p | most laptops and new phones |
| High | 1440p | a gaming laptop or desktop |
| 4K Ultra | 3840 × 2160 | a strong graphics card |
| Auto | starts where the device should be comfortable, changes only between stages | |

## Sound direction

The original Apex Rally X has engines built cylinder by cylinder, tyres, stones, snow and wind made live from what the car does, a co-driver voice, countdown beeps, and no music at all. All of that stays as it was. The Beta adds a soundtrack written for it, in the way the game's own sounds are made: played live from notes, so it takes no download and can never stall a stage.

Each part of the world has its own instruments, so a listener can tell where they are with their eyes closed: a plucked zither for the north, a reedy box for the Alps and the coasts, hand drums and a bending reed for the deserts, marimba for the tropics, a fiddle and frame drum for the British Isles, a picked banjo and upright bass for West Virginia and the old east, a sliding steel line for the plains, a machine beat for the interstates, and bells for the fantasy realm. The music follows the driving without restarting: drums and lines come in with speed, a police chase adds its own layer, a badly hurt car brings a low pulse. Each place also has its own background: wind, birds, insects, water, frogs, sea, bells.

"Classic" (Settings, Sound) turns the new music off and leaves the game as it sounded.

| Piece | Tempo | Key | What it is |
| --- | --- | --- | --- |
| Title: Service Park | 112 | E minor | The garage before the start: palm-muted bass, a stab on the off-beat, a riff that climbs |
| North: Frost Line | 96 | D Dorian | Lakes, snow and spruce: a plucked zither over a slow pad, soft drums |
| Alpine: Col and Coast | 120 | A major | Mountain passes and harbour towns: a reedy box over a walking bass |
| Desert: Hot Dust | 104 | E Phrygian dominant | Red earth and sand: hand drums, a drone and a bending reed |
| Tropic: Red Mud, Green Rain | 108 | G major | Rainforest and volcano coasts: marimba and bells over a shaker |
| Isles: Wet Stone | 132 | D Mixolydian | Moor, bog and green lanes: a fiddle line with a frame drum, quick and lilting |
| Hollow: Morning Fog | 116 | G major | West Virginia and the old east: a picked banjo pattern, a fiddle and an upright bass |
| Plains: Big Sky | 92 | G Mixolydian | Grass to the horizon: strummed chords and a sliding steel line |
| Highway: No Limit | 124 | A minor | Interstates at full speed: a machine beat, arpeggios and a synth bass |
| Fantasy: Mushroom Dusk | 84 | C Lydian | Glowing hollows: bells and a slow pad, the Lydian lift |
| Stage complete | 104 | A major | Results: the title riff, major and brighter |
| Credits: Long Road Home | 88 | F Dorian | The drive home: everything gentler |

Each piece was measured with K-weighted loudness meters in the browser (`tools/loud.mjs`) and trimmed so they all sit at about -18 LUFS on their own, under the engines and the road, with peaks held below -1.5 dBFS by a limiter. Which piece plays where:

| Piece | Rallies |
| --- | --- |
| North | Finland, Sweden, Norway, Iceland, Greenland, Antarctica, Alaska, Maine |
| Alpine | Monte Carlo, Switzerland, France, Italy, Croatia, Portugal, Chile, Argentina |
| Desert | Kenya, Morocco, Egypt, Mexico, Australia, Arizona, Sardinia, Greece |
| Tropic | Japan, Hawaii (both maps), Puerto Rico, Brazil, Thailand, Florida |
| Isles | Wales, Scotland, Ireland, New Zealand |
| Hollow | West Virginia, Charleston, the other eastern states, Mississippi, Canada, and any map not named here |
| Plains | South Dakota, Wyoming, Montana (both maps), Nebraska, Pinehollow Country Club, Off-road, Colorado |
| Highway | Interstate 64 |
| Fantasy | the fantasy realm |

## Every setting

| Tab | Group | Rows |
| --- | --- | --- |
| Stage |  | Rivals, Time and weather, Real hills, Merged stages’ own scenery, Picture |
| Car |  | Light versions |
| Pause |  | Co-driver voice, Sound, Picture |
| Graphics | Display | Graphics level, Resolution, Automatic resolution, Frame rate limit, Show frame rate, Renderer |
| Graphics | Detail | Smooth edges, Surface photographs, Sharpness at angles, Tree detail, Detail distance, Woods beyond the course, Grass, Undergrowth |
| Graphics | Light and effects | Sun shadows, Tree shadows, Shade in corners, Reflections, Glow, Sun glare and rays, Clouds, Dust and spray, Rain and snow in the air, Speed blur |
| Graphics | Picture | Brightness, Contrast, Colour strength, Dark corners, Film look |
| Camera | Camera | Kind of view, View, Back to the first view |
| Sound | Sound | Sound, Master, Engine, Tyres, gravel and road, Wind, Thumps, gear changes, impacts, Countdown beeps, Engine heard from, Even out loud and quiet, Silent when the game is hidden, Test sound, Sound defaults |
| Sound | Music and places | Soundtrack, Music, Music follows the driving, Music while paused, Background of each place, Menu sounds, Warnings, Damage alarm, Sound test |
| Sound | Output | Stereo or mono, Balance, Stereo width, Bass, Treble |
| Access | Hearing | Subtitles for the co-driver, Captions for sounds, Cues for warnings |
| Sound | Co-driver | Co-driver voice, Voice level, Speed, Timing of the calls, Voice |
| Controls | Controller | Buttons, Button names, Stick dead zone, Steering feel, Trigger dead zone, Swap sticks, Turn the look up and down, Rumble |
| Controls | Keyboard | Keys, All the controls |
| Controls | Touch | Steer with, Button size, Button strength, Left-handed |
| Access | Seeing | High visibility, Colour vision, Text size, Readout size, Show the readouts |
| Access | Motion and flashes | Camera shake, Lightning and flashes, Less motion in the menus |
| Game | Game | Speed in, Ask for the graphics level at each start, Play offline, Remove the offline copy, Save code, Restore from a code, What drives the car, Credits and licences |
| Game | Start again | Graphics back to the level, Reset all to default |

## Before and after

Twenty pairs of pictures, each the same spot of the same stage at the same moment, the original on the left: `before-after/` in the project's files (Mexico, Australia, Egypt, Scotland, Croatia, Brazil, Switzerland, Thailand, the fantasy realm, Off-road, Canada, France, Ireland, Italy, New Zealand, Norway, Alaska, Colorado, Maine, Argentina). They were drawn by a computer with no graphics card, on the Medium level at 960 × 540, so they show the look and not the speed.

Off-road was the weakest of the 31 new maps: a flat noon light over country that is all the same green. It now has a low afternoon sun from the south-west that puts a shadow in every rut, and a warmer haze. Its trees are still the pines that each off-road stage's own scenery asks for.
